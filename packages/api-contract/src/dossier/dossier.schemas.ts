import { z } from "zod";

/** Les types de projet d'un dossier de démission-reconversion (`type_projet` du glossaire). */
export const TYPE_PROJET = {
  FORMATION: "FORMATION",
  CREATION_REPRISE_ENTREPRISE: "CREATION_REPRISE_ENTREPRISE",
} as const;

export type TypeProjet = (typeof TYPE_PROJET)[keyof typeof TYPE_PROJET];

/**
 * `StatutDossier` du glossaire, réduit aux statuts que l'API sait écrire : les suivants
 * (`SOUMIS`, `EN_INSTRUCTION`…) s'ajoutent avec le ticket qui les pose.
 */
export const STATUT_DOSSIER = {
  BROUILLON: "BROUILLON",
} as const;

export type StatutDossier = (typeof STATUT_DOSSIER)[keyof typeof STATUT_DOSSIER];

/** Longueur maximale d'une adresse e-mail (RFC 5321). */
const EMAIL_MAX_LENGTH = 254;

export const EmailConseillerSchema = z.string().trim().max(EMAIL_MAX_LENGTH).pipe(z.email());

export const CreateDossierBodySchema = z.object({
  typeProjet: z.enum(TYPE_PROJET),
  emailConseiller: EmailConseillerSchema.optional(),
});

export type CreateDossierBody = z.infer<typeof CreateDossierBodySchema>;

export const DossierParamsSchema = z.object({ id: z.uuid() });

export const DossierSchema = z.object({
  id: z.uuid(),
  typeProjet: z.enum(TYPE_PROJET),
  statut: z.enum(STATUT_DOSSIER),
});

export type Dossier = z.infer<typeof DossierSchema>;
