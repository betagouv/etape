import {
  STATUT_DIFFUSION,
  type Etablissement,
  type SearchEtablissementsResponse,
  type StatutDiffusion,
} from "@etape/api-contract";
import { stripDiacritics } from "@etape/utils/text";
import { z } from "zod";

import { LIBELLES_NAF } from "../secteur-activite/libelles-naf.js";
import type { FoundAdressesEtablissement } from "./etablissement.types.js";

const SEARCH_RESULT_LIMIT = 20;

const SIRET_PATTERN = /^\d{14}$/;

const SIRENE_FIELDS = [
  "siret",
  "denominationUniteLegale",
  "nomUniteLegale",
  "prenomUsuelUniteLegale",
  "enseigne1Etablissement",
  "numeroVoieEtablissement",
  "typeVoieEtablissement",
  "libelleVoieEtablissement",
  "codePostalEtablissement",
  "libelleCommuneEtablissement",
  "activitePrincipaleEtablissement",
].join(",");

const sireneEtablissementSchema = z.object({
  siret: z.string(),
  uniteLegale: z.object({
    denominationUniteLegale: z.string().nullable(),
    nomUniteLegale: z.string().nullable(),
    prenomUsuelUniteLegale: z.string().nullable(),
  }),
  adresseEtablissement: z.object({
    numeroVoieEtablissement: z.string().nullable(),
    typeVoieEtablissement: z.string().nullable(),
    libelleVoieEtablissement: z.string().nullable(),
    codePostalEtablissement: z.string().nullable(),
    libelleCommuneEtablissement: z.string().nullable(),
  }),
  /** La période en cours d'abord. */
  periodesEtablissement: z.array(
    z.object({
      enseigne1Etablissement: z.string().nullable(),
      activitePrincipaleEtablissement: z.string().nullable(),
    }),
  ),
});

type SireneEtablissement = z.infer<typeof sireneEtablissementSchema>;

/** Plafond de Sirene : 1 000 critères reliés par `OR`, et 1 000 établissements par réponse. */
export const SIRENE_MAX_SIRETS_PER_REQUEST = 1_000;

const SIRENE_ADRESSE_FIELDS = [
  "siret",
  "statutDiffusionEtablissement",
  "numeroVoieEtablissement",
  "typeVoieEtablissement",
  "libelleVoieEtablissement",
  "codePostalEtablissement",
  "libelleCommuneEtablissement",
].join(",");

// Ce que Sirene écrit à la place d'une donnée qu'il ne diffuse pas.
const NOT_DIFFUSED = "[ND]";

const SIRENE_STATUT_DIFFUSION = { O: "O", P: "P" } as const;

type SireneStatutDiffusion = (typeof SIRENE_STATUT_DIFFUSION)[keyof typeof SIRENE_STATUT_DIFFUSION];

const STATUTS_DIFFUSION: Record<SireneStatutDiffusion, StatutDiffusion> = {
  [SIRENE_STATUT_DIFFUSION.O]: STATUT_DIFFUSION.DIFFUSIBLE,
  [SIRENE_STATUT_DIFFUSION.P]: STATUT_DIFFUSION.PARTIELLE,
};

const diffusedTextSchema = z
  .string()
  .nullable()
  .transform((value) => (value === NOT_DIFFUSED ? null : value));

const sireneAdresseEtablissementSchema = z.object({
  siret: z.string(),
  statutDiffusionEtablissement: z.enum(SIRENE_STATUT_DIFFUSION),
  adresseEtablissement: z.object({
    numeroVoieEtablissement: diffusedTextSchema,
    typeVoieEtablissement: diffusedTextSchema,
    libelleVoieEtablissement: diffusedTextSchema,
    codePostalEtablissement: diffusedTextSchema,
    libelleCommuneEtablissement: diffusedTextSchema,
  }),
});

/**
 * Réponse de `POST /siret` restreinte à `SIRENE_ADRESSE_FIELDS`. Seul le SIRET est exigé ici :
 * `toAdressesEtablissement` lit ensuite chaque établissement, pour qu'un seul illisible n'écarte
 * pas les 999 autres.
 */
export const sireneAdressesResponseSchema = z.object({
  etablissements: z.array(z.looseObject({ siret: z.string() })),
});

export type SireneAdressesResponse = z.infer<typeof sireneAdressesResponseSchema>;

type SireneVoie = Pick<
  SireneEtablissement["adresseEtablissement"],
  "numeroVoieEtablissement" | "typeVoieEtablissement" | "libelleVoieEtablissement"
>;

/** Réponse de `GET /siret` restreinte à `SIRENE_FIELDS`. */
export const sireneSearchResponseSchema = z.object({
  header: z.object({ total: z.number() }),
  etablissements: z.array(sireneEtablissementSchema),
});

