import { SaxesParser } from "saxes";
import { z } from "zod";

import {
  REPERTOIRE_CERTIFICATION,
  STATUT_CERTIFICATION,
  type ImportedCertificateur,
  type ImportedCertification,
  type RepertoireCertification,
  type StatutCertification,
} from "./certification.types.js";

// Le jeu de données garde chaque export quotidien, en plusieurs formats : 8 800 ressources, dont
// seuls servent les derniers zips XML du RNCP et du RS. Le CSV, plus léger, n'a que les
// certificateurs dotés d'un SIRET.
const EXPORT_TITLE_PREFIX: Record<RepertoireCertification, string> = {
  [REPERTOIRE_CERTIFICATION.RNCP]: "export-fiches-rncp-v4-1-",
  [REPERTOIRE_CERTIFICATION.RS]: "export-fiches-rs-v4-1-",
};
const EXPORT_TITLE_SUFFIX_PATTERN = /^\d{4}-\d{2}-\d{2}\.zip$/;
const EXPORT_PAGE_SIZE = "10";

// France compétences ne publie pas chaque jour : jusqu'à 3,4 jours d'écart relevés. Au-delà de 7,
// c'est la première page de data.gouv qui ne contient plus le dernier export.
const MAX_EXPORT_AGE_DAYS = 7;
const DAY_MS = 86_400_000;

const PATH_SEPARATOR = "/";
const FICHE_PATH = "FICHES/FICHE";
const CERTIFICATEUR_PATH = `${FICHE_PATH}/CERTIFICATEURS/CERTIFICATEUR`;

/** Balises lues dans une fiche, par leur chemin sous `FICHE` : une fiche en compte une cinquantaine. */
const FICHE_FIELD = {
  NUMERO_FICHE: "NUMERO_FICHE",
  INTITULE: "INTITULE",
  ABREGE: "ABREGE/CODE",
  NIVEAU: "NOMENCLATURE_EUROPE/NIVEAU",
  ACTIF: "ACTIF",
} as const;
const FICHE_FIELDS = new Set<string>(Object.values(FICHE_FIELD));

const CERTIFICATEUR_FIELD = {
  SIRET: "SIRET_CERTIFICATEUR",
  NOM: "NOM_CERTIFICATEUR",
  ETAT: "ETAT_CERTIFICATEUR",
} as const;
const CERTIFICATEUR_FIELDS = new Set<string>(Object.values(CERTIFICATEUR_FIELD));

const ACTIF = { OUI: "Oui", NON: "Non" } as const;
type Actif = (typeof ACTIF)[keyof typeof ACTIF];

const STATUT_BY_ACTIF: Record<Actif, StatutCertification> = {
  [ACTIF.OUI]: STATUT_CERTIFICATION.ACTIVE,
  [ACTIF.NON]: STATUT_CERTIFICATION.INACTIVE,
};

const ETAT_CERTIFICATEUR = { ACTIF: "Actif", INACTIF: "Inactif" } as const;

const NUMERO_FICHE_PATTERN = /^(RNCP|RS)\d+$/;
const NIVEAU_PATTERN = /^NIV([2-8])$/;
const SIRET_PATTERN = /^\d{14}$/;

// Abrégé de repli de France compétences : « Autre Boulanger » n'apprendrait rien au bénéficiaire.
const ABREGE_AUTRE = "Autre";

/** Réponse de `GET /api/2/datasets/{id}/resources/` de data.gouv, restreinte à ce qui sert. */
export const exportResourcesResponseSchema = z.object({
  data: z.array(
    z.object({
      title: z.string(),
      url: z.url(),
      last_modified: z.iso.datetime({ offset: true }),
    }),
  ),
});

export type ExportResourcesResponse = z.infer<typeof exportResourcesResponseSchema>;

const ficheSchema = z.object({
  [FICHE_FIELD.NUMERO_FICHE]: z.string().regex(NUMERO_FICHE_PATTERN),
  [FICHE_FIELD.INTITULE]: z.string(),
  [FICHE_FIELD.ABREGE]: z.string().optional(),
  [FICHE_FIELD.NIVEAU]: z.string().optional(),
  [FICHE_FIELD.ACTIF]: z.enum(ACTIF),
  certificateurs: z.array(
    z.object({
      [CERTIFICATEUR_FIELD.SIRET]: z.string().regex(SIRET_PATTERN).optional(),
      [CERTIFICATEUR_FIELD.NOM]: z.string(),
      [CERTIFICATEUR_FIELD.ETAT]: z.enum(ETAT_CERTIFICATEUR),
    }),
  ),
});

/** Une fiche en cours de lecture : le texte de ses balises, avant toute vérification. */
interface XmlFiche {
  fields: Record<string, string>;
  certificateurs: Record<string, string>[];
}

/** Le slash final évite la redirection 308 de data.gouv. */
export function buildExportResourcesUrl(baseUrl: string, repertoire: RepertoireCertification): URL {
  const url = new URL(`${baseUrl}/`);
  url.searchParams.set("q", EXPORT_TITLE_PREFIX[repertoire]);
  url.searchParams.set("page_size", EXPORT_PAGE_SIZE);
  return url;
}

/**
 * Le zip XML le plus récent du répertoire ; une erreur si aucun ne figure dans la réponse, ou si le
 * plus récent a plus de 7 jours à la date `now`.
 */
