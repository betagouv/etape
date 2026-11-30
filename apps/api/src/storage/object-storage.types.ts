import type { ContentDisposition } from "@etape/api-contract";

/**
 * Un objet à écrire dans le bucket. Les clés de métadonnées sont en minuscules,
 * comme S3 les rend ; leurs valeurs sont en clair, le client les encode.
 */
export interface ObjectToStore {
  key: string;
  content: Buffer;
  contentType: string;
  metadata: Record<string, string>;
}

/** Ce que le bucket dit d'un objet, sans en rapatrier le contenu. */
export interface ObjectMetadata {
  contentType: string;
  size: number;
  lastModified: Date;
  metadata: Record<string, string>;
}

/** Comment le navigateur présentera le fichier ouvert par un lien signé. */
export interface SignedReadUrlOptions {
  filename: string;
  contentType: string;
  disposition: ContentDisposition;
}

export interface SignedReadUrl {
  url: string;
  expiresAt: Date;
}
