import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createInflateRaw } from "node:zlib";

const LOCAL_HEADER_SIGNATURE = 0x04034b50;
const LOCAL_HEADER_LENGTH = 30;
const METHOD_OFFSET = 8;
const NAME_LENGTH_OFFSET = 26;
const EXTRA_LENGTH_OFFSET = 28;
const DEFLATE = 8;

/**
 * Le contenu décompressé du premier fichier d'un zip, morceau par morceau : ni le zip ni son
 * contenu ne tiennent entiers en mémoire. Les octets qui suivent ce fichier ne sont pas lus.
 */
export async function* readFirstZipEntry(zip: AsyncIterable<Uint8Array>): AsyncGenerator<Buffer> {
  // `zlib` s'arrête à la fin des données compressées : inutile de connaître leur taille, que
  // l'en-tête ne donne pas quand le zip a été écrit en flux.
  const inflate = createInflateRaw();
  // Le résultat de l'écriture n'est pas attendu : une erreur arrive par la lecture d'`inflate`, et
  // sa fermeture avant la fin du zip, une fois les données décompressées, n'en est pas une.
  pipeline(Readable.from(skipLocalHeader(zip)), inflate).catch(() => undefined);

  for await (const chunk of inflate) yield chunk;
}

async function* skipLocalHeader(zip: AsyncIterable<Uint8Array>): AsyncGenerator<Uint8Array> {
  let header = Buffer.alloc(0);
  let isHeaderSkipped = false;

  for await (const chunk of zip) {
    if (isHeaderSkipped) {
      yield chunk;
      continue;
    }

    header = Buffer.concat([header, chunk]);
    if (header.length < LOCAL_HEADER_LENGTH) continue;
    if (header.readUInt32LE(0) !== LOCAL_HEADER_SIGNATURE) {
      throw new Error("Le fichier téléchargé n'est pas un zip");
    }
    if (header.readUInt16LE(METHOD_OFFSET) !== DEFLATE) {
      throw new Error("Le zip n'est pas compressé en deflate");
    }

    const dataStart =
      LOCAL_HEADER_LENGTH +
      header.readUInt16LE(NAME_LENGTH_OFFSET) +
      header.readUInt16LE(EXTRA_LENGTH_OFFSET);
    if (header.length < dataStart) continue;

    isHeaderSkipped = true;
    yield header.subarray(dataStart);
  }

  if (!isHeaderSkipped) throw new Error("Le fichier téléchargé n'est pas un zip");
}
