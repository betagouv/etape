import { selectPlural, type PluralForms } from "@/lib/plural";
import { quote } from "@/lib/quote";

import type { PieceJustificative } from "../../domain/piece-justificative";

/** Le document complémentaire en cours de saisie, tel que le formulaire le porte : son nom et ses fichiers. */
export interface CurrentDocumentComplementaire {
  nomDocument: string;
  piecesJustificatives: PieceJustificative[];
}

/** Un document complémentaire enregistré. */
export interface DocumentComplementaire extends CurrentDocumentComplementaire {
  id: string;
}

/** Ce que le formulaire « Mes documents » porte pour ses documents complémentaires. */
export interface DocumentsComplementairesValues {
  currentDocumentComplementaire: CurrentDocumentComplementaire;
  /** Vrai tant que le bloc de saisie est ouvert : il se referme sur chaque document enregistré. */
  hasCurrentDocumentComplementaire: boolean;
  /** Le document enregistré que la saisie modifie ; `null` pour un nouveau document. */
  currentDocumentComplementaireId: string | null;
  documentsComplementaires: DocumentComplementaire[];
}

/** Le titre du bloc de saisie d'un document qui n'est pas encore enregistré (maquette, écrans 10 à 13). */
export const NEW_DOCUMENT_TITLE = "Nouveau document";

/** La saisie telle qu'elle se referme : vide, avec une liste de fichiers à elle. */
export function createEmptyCurrentDocumentComplementaire(): CurrentDocumentComplementaire {
  return { nomDocument: "", piecesJustificatives: [] };
}

function isUnnamed(nomDocument: string): boolean {
  return nomDocument.trim() === "";
}

/** Le titre d'un document : son nom, ou « Nouveau document » tant qu'il n'en a pas. */
export function formatDocumentTitle(nomDocument: string): string {
  return isUnnamed(nomDocument) ? NEW_DOCUMENT_TITLE : nomDocument.trim();
}

/** Le chemin du nom dans le formulaire : le `name` du champ, son `id` et la clé de son erreur. */
export const NOM_DOCUMENT_PATH = "currentDocumentComplementaire.nomDocument";

/** Le chemin des fichiers de la saisie dans le formulaire. */
export const PIECES_DOCUMENT_PATH = "currentDocumentComplementaire.piecesJustificatives";

/**
 * Le seul champ exigé de la saisie. Ses fichiers ne peuvent pas manquer : le bloc s'ouvre sur un
 * dépôt, et le retrait du dernier fichier emporte le document.
 */
export type DocumentComplementaireFieldPath = typeof NOM_DOCUMENT_PATH;

/** Le libellé du champ du nom. */
export const NOM_DOCUMENT_LABEL = "Nom du document";

/** L'aide sous le champ du nom. */
export const NOM_DOCUMENT_DESCRIPTION =
  "Par exemple : copie des diplômes, bilan de positionnement, justificatif de prérequis.";

/** L'erreur d'un nom vide, posée sur le champ. */
export const NOM_DOCUMENT_REQUIRED_MESSAGE = "Veuillez saisir le nom du document.";

/** Le nom n'est exigé que tant que le bloc de saisie est ouvert. */
export function findOpenDocumentComplementaireFields(
  hasCurrentDocumentComplementaire: boolean,
): readonly DocumentComplementaireFieldPath[] {
  return hasCurrentDocumentComplementaire ? [NOM_DOCUMENT_PATH] : [];
}

/** Vrai quand la saisie a un nom et au moins un fichier : « Enregistrer le document » n'est plus grisé. */
export function isDocumentComplementaireFilled({
  nomDocument,
  piecesJustificatives,
}: CurrentDocumentComplementaire): boolean {
  return nomDocument.trim() !== "" && piecesJustificatives.length > 0;
}

/** Le document enregistré à partir de la saisie, sans les espaces autour de son nom. */
export function createDocumentComplementaire(
  id: string,
  { nomDocument, piecesJustificatives }: CurrentDocumentComplementaire,
): DocumentComplementaire {
  return { id, nomDocument: nomDocument.trim(), piecesJustificatives };
}

