import { deflateRawSync } from "node:zlib";

const LOCAL_HEADER_SIGNATURE = 0x04034b50;
const DATA_DESCRIPTOR_SIGNATURE = 0x08074b50;
const VERSION_NEEDED = 20;
// Bit 3, le descripteur de données, et bit 11, le nom en UTF-8 : ceux des zips de data.gouv.
const FLAGS = 0x0808;
const DEFLATE = 8;

/**
 * Double de test : un zip d'un seul fichier écrit en flux, comme ceux de data.gouv. Son en-tête ne
 * donne pas la taille des données, que suivent un descripteur et un répertoire central.
 * Exclu du build (`tsconfig.build.json`).
 */
export function createStreamedZip(fileName: string, content: string): Uint8Array<ArrayBuffer> {
  const name = Buffer.from(fileName);
  const header = Buffer.alloc(30);
  header.writeUInt32LE(LOCAL_HEADER_SIGNATURE, 0);
  header.writeUInt16LE(VERSION_NEEDED, 4);
  header.writeUInt16LE(FLAGS, 6);
  header.writeUInt16LE(DEFLATE, 8);
  header.writeUInt16LE(name.length, 26);

  const descriptor = Buffer.alloc(16);
  descriptor.writeUInt32LE(DATA_DESCRIPTOR_SIGNATURE, 0);

  return new Uint8Array(
    Buffer.concat([
      header,
      name,
      deflateRawSync(content),
      descriptor,
      Buffer.from("répertoire central, jamais lu"),
    ]),
  );
}
