import { FORMATS_PIECE_JUSTIFICATIVE, type FormatPieceJustificative } from "@etape/api-contract";
import { describe, expect, it } from "vitest";

import { matchesFormat, MIME_TYPE_BY_FORMAT } from "./file-signature.js";

const PDF = Buffer.from("%PDF-1.7\n%âãÏÓ\n1 0 obj");
const PDF_AFTER_JUNK = Buffer.concat([Buffer.alloc(200, 0x20), PDF]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const LOCAL_HEADER_LENGTH = 30;
const CENTRAL_HEADER_LENGTH = 46;
const END_LENGTH = 22;

function buildZip(entries: Record<string, string>, comment = ""): Buffer {
  const parts: Buffer[] = [];
  const centralHeaders: Buffer[] = [];
  let offset = 0;

  for (const [name, data] of Object.entries(entries)) {
    const nameBytes = Buffer.from(name);
    const dataBytes = Buffer.from(data);
    const local = Buffer.alloc(LOCAL_HEADER_LENGTH);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt32LE(dataBytes.length, 18);
    local.writeUInt32LE(dataBytes.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    const central = Buffer.alloc(CENTRAL_HEADER_LENGTH);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt32LE(dataBytes.length, 20);
    central.writeUInt32LE(dataBytes.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    parts.push(local, nameBytes, dataBytes);
    centralHeaders.push(central, nameBytes);
    offset += LOCAL_HEADER_LENGTH + nameBytes.length + dataBytes.length;
  }

  const centralDirectory = Buffer.concat(centralHeaders);
  const end = Buffer.alloc(END_LENGTH);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(entries).length, 8);
  end.writeUInt16LE(Object.keys(entries).length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(Buffer.byteLength(comment), 20);

  return Buffer.concat([...parts, centralDirectory, end, Buffer.from(comment)]);
}

function withTruncatedLastName(zip: Buffer): Buffer {
  const truncated = Buffer.concat([
    zip.subarray(0, zip.length - END_LENGTH - 5),
    zip.subarray(-END_LENGTH),
  ]);
  const end = truncated.length - END_LENGTH;
  truncated.writeUInt32LE(truncated.readUInt32LE(end + 12) - 5, end + 12);
  return truncated;
}

const CONTENT_TYPES = { "[Content_Types].xml": "<Types/>" };
const DOCX = buildZip({ ...CONTENT_TYPES, "word/document.xml": "<w:document/>" });
const XLSX = buildZip({ ...CONTENT_TYPES, "xl/workbook.xml": "<workbook/>" });
const DOCX_WITH_EXCEL_BYTES = buildZip({ ...CONTENT_TYPES, "word/document.xml": "xl/ xl/ xl/" });
const ZIP_WITH_PASSWORD_FOLDER = buildZip({ "password/notes.txt": "word/" });
const ODT = buildZip({ mimetype: "application/vnd.oasis.opendocument.text", "content.xml": "" });
const CSV_WINDOWS_1252 = Buffer.from([0x6e, 0x6f, 0x6d, 0x3b, 0x70, 0x72, 0xe9, 0x6e, 0x6f, 0x6d]);
const EXECUTABLE = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03]);

describe("matchesFormat", () => {
  it.each<[FormatPieceJustificative, Buffer]>([
    ["PDF", PDF],
    ["PDF", PDF_AFTER_JUNK],
    ["PNG", PNG],
    ["JPG", JPEG],
    ["JPEG", JPEG],
    ["DOCX", DOCX],
    ["DOCX", buildZip({ ...CONTENT_TYPES, "word/document.xml": "" }, "commentaire d'archive")],
    ["XLSX", XLSX],
    ["CSV", Buffer.from("nom;prénom\nDupont;Anne\n")],
    ["CSV", CSV_WINDOWS_1252],
    ["CSV", Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from("nom;prénom\n", "utf16le")])],
    ["CSV", Buffer.concat([Buffer.from([0xfe, 0xff]), Buffer.from("\u0000n\u0000o\u0000m")])],
  ])("reconnaît un %s", (format, content) => {
    expect(matchesFormat(format, content)).toBe(true);
  });

  it.each<[FormatPieceJustificative, Buffer]>([
    ["PDF", EXECUTABLE],
    ["PDF", PNG],
    ["PNG", JPEG],
    ["JPG", PNG],
    ["DOCX", XLSX],
    ["XLSX", DOCX],
    ["DOCX", ODT],
    ["XLSX", DOCX_WITH_EXCEL_BYTES],
    ["DOCX", ZIP_WITH_PASSWORD_FOLDER],
    ["DOCX", DOCX.subarray(0, DOCX.length - 10)],
    ["DOCX", withTruncatedLastName(DOCX)],
    ["CSV", EXECUTABLE],
    ["CSV", Buffer.from("n\u0000o\u0000m\u0000")],
  ])("refuse un faux %s", (format, content) => {
    expect(matchesFormat(format, content)).toBe(false);
  });

  it("donne un type MIME à chaque format accepté", () => {
    for (const format of FORMATS_PIECE_JUSTIFICATIVE) {
      expect(MIME_TYPE_BY_FORMAT[format]).toMatch(/^[a-z]+\/[\w.+-]+$/);
    }
  });
});
