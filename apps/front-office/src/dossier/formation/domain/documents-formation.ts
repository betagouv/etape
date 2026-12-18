import {
  DOCUMENT_OBLIGATOIRE_BY_FIELD,
  type DocumentObligatoire,
} from "../../documents/domain/document-obligatoire";
import { DOCUMENTS_FIELD } from "../../documents/schema";
import { VOLET_ID } from "../../domain/volet-id";

/**
 * Les documents de « Mes documents » que ce volet propose aussi de déposer : le même champ, donc
 * les mêmes pièces dans les deux volets. L'aide est celle de la maquette « Ma formation » (écran 01),
 * et la confirmation de suppression nomme « Mes documents ».
 */
export const DOCUMENTS_FORMATION = {
  CALENDRIER: {
    ...DOCUMENT_OBLIGATOIRE_BY_FIELD[DOCUMENTS_FIELD.CALENDRIER_FORMATION],
    sharedVoletId: VOLET_ID.DOCUMENTS,
    description:
      "Le document de l’organisme qui indique les dates et le rythme de la formation. Obligatoire pour signer : vous pouvez le déposer ici ou plus tard dans «\u00a0Mes documents\u00a0».",
  },
  PROGRAMME: {
    ...DOCUMENT_OBLIGATOIRE_BY_FIELD[DOCUMENTS_FIELD.PROGRAMME_FORMATION],
    sharedVoletId: VOLET_ID.DOCUMENTS,
    description:
      "Le programme détaillé remis par l’organisme. Obligatoire pour signer : vous pouvez le déposer ici ou plus tard dans «\u00a0Mes documents\u00a0».",
  },
  DEVIS: {
    ...DOCUMENT_OBLIGATOIRE_BY_FIELD[DOCUMENTS_FIELD.DEVIS_FORMATION],
    sharedVoletId: VOLET_ID.DOCUMENTS,
    description:
      "Le document de l’organisme qui indique les frais pédagogiques et, s’il y en a, les frais d’inscription. Obligatoire pour signer : vous pouvez le déposer ici ou plus tard dans «\u00a0Mes documents\u00a0».",
  },
} as const satisfies Record<string, DocumentObligatoire>;
