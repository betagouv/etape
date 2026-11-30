import { createHash } from "node:crypto";

import { HttpException, HttpStatus, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  CONTENT_DISPOSITION,
  FICHIER_REFUSE_CODE,
  REJECTION_REASON,
  TAILLE_MAX_PIECE_OCTETS,
  type RejectionReason,
} from "@etape/api-contract";
import { describe, expect, it, vi } from "vitest";

import type { Env } from "../config/env.js";
import { ObjectStorageClient } from "../storage/object-storage.client.js";
import type { ObjectToStore } from "../storage/object-storage.types.js";
import { PieceJustificativeService } from "./piece-justificative.service.js";
import type { Fichier } from "./piece-justificative.types.js";

const ANNE = "compte-anne";
const BRUNO = "compte-bruno";
const PDF = Buffer.from("%PDF-1.7\n1 0 obj");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const LAST_MODIFIED = new Date("2026-11-30T10:00:00Z");

function setup() {
  const storage = new ObjectStorageClient(new ConfigService<Env, true>({}));
  const bucket = new Map<string, ObjectToStore>();

  const putObject = vi.spyOn(storage, "putObject").mockImplementation(async (object) => {
    bucket.set(object.key, object);
  });
  vi.spyOn(storage, "findObjectMetadata").mockImplementation(async (key) => {
    const object = bucket.get(key);
    return object
      ? {
          contentType: object.contentType,
          size: object.content.length,
          lastModified: LAST_MODIFIED,
          metadata: object.metadata,
        }
      : null;
  });
  const deleteObject = vi.spyOn(storage, "deleteObject").mockImplementation(async (key) => {
    bucket.delete(key);
  });
  const createSignedReadUrl = vi
    .spyOn(storage, "createSignedReadUrl")
    .mockImplementation(async (key) => ({
      url: `https://storage.example.org/etape-dev/${key}?X-Amz-Signature=abc`,
      expiresAt: new Date("2026-11-30T10:05:00Z"),
    }));

  return {
    bucket,
    putObject,
    deleteObject,
    createSignedReadUrl,
    service: new PieceJustificativeService(storage),
  };
}

function fichier(filename: string, content: Buffer = PDF): Fichier {
  return { filename, content };
}

async function expectRefusal(promise: Promise<unknown>, motif: RejectionReason, status: number) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(HttpException);
  expect((error as HttpException).getStatus()).toBe(status);
  expect((error as HttpException).getResponse()).toMatchObject({
    code: FICHIER_REFUSE_CODE,
    motif,
  });
}

