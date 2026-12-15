import { z } from "zod";

import { AdresseEtablissementSchema } from "../adresse/adresse.schemas.js";

export const ETABLISSEMENT_SEARCH_MIN_LENGTH = 3;
/** Au-delà, chaque mot ajouterait une clause à la requête envoyée à Sirene. */
export const ETABLISSEMENT_SEARCH_MAX_LENGTH = 100;

/** Un SIRET de 14 chiffres, ou des débuts de mots du nom et de la commune. */
export const SearchEtablissementsQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .min(ETABLISSEMENT_SEARCH_MIN_LENGTH)
    .max(ETABLISSEMENT_SEARCH_MAX_LENGTH),
});

export type SearchEtablissementsQuery = z.infer<typeof SearchEtablissementsQuerySchema>;

/** Établissement tel que le répertoire Sirene de l'Insee le décrit. */
export const EtablissementSchema = z.object({
  siret: z.string(),
  denomination: z.string(),
  enseigne: z.string().nullable(),
  /** `null` quand Sirene ne donne ni commune ni pays. */
  adresse: AdresseEtablissementSchema.nullable(),
  /** `null` sans code d'activité ou hors NAF rév. 2 (ancienne nomenclature). */
  secteurActivite: z.string().nullable(),
});

export type Etablissement = z.infer<typeof EtablissementSchema>;

/** `etablissementCount` compte tous les résultats de Sirene, au-delà de ceux renvoyés. */
export const SearchEtablissementsResponseSchema = z.object({
  etablissementCount: z.number().int().nonnegative(),
  etablissements: z.array(EtablissementSchema),
});

export type SearchEtablissementsResponse = z.infer<typeof SearchEtablissementsResponseSchema>;

/** Statut de l'établissement dans Sirene : en diffusion partielle, seule sa commune est diffusée. */
export const STATUT_DIFFUSION = {
  DIFFUSIBLE: "DIFFUSIBLE",
  PARTIELLE: "PARTIELLE",
} as const;

export type StatutDiffusion = (typeof STATUT_DIFFUSION)[keyof typeof STATUT_DIFFUSION];
