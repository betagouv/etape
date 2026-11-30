import { Injectable, type PipeTransform } from "@nestjs/common";
import { PIECE_JUSTIFICATIVE_FORM_FIELD } from "@etape/api-contract";

import { createInvalidInputException } from "../common/validation.pipe.js";
import type { Fichier } from "./piece-justificative.types.js";

/** Comme sur un disque ; une fois encodé, le nom tient dans les métadonnées S3. */
const FILENAME_MAX_BYTES = 255;

/** Exige le fichier reçu par multer et le réduit à son nom et son contenu. */
@Injectable()
export class ParseFichierPipe implements PipeTransform<Express.Multer.File | undefined, Fichier> {
  transform(file: Express.Multer.File | undefined): Fichier {
    if (!file) {
      throw createInvalidInputException([
        { champ: PIECE_JUSTIFICATIVE_FORM_FIELD, message: "Fichier manquant." },
      ]);
    }
    if (Buffer.byteLength(file.originalname) > FILENAME_MAX_BYTES) {
      throw createInvalidInputException([
        {
          champ: PIECE_JUSTIFICATIVE_FORM_FIELD,
          message: `Nom de fichier trop long : ${FILENAME_MAX_BYTES} octets au plus.`,
        },
      ]);
    }

    return { filename: file.originalname, content: file.buffer };
  }
}
