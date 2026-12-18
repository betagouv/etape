import { SERVICE_UNAVAILABLE_NOTICE } from "@etape/api-client";

/** Où en est la création du projet demandée depuis la fenêtre « Votre conseiller CEP ». */
export const CREATION_DOSSIER_STATUS = {
  IDLE: "idle",
  PENDING: "pending",
  FAILED: "failed",
} as const;

/** Une des valeurs de `CREATION_DOSSIER_STATUS`. */
export type CreationDossierStatus =
  (typeof CREATION_DOSSIER_STATUS)[keyof typeof CREATION_DOSSIER_STATUS];

/** L'échec affiché dans la fenêtre. Sans réponse à temps, le dossier peut exister : rien d'affirmatif. */
export const CREATION_DOSSIER_FAILURE = {
  title: "Nous n’avons pas pu confirmer la création de votre projet.",
  description: SERVICE_UNAVAILABLE_NOTICE.message,
} as const;

/** Ce que la fenêtre annonce de la création, vide au repos. */
export const CREATION_DOSSIER_ANNOUNCEMENTS: Record<CreationDossierStatus, string> = {
  [CREATION_DOSSIER_STATUS.IDLE]: "",
  [CREATION_DOSSIER_STATUS.PENDING]: "Création de votre projet en cours.",
  [CREATION_DOSSIER_STATUS.FAILED]: `${CREATION_DOSSIER_FAILURE.title} ${CREATION_DOSSIER_FAILURE.description}`,
};
