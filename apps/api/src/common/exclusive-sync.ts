import type { Logger } from "@nestjs/common";

/**
 * Une synchronisation à la fois : l'appel qui arrive pendant une autre est ignoré. Une erreur est
 * journalisée sans être levée : une source injoignable ne doit ni empêcher l'API de démarrer ni
 * l'arrêter.
 */
export class ExclusiveSync {
  // L'API tourne en une seule instance : ce drapeau suffit à empêcher deux synchronisations simultanées.
  private isSyncing = false;

  /** `label` complète « Synchronisation … » dans le journal : « du référentiel ROME ». */
  constructor(
    private readonly logger: Logger,
    private readonly label: string,
  ) {}

  async run(sync: () => Promise<void>): Promise<void> {
    if (this.isSyncing) {
      this.logger.log(`Synchronisation ${this.label} déjà en cours : appel ignoré.`);
      return;
    }

    this.isSyncing = true;
    try {
      await sync();
    } catch (error) {
      this.logger.error(
        `La synchronisation ${this.label} a échoué.`,
        error instanceof Error ? error.stack : undefined,
      );
    } finally {
      this.isSyncing = false;
    }
  }
}
