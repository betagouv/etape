import {
  AdresseEtablissementSchema,
  buildLibelleAdresse,
  type AdresseEtablissement,
} from "@etape/api-contract";
import { z } from "zod";

import { joinParts } from "../common/join-parts.js";

// Ce que Sirene écrit à la place d'une donnée qu'il ne diffuse pas.
const NOT_DIFFUSED = "[ND]";
// Ce que Sirene écrit parfois à la place de `null` (147 056 indices de répétition le 2026-12-15).
const EMPTY = "";

const sireneTextSchema = z
  .string()
  .nullable()
  .transform((value) => (value === NOT_DIFFUSED || value === EMPTY ? null : value));

/** Ce que l'API lit de `adresseEtablissement` dans une réponse de Sirene. */
export const sireneAdresseSchema = z.object({
  complementAdresseEtablissement: sireneTextSchema,
  numeroVoieEtablissement: sireneTextSchema,
  indiceRepetitionEtablissement: sireneTextSchema,
  dernierNumeroVoieEtablissement: sireneTextSchema,
  typeVoieEtablissement: sireneTextSchema,
  libelleVoieEtablissement: sireneTextSchema,
  codePostalEtablissement: sireneTextSchema,
  libelleCommuneEtablissement: sireneTextSchema,
  libelleCommuneEtrangerEtablissement: sireneTextSchema,
  codeCommuneEtablissement: sireneTextSchema,
  codePaysEtrangerEtablissement: sireneTextSchema,
  libellePaysEtrangerEtablissement: sireneTextSchema,
});

export type SireneAdresse = z.infer<typeof sireneAdresseSchema>;

/** Les champs à demander à Sirene pour lire une adresse. */
export const SIRENE_ADRESSE_FIELD_NAMES: readonly string[] = Object.keys(sireneAdresseSchema.shape);

// Documentation de Sirene : « B pour Bis, T pour TER, lettres ou chiffres pour identifier
// différents bâtiments à une même adresse ». Les autres indices sont recopiés.
const INDICES_REPETITION: Partial<Record<string, string>> = { B: "Bis", T: "Ter" };

const PLAGE_SEPARATOR = "-";

/**
 * L'adresse d'un établissement à la forme commune, sans arrondissement : Sirene ne le donne pas.
 * `null` quand Sirene ne donne ni commune ni pays, ou une adresse que le contrat ne sait pas porter.
 */
export function toAdresse(sirene: SireneAdresse): AdresseEtablissement | null {
  const codePays = sirene.codePaysEtrangerEtablissement;
  const parts = {
    numeroVoie: formatNumeroVoie(sirene),
    voie: joinParts([sirene.typeVoieEtablissement, sirene.libelleVoieEtablissement]),
    complement: sirene.complementAdresseEtablissement,
    codePostal: sirene.codePostalEtablissement,
    arrondissement: null,
  };
  const adresse =
    codePays === null
      ? {
          ...parts,
          commune: sirene.libelleCommuneEtablissement,
          codeCommune: sirene.codeCommuneEtablissement,
          isEtranger: false,
          pays: null,
          codePays: null,
        }
      : {
          ...parts,
          commune: sirene.libelleCommuneEtrangerEtablissement,
          codeCommune: null,
          isEtranger: true,
          pays: sirene.libellePaysEtrangerEtablissement,
          codePays,
        };

  const result = AdresseEtablissementSchema.safeParse({
    ...adresse,
    libelle: buildLibelleAdresse(adresse),
  });
  return result.success ? result.data : null;
}

/** « 20Bis », « 41-43 » : l'indice collé au numéro comme dans la Base adresse nationale, la plage en plus. */
function formatNumeroVoie({
  numeroVoieEtablissement: numero,
  indiceRepetitionEtablissement: indice,
  dernierNumeroVoieEtablissement: dernierNumero,
}: SireneAdresse): string | null {
  if (numero === null) return null;

  const first = indice === null ? numero : `${numero}${INDICES_REPETITION[indice] ?? indice}`;
  return dernierNumero === null ? first : `${first}${PLAGE_SEPARATOR}${dernierNumero}`;
}
