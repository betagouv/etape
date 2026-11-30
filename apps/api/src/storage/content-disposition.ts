import type { ContentDisposition } from "@etape/api-contract";
import { stripDiacritics } from "@etape/utils/text";

const NON_PRINTABLE_ASCII = /[^\x20-\x7e]/g;
const QUOTED_STRING_SPECIALS = /["\\]/g;
const RFC_5987_RESERVED = /['()*]/g;
const REPLACEMENT_CHARACTER = "_";
const HEX_RADIX = 16;

function toAsciiFallback(filename: string): string {
  return stripDiacritics(filename)
    .replace(NON_PRINTABLE_ASCII, REPLACEMENT_CHARACTER)
    .replace(QUOTED_STRING_SPECIALS, REPLACEMENT_CHARACTER);
}

function encodeRfc5987(value: string): string {
  return encodeURIComponent(value).replace(
    RFC_5987_RESERVED,
    (character) => `%${character.charCodeAt(0).toString(HEX_RADIX).toUpperCase()}`,
  );
}

/**
 * L'en-tête `Content-Disposition` d'un fichier servi sous son nom d'origine
 * (RFC 6266) : `filename` en ASCII pour les vieux clients, `filename*` en UTF-8.
 */
export function buildContentDisposition(disposition: ContentDisposition, filename: string): string {
  return `${disposition}; filename="${toAsciiFallback(filename)}"; filename*=UTF-8''${encodeRfc5987(filename)}`;
}
