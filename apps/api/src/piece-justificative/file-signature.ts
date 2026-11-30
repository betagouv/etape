import type { FormatPieceJustificative } from "@etape/api-contract";

const PDF_HEADER = Buffer.from("%PDF-");
const PDF_HEADER_SEARCH_BYTES = 1_024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);
const ZIP_SIGNATURE = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
const ZIP_END_OF_CENTRAL_DIRECTORY = 0x06054b50;
const ZIP_END_OF_CENTRAL_DIRECTORY_LENGTH = 22;
const ZIP_COMMENT_MAX_LENGTH = 0xffff;
const ZIP_ENTRY_COUNT_OFFSET = 10;
const ZIP_CENTRAL_DIRECTORY_SIZE_OFFSET = 12;
const ZIP_CENTRAL_DIRECTORY_START_OFFSET = 16;
const ZIP_CENTRAL_DIRECTORY_HEADER = 0x02014b50;
const ZIP_CENTRAL_DIRECTORY_HEADER_LENGTH = 46;
const ZIP_NAME_LENGTH_OFFSET = 28;
const ZIP_EXTRA_LENGTH_OFFSET = 30;
const ZIP_COMMENT_LENGTH_OFFSET = 32;
const OFFICE_CONTENT_TYPES_PART = "[Content_Types].xml";
const WORD_PART_PREFIX = "word/";
const EXCEL_PART_PREFIX = "xl/";
const NUL_BYTE = 0;
const UTF16_LE_BOM = Buffer.from([0xff, 0xfe]);
const UTF16_BE_BOM = Buffer.from([0xfe, 0xff]);

const startsWith = (content: Buffer, signature: Buffer): boolean =>
  content.subarray(0, signature.length).equals(signature);

const isPdf = (content: Buffer): boolean =>
  content.subarray(0, PDF_HEADER_SEARCH_BYTES).includes(PDF_HEADER);

const isPng = (content: Buffer): boolean => startsWith(content, PNG_SIGNATURE);

const isJpeg = (content: Buffer): boolean => startsWith(content, JPEG_SIGNATURE);

function findEndOfCentralDirectory(content: Buffer): number {
  const lowestOffset = Math.max(
    0,
    content.length - ZIP_END_OF_CENTRAL_DIRECTORY_LENGTH - ZIP_COMMENT_MAX_LENGTH,
  );

  for (
    let offset = content.length - ZIP_END_OF_CENTRAL_DIRECTORY_LENGTH;
    offset >= lowestOffset;
    offset -= 1
  ) {
    if (content.readUInt32LE(offset) === ZIP_END_OF_CENTRAL_DIRECTORY) return offset;
  }

  return -1;
}

function listZipEntries(content: Buffer): string[] {
  const end = findEndOfCentralDirectory(content);
  if (end < 0) return [];

  const entryCount = content.readUInt16LE(end + ZIP_ENTRY_COUNT_OFFSET);
  const directoryStart = content.readUInt32LE(end + ZIP_CENTRAL_DIRECTORY_START_OFFSET);
  const directoryEnd =
    directoryStart + content.readUInt32LE(end + ZIP_CENTRAL_DIRECTORY_SIZE_OFFSET);
  if (directoryEnd > end) return [];

  const names: string[] = [];
  let offset = directoryStart;

  for (let index = 0; index < entryCount; index += 1) {
    const nameStart = offset + ZIP_CENTRAL_DIRECTORY_HEADER_LENGTH;
    if (nameStart > directoryEnd) return [];
    if (content.readUInt32LE(offset) !== ZIP_CENTRAL_DIRECTORY_HEADER) return [];

    const nameEnd = nameStart + content.readUInt16LE(offset + ZIP_NAME_LENGTH_OFFSET);
    if (nameEnd > directoryEnd) return [];

    names.push(content.toString("utf8", nameStart, nameEnd));
    offset =
      nameEnd +
      content.readUInt16LE(offset + ZIP_EXTRA_LENGTH_OFFSET) +
      content.readUInt16LE(offset + ZIP_COMMENT_LENGTH_OFFSET);
  }

  return offset === directoryEnd ? names : [];
}

const isOfficeZip =
  (partPrefix: string) =>
  (content: Buffer): boolean => {
    if (!startsWith(content, ZIP_SIGNATURE)) return false;

    const entries = listZipEntries(content);
    return (
      entries.includes(OFFICE_CONTENT_TYPES_PART) &&
      entries.some((entry) => entry.startsWith(partPrefix))
    );
  };

const isText = (content: Buffer): boolean =>
  startsWith(content, UTF16_LE_BOM) ||
  startsWith(content, UTF16_BE_BOM) ||
  !content.includes(NUL_BYTE);

const MATCHES_FORMAT: Record<FormatPieceJustificative, (content: Buffer) => boolean> = {
  PDF: isPdf,
  JPG: isJpeg,
  JPEG: isJpeg,
  PNG: isPng,
  DOCX: isOfficeZip(WORD_PART_PREFIX),
  XLSX: isOfficeZip(EXCEL_PART_PREFIX),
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
 * signature d'un PDF, d'un PNG ou d'un JPEG ; pour un DOCX ou un XLSX, une archive
 * ZIP dont le répertoire liste `[Content_Types].xml` et une partie `word/` ou `xl/` ; pour un CSV, du texte : UTF-16 annoncé par son BOM, ou sans octet nul.
 */
export function matchesFormat(format: FormatPieceJustificative, content: Buffer): boolean {
  return MATCHES_FORMAT[format](content);
}
