/** Les types de projet d'un dossier de démission-reconversion (`type_projet` du glossaire). */
export const TYPE_PROJET = {
  FORMATION: "FORMATION",
  CREATION_REPRISE_ENTREPRISE: "CREATION_REPRISE_ENTREPRISE",
} as const;

/** Une des valeurs de `TYPE_PROJET`. */
export type TypeProjet = (typeof TYPE_PROJET)[keyof typeof TYPE_PROJET];

/** Le nom affiché de chaque type de projet. */
export const TYPE_PROJET_LABELS: Record<TypeProjet, string> = {
  [TYPE_PROJET.FORMATION]: "Projet de formation",
  [TYPE_PROJET.CREATION_REPRISE_ENTREPRISE]: "Projet de création ou reprise d’entreprise",
};
