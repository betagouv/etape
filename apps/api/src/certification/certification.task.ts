import { Injectable, Logger, type OnApplicationBootstrap } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";

import { ExclusiveSync } from "../common/exclusive-sync.js";
import { CertificationService } from "./certification.service.js";

// Chaque jour à 4 h, heure du serveur : après l'export que France compétences publie vers 2 h, et
// après le ROME de 3 h. Un import raté est retenté le lendemain.
const DAILY_SYNC_CRON = "0 4 * * *";

// Complète « Synchronisation … » dans le journal.
const SYNC_LABEL = "des certifications";

/** Recharge les répertoires RNCP et RS sans requête : chaque jour, et au démarrage tant que la base est vide. */
@Injectable()
export class CertificationSyncTask implements OnApplicationBootstrap {
  private readonly exclusiveSync = new ExclusiveSync(
    new Logger(CertificationSyncTask.name),
    SYNC_LABEL,
  );

  constructor(private readonly certificationService: CertificationService) {}

  // Sans `await` : le premier remplissage ne retarde pas l'ouverture du port.
  onApplicationBootstrap(): void {
    void this.exclusiveSync.run(() => this.certificationService.syncCertificationsIfEmpty());
  }

  @Cron(DAILY_SYNC_CRON)
  async syncDaily(): Promise<void> {
    await this.exclusiveSync.run(() => this.certificationService.syncCertifications());
  }
}
