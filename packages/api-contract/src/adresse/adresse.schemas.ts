import { z } from "zod";

const CODE_POSTAL_PATTERN = /^\d{5}$/;

const codePostalSchema = z.string().regex(CODE_POSTAL_PATTERN);

/** Adresse à la forme commune (glossaire, « Adresse »), calquée sur la Base adresse nationale. */
export const AdresseSchema = z.object({
  /** L'adresse en une ligne, assemblée à partir des autres champs : c'est elle qu'on affiche. */
  libelle: z.string(),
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
 * Adresse d'un établissement ou d'un organisme de formation : sa source n'en donne parfois qu'une
 * partie (la commune seule en diffusion partielle, pas de code commune dans la liste publique).
 */
export const AdresseEtablissementSchema = AdresseSchema.extend({
  voie: z.string().nullable(),
  codePostal: codePostalSchema.nullable(),
  codeCommune: z.string().nullable(),
});

export type AdresseEtablissement = z.infer<typeof AdresseEtablissementSchema>;
