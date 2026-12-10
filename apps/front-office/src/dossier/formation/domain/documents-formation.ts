import {
  DOCUMENT_OBLIGATOIRE_BY_FIELD,
  type DocumentObligatoire,
} from "../../documents/domain/document-obligatoire";
import { DOCUMENTS_FIELD } from "../../documents/schema";

/**
 * Les documents de « Mes documents » que ce volet propose aussi de déposer : le même champ, donc
 * les mêmes pièces dans les deux volets. Seule l'aide change, avec le texte de la maquette
 * « Ma formation » (écran 01).
 */
export const DOCUMENTS_FORMATION = {
  CALENDRIER: {
    ...DOCUMENT_OBLIGATOIRE_BY_FIELD[DOCUMENTS_FIELD.CALENDRIER_FORMATION],
    description:
      "Le document de l’organisme qui indique les dates et le rythme de la formation. Obligatoire pour signer : vous pouvez le déposer ici ou plus tard dans « Mes documents ».",
  },
  PROGRAMME: {
    ...DOCUMENT_OBLIGATOIRE_BY_FIELD[DOCUMENTS_FIELD.PROGRAMME_FORMATION],
    description:
      "Le programme détaillé remis par l’organisme. Obligatoire pour signer : vous pouvez le déposer ici ou plus tard dans « Mes documents ».",
  },
} as const satisfies Record<string, DocumentObligatoire>;
