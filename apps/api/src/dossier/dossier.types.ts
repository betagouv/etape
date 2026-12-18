import type { StatutDossier, TypeProjet } from "@etape/api-contract";

export interface Dossier {
  id: string;
  /** Le compte du bénéficiaire qui l'a créé. */
  accountId: string;
  typeProjet: TypeProjet;
  statut: StatutDossier;
  emailConseiller?: string;
}

export type NewDossier = Omit<Dossier, "id">;
