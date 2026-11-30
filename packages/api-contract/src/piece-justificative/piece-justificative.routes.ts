import { z } from "zod";

import type { RouteDefinition } from "../route-definition.js";
import {
  CreatePieceDownloadUrlQuerySchema,
  PieceDownloadUrlSchema,
  PieceJustificativeParamsSchema,
  PieceJustificativeSchema,
} from "./piece-justificative.schemas.js";

/** Le corps est un `multipart/form-data` (champ `PIECE_JUSTIFICATIVE_FORM_FIELD`) : il n'a pas de schéma zod. */
export const createPieceJustificative = {
  method: "POST",
  path: "/piece-justificative",
  response: PieceJustificativeSchema,
} as const satisfies RouteDefinition;

export const createPieceDownloadUrl = {
  method: "GET",
  path: "/piece-justificative/:pieceId/download-url",
  params: PieceJustificativeParamsSchema,
  query: CreatePieceDownloadUrlQuerySchema,
  response: PieceDownloadUrlSchema,
} as const satisfies RouteDefinition;

export const deletePieceJustificative = {
  method: "DELETE",
  path: "/piece-justificative/:pieceId",
  params: PieceJustificativeParamsSchema,
  response: z.void(),
} as const satisfies RouteDefinition;
