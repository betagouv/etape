import { createHash, randomUUID } from "node:crypto";

import { Injectable, NotFoundException } from "@nestjs/common";
import {
  FormatPieceJustificativeFromFilenameSchema,
  REJECTION_REASON,
  TAILLE_MAX_PIECE_OCTETS,
  type ContentDisposition,
} from "@etape/api-contract";

import { ObjectStorageClient } from "../storage/object-storage.client.js";
import type { ObjectMetadata, SignedReadUrl } from "../storage/object-storage.types.js";
import { MIME_TYPE_BY_FORMAT, matchesFormat } from "./file-signature.js";
import { createFichierRefuseException } from "./fichier-refuse.js";
import type { Fichier, PieceJustificative } from "./piece-justificative.types.js";
import { buildPieceJustificativeKey } from "./storage-key.js";

const METADATA_KEY = {
  FILENAME: "filename",
  SHA256: "sha256",
} as const;

const PATH_SEPARATORS = /^.*[\\/]/;

interface StoredPiece {
  key: string;
  object: ObjectMetadata;
}

function toFilename(rawFilename: string): string {
  return rawFilename.replace(PATH_SEPARATORS, "").normalize("NFC").trim();
}

function computeSha256(content: Buffer): string {
  return createHash("sha256").update(content).digest("hex");
}

/**
 * Le dépôt, la consultation et la suppression d'une pièce justificative. Sans
 * base, le bucket fait foi : la pièce existe tant que son objet existe, et la
 * clé tirée du compte suffit à n'atteindre que les siennes.
 */
@Injectable()
export class PieceJustificativeService {
  constructor(private readonly storage: ObjectStorageClient) {}

  /**
   * Contrôle le fichier dans l'ordre du front (format, fichier vide, taille), puis
   * son contenu, et l'écrit dans le bucket sous un identifiant tiré ici.
   */
  async createPieceJustificative(
    accountId: string,
    { filename: rawFilename, content }: Fichier,
  ): Promise<PieceJustificative> {
    const filename = toFilename(rawFilename);
    const format = FormatPieceJustificativeFromFilenameSchema.safeParse(filename);

    if (!format.success) throw createFichierRefuseException(REJECTION_REASON.FORMAT);
    if (content.length === 0) throw createFichierRefuseException(REJECTION_REASON.EMPTY);
    if (content.length > TAILLE_MAX_PIECE_OCTETS) {
      throw createFichierRefuseException(REJECTION_REASON.SIZE);
    }
    if (!matchesFormat(format.data, content)) {
      throw createFichierRefuseException(REJECTION_REASON.FORMAT);
    }

    const id = randomUUID();
    const mimeType = MIME_TYPE_BY_FORMAT[format.data];
    const sha256 = computeSha256(content);

    await this.storage.putObject({
      key: buildPieceJustificativeKey(accountId, id),
      content,
      contentType: mimeType,
      metadata: { [METADATA_KEY.FILENAME]: filename, [METADATA_KEY.SHA256]: sha256 },
    });

    return { id, filename, mimeType, size: content.length, sha256, dateDepot: new Date() };
  }

  /** Un lien signé vers l'une de ses pièces ; 404 pour une pièce absente ou d'un autre compte. */
  async createPieceDownloadUrl(
    accountId: string,
    pieceId: string,
    disposition: ContentDisposition,
  ): Promise<SignedReadUrl> {
    const { key, object } = await this.findPiece(accountId, pieceId);

    return this.storage.createSignedReadUrl(key, {
      filename: object.metadata[METADATA_KEY.FILENAME] ?? pieceId,
      contentType: object.contentType,
      disposition,
    });
  }

  /** Supprime l'une de ses pièces ; 404 pour une pièce absente ou d'un autre compte. */
  async deletePieceJustificative(accountId: string, pieceId: string): Promise<void> {
    const { key } = await this.findPiece(accountId, pieceId);

    await this.storage.deleteObject(key);
  }

  /** 404 pour une pièce absente ou d'un autre compte : sa clé n'existe pas sous le sien. */
  private async findPiece(accountId: string, pieceId: string): Promise<StoredPiece> {
    const key = buildPieceJustificativeKey(accountId, pieceId);
    const object = await this.storage.findObjectMetadata(key);
    if (!object) throw new NotFoundException("Pièce justificative introuvable.");

    return { key, object };
  }
}
