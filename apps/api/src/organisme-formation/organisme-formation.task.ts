import { Injectable, Logger, type OnApplicationBootstrap } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";

import { ExclusiveSync } from "../common/exclusive-sync.js";
import { OrganismeFormationService } from "./organisme-formation.service.js";

// Chaque jour à 5 h, heure du serveur : après le ROME de 3 h et les certifications de 4 h, et quand
// personne ne cherche d'employeur, la recherche partageant le quota de Sirene. Un import raté est
// retenté le lendemain.
const DAILY_SYNC_CRON = "0 5 * * *";

// Complète « Synchronisation … » dans le journal.
const SYNC_LABEL = "des organismes de formation";

/** Recharge les organismes de formation sans requête : chaque jour, et au démarrage tant que la base est vide. */
@Injectable()
export class OrganismeFormationSyncTask implements OnApplicationBootstrap {
  private readonly exclusiveSync = new ExclusiveSync(
    new Logger(OrganismeFormationSyncTask.name),
    SYNC_LABEL,
  );

  constructor(private readonly organismeFormationService: OrganismeFormationService) {}

  // Sans `await` : le premier remplissage, de 4 min environ, ne retarde pas l'ouverture du port.
  onApplicationBootstrap(): void {
    void this.exclusiveSync.run(() =>
      this.organismeFormationService.syncOrganismesFormationIfEmpty(),
    );
  }

  @Cron(DAILY_SYNC_CRON)
  async syncDaily(): Promise<void> {
    await this.exclusiveSync.run(() => this.organismeFormationService.syncOrganismesFormation());
  }
}
