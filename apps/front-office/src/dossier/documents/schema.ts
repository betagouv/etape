import { z } from "zod";

import { requireFilled } from "../domain/require-filled";
import { pieceJustificativeSchema } from "../piece-justificative-schema";
import {
  findOpenDocumentComplementaireFields,
  NOM_DOCUMENT_PATH,
  NOM_DOCUMENT_REQUIRED_MESSAGE,
  PIECES_DOCUMENT_PATH,
  type DocumentComplementaireFieldPath,
} from "./domain/document-complementaire";

const REQUIRED_MESSAGES: Record<DocumentComplementaireFieldPath, string> = {
  [NOM_DOCUMENT_PATH]: NOM_DOCUMENT_REQUIRED_MESSAGE,
};

/**
 * Le schéma du formulaire « Mes documents » : les pièces de chaque document obligatoire, puis les
 * documents complémentaires et leur saisie. Format et taille des fichiers sont contrôlés à l'ajout
 * (`checkFichiers`) ; seul le nom du document en cours de saisie est exigé, tant que son bloc est ouvert.
 */
export const documentsSchema = z
  .object({
    programmeFormation: z.array(pieceJustificativeSchema),
    calendrierFormation: z.array(pieceJustificativeSchema),
    devisFormation: z.array(pieceJustificativeSchema),
    currentDocumentComplementaire: z.object({
      nomDocument: z.string().trim(),
      piecesJustificatives: z.array(pieceJustificativeSchema),
    }),
    hasCurrentDocumentComplementaire: z.boolean(),
    currentDocumentComplementaireId: z.string().nullable(),
    documentsComplementaires: z.array(
      z.object({
        id: z.string(),
        nomDocument: z.string(),
        piecesJustificatives: z.array(pieceJustificativeSchema),
      }),
    ),
  })
  .superRefine((data, ctx) => {
    requireFilled(
      ctx,
      data,
      findOpenDocumentComplementaireFields(data.hasCurrentDocumentComplementaire),
      REQUIRED_MESSAGES,
    );
  });

/** Les valeurs du formulaire « Mes documents ». */
export type DocumentsFormData = z.infer<typeof documentsSchema>;

/** Nom d'un champ du formulaire, tel que react-hook-form le connaît : le nom du document en cours se nomme par son chemin. */
export type DocumentsFieldName =
  keyof DocumentsFormData | DocumentComplementaireFieldPath | typeof PIECES_DOCUMENT_PATH;

/** Les noms des champs du volet, pour `setValue`, `useWatch` et les `name` des champs. */
export const DOCUMENTS_FIELD = {
  PROGRAMME_FORMATION: "programmeFormation",
  CALENDRIER_FORMATION: "calendrierFormation",
  DEVIS_FORMATION: "devisFormation",
  CURRENT_DOCUMENT_COMPLEMENTAIRE: "currentDocumentComplementaire",
  NOM_DOCUMENT: NOM_DOCUMENT_PATH,
  PIECES_DOCUMENT: PIECES_DOCUMENT_PATH,
  HAS_CURRENT_DOCUMENT_COMPLEMENTAIRE: "hasCurrentDocumentComplementaire",
  CURRENT_DOCUMENT_COMPLEMENTAIRE_ID: "currentDocumentComplementaireId",
  DOCUMENTS_COMPLEMENTAIRES: "documentsComplementaires",
} as const satisfies Record<string, DocumentsFieldName>;

/** Le champ d'un document obligatoire : ses pièces. */
export type DocumentObligatoireFieldName =
  | typeof DOCUMENTS_FIELD.PROGRAMME_FORMATION
  | typeof DOCUMENTS_FIELD.CALENDRIER_FORMATION
  | typeof DOCUMENTS_FIELD.DEVIS_FORMATION;

/** Les sections du volet : seule celle des documents obligatoires porte un compteur. */
export const DOCUMENTS_SECTION = {
  OBLIGATOIRES: "obligatoires",
  COMPLEMENTAIRES: "complementaires",
} as const;

/** Une section du volet, parmi celles de `DOCUMENTS_SECTION`. */
export type DocumentsSection = (typeof DOCUMENTS_SECTION)[keyof typeof DOCUMENTS_SECTION];