export type SireneSearchResponse = z.infer<typeof sireneSearchResponseSchema>;

/**
 * Un SIRET (espaces, points et tirets tolérés), sinon chaque mot cherché en début de mot du nom ou
 * de la commune. `null` sans aucun mot : Sirene refuserait une requête vide.
 */
export function buildSireneSearchUrl(baseUrl: string, search: string): URL | null {
  const siret = search.replace(/[\s.-]/g, "");
  // Seuls lettres et chiffres passent : le reste ferait partie de la syntaxe de `q`.
  // Sirene ignore les accents ; les retirer évite qu'une saisie décomposée (NFD) soit coupée en deux mots.
  const words = stripDiacritics(search).match(/[\p{L}\p{N}]+/gu) ?? [];

  const criteria = SIRET_PATTERN.test(siret)
    ? `siret:${siret}`
    : words
        .map((word) => `(raisonSociale:${word}* OR libelleCommuneEtablissement:${word}*)`)
        .join(" AND ");

  if (criteria === "") return null;

  const query = `${criteria} AND statutDiffusionEtablissement:O`;

  const url = new URL(`${baseUrl}/siret`);
  url.searchParams.set("q", query);
  url.searchParams.set("nombre", String(SEARCH_RESULT_LIMIT));
  url.searchParams.set("champs", SIRENE_FIELDS);
  return url;
}

/**
 * Corps d'une recherche par SIRET, envoyée en POST : en GET, la requête est coupée vers 2 000
 * caractères, soit une centaine de SIRET.
 */
export function buildSireneAdressesRequestBody(sirets: string[]): URLSearchParams {
  if (sirets.length > SIRENE_MAX_SIRETS_PER_REQUEST) {
    throw new Error(`Sirene accepte ${SIRENE_MAX_SIRETS_PER_REQUEST} SIRET par appel au plus`);
  }
  // Tout autre caractère ferait partie de la syntaxe de `q`.
  if (!sirets.every((siret) => SIRET_PATTERN.test(siret))) {
    throw new Error("SIRET mal formé dans une recherche d'adresses");
  }

  return new URLSearchParams({
    q: sirets.map((siret) => `siret:${siret}`).join(" OR "),
    nombre: String(sirets.length),
    champs: SIRENE_ADRESSE_FIELDS,
  });
}

export function toAdressesEtablissement(
  sirene: SireneAdressesResponse,
): FoundAdressesEtablissement {
  const found: FoundAdressesEtablissement = { adresses: [], invalidSirets: [] };
  for (const etablissement of sirene.etablissements) {
    const result = sireneAdresseEtablissementSchema.safeParse(etablissement);
    if (!result.success) {
      found.invalidSirets.push(etablissement.siret);
      continue;
    }

    const { siret, statutDiffusionEtablissement, adresseEtablissement } = result.data;
    found.adresses.push({
      siret,
      adresse: formatVoie(adresseEtablissement),
      codePostal: adresseEtablissement.codePostalEtablissement,
      commune: adresseEtablissement.libelleCommuneEtablissement,
      statutDiffusion: STATUTS_DIFFUSION[statutDiffusionEtablissement],
    });
  }
  return found;
}

export function toSearchEtablissementsResponse(
  sirene: SireneSearchResponse,
): SearchEtablissementsResponse {
  return {
    etablissementCount: sirene.header.total,
    etablissements: sirene.etablissements.map(toEtablissement),
  };
}

function toEtablissement({
  siret,
  uniteLegale,
  adresseEtablissement: adresse,
  periodesEtablissement: [periode],
}: SireneEtablissement): Etablissement {
  const codeNaf = periode?.activitePrincipaleEtablissement ?? null;

  return {
    siret,
    // Une entreprise individuelle n'a pas de dénomination : son nom est celui de la personne.
    denomination:
      uniteLegale.denominationUniteLegale ??
      [uniteLegale.prenomUsuelUniteLegale, uniteLegale.nomUniteLegale].filter(Boolean).join(" "),
    enseigne: periode?.enseigne1Etablissement ?? null,
    adresse: [
      formatVoie(adresse),
      adresse.codePostalEtablissement,
      adresse.libelleCommuneEtablissement,
    ]
      .filter(Boolean)
      .join(" "),
    // Hors NAF rév. 2 (ancienne nomenclature) ou sans code : pas de libellé.
    secteurActivite: (codeNaf && LIBELLES_NAF[codeNaf]) ?? null,
  };
}

/** « 93 AVENUE DE PARIS » ; `null` sans aucune partie. */
function formatVoie(voie: SireneVoie): string | null {
  const parts = [
    voie.numeroVoieEtablissement,
    voie.typeVoieEtablissement,
    voie.libelleVoieEtablissement,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : null;
}
