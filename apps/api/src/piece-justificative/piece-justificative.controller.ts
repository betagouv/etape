import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { minutes, Throttle } from "@nestjs/throttler";
import {
  createPieceDownloadUrl,
  createPieceJustificative,
  deletePieceJustificative,
  PIECE_JUSTIFICATIVE_FORM_FIELD,
  TAILLE_MAX_PIECE_BYTES,
  type RouteParams,
  type RouteQuery,
  type RouteResponse,
} from "@etape/api-contract";

import { CurrentAccountId, SessionGuard } from "../auth/session/session.guard.js";
import { FichierTooLargeExceptionFilter } from "./fichier-too-large-exception.filter.js";
import { ParseFichierPipe } from "./parse-fichier.pipe.js";
import {
  toCreatePieceDownloadUrlResponse,
  toCreatePieceJustificativeResponse,
} from "./piece-justificative.mapper.js";
import { PieceJustificativeService } from "./piece-justificative.service.js";
import type { Fichier } from "./piece-justificative.types.js";

const UPLOADS_PER_MINUTE = 30;

/**
 * Les pièces justificatives de la personne connectée. Le fichier passe par l'API,
 * qui le contrôle avant de l'écrire ; la lecture passe par un lien signé.
 */
@Controller("piece-justificative")
@UseGuards(SessionGuard)
export class PieceJustificativeController {
  constructor(private readonly pieceJustificativeService: PieceJustificativeService) {}

  /** Lu en mémoire et coupé au-delà de la taille maximale ; les gardes passent avant la lecture. */
  @Post()
  @Throttle({ default: { limit: UPLOADS_PER_MINUTE, ttl: minutes(1) } })
  @UseFilters(FichierTooLargeExceptionFilter)
  @UseInterceptors(
    FileInterceptor(PIECE_JUSTIFICATIVE_FORM_FIELD, {
      limits: { fileSize: TAILLE_MAX_PIECE_BYTES, files: 1, fields: 0 },
      defParamCharset: "utf8",
    }),
  )
  async createPieceJustificative(
    @CurrentAccountId() accountId: string,
    @UploadedFile(ParseFichierPipe) fichier: Fichier,
  ): Promise<RouteResponse<typeof createPieceJustificative>> {
    return toCreatePieceJustificativeResponse(
      await this.pieceJustificativeService.createPieceJustificative(accountId, fichier),
    );
  }

  @Get(":pieceId/download-url")
  async createPieceDownloadUrl(
    @CurrentAccountId() accountId: string,
    @Param({ schema: createPieceDownloadUrl.params })
    params: RouteParams<typeof createPieceDownloadUrl>,
    @Query({ schema: createPieceDownloadUrl.query })
    query: RouteQuery<typeof createPieceDownloadUrl>,
  ): Promise<RouteResponse<typeof createPieceDownloadUrl>> {
    return toCreatePieceDownloadUrlResponse(
      await this.pieceJustificativeService.createPieceDownloadUrl(
        accountId,
        params.pieceId,
        query.disposition,
      ),
    );
  }

  @Delete(":pieceId")
  @HttpCode(HttpStatus.NO_CONTENT)
  deletePieceJustificative(
    @CurrentAccountId() accountId: string,
    @Param({ schema: deletePieceJustificative.params })
    params: RouteParams<typeof deletePieceJustificative>,
  ): Promise<RouteResponse<typeof deletePieceJustificative>> {
    return this.pieceJustificativeService.deletePieceJustificative(accountId, params.pieceId);
  }
}
