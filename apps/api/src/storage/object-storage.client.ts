import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  type OnModuleDestroy,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import type { Env } from "../config/env.js";
import { buildContentDisposition } from "./content-disposition.js";
import type {
  ObjectMetadata,
  ObjectToStore,
  SignedReadUrl,
  SignedReadUrlOptions,
} from "./object-storage.types.js";

const CONNECTION_TIMEOUT_MS = 5_000;
const REQUEST_TIMEOUT_MS = 30_000;
const MS_PER_SECOND = 1_000;
const DEFAULT_CONTENT_TYPE = "application/octet-stream";

interface Bucket {
  s3: S3Client;
  name: string;
}

function createBucket(config: ConfigService<Env, true>): Bucket | null {
  const endpoint = config.get("S3_ENDPOINT", { infer: true });
  const region = config.get("S3_REGION", { infer: true });
  const name = config.get("S3_BUCKET", { infer: true });
  const accessKeyId = config.get("S3_ACCESS_KEY_ID", { infer: true });
  const secretAccessKey = config.get("S3_SECRET_ACCESS_KEY", { infer: true });

  if (!endpoint || !region || !name || !accessKeyId || !secretAccessKey) return null;

  return {
    name,
    s3: new S3Client({
      endpoint,
      region,
      forcePathStyle: config.get("S3_FORCE_PATH_STYLE", { infer: true }),
      credentials: { accessKeyId, secretAccessKey },
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
      requestHandler: {
        connectionTimeout: CONNECTION_TIMEOUT_MS,
        requestTimeout: REQUEST_TIMEOUT_MS,
      },
    }),
  };
}

function encodeMetadata(metadata: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(metadata).map(([key, value]) => [key, encodeURIComponent(value)]),
  );
}

function decodeMetadataValue(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function decodeMetadata(metadata: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(metadata).map(([key, value]) => [key, decodeMetadataValue(value)]),
  );
}

function isNotFound(error: unknown): boolean {
  return (
    error instanceof S3ServiceException && error.$metadata.httpStatusCode === HttpStatus.NOT_FOUND
  );
}

/**
 * Stockage objet compatible S3 (Cegedim en production). Le reste de l'API n'y
 * passe que des clés et n'en reçoit que ses propres types : le SDK reste ici.
 *
 * Les valeurs des métadonnées sont encodées à l'écriture et décodées à la
 * lecture : S3 n'accepte que de l'ASCII.
 *
 * Les sommes de contrôle ne sont envoyées et vérifiées que lorsque S3 les exige :
 * le SDK les ajoute sinon partout, ce que tous les stockages compatibles
 * n'acceptent pas. Sans configuration `S3_*`, chaque appel lève une 503.
 */
@Injectable()
export class ObjectStorageClient implements OnModuleDestroy {
  private readonly bucket: Bucket | null;
  private readonly signedUrlTtlSeconds: number;

  constructor(config: ConfigService<Env, true>) {
    this.bucket = createBucket(config);
    this.signedUrlTtlSeconds = config.get("S3_SIGNED_URL_TTL_SECONDS", { infer: true });
  }

  async putObject({ key, content, contentType, metadata }: ObjectToStore): Promise<void> {
    const { s3, name } = this.requireBucket();

    await s3.send(
      new PutObjectCommand({
        Bucket: name,
        Key: key,
        Body: content,
        ContentType: contentType,
        Metadata: encodeMetadata(metadata),
      }),
    );
  }

  /** `null` quand aucun objet ne porte cette clé. */
  async findObjectMetadata(key: string): Promise<ObjectMetadata | null> {
    const { s3, name } = this.requireBucket();

    try {
      const head = await s3.send(new HeadObjectCommand({ Bucket: name, Key: key }));

      return {
        contentType: head.ContentType ?? DEFAULT_CONTENT_TYPE,
        size: head.ContentLength ?? 0,
        lastModified: head.LastModified ?? new Date(),
        metadata: decodeMetadata(head.Metadata ?? {}),
      };
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  }

  async deleteObject(key: string): Promise<void> {
    const { s3, name } = this.requireBucket();

    await s3.send(new DeleteObjectCommand({ Bucket: name, Key: key }));
  }

  /**
   * Un lien de lecture qui se passe de session, valable `S3_SIGNED_URL_TTL_SECONDS`.
   * Le type et le nom servis sont ceux qu'on impose ici, pas ceux de l'objet.
   */
  async createSignedReadUrl(
    key: string,
    { filename, contentType, disposition }: SignedReadUrlOptions,
  ): Promise<SignedReadUrl> {
    const { s3, name } = this.requireBucket();
    const expiresAt = new Date(Date.now() + this.signedUrlTtlSeconds * MS_PER_SECOND);

    const url = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: name,
        Key: key,
        ResponseContentType: contentType,
        ResponseContentDisposition: buildContentDisposition(disposition, filename),
      }),
      { expiresIn: this.signedUrlTtlSeconds },
    );

    return { url, expiresAt };
  }

  onModuleDestroy(): void {
    this.bucket?.s3.destroy();
  }

  private requireBucket(): Bucket {
    if (!this.bucket) {
      throw new ServiceUnavailableException(
        "Le dépôt de documents est momentanément indisponible.",
      );
    }

    return this.bucket;
  }
}
