import { HttpException, HttpStatus } from "@nestjs/common";
import {
  FICHIER_REFUSE_CODE,
  REJECTION_REASON,
  TAILLE_MAX_PIECE_MO,
  type FichierRefuse,
  type RejectionReason,
} from "@etape/api-contract";

const REJECTION_STATUS: Record<RejectionReason, HttpStatus> = {
  [REJECTION_REASON.FORMAT]: HttpStatus.UNPROCESSABLE_ENTITY,
  [REJECTION_REASON.EMPTY]: HttpStatus.UNPROCESSABLE_ENTITY,
  [REJECTION_REASON.SIZE]: HttpStatus.PAYLOAD_TOO_LARGE,
};

const REJECTION_MESSAGE: Record<RejectionReason, string> = {
  [REJECTION_REASON.FORMAT]: "Ce format n’est pas accepté.",
  [REJECTION_REASON.EMPTY]: "Ce fichier est vide.",
  [REJECTION_REASON.SIZE]: `Ce fichier dépasse la taille maximale de ${TAILLE_MAX_PIECE_MO} Mo.`,
};

/** Le refus d'un fichier, avec un message générique : le front écrit le sien à partir du motif. */
export function createFichierRefuseException(motif: RejectionReason): HttpException {
  const body: FichierRefuse = {
    code: FICHIER_REFUSE_CODE,
    message: REJECTION_MESSAGE[motif],
    motif,
  };
  return new HttpException(body, REJECTION_STATUS[motif]);
}
