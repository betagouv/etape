import {
  BadRequestException,
  HttpStatus,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
  type ArgumentsHost,
  type HttpException,
} from "@nestjs/common";
import { GUARDS_METADATA } from "@nestjs/common/constants.js";
import { ConfigService } from "@nestjs/config";
import { Reflector } from "@nestjs/core";
import { CONTENT_DISPOSITION, FICHIER_REFUSE_CODE, REJECTION_REASON } from "@etape/api-contract";
import { describe, expect, it, vi } from "vitest";

import { SessionGuard } from "../auth/session/session.guard.js";
import type { Env } from "../config/env.js";
import { ObjectStorageClient } from "../storage/object-storage.client.js";
import { FichierUploadExceptionFilter } from "./fichier-upload-exception.filter.js";
import { ParseFichierPipe } from "./parse-fichier.pipe.js";
import { PieceJustificativeController } from "./piece-justificative.controller.js";
import { PieceJustificativeService } from "./piece-justificative.service.js";

const ACCOUNT_ID = "compte-anne";
const PIECE_ID = "4b6f1f0e-2f4a-4c2e-9d55-3f1f2b9c1a10";

function setup() {
  const service = new PieceJustificativeService(
    new ObjectStorageClient(new ConfigService<Env, true>({})),
  );
  vi.spyOn(service, "createPieceJustificative").mockResolvedValue({
    id: PIECE_ID,
    filename: "Relevé.pdf",
    mimeType: "application/pdf",
    size: 8,
    sha256: "0".repeat(64),
    dateDepot: new Date("2026-11-30T10:00:00Z"),
  });
  vi.spyOn(service, "createPieceDownloadUrl").mockResolvedValue({
    url: "https://storage.example.org/etape-dev/cle?X-Amz-Signature=abc",
    expiresAt: new Date("2026-11-30T10:05:00Z"),
  });

  return new PieceJustificativeController(service);
}

function uploaded(originalname: string): Express.Multer.File {
  return { originalname, buffer: Buffer.from("%PDF-1.7") } as Express.Multer.File;
}

describe("PieceJustificativeController", () => {
  it("exige une session sur toutes ses routes", () => {
    expect(new Reflector().get(GUARDS_METADATA, PieceJustificativeController)).toContain(
      SessionGuard,
    );
  });

  it("rend la pièce déposée au format du contrat", async () => {
    const controller = setup();

    await expect(
      controller.createPieceJustificative(ACCOUNT_ID, {
        filename: "Relevé.pdf",
        content: Buffer.from("%PDF-1.7"),
      }),
    ).resolves.toEqual({
      id: PIECE_ID,
      filename: "Relevé.pdf",
      mimeType: "application/pdf",
      size: 8,
      sha256: "0".repeat(64),
      dateDepot: "2026-11-30T10:00:00.000Z",
    });
  });

  it("rend le lien signé au format du contrat", async () => {
    const controller = setup();

    await expect(
      controller.createPieceDownloadUrl(
        ACCOUNT_ID,
        { pieceId: PIECE_ID },
        { disposition: CONTENT_DISPOSITION.INLINE },
      ),
    ).resolves.toEqual({
      url: "https://storage.example.org/etape-dev/cle?X-Amz-Signature=abc",
      expiresAt: "2026-11-30T10:05:00.000Z",
    });
  });
});

describe("ParseFichierPipe", () => {
  const pipe = new ParseFichierPipe();

  it("réduit le fichier reçu à son nom et son contenu", () => {
    expect(pipe.transform(uploaded("Relevé.pdf"))).toEqual({
      filename: "Relevé.pdf",
      content: Buffer.from("%PDF-1.7"),
    });
  });

  it("répond 400 sans fichier", () => {
    expect(() => pipe.transform(undefined)).toThrow(BadRequestException);
  });

  it("accepte un nom de 255 octets et refuse au-delà, accents comptés deux fois", () => {
    expect(() => pipe.transform(uploaded(`${"a".repeat(251)}.pdf`))).not.toThrow();
    expect(() => pipe.transform(uploaded(`${"é".repeat(126)}.pdf`))).toThrow(BadRequestException);
  });
});

describe("FichierUploadExceptionFilter", () => {
  function respond(exception: HttpException): { status: number; body: unknown } {
    const sent = { status: 0, body: undefined as unknown };
    const response = {
      status: (code: number) => {
        sent.status = code;
        return { json: (body: unknown) => (sent.body = body) };
      },
    };
    const host = {
      switchToHttp: () => ({ getResponse: () => response }),
    } as unknown as ArgumentsHost;

    new FichierUploadExceptionFilter().catch(exception, host);

    return sent;
  }

  it("donne à la 413 de multer le corps d'un refus pour la taille", () => {
    expect(respond(new PayloadTooLargeException("File too large"))).toEqual({
      status: HttpStatus.PAYLOAD_TOO_LARGE,
      body: {
        code: FICHIER_REFUSE_CODE,
        message: "Ce fichier dépasse la taille maximale de 10 Mo.",
        motif: REJECTION_REASON.SIZE,
      },
    });
  });

  it.each([
    new BadRequestException("Unexpected file field - file"),
    new BadRequestException("Too many files"),
    new BadRequestException("Too many fields"),
    new UnsupportedMediaTypeException("Unsupported content type"),
  ])("donne aux autres refus de multer le corps d'une entrée invalide : %s", (exception) => {
    expect(respond(exception)).toEqual({
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: "ENTREE_INVALIDE",
        erreurs: [
          { champ: "fichier", message: "Un seul fichier est attendu, dans le champ « fichier »." },
        ],
      },
    });
  });

  it("laisse passer une erreur qui a déjà son code", () => {
    let refusal: unknown;
    try {
      new ParseFichierPipe().transform(undefined);
    } catch (error) {
      refusal = error;
    }

    expect(respond(refusal as HttpException)).toEqual({
      status: HttpStatus.BAD_REQUEST,
      body: {
        code: "ENTREE_INVALIDE",
        erreurs: [{ champ: "fichier", message: "Fichier manquant." }],
      },
    });
  });
});
