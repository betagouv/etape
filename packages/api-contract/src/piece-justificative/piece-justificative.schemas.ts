import { z } from "zod";

/** Les formats acceptés, tels qu'ils s'affichent : l'extension du fichier (liste transmise le 2026-11-18). */
export const FORMATS_PIECE_JUSTIFICATIVE = [
  "PDF",
  "JPG",
  "JPEG",
  "PNG",
  "DOCX",
  "XLSX",
  "CSV",
] as const;

/** Un format accepté, parmi ceux de `FORMATS_PIECE_JUSTIFICATIVE`. */
export type FormatPieceJustificative = (typeof FORMATS_PIECE_JUSTIFICATIVE)[number];

const EXTENSION_SEPARATOR = ".";

/** Un format accepté. */
export const FormatPieceJustificativeSchema = z.enum(FORMATS_PIECE_JUSTIFICATIVE);

/**
 * Le format accepté que désigne l'extension d'un nom de fichier, sans tenir compte
 * de la casse. Échoue pour une autre extension, ou un nom sans extension (« .pdf »
 * n'en a pas).
 */
export const FormatPieceJustificativeFromFilenameSchema = z
  .string()
  .transform((filename) => {
    const separatorIndex = filename.lastIndexOf(EXTENSION_SEPARATOR);
    return separatorIndex <= 0 ? "" : filename.slice(separatorIndex + 1).toUpperCase();
  })
  .pipe(FormatPieceJustificativeSchema);

/** Taille maximale d'un fichier, en mégaoctets décimaux (transmise le 2026-11-18). */
export const TAILLE_MAX_PIECE_MO = 10;

const BYTES_PER_MB = 1_000_000;

/** La même taille maximale, en octets : ce que contrôlent l'API et le front. */
export const TAILLE_MAX_PIECE_OCTETS = TAILLE_MAX_PIECE_MO * BYTES_PER_MB;

/** Longueur maximale du nom d'un fichier, en octets UTF-8 : celle d'un disque. */
export const FILENAME_MAX_BYTES = 255;

/** Pourquoi un fichier est refusé : l'API renvoie le motif, le front en écrit le message. */
export const REJECTION_REASON = {
  FORMAT: "format",
  EMPTY: "empty",
  SIZE: "size",
} as const;

/** Un motif de refus, parmi ceux de `REJECTION_REASON`. */
export type RejectionReason = (typeof REJECTION_REASON)[keyof typeof REJECTION_REASON];

/** Le `code` du corps d'erreur d'un fichier refusé, accompagné de son `motif`. */
export const FICHIER_REFUSE_CODE = "FICHIER_REFUSE";

/**
 * Le corps d'erreur d'un fichier refusé, en 413 pour la taille et en 422 pour le
 * reste. `message` suit la forme commune des erreurs ; le front écrit le sien à
 * partir du `motif`.
 */
export const FichierRefuseSchema = z.object({
  code: z.literal(FICHIER_REFUSE_CODE),
  message: z.string(),
  motif: z.enum(REJECTION_REASON),
});

export type FichierRefuse = z.infer<typeof FichierRefuseSchema>;

/** Le champ du formulaire `multipart/form-data` qui porte le fichier. */
export const PIECE_JUSTIFICATIVE_FORM_FIELD = "fichier";

/**
 * Une pièce justificative déposée. Les colonnes de la future table `piece_justificative`
 * (`filename`, `mime_type`, `size`, `sha256`), et la date de dépôt qu'affiche le front.
 */
export const PieceJustificativeSchema = z.object({
  id: z.uuid(),
  filename: z.string(),
  /** Le type reconnu au contenu du fichier, jamais celui qu'annonce le navigateur. */
  mimeType: z.string(),
  size: z.number().int().positive(),
  /** Empreinte SHA-256 du contenu, en hexadécimal : elle servira aux signatures et à l'intégrité. */
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  dateDepot: z.iso.datetime(),
});

export type PieceJustificative = z.infer<typeof PieceJustificativeSchema>;

export const PieceJustificativeParamsSchema = z.object({
  pieceId: z.uuid(),
});

export type PieceJustificativeParams = z.infer<typeof PieceJustificativeParamsSchema>;

/** Ouvrir le fichier dans un onglet, ou le télécharger. */
export const CONTENT_DISPOSITION = {
  INLINE: "inline",
  ATTACHMENT: "attachment",
} as const;

export type ContentDisposition = (typeof CONTENT_DISPOSITION)[keyof typeof CONTENT_DISPOSITION];

export const CreatePieceDownloadUrlQuerySchema = z.object({
  disposition: z.enum(CONTENT_DISPOSITION).default(CONTENT_DISPOSITION.INLINE),
});

export type CreatePieceDownloadUrlQuery = z.infer<typeof CreatePieceDownloadUrlQuerySchema>;

/** Un lien signé de lecture : il ouvre le fichier sans session, jusqu'à `expiresAt`. */
export const PieceDownloadUrlSchema = z.object({
  url: z.url(),
  expiresAt: z.iso.datetime(),
});

export type PieceDownloadUrl = z.infer<typeof PieceDownloadUrlSchema>;
