import { z } from "zod";

export const ORGANISME_FORMATION_SEARCH_MIN_LENGTH = 3;
/** Au-delà, chaque mot ajouterait une comparaison à la requête. */
export const ORGANISME_FORMATION_SEARCH_MAX_LENGTH = 100;

/** Statut de l'établissement dans Sirene : en diffusion partielle, seule sa commune est connue. */
export const STATUT_DIFFUSION = {
  DIFFUSIBLE: "DIFFUSIBLE",
  PARTIELLE: "PARTIELLE",
} as const;

/** Un SIRET, un numéro de déclaration d'activité, ou des mots de la dénomination, de la commune ou du code postal. */
export const SearchOrganismesFormationQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .min(ORGANISME_FORMATION_SEARCH_MIN_LENGTH)
    .max(ORGANISME_FORMATION_SEARCH_MAX_LENGTH),
});

export type SearchOrganismesFormationQuery = z.infer<typeof SearchOrganismesFormationQuerySchema>;

/** Organisme de la liste publique du ministère du Travail. */
export const OrganismeFormationSchema = z.object({
  numeroDeclarationActivite: z.string(),
  siret: z.string(),
  denomination: z.string(),
  /** Voie, code postal et commune ; la commune seule en diffusion partielle ; `null` quand ni la liste ni Sirene n'en donnent. */
  adresse: z.string().nullable(),
  /** `null` quand l'adresse vient de la liste, ou que Sirene ne connaît pas le SIRET. */
  statutDiffusion: z.enum(STATUT_DIFFUSION).nullable(),
  /** Certifié Qualiopi pour ses actions de formation. */
  isQualiopiActionFormation: z.boolean(),
});

export type OrganismeFormation = z.infer<typeof OrganismeFormationSchema>;

/** `organismeFormationCount` compte tous les organismes trouvés, au-delà de ceux renvoyés. */
export const SearchOrganismesFormationResponseSchema = z.object({
  organismeFormationCount: z.number().int().nonnegative(),
  organismesFormation: z.array(OrganismeFormationSchema),
});

export type SearchOrganismesFormationResponse = z.infer<
  typeof SearchOrganismesFormationResponseSchema
>;
