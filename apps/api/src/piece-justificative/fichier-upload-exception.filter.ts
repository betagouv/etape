import {
  BadRequestException,
  Catch,
  HttpException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
  type ArgumentsHost,
  type ExceptionFilter,
} from "@nestjs/common";
import { PIECE_JUSTIFICATIVE_FORM_FIELD, REJECTION_REASON } from "@etape/api-contract";
import type { Response } from "express";

import { createInvalidInputException } from "../common/validation.pipe.js";
import { createFichierRefuseException } from "./fichier-refuse.js";

function hasCode(body: unknown): boolean {
  return typeof body === "object" && body !== null && "code" in body;
}

function toUploadException(exception: HttpException): HttpException {
  if (exception instanceof PayloadTooLargeException) {
    return createFichierRefuseException(REJECTION_REASON.SIZE);
  }
  if (hasCode(exception.getResponse())) return exception;

  return createInvalidInputException([
    {
      champ: PIECE_JUSTIFICATIVE_FORM_FIELD,
      message: `Un seul fichier est attendu, dans le champ « ${PIECE_JUSTIFICATIVE_FORM_FIELD} ».`,
    },
  ]);
}

/**
 * multer refuse la requête avant le contrôleur, avec ses propres corps d'erreur, en
 * anglais. Ici, un fichier trop lourd reçoit le corps d'un refus du service, et toute
 * autre requête mal formée (mauvais champ, plusieurs fichiers, autre type de contenu)
 * celui d'une entrée invalide. Les erreurs qui ont déjà un `code` passent telles quelles.
 */
@Catch(PayloadTooLargeException, BadRequestException, UnsupportedMediaTypeException)
export class FichierUploadExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost): void {
    const uploadException = toUploadException(exception);

    host
      .switchToHttp()
      .getResponse<Response>()
      .status(uploadException.getStatus())
      .json(uploadException.getResponse());
  }
}
