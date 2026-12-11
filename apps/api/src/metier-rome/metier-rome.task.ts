import { Injectable, Logger, type OnApplicationBootstrap } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";

import { ExclusiveSync } from "../common/exclusive-sync.js";
import { MetierRomeService } from "./metier-rome.service.js";

// Chaque jour à 3 h, heure du serveur : seule la version est lue, et un import raté est retenté le lendemain.
const DAILY_SYNC_CRON = "0 3 * * *";

// Complète « Synchronisation … » dans le journal.
const SYNC_LABEL = "du référentiel ROME";

/** Recharge le référentiel ROME sans requête : chaque jour, et au démarrage tant que la base est vide. */
@Injectable()
export class MetierRomeSyncTask implements OnApplicationBootstrap {
  private readonly exclusiveSync = new ExclusiveSync(
    new Logger(MetierRomeSyncTask.name),
    SYNC_LABEL,
  );

  constructor(private readonly metierRomeService: MetierRomeService) {}

  // Sans `await` : le premier remplissage ne retarde pas l'ouverture du port.
  onApplicationBootstrap(): void {
    void this.exclusiveSync.run(() => this.metierRomeService.syncMetiersRomeIfEmpty());
  }

  @Cron(DAILY_SYNC_CRON)
  async syncDaily(): Promise<void> {
    await this.exclusiveSync.run(() => this.metierRomeService.syncMetiersRome());
  }
}
