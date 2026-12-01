import { Injectable, Logger, type OnApplicationBootstrap } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";

import { OrganismeFormationService } from "./organisme-formation.service.js";

// Chaque jour à 5 h, heure du serveur : après le ROME de 3 h et les certifications de 4 h, et quand
// personne ne cherche d'employeur, la recherche partageant le quota de Sirene. Un import raté est
// retenté le lendemain.
const DAILY_SYNC_CRON = "0 5 * * *";

/** Recharge les organismes de formation sans requête : chaque jour, et au démarrage tant que la base est vide. */
@Injectable()
export class OrganismeFormationSyncTask implements OnApplicationBootstrap {
  private readonly logger = new Logger(OrganismeFormationSyncTask.name);

  // L'API tourne en une seule instance : ce drapeau suffit à empêcher deux synchronisations simultanées.
  private isSyncing = false;

  constructor(private readonly organismeFormationService: OrganismeFormationService) {}

  // Sans `await` : le premier remplissage, de 4 min environ, ne retarde pas l'ouverture du port.
  onApplicationBootstrap(): void {
    void this.run(() => this.organismeFormationService.syncOrganismesFormationIfEmpty());
  }

  @Cron(DAILY_SYNC_CRON)
  async syncDaily(): Promise<void> {
    await this.run(() => this.organismeFormationService.syncOrganismesFormation());
  }

  // Le ministère ou Sirene injoignable ne doit ni empêcher l'API de démarrer ni l'arrêter.
  private async run(sync: () => Promise<void>): Promise<void> {
    if (this.isSyncing) {
      this.logger.log("Synchronisation des organismes de formation déjà en cours : appel ignoré.");
      return;
    }

    this.isSyncing = true;
    try {
      await sync();
    } catch (error) {
      this.logger.error(
        "La synchronisation des organismes de formation a échoué.",
        error instanceof Error ? error.stack : undefined,
      );
    } finally {
      this.isSyncing = false;
    }
  }
}
