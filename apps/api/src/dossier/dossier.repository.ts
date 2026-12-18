import type { Dossier, NewDossier } from "./dossier.types.js";

export abstract class DossierRepository {
  abstract createDossier(dossier: NewDossier): Promise<Dossier>;
  /** Quel que soit son propriétaire : c'est le service qui juge de qui peut le lire. */
  abstract findDossierById(id: string): Promise<Dossier | null>;
}
