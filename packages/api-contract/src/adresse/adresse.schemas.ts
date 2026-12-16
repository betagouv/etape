import { z } from "zod";

import { CODE_POSTAL_PATTERN } from "./code-postal.js";

const codePostalSchema = z.string().regex(CODE_POSTAL_PATTERN);

/** Adresse à la forme commune (glossaire, « Adresse »), calquée sur la Base adresse nationale. */
export const AdresseSchema = z.object({
  /** L'adresse en une ligne, assemblée à partir des autres champs : c'est elle qu'on affiche. */
  libelle: z.string().min(1),
  /** `null` pour un lieu-dit ou une voie sans numéro. */
  numeroVoie: z.string().nullable(),
  voie: z.string(),
  complement: z.string().nullable(),
  codePostal: codePostalSchema,
  commune: z.string(),
  /** Seulement à Paris, Lyon et Marseille. */
  arrondissement: z.string().nullable(),
  codeCommune: z.string(),
});

export type Adresse = z.infer<typeof AdresseSchema>;

/**
 * En France, la source n'en donne parfois qu'une partie : la commune seule en diffusion partielle,
 * pas de code commune dans la liste publique des organismes de formation.
 */
const AdresseEtablissementFranceSchema = AdresseSchema.extend({
  voie: z.string().nullable(),
  codePostal: codePostalSchema.nullable(),
  codeCommune: z.string().nullable(),
  isEtranger: z.literal(false),
  pays: z.null(),
  codePays: z.null(),
});

/** À l'étranger, ni arrondissement ni code commune, et un code postal sans format imposé. */
const AdresseEtablissementEtrangerSchema = AdresseSchema.extend({
  voie: z.string().nullable(),
  codePostal: z.string().nullable(),
  /** La commune étrangère, que Sirene ne donne pas toujours. */
  commune: z.string().nullable(),
  arrondissement: z.null(),
  codeCommune: z.null(),
  isEtranger: z.literal(true),
  /** `null` pour les quelques établissements dont Sirene ne donne que le code du pays. */
  pays: z.string().nullable(),
  codePays: z.string(),
});

/** Adresse d'un établissement ou d'un organisme de formation, en France ou à l'étranger. */
export const AdresseEtablissementSchema = z.discriminatedUnion("isEtranger", [
  AdresseEtablissementFranceSchema,
  AdresseEtablissementEtrangerSchema,
]);

export type AdresseEtablissement = z.infer<typeof AdresseEtablissementSchema>;
