import {
  DOCUMENT_OBLIGATOIRE_BY_FIELD,
  type DocumentObligatoire,
} from "../../documents/domain/document-obligatoire";
import { DOCUMENTS_FIELD } from "../../documents/schema";
import { VOLET_ID } from "../../domain/volet-id";

import { quote } from "@/lib/quote";

/** La fin de l'aide de chaque document, dans ce volet. */
const DEPOT_DESCRIPTION = `Obligatoire pour signer : vous pouvez le déposer ici ou plus tard dans ${quote("Mes documents")}.`;

/**
 * Les documents de « Mes documents » que ce volet propose aussi de déposer : le même champ, donc
 * les mêmes pièces dans les deux volets. L'aide est celle de la maquette « Ma formation » (écran 01),
 * et la confirmation de suppression nomme « Mes documents ».
 */
export const DOCUMENTS_FORMATION = {
  CALENDRIER: {
    ...DOCUMENT_OBLIGATOIRE_BY_FIELD[DOCUMENTS_FIELD.CALENDRIER_FORMATION],
    sharedVoletId: VOLET_ID.DOCUMENTS,
    description: `Le document de l’organisme qui indique les dates et le rythme de la formation. ${DEPOT_DESCRIPTION}`,
  },
  PROGRAMME: {
    ...DOCUMENT_OBLIGATOIRE_BY_FIELD[DOCUMENTS_FIELD.PROGRAMME_FORMATION],
    sharedVoletId: VOLET_ID.DOCUMENTS,
    description: `Le programme détaillé remis par l’organisme. ${DEPOT_DESCRIPTION}`,
  },
  DEVIS: {
    ...DOCUMENT_OBLIGATOIRE_BY_FIELD[DOCUMENTS_FIELD.DEVIS_FORMATION],
    sharedVoletId: VOLET_ID.DOCUMENTS,
    description: `${DOCUMENT_OBLIGATOIRE_BY_FIELD[DOCUMENTS_FIELD.DEVIS_FORMATION].description} ${DEPOT_DESCRIPTION}`,
  },
} as const satisfies Record<string, DocumentObligatoire>;
