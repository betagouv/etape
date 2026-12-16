import {
  AdresseEtablissementSchema,
  buildLibelleAdresse,
  type AdresseEtablissement,
} from "@etape/api-contract";

/** Les champs d'une adresse d'établissement, sans son libellé ni l'arrondissement qu'aucune source ne donne. */
export interface AdresseEtablissementParts {
  numeroVoie: string | null;
  voie: string | null;
  complement: string | null;
  codePostal: string | null;
  commune: string | null;
  codeCommune: string | null;
  isEtranger: boolean;
  pays: string | null;
  codePays: string | null;
}

/** Un objet dont l'adresse est mise à plat, champ par champ : ce qu'une table en garde. */
export type FlatAdresse<Item> = Omit<Item, "adresse"> & AdresseEtablissementParts;

const NO_ADRESSE_PARTS: AdresseEtablissementParts = {
  numeroVoie: null,
  voie: null,
  complement: null,
  codePostal: null,
  commune: null,
  codeCommune: null,
  isEtranger: false,
  pays: null,
  codePays: null,
};

/**
 * L'adresse à la forme commune, complétée de son libellé. `null` quand le contrat ne sait pas la
 * porter : pas de commune en France, un code postal français qui n'a pas cinq chiffres, pas de code
 * de pays à l'étranger, ou rien dont faire un libellé.
 */
export function buildAdresseEtablissement(
  parts: AdresseEtablissementParts,
): AdresseEtablissement | null {
  const adresse = { ...parts, arrondissement: null };
  const result = AdresseEtablissementSchema.safeParse({
    ...adresse,
    libelle: buildLibelleAdresse(adresse),
  });
  return result.success ? result.data : null;
}

/** Les champs d'une adresse, tous vides quand il n'y en a pas : ce qu'une table en garde. */
export function toAdresseEtablissementParts(
  adresse: AdresseEtablissement | null,
): AdresseEtablissementParts {
  if (adresse === null) return NO_ADRESSE_PARTS;

  return {
    numeroVoie: adresse.numeroVoie,
    voie: adresse.voie,
    complement: adresse.complement,
    codePostal: adresse.codePostal,
    commune: adresse.commune,
    codeCommune: adresse.codeCommune,
    isEtranger: adresse.isEtranger,
    pays: adresse.pays,
    codePays: adresse.codePays,
  };
}

/** L'objet, son adresse remplacée par ses champs : la ligne qu'une table en garde. */
export function flattenAdresse<Item extends { adresse: AdresseEtablissement | null }>(
  item: Item,
): FlatAdresse<Item> {
  const { adresse, ...others } = item;
  return { ...others, ...toAdresseEtablissementParts(adresse) };
}

/**
 * L'inverse : les champs d'une ligne rassemblés en une adresse, `null` quand le contrat ne sait
 * pas la porter. C'est ici qu'une adresse relue est écartée, pas dans le repository.
 */
export function nestAdresse<Row extends AdresseEtablissementParts>(
  row: Row,
): Omit<Row, keyof AdresseEtablissementParts> & { adresse: AdresseEtablissement | null } {
  const {
    numeroVoie,
    voie,
    complement,
    codePostal,
    commune,
    codeCommune,
    isEtranger,
    pays,
    codePays,
    ...others
  } = row;

  return {
    ...others,
    adresse: buildAdresseEtablissement({
      numeroVoie,
      voie,
      complement,
      codePostal,
      commune,
      codeCommune,
      isEtranger,
      pays,
      codePays,
    }),
  };
}
