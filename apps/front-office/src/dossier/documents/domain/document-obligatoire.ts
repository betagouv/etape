import type { FieldErrors } from "../../domain/field-error-announcement";
import { formatRemovalNotice } from "../../domain/piece-justificative";
import { formatStatutVoletChange, PROGRESS_UNIT } from "../../domain/statut-volet";
import { VOLET_ID, type VoletId } from "../../domain/volet-id";
import {
  buildRequiredFields,
  computeVoletProgress,
  type RequiredFields,
} from "../../domain/volet-progress";
import { findVoletLabel } from "../../domain/volets-dossier";
import {
  DOCUMENTS_FIELD,
  DOCUMENTS_SECTION,
  type DocumentObligatoireFieldName,
  type DocumentsSection,
} from "../schema";
import {
  findOpenDocumentComplementaireFields,
  type DocumentComplementaireFieldPath,
  type DocumentsComplementairesValues,
} from "./document-complementaire";

/** Un document obligatoire de « Mes documents » : son champ et ses textes. */
export interface DocumentObligatoire {
  field: DocumentObligatoireFieldName;
  title: string;
  description: string;
  dropLabel: string;
  /** L'autre volet où se dépose ce document : la confirmation de suppression le nomme. */
  sharedVoletId?: VoletId;
}

/** Chaque document obligatoire, sous le nom de son champ : les autres volets y reprennent ses textes. */
export const DOCUMENT_OBLIGATOIRE_BY_FIELD: {
  [TField in DocumentObligatoireFieldName]: DocumentObligatoire & { field: TField };
} = {
  [DOCUMENTS_FIELD.PROGRAMME_FORMATION]: {
    field: DOCUMENTS_FIELD.PROGRAMME_FORMATION,
    title: "Programme de la formation",
    description: "Le programme détaillé remis par l’organisme de formation.",
    dropLabel: "Relâchez pour ajouter vos fichiers au programme de la formation.",
    sharedVoletId: VOLET_ID.FORMATION,
  },
  [DOCUMENTS_FIELD.CALENDRIER_FORMATION]: {
    field: DOCUMENTS_FIELD.CALENDRIER_FORMATION,
    title: "Calendrier de la formation",
    description: "Les dates de début et de fin, et le rythme de la formation.",
    dropLabel: "Relâchez pour ajouter vos fichiers au calendrier de la formation.",
    sharedVoletId: VOLET_ID.FORMATION,
  },
  [DOCUMENTS_FIELD.DEVIS_FORMATION]: {
    field: DOCUMENTS_FIELD.DEVIS_FORMATION,
    title: "Devis de la formation",
    description:
      "Le document de l’organisme qui indique les frais pédagogiques et, s’il y en a, les frais d’inscription.",
    dropLabel: "Relâchez pour ajouter vos fichiers au devis de la formation.",
    sharedVoletId: VOLET_ID.FORMATION,
  },
};

/** Les documents obligatoires, dans l'ordre de la page (maquette « Mes documents », écran 01). */
export const DOCUMENTS_OBLIGATOIRES: readonly DocumentObligatoire[] = [
  DOCUMENT_OBLIGATOIRE_BY_FIELD[DOCUMENTS_FIELD.PROGRAMME_FORMATION],
  DOCUMENT_OBLIGATOIRE_BY_FIELD[DOCUMENTS_FIELD.CALENDRIER_FORMATION],
  DOCUMENT_OBLIGATOIRE_BY_FIELD[DOCUMENTS_FIELD.DEVIS_FORMATION],
];

/** La suite de « Supprimer x.pdf ? » pour un document qu'un autre volet propose aussi ; aucune sinon. */
export function formatDocumentObligatoireRemovalNotice({
  sharedVoletId,
}: DocumentObligatoire): string | undefined {
  return sharedVoletId && formatRemovalNotice(findVoletLabel(sharedVoletId));
}

/**
 * Ce dont dépendent les champs demandés du volet, tel que le formulaire le porte : les pièces de
 * chaque document obligatoire, et la saisie d'un document complémentaire.
 */
export type DocumentsRequiredValues = Partial<
  Record<DocumentObligatoireFieldName, readonly unknown[]>
> &
  Partial<
    Pick<
      DocumentsComplementairesValues,
      "currentDocumentComplementaire" | "hasCurrentDocumentComplementaire"
    >
  >;

/** Un champ que le volet demande ou contrôle. */
export type DocumentsRequiredFieldName =
  DocumentObligatoireFieldName | DocumentComplementaireFieldPath;

const OBLIGATOIRES_FIELDS = DOCUMENTS_OBLIGATOIRES.map(({ field }) => field);

/**
 * Les documents demandés, et ceux qui ont au moins une pièce : un document compte dès sa première
 * pièce. Les documents complémentaires ne comptent pas ; seul le nom de celui qu'on saisit est
 * contrôlé, pour que le résumé d'erreurs y mène.
 */
export function findDocumentsRequiredFields(
  values: DocumentsRequiredValues,
): RequiredFields<DocumentsSection, DocumentsRequiredFieldName> {
  return buildRequiredFields<DocumentsSection, DocumentsRequiredFieldName>(
    values,
    {
      [DOCUMENTS_SECTION.OBLIGATOIRES]: OBLIGATOIRES_FIELDS,
      [DOCUMENTS_SECTION.COMPLEMENTAIRES]: [],
    },
    {
      [DOCUMENTS_SECTION.OBLIGATOIRES]: OBLIGATOIRES_FIELDS,
      [DOCUMENTS_SECTION.COMPLEMENTAIRES]: findOpenDocumentComplementaireFields(
        values.hasCurrentDocumentComplementaire ?? false,
      ),
    },
  );
}

/** Le statut du volet tel qu'il s'annonce après un dépôt ou un retrait ; vide s'il n'a pas changé. */
export function formatDocumentsStatutChange(
  before: DocumentsRequiredValues,
  after: DocumentsRequiredValues,
  errors: FieldErrors,
): string {
  return formatStatutVoletChange(
    findVoletLabel(VOLET_ID.DOCUMENTS),
    computeVoletProgress(findDocumentsRequiredFields(before), errors),
    computeVoletProgress(findDocumentsRequiredFields(after), errors),
    PROGRESS_UNIT.DOCUMENT,
  );
}
