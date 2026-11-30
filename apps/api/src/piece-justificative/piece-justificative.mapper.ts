import type {
  createPieceDownloadUrl,
  createPieceJustificative,
  RouteResponse,
} from "@etape/api-contract";

import type { SignedReadUrl } from "../storage/object-storage.types.js";
import type { PieceJustificative } from "./piece-justificative.types.js";

export function toCreatePieceJustificativeResponse(
  piece: PieceJustificative,
): RouteResponse<typeof createPieceJustificative> {
  return {
    id: piece.id,
    filename: piece.filename,
    mimeType: piece.mimeType,
    size: piece.size,
    sha256: piece.sha256,
    dateDepot: piece.dateDepot.toISOString(),
  };
}

export function toCreatePieceDownloadUrlResponse(
  signedUrl: SignedReadUrl,
): RouteResponse<typeof createPieceDownloadUrl> {
  return { url: signedUrl.url, expiresAt: signedUrl.expiresAt.toISOString() };
}
