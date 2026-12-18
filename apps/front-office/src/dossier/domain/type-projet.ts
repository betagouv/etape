import { TYPE_PROJET, type TypeProjet } from "@etape/api-contract";

/** Le nom affiché de chaque type de projet. */
export const TYPE_PROJET_LABELS: Record<TypeProjet, string> = {
  [TYPE_PROJET.FORMATION]: "Projet de formation",
  [TYPE_PROJET.CREATION_REPRISE_ENTREPRISE]: "Projet de création ou reprise d’entreprise",
};
