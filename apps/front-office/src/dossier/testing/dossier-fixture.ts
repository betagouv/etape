import { STATUT_DOSSIER, TYPE_PROJET, type Dossier } from "@etape/api-contract";

/** Pour les tests : un dossier tel que l'API le rend. */
export const DOSSIER_FIXTURE: Dossier = {
  id: "3b6f0c1e-58c5-4f0a-9a52-0d6f0e7f1a03",
  typeProjet: TYPE_PROJET.FORMATION,
  statut: STATUT_DOSSIER.BROUILLON,
};
