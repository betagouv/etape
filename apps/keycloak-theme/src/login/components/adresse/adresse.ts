import { buildLibelleAdresse, type Adresse } from "@etape/api-contract";

/** Adresse de résidence, à la forme commune du projet (glossaire, « Adresse »). */
export type { Adresse };

/** Attributs du profil Keycloak qui portent l'adresse, déclarés par `deploy/keycloak-registration.sh`. */
export const ADRESSE_ATTRIBUTE = {
  NUMERO_VOIE: "numero_voie",
  VOIE: "voie",
  COMPLEMENT_ADRESSE: "complement_adresse",
  CODE_POSTAL: "code_postal",
  COMMUNE: "commune",
  ARRONDISSEMENT: "arrondissement",
  CODE_COMMUNE: "code_commune",
  REGION: "region",
} as const;

/** Les champs d'une adresse tels qu'une source ou le profil les donne : du texte, vide quand il manque. */
export interface AdresseFields {
  numeroVoie: string;
  voie: string;
  complement: string;
  codePostal: string;
  commune: string;
  arrondissement: string;
  codeCommune: string;
}

/** Commune proposée pour un code postal : nom et code INSEE. */
export interface Commune {
  nom: string;
  code: string;
}

/** Champs de la saisie manuelle, avant leur assemblage en `Adresse`. */
export interface ManualAdresseFields {
  numeroVoie: string;
  typeVoie: string;
  nomVoie: string;
  complement: string;
  codePostal: string;
}

const CODE_POSTAL_PATTERN = /^[0-9]{5}$/;
const CODE_POSTAL_LENGTH = 5;
const NON_DIGITS = /[^0-9]/g;

const toNullable = (value: string): string | null => (value === "" ? null : value);

/** Code postal saisi réduit à ses chiffres : espaces et collages tolérés. */
export function toCodePostal(input: string): string {
  return input.replace(NON_DIGITS, "").slice(0, CODE_POSTAL_LENGTH);
}

/** Vrai pour un code postal de cinq chiffres. */
export function isCodePostalComplete(codePostal: string): boolean {
  return CODE_POSTAL_PATTERN.test(codePostal);
}

/**
 * L'adresse à la forme commune, complétée de son libellé. `null` tant qu'il manque la voie, la
 * commune ou son code, ou que le code postal n'a pas cinq chiffres.
 */
export function buildAdresse(fields: AdresseFields): Adresse | null {
  if (
    fields.voie === "" ||
    fields.commune === "" ||
    fields.codeCommune === "" ||
    !isCodePostalComplete(fields.codePostal)
  ) {
    return null;
  }

  const adresse = {
    numeroVoie: toNullable(fields.numeroVoie),
    voie: fields.voie,
    complement: toNullable(fields.complement),
    codePostal: fields.codePostal,
    commune: fields.commune,
    arrondissement: toNullable(fields.arrondissement),
    codeCommune: fields.codeCommune,
  };
  return { ...adresse, libelle: buildLibelleAdresse(adresse) };
}

/** « 10 Rue Nationale » : le numéro et la voie, première ligne d'une suggestion. */
export function formatVoie(adresse: Adresse): string {
  return [adresse.numeroVoie, adresse.voie].filter((part) => part !== null).join(" ");
}

/** Assemble la saisie manuelle, ou `null` tant qu'il manque la voie, le code postal ou la commune. */
export function buildManualAdresse(
  fields: ManualAdresseFields,
  commune: Commune | undefined,
): Adresse | null {
  const typeVoie = fields.typeVoie.trim();
  const nomVoie = fields.nomVoie.trim();

  if (commune === undefined || typeVoie === "" || nomVoie === "") return null;

  return buildAdresse({
    numeroVoie: fields.numeroVoie.trim(),
    voie: `${typeVoie} ${nomVoie}`,
    complement: fields.complement.trim(),
    codePostal: fields.codePostal,
    commune: commune.nom,
    // La liste des communes d'un code postal ne donne pas l'arrondissement.
    arrondissement: "",
    codeCommune: commune.code,
  });
}
