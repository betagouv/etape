import { FORMATS_PIECE_JUSTIFICATIVE, type FormatPieceJustificative } from "@etape/api-contract";
import { describe, expect, it } from "vitest";

import { matchesFormat, MIME_TYPE_BY_FORMAT } from "./file-signature.js";

const PDF = Buffer.from("%PDF-1.7\n%âãÏÓ\n1 0 obj");
const PDF_AFTER_JUNK = Buffer.concat([Buffer.alloc(200, 0x20), PDF]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const DOCX = Buffer.concat([
  Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  Buffer.from("word/document.xml"),
]);
const XLSX = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("xl/workbook.xml")]);
const ODT = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("content.xml")]);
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
