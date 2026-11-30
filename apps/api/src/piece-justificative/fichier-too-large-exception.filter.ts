import {
  Catch,
  PayloadTooLargeException,
  type ArgumentsHost,
  type ExceptionFilter,
} from "@nestjs/common";
import { REJECTION_REASON } from "@etape/api-contract";
import type { Response } from "express";

import { createFichierRefuseException } from "./fichier-refuse.js";

/**
 * multer coupe la lecture d'un fichier trop lourd avant le contrôleur : sa 413
 * reçoit ici le même corps qu'un refus du service.
 */
@Catch(PayloadTooLargeException)
export class FichierTooLargeExceptionFilter implements ExceptionFilter {
  catch(_exception: PayloadTooLargeException, host: ArgumentsHost): void {
    const refusal = createFichierRefuseException(REJECTION_REASON.SIZE);

    host
      .switchToHttp()
      .getResponse<Response>()
      .status(refusal.getStatus())
      .json(refusal.getResponse());
  }
}
