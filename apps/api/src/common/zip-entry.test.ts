import { describe, expect, it } from "vitest";

import { createStreamedZip } from "./zip-entry.fake.js";
import { readFirstZipEntry } from "./zip-entry.js";

const CONTENT = "<FICHES>é</FICHES>".repeat(5_000);

async function* inChunks(bytes: Uint8Array, size: number): AsyncGenerator<Uint8Array> {
  for (let start = 0; start < bytes.length; start += size) {
    yield bytes.subarray(start, start + size);
  }
}

async function read(zip: AsyncIterable<Uint8Array>): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of readFirstZipEntry(zip)) chunks.push(chunk);

  return Buffer.concat(chunks).toString();
}

describe("readFirstZipEntry", () => {
  it("décompresse un zip écrit en flux, sans lire ce qui suit le fichier", async () => {
    const zip = createStreamedZip("export.xml", CONTENT);

    await expect(read(inChunks(zip, 1024))).resolves.toBe(CONTENT);
  });

  it.each([1, 7, 64, 100_000])("lit un zip reçu par morceaux de %i octets", async (size) => {
    const zip = createStreamedZip("export_fiches_RNCP_V4_1_2026-12-03.xml", CONTENT);

    await expect(read(inChunks(zip, size))).resolves.toBe(CONTENT);
  });

  it("transmet l'erreur d'un téléchargement interrompu", async () => {
    const zip = createStreamedZip("export.xml", CONTENT);
    async function* interrupted(): AsyncGenerator<Uint8Array> {
      yield zip.subarray(0, 100);
      throw new Error("connexion coupée");
    }

    await expect(read(interrupted())).rejects.toThrow("connexion coupée");
  });

  it("refuse un zip coupé avant la fin des données", async () => {
    const zip = createStreamedZip("export.xml", CONTENT);

    await expect(read(inChunks(zip.subarray(0, 200), 64))).rejects.toThrow(
      "unexpected end of file",
    );
  });

  it("refuse un fichier qui n'est pas un zip", async () => {
    const page = new TextEncoder().encode("<html>502 Bad Gateway</html>".repeat(2));

    await expect(read(inChunks(page, 64))).rejects.toThrow(
      "Le fichier téléchargé n'est pas un zip",
    );
  });

  it("refuse un fichier vide", async () => {
    await expect(read(inChunks(new Uint8Array(0), 64))).rejects.toThrow(
      "Le fichier téléchargé n'est pas un zip",
    );
  });
});
