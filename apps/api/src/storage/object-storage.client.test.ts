import {
  DeleteObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CONTENT_DISPOSITION } from "@etape/api-contract";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Env } from "../config/env.js";
import { ObjectStorageClient } from "./object-storage.client.js";

const S3_CONFIG = {
  S3_ENDPOINT: "https://storage.example.org",
  S3_REGION: "fr-paris",
  S3_BUCKET: "etape-dev",
  S3_ACCESS_KEY_ID: "identifiant",
  S3_SECRET_ACCESS_KEY: "secret",
  S3_FORCE_PATH_STYLE: true,
  S3_SIGNED_URL_TTL_SECONDS: 300,
};

const KEY = "pieces-justificatives/compte/piece";

function createClient(config: Record<string, unknown> = S3_CONFIG): ObjectStorageClient {
  return new ObjectStorageClient(new ConfigService<Env, true>(config));
}

function s3Error(httpStatusCode: number): S3ServiceException {
  return new S3ServiceException({
    name: "Erreur",
    $fault: "client",
    $metadata: { httpStatusCode },
  });
}

describe("ObjectStorageClient", () => {
  const send = vi.spyOn(S3Client.prototype, "send");

  afterEach(() => {
    send.mockReset();
  });

  it("écrit l'objet dans le bucket, avec son type et ses métadonnées", async () => {
    send.mockResolvedValueOnce({} as never);

    await createClient().putObject({
      key: KEY,
      content: Buffer.from("%PDF-1.7"),
      contentType: "application/pdf",
      metadata: { sha256: "abc", filename: "Relevé d'activité.pdf" },
    });

    const command = send.mock.calls[0]?.[0];
    expect(command).toBeInstanceOf(PutObjectCommand);
    expect(command?.input).toMatchObject({
      Bucket: "etape-dev",
      Key: KEY,
      ContentType: "application/pdf",
      Metadata: { sha256: "abc", filename: "Relev%C3%A9%20d'activit%C3%A9.pdf" },
    });
  });

  it("rend les métadonnées d'un objet, décodées, et telle quelle une valeur mal encodée", async () => {
    const lastModified = new Date("2026-11-30T10:00:00Z");
    send.mockResolvedValueOnce({
      ContentType: "image/png",
      ContentLength: 42,
      LastModified: lastModified,
      Metadata: { filename: "Relev%C3%A9.png", sha256: "%E0%A4%A" },
    } as never);

    await expect(createClient().findObjectMetadata(KEY)).resolves.toEqual({
      contentType: "image/png",
      size: 42,
      lastModified,
      metadata: { filename: "Relevé.png", sha256: "%E0%A4%A" },
    });
    expect(send.mock.calls[0]?.[0]).toBeInstanceOf(HeadObjectCommand);
  });

  it("rend null pour une clé absente", async () => {
    send.mockRejectedValueOnce(s3Error(404));

    await expect(createClient().findObjectMetadata(KEY)).resolves.toBeNull();
  });

  it("laisse remonter toute autre erreur du stockage", async () => {
    send.mockRejectedValueOnce(s3Error(403));

    await expect(createClient().findObjectMetadata(KEY)).rejects.toBeInstanceOf(S3ServiceException);
  });

  it("supprime l'objet", async () => {
    send.mockResolvedValueOnce({} as never);

    await createClient().deleteObject(KEY);

    expect(send.mock.calls[0]?.[0]).toBeInstanceOf(DeleteObjectCommand);
    expect(send.mock.calls[0]?.[0].input).toEqual({ Bucket: "etape-dev", Key: KEY });
  });

  it("signe un lien de lecture qui impose le type, le nom et la durée", async () => {
    const before = Date.now();

    const { url, expiresAt } = await createClient().createSignedReadUrl(KEY, {
      filename: "Relevé.pdf",
      contentType: "application/pdf",
      disposition: CONTENT_DISPOSITION.ATTACHMENT,
    });

    const signed = new URL(url);
    expect(signed.origin + signed.pathname).toBe(`https://storage.example.org/etape-dev/${KEY}`);
    expect(signed.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(signed.searchParams.get("response-content-type")).toBe("application/pdf");
    expect(signed.searchParams.get("response-content-disposition")).toBe(
      "attachment; filename=\"Releve.pdf\"; filename*=UTF-8''Relev%C3%A9.pdf",
    );
    expect(expiresAt.getTime()).toBeGreaterThanOrEqual(before + 300_000);
    expect(send).not.toHaveBeenCalled();
  });

  it("répond 503 tant que le stockage n'est pas configuré", async () => {
    const client = createClient({ S3_SIGNED_URL_TTL_SECONDS: 300 });

    await expect(client.findObjectMetadata(KEY)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
