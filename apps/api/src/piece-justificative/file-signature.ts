import type { FormatPieceJustificative } from "@etape/api-contract";

const PDF_HEADER = Buffer.from("%PDF-");
const PDF_HEADER_SEARCH_BYTES = 1_024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);
const ZIP_SIGNATURE = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
const WORD_PART = Buffer.from("word/");
const EXCEL_PART = Buffer.from("xl/");
const NUL_BYTE = 0;
const UTF16_LE_BOM = Buffer.from([0xff, 0xfe]);
const UTF16_BE_BOM = Buffer.from([0xfe, 0xff]);

const startsWith = (content: Buffer, signature: Buffer): boolean =>
  content.subarray(0, signature.length).equals(signature);

const isPdf = (content: Buffer): boolean =>
  content.subarray(0, PDF_HEADER_SEARCH_BYTES).includes(PDF_HEADER);

const isPng = (content: Buffer): boolean => startsWith(content, PNG_SIGNATURE);

const isJpeg = (content: Buffer): boolean => startsWith(content, JPEG_SIGNATURE);

const isOfficeZip =
  (part: Buffer) =>
  (content: Buffer): boolean =>
    startsWith(content, ZIP_SIGNATURE) && content.includes(part);

const isText = (content: Buffer): boolean =>
  startsWith(content, UTF16_LE_BOM) ||
  startsWith(content, UTF16_BE_BOM) ||
  !content.includes(NUL_BYTE);

const MATCHES_FORMAT: Record<FormatPieceJustificative, (content: Buffer) => boolean> = {
  PDF: isPdf,
  JPG: isJpeg,
  JPEG: isJpeg,
  PNG: isPng,
  DOCX: isOfficeZip(WORD_PART),
  XLSX: isOfficeZip(EXCEL_PART),
  CSV: isText,
};

/** Le type servi pour chaque format, quel que soit celui qu'annonçait le navigateur. */
export const MIME_TYPE_BY_FORMAT: Record<FormatPieceJustificative, string> = {
  PDF: "application/pdf",
  JPG: "image/jpeg",
  JPEG: "image/jpeg",
  PNG: "image/png",
  DOCX: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  XLSX: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  CSV: "text/csv",
};

/**
 * Vrai quand le contenu est bien celui du format qu'annonce l'extension : la
 * signature d'un PDF, d'un PNG ou d'un JPEG ; une archive Office pour un DOCX ou
 * un XLSX ; pour un CSV, du texte : UTF-16 annoncé par son BOM, ou sans octet nul.
 */
export function matchesFormat(format: FormatPieceJustificative, content: Buffer): boolean {
  return MATCHES_FORMAT[format](content);
}