export function findLatestExport(
  response: ExportResourcesResponse,
  repertoire: RepertoireCertification,
  now: Date,
): { fileName: string; url: URL } {
  const prefix = EXPORT_TITLE_PREFIX[repertoire];
  const [latest] = response.data
    .filter(
      ({ title }) =>
        title.startsWith(prefix) && EXPORT_TITLE_SUFFIX_PATTERN.test(title.slice(prefix.length)),
    )
    .sort((a, b) => Date.parse(b.last_modified) - Date.parse(a.last_modified));
  if (!latest) throw new Error(`Aucun export XML du ${repertoire} sur data.gouv`);
  if (now.getTime() - Date.parse(latest.last_modified) > MAX_EXPORT_AGE_DAYS * DAY_MS) {
    throw new Error(
      `Le dernier export XML du ${repertoire} sur data.gouv a plus de ${MAX_EXPORT_AGE_DAYS} jours : ${latest.title}`,
    );
  }

  return { fileName: latest.title, url: new URL(latest.url) };
}

/**
 * Les fiches d'un export XML, lu en flux : celui du RNCP pèse 480 Mo. Une fiche, ou un
 * certificateur d'une même fiche, présent deux fois ne compte qu'une fois, dans sa dernière
 * version : un doublon ferait échouer l'écriture en masse.
 */
export async function parseCertifications(
  xml: AsyncIterable<Uint8Array>,
): Promise<ImportedCertification[]> {
  const certifications = new Map<string, ImportedCertification>();
  const path: string[] = [];
  let fiche: XmlFiche | null = null;
  let certificateur: Record<string, string> | null = null;
  let text = "";

  // Sans écouteur d'erreur, l'analyseur lève : un XML coupé ou mal formé arrête l'import.
  const parser = new SaxesParser();
  parser.on("opentag", ({ name }) => {
    path.push(name);
    text = "";

    const opened = path.join(PATH_SEPARATOR);
    if (opened === FICHE_PATH) fiche = { fields: {}, certificateurs: [] };
    else if (opened === CERTIFICATEUR_PATH) certificateur = {};
  });
  parser.on("text", (chunk) => {
    text += chunk;
  });
  parser.on("closetag", () => {
    const closed = path.join(PATH_SEPARATOR);
    const value = text.trim();
    path.pop();
    text = "";
    if (fiche === null) return;

    if (closed === FICHE_PATH) {
      const certification = toCertification(fiche);
      certifications.set(certification.numeroFiche, certification);
      fiche = null;
    } else if (closed === CERTIFICATEUR_PATH) {
      if (certificateur !== null) fiche.certificateurs.push(certificateur);
      certificateur = null;
    } else if (value !== "") {
      const certificateurField = closed.slice(CERTIFICATEUR_PATH.length + PATH_SEPARATOR.length);
      const ficheField = closed.slice(FICHE_PATH.length + PATH_SEPARATOR.length);
      if (certificateur !== null && CERTIFICATEUR_FIELDS.has(certificateurField)) {
        certificateur[certificateurField] = detach(value);
      } else if (FICHE_FIELDS.has(ficheField)) {
        fiche.fields[ficheField] = detach(value);
      }
    }
  });

  const decoder = new TextDecoder("utf-8", { fatal: true });
  for await (const chunk of xml) parser.write(decoder.decode(chunk, { stream: true }));
  parser.write(decoder.decode());
  parser.close();

  return [...certifications.values()];
}

function toCertification({ fields, certificateurs }: XmlFiche): ImportedCertification {
  const fiche = ficheSchema.parse({ ...fields, certificateurs });
  const numeroFiche = fiche[FICHE_FIELD.NUMERO_FICHE];

  const certificateursByKey = new Map<string, ImportedCertificateur>();
  for (const certificateur of fiche.certificateurs) {
    const siret = certificateur[CERTIFICATEUR_FIELD.SIRET] ?? null;
    const nom = collapseWhitespace(certificateur[CERTIFICATEUR_FIELD.NOM]);
    certificateursByKey.set(JSON.stringify([siret, nom]), {
      siret,
      nom,
      isInactif: certificateur[CERTIFICATEUR_FIELD.ETAT] === ETAT_CERTIFICATEUR.INACTIF,
    });
  }

  return {
    numeroFiche,
    repertoire: toRepertoire(numeroFiche),
    intitule: collapseWhitespace(fiche[FICHE_FIELD.INTITULE]),
    abrege: toAbrege(fiche[FICHE_FIELD.ABREGE]),
    niveau: toNiveau(fiche[FICHE_FIELD.NIVEAU]),
    statut: STATUT_BY_ACTIF[fiche[FICHE_FIELD.ACTIF]],
    certificateurs: [...certificateursByKey.values()],
  };
}

// Un texte rendu par l'analyseur garde en mémoire tout le morceau de XML dont il est extrait :
// sans cette copie, quelques milliers d'intitulés retiennent les 480 Mo du fichier.
function detach(text: string): string {
  return Buffer.from(text).toString();
}

// 1 400 noms de certificateur contiennent un retour à la ligne ou des espaces doubles.
function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function toRepertoire(numeroFiche: string): RepertoireCertification {
  return numeroFiche.startsWith(REPERTOIRE_CERTIFICATION.RNCP)
    ? REPERTOIRE_CERTIFICATION.RNCP
    : REPERTOIRE_CERTIFICATION.RS;
}

function toAbrege(abrege: string | undefined): string | null {
  return abrege === undefined || abrege === ABREGE_AUTRE ? null : abrege;
}

/** « NIV4 » donne 4 ; une fiche RS, ou d'avant la nomenclature actuelle, n'a pas de niveau. */
function toNiveau(niveau: string | undefined): number | null {
  const [, digit] = NIVEAU_PATTERN.exec(niveau ?? "") ?? [];
  return digit === undefined ? null : Number(digit);
}
