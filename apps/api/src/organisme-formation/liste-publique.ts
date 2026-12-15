import type { Options } from "csv-parse";
import { z } from "zod";

import { collapseWhitespace } from "../common/collapse-whitespace.js";
import { buildAdresseEtablissement } from "../etablissement/adresse-etablissement.js";
import type { ImportedOrganismeFormation, ListePublique } from "./organisme-formation.types.js";

export const LISTE_PUBLIQUE_CSV_OPTIONS = {
  columns: true,
  delimiter: ";",
  bom: true,
  skip_empty_lines: true,
  // Une ligne que le parseur ne sait pas découper (colonne en trop, guillemet mal fermé) est
  // écartée seule : sans cela, elle arrêterait la lecture et l'import échouerait chaque jour.
  skip_records_with_error: true,
} satisfies Options;

// 671 numéros de la liste portent une lettre : « 9313P010213 ».
const NUMERO_DECLARATION_ACTIVITE_PATTERN = /^[\dA-Z]{11}$/;
const SIRET_PATTERN = /^\d{14}$/;

const PREVIOUS_NUMEROS_SEPARATOR = ",";

const CSV_TRUE = "true";
const CSV_FALSE = "false";
// Les quatre colonnes sont vides pour un organisme sans certification : 111 055 lignes sur 157 150.
const CSV_EMPTY = "";

const qualiopiSchema = z
  .enum([CSV_TRUE, CSV_FALSE, CSV_EMPTY])
  .transform((value) => value === CSV_TRUE);

const optionalTextSchema = z.string().transform((value) => {
  const text = collapseWhitespace(value);
  return text === CSV_EMPTY ? null : text;
});

const rowSchema = z.object({
  numeroDeclarationActivite: z.string().trim().regex(NUMERO_DECLARATION_ACTIVITE_PATTERN),
  numerosDeclarationActivitePrecedent: z.string(),
  // 2 664 dénominations de la liste ont une espace aux bords, 2 088 une espace double.
  denomination: z.string().transform(collapseWhitespace).pipe(z.string().min(1)),
  // 4 SIRET de la liste finissent par une espace.
  siretEtablissementDeclarant: z.string().trim().regex(SIRET_PATTERN),
  "adressePhysiqueOrganismeFormation.voie": optionalTextSchema,
  "adressePhysiqueOrganismeFormation.codePostal": optionalTextSchema,
  "adressePhysiqueOrganismeFormation.ville": optionalTextSchema,
  "adressePhysiqueOrganismeFormation.codeRegion": z.string().trim().min(1),
  "certifications.actionsDeFormation": qualiopiSchema,
  "certifications.bilansDeCompetences": qualiopiSchema,
  "certifications.VAE": qualiopiSchema,
  "certifications.actionsDeFormationParApprentissage": qualiopiSchema,
});

/**
 * Une ligne illisible est écartée et comptée, sans arrêter la lecture : elle ne doit pas priver
 * des 157 000 autres. Un numéro présent deux fois ne compte qu'une fois, dans sa dernière version :
 * un doublon ferait échouer l'écriture en masse.
 */
export async function readListePublique(rows: AsyncIterable<unknown>): Promise<ListePublique> {
  const organismesFormation = new Map<string, ImportedOrganismeFormation>();
  let invalidRowCount = 0;

  for await (const row of rows) {
    const organismeFormation = toImportedOrganismeFormation(row);
    if (organismeFormation) {
      organismesFormation.set(organismeFormation.numeroDeclarationActivite, organismeFormation);
    } else {
      invalidRowCount += 1;
    }
  }

  return { organismesFormation: [...organismesFormation.values()], invalidRowCount };
}

function toImportedOrganismeFormation(row: unknown): ImportedOrganismeFormation | null {
  const { success, data } = rowSchema.safeParse(row);
  if (!success) return null;

  return {
    numeroDeclarationActivite: data.numeroDeclarationActivite,
    previousNumerosDeclarationActivite: toPreviousNumeros(
      data.numerosDeclarationActivitePrecedent,
      data.numeroDeclarationActivite,
    ),
    denomination: data.denomination,
    siret: data.siretEtablissementDeclarant,
    // La liste écrit la voie d'un seul tenant, numéro compris, et ne donne pas le code commune. Une
    // adresse au code postal mal formé (« 1320 ») est écartée : Sirene sera interrogé à sa place.
    adresse: buildAdresseEtablissement({
      numeroVoie: null,
      voie: data["adressePhysiqueOrganismeFormation.voie"],
      complement: null,
      codePostal: data["adressePhysiqueOrganismeFormation.codePostal"],
      commune: data["adressePhysiqueOrganismeFormation.ville"],
      codeCommune: null,
      isEtranger: false,
      pays: null,
      codePays: null,
    }),
    codeRegion: data["adressePhysiqueOrganismeFormation.codeRegion"],
    isQualiopiActionFormation: data["certifications.actionsDeFormation"],
    isQualiopiBilanCompetences: data["certifications.bilansDeCompetences"],
    isQualiopiVae: data["certifications.VAE"],
    isQualiopiApprentissage: data["certifications.actionsDeFormationParApprentissage"],
  };
}

/**
 * La colonne cite toujours le numéro courant, et son ordre change d'un jour à l'autre : sans tri,
 * 9 665 lignes sembleraient modifiées chaque nuit.
 */
function toPreviousNumeros(numeros: string, currentNumero: string): string[] {
  const previousNumeros = numeros
    .split(PREVIOUS_NUMEROS_SEPARATOR)
    .map((numero) => numero.trim())
    .filter((numero) => numero !== CSV_EMPTY && numero !== currentNumero);

  return [...new Set(previousNumeros)].sort();
}