/** La saisie qui rouvre un document enregistré : son nom et ses fichiers, sans son `id`. */
export function createCurrentDocumentComplementaire({
  nomDocument,
  piecesJustificatives,
}: DocumentComplementaire): CurrentDocumentComplementaire {
  return { nomDocument, piecesJustificatives };
}

/** Sous le titre d'un document enregistré, quand on veut le renommer alors qu'une autre saisie est ouverte. */
export const EDIT_BLOCKED_MESSAGE =
  "Enregistrez ou annulez le document en cours avant de renommer celui-ci.";

/** Le nom accessible de « Renommer » : « Renommer le document « Diplôme du BAC » ». */
export function formatEditLabel(nomDocument: string): string {
  return `Renommer le document ${quote(nomDocument)}`;
}

/** Le nom accessible de la corbeille d'un document enregistré. */
export function formatRemoveLabel(nomDocument: string): string {
  return `Supprimer le document ${quote(nomDocument)}`;
}

/** Pour la région `role="status"` : « Document « Diplôme du BAC » enregistré. » */
export function formatSaveAnnouncement(nomDocument: string): string {
  return `Document ${quote(nomDocument)} enregistré.`;
}

/** Pour la région `role="status"`, après « Renommer » puis « Enregistrer le document ». */
export function formatEditAnnouncement(nomDocument: string): string {
  return `Document ${quote(nomDocument)} modifié.`;
}

/** Pour la région `role="status"`, quand « Annuler » referme le bloc d'un nouveau document. */
export const CANCEL_ANNOUNCEMENT = "Saisie du nouveau document annulée.";

/** Pour la région `role="status"`, quand « Annuler » referme la modification d'un document. */
export function formatEditCancelAnnouncement(nomDocument: string): string {
  return `Modification du document ${quote(nomDocument)} annulée.`;
}

/** Pour la région `role="status"`, après la suppression d'un document, enregistré ou en cours de saisie. */
export function formatRemovalAnnouncement(nomDocument: string): string {
  return isUnnamed(nomDocument)
    ? `${NEW_DOCUMENT_TITLE} supprimé.`
    : `Document ${quote(nomDocument.trim())} supprimé.`;
}

/** Ce qui ouvre la fenêtre de suppression : la corbeille du document, ou celle de son dernier fichier. */
export const REMOVAL_KIND = {
  DOCUMENT: "DOCUMENT",
  LAST_PIECE: "LAST_PIECE",
} as const;

/** Ce qui ouvre la fenêtre, parmi `REMOVAL_KIND`. */
export type RemovalKind = (typeof REMOVAL_KIND)[keyof typeof REMOVAL_KIND];

/** Le titre de la fenêtre de suppression (maquette, écran 15, et ticket). */
export const REMOVAL_TITLE: Record<RemovalKind, string> = {
  [REMOVAL_KIND.DOCUMENT]: "Supprimer votre document",
  [REMOVAL_KIND.LAST_PIECE]: "Supprimer votre fichier",
};

const REMOVED_FICHIERS: PluralForms<string> = {
  one: "son fichier",
  other: "ses fichiers",
};

/** Le nom d'un document dans la fenêtre : celui de la saisie, s'il en a déjà un. */
function formatDocumentSubject(nomDocument: string): string {
  return isUnnamed(nomDocument)
    ? "le nouveau document"
    : `le document ${quote(nomDocument.trim())}`;
}

const REMOVAL_MESSAGES: Record<RemovalKind, (subject: string, pieceCount: number) => string> = {
  [REMOVAL_KIND.DOCUMENT]: (subject, pieceCount) =>
    `Supprimer ${subject} et ${selectPlural(pieceCount, REMOVED_FICHIERS)}\u00a0?`,
  [REMOVAL_KIND.LAST_PIECE]: (subject) => `Supprimer le fichier supprimera aussi ${subject}.`,
};

/** Sous le titre de la fenêtre : ce que la suppression emporte. */
export function formatRemovalMessage(
  kind: RemovalKind,
  { nomDocument, piecesJustificatives }: CurrentDocumentComplementaire,
): string {
  return REMOVAL_MESSAGES[kind](formatDocumentSubject(nomDocument), piecesJustificatives.length);
}

/** Le bouton qui confirme : le document part dans les deux cas. */
export const REMOVAL_CONFIRM_LABEL = "Supprimer le document";