describe("PieceJustificativeService", () => {
  describe("createPieceJustificative", () => {
    it("écrit le fichier sous une clé tirée du compte, et en rend les métadonnées", async () => {
      const { service, putObject } = setup();

      const piece = await service.createPieceJustificative(ANNE, fichier("Relevé d'activité.pdf"));

      expect(piece).toMatchObject({
        filename: "Relevé d'activité.pdf",
        mimeType: "application/pdf",
        size: PDF.length,
        sha256: createHash("sha256").update(PDF).digest("hex"),
      });
      expect(piece.id).toMatch(UUID);
      expect(piece.dateDepot).toBeInstanceOf(Date);
      expect(putObject).toHaveBeenCalledWith({
        key: `pieces-justificatives/${ANNE}/${piece.id}`,
        content: PDF,
        contentType: "application/pdf",
        metadata: {
          filename: "Relevé d'activité.pdf",
          sha256: piece.sha256,
        },
      });
    });

    it("tire un identifiant différent à chaque dépôt", async () => {
      const { service } = setup();

      const first = await service.createPieceJustificative(ANNE, fichier("a.pdf"));
      const second = await service.createPieceJustificative(ANNE, fichier("a.pdf"));

      expect(first.id).not.toBe(second.id);
    });

    it("garde le nom seul, en NFC, sans le chemin qu'envoient certains navigateurs", async () => {
      const { service } = setup();

      const piece = await service.createPieceJustificative(
        ANNE,
        fichier("C:\\Users\\anne\\Releve\u0301.PDF"),
      );

      expect(piece.filename).toBe("Relevé.PDF");
    });

    it("sert le type du format reconnu, pas celui du navigateur", async () => {
      const { service } = setup();
      const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

      const piece = await service.createPieceJustificative(ANNE, fichier("photo.png", png));

      expect(piece.mimeType).toBe("image/png");
    });

    it.each(["programme.exe", "programme", ".pdf", "archive.pdf.zip"])(
      "refuse le format de « %s »",
      async (filename) => {
        const { service, putObject } = setup();

        await expectRefusal(
          service.createPieceJustificative(ANNE, fichier(filename)),
          REJECTION_REASON.FORMAT,
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
        expect(putObject).not.toHaveBeenCalled();
      },
    );

    it("refuse un fichier dont le contenu ne correspond pas à l'extension", async () => {
      const { service, putObject } = setup();
      const executable = Buffer.from([0x4d, 0x5a, 0x90, 0x00]);

      await expectRefusal(
        service.createPieceJustificative(ANNE, fichier("facture.pdf", executable)),
        REJECTION_REASON.FORMAT,
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
      expect(putObject).not.toHaveBeenCalled();
    });

    it("refuse un fichier vide", async () => {
      const { service } = setup();

      await expectRefusal(
        service.createPieceJustificative(ANNE, fichier("vide.pdf", Buffer.alloc(0))),
        REJECTION_REASON.EMPTY,
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    });

    it("accepte la taille maximale et refuse un octet de plus", async () => {
      const { service } = setup();
      const atLimit = Buffer.concat([PDF, Buffer.alloc(TAILLE_MAX_PIECE_OCTETS - PDF.length)]);

      await expect(
        service.createPieceJustificative(ANNE, fichier("lourd.pdf", atLimit)),
      ).resolves.toMatchObject({ size: TAILLE_MAX_PIECE_OCTETS });
      await expectRefusal(
        service.createPieceJustificative(
          ANNE,
          fichier("trop-lourd.pdf", Buffer.concat([atLimit, Buffer.alloc(1)])),
        ),
        REJECTION_REASON.SIZE,
        HttpStatus.PAYLOAD_TOO_LARGE,
      );
    });

    it("contrôle le format avant le vide, comme le front", async () => {
      const { service } = setup();

      await expectRefusal(
        service.createPieceJustificative(ANNE, fichier("vide.exe", Buffer.alloc(0))),
        REJECTION_REASON.FORMAT,
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    });
  });

  describe("createPieceDownloadUrl", () => {
    it("signe un lien vers la pièce, avec son nom et son type d'origine", async () => {
      const { service, createSignedReadUrl } = setup();
      const piece = await service.createPieceJustificative(ANNE, fichier("Relevé.pdf"));

      const link = await service.createPieceDownloadUrl(
        ANNE,
        piece.id,
        CONTENT_DISPOSITION.ATTACHMENT,
      );

      expect(link).toEqual({
        url: `https://storage.example.org/etape-dev/pieces-justificatives/${ANNE}/${piece.id}?X-Amz-Signature=abc`,
        expiresAt: new Date("2026-11-30T10:05:00Z"),
      });
      expect(createSignedReadUrl).toHaveBeenCalledWith(
        `pieces-justificatives/${ANNE}/${piece.id}`,
        {
          filename: "Relevé.pdf",
          contentType: "application/pdf",
          disposition: CONTENT_DISPOSITION.ATTACHMENT,
        },
      );
    });

    it("répond 404 pour la pièce d'un autre compte, sans rien signer", async () => {
      const { service, createSignedReadUrl } = setup();
      const piece = await service.createPieceJustificative(ANNE, fichier("a.pdf"));

      await expect(
        service.createPieceDownloadUrl(BRUNO, piece.id, CONTENT_DISPOSITION.INLINE),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(createSignedReadUrl).not.toHaveBeenCalled();
    });
  });

  describe("deletePieceJustificative", () => {
    it("supprime la pièce, qui n'est plus lisible ensuite", async () => {
      const { service, bucket } = setup();
      const piece = await service.createPieceJustificative(ANNE, fichier("a.pdf"));

      await service.deletePieceJustificative(ANNE, piece.id);

      expect(bucket.size).toBe(0);
      await expect(
        service.createPieceDownloadUrl(ANNE, piece.id, CONTENT_DISPOSITION.INLINE),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it("répond 404 pour la pièce d'un autre compte, sans rien supprimer", async () => {
      const { service, bucket, deleteObject } = setup();
      const piece = await service.createPieceJustificative(ANNE, fichier("a.pdf"));

      await expect(service.deletePieceJustificative(BRUNO, piece.id)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(deleteObject).not.toHaveBeenCalled();
      expect(bucket.size).toBe(1);
    });
  });
});
