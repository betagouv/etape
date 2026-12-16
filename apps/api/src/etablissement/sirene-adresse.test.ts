import { describe, expect, it } from "vitest";

import { sireneAdresseSchema, toAdresse, type SireneAdresse } from "./sirene-adresse.js";

const NOTHING: SireneAdresse = {
  complementAdresseEtablissement: null,
  numeroVoieEtablissement: null,
  indiceRepetitionEtablissement: null,
  dernierNumeroVoieEtablissement: null,
  typeVoieEtablissement: null,
  libelleVoieEtablissement: null,
  codePostalEtablissement: null,
  libelleCommuneEtablissement: null,
  libelleCommuneEtrangerEtablissement: null,
  codeCommuneEtablissement: null,
  codePaysEtrangerEtablissement: null,
  libellePaysEtrangerEtablissement: null,
};

const PARIS: SireneAdresse = {
  ...NOTHING,
  numeroVoieEtablissement: "62",
  typeVoieEtablissement: "AVENUE",
  libelleVoieEtablissement: "PARMENTIER",
  codePostalEtablissement: "75011",
  libelleCommuneEtablissement: "PARIS",
  codeCommuneEtablissement: "75111",
};

describe("toAdresse", () => {
  it("découpe l'adresse d'un établissement en France, sans arrondissement", () => {
    expect(toAdresse(PARIS)).toEqual({
      libelle: "62 AVENUE PARMENTIER 75011 PARIS",
      numeroVoie: "62",
      voie: "AVENUE PARMENTIER",
      complement: null,
      codePostal: "75011",
      commune: "PARIS",
      arrondissement: null,
      codeCommune: "75111",
      isEtranger: false,
      pays: null,
      codePays: null,
    });
  });

  it.each([
    { indice: "B", numeroVoie: "62Bis" },
    { indice: "T", numeroVoie: "62Ter" },
    { indice: "A", numeroVoie: "62A" },
  ])("colle l'indice de répétition « $indice » au numéro", ({ indice, numeroVoie }) => {
    expect(toAdresse({ ...PARIS, indiceRepetitionEtablissement: indice })?.numeroVoie).toBe(
      numeroVoie,
    );
  });

  // SIRET 18000701502056, lu dans Sirene le 2026-12-16 : collé, l'indice ferait le numéro « 57 ».
  it("sépare du numéro un indice de répétition chiffré", () => {
    const adresse = toAdresse({
      ...NOTHING,
      complementAdresseEtablissement: "IMMEUBLE ESPACE EUROPE 1- 1ER ETAGE",
      numeroVoieEtablissement: "5",
      indiceRepetitionEtablissement: "7",
      typeVoieEtablissement: "RUE",
      libelleVoieEtablissement: "FRANCOIS TRUFFAUT",
      codePostalEtablissement: "91080",
      libelleCommuneEtablissement: "EVRY-COURCOURONNES",
      codeCommuneEtablissement: "91228",
    });

    expect(adresse?.numeroVoie).toBe("5 7");
    expect(adresse?.libelle).toBe(
      "5 7 RUE FRANCOIS TRUFFAUT IMMEUBLE ESPACE EUROPE 1- 1ER ETAGE 91080 EVRY-COURCOURONNES",
    );
  });

  it("garde la plage de numéros", () => {
    const adresse = toAdresse({
      ...NOTHING,
      numeroVoieEtablissement: "41",
      dernierNumeroVoieEtablissement: "43",
      typeVoieEtablissement: "QUAI",
      libelleVoieEtablissement: "DE MALAKOFF",
      codePostalEtablissement: "44000",
      libelleCommuneEtablissement: "NANTES",
      codeCommuneEtablissement: "44109",
    });

    expect(adresse?.numeroVoie).toBe("41-43");
    expect(adresse?.libelle).toBe("41-43 QUAI DE MALAKOFF 44000 NANTES");
  });

  it("lit comme absente une chaîne vide de Sirene", () => {
    const sirene = sireneAdresseSchema.parse({
      ...PARIS,
      indiceRepetitionEtablissement: "",
      dernierNumeroVoieEtablissement: "",
    });

    expect(toAdresse(sirene)?.numeroVoie).toBe("62");
  });

  it("retire les espaces qui entourent une valeur de Sirene", () => {
    const sirene = sireneAdresseSchema.parse({
      ...PARIS,
      complementAdresseEtablissement: "   ",
      codePostalEtablissement: " 75011 ",
    });

    expect(toAdresse(sirene)).toMatchObject({
      libelle: "62 AVENUE PARMENTIER 75011 PARIS",
      complement: null,
      codePostal: "75011",
    });
  });

  it("reprend le complément d'un lieu-dit sans voie", () => {
    const adresse = toAdresse({
      ...NOTHING,
      complementAdresseEtablissement: "9 LIEU-DIT LES MARTINS",
      codePostalEtablissement: "86230",
      libelleCommuneEtablissement: "USSEAU",
      codeCommuneEtablissement: "86275",
    });

    expect(adresse).toMatchObject({
      libelle: "9 LIEU-DIT LES MARTINS 86230 USSEAU",
      numeroVoie: null,
      voie: null,
      complement: "9 LIEU-DIT LES MARTINS",
    });
  });

  it("ne rend que la commune et son code d'un établissement en diffusion partielle", () => {
    const sirene = sireneAdresseSchema.parse({
      complementAdresseEtablissement: "[ND]",
      numeroVoieEtablissement: "[ND]",
      indiceRepetitionEtablissement: "[ND]",
      dernierNumeroVoieEtablissement: "[ND]",
      typeVoieEtablissement: "[ND]",
      libelleVoieEtablissement: "[ND]",
      codePostalEtablissement: "[ND]",
      libelleCommuneEtablissement: "AUJARGUES",
      libelleCommuneEtrangerEtablissement: null,
      codeCommuneEtablissement: "30023",
      codePaysEtrangerEtablissement: null,
      libellePaysEtrangerEtablissement: null,
    });

    expect(toAdresse(sirene)).toEqual({
      libelle: "AUJARGUES",
      numeroVoie: null,
      voie: null,
      complement: null,
      codePostal: null,
      commune: "AUJARGUES",
      arrondissement: null,
      codeCommune: "30023",
      isEtranger: false,
      pays: null,
      codePays: null,
    });
  });

  it("marque une adresse à l'étranger, avec sa commune étrangère et son pays", () => {
    const adresse = toAdresse({
      ...NOTHING,
      libelleVoieEtablissement: "NO. 305, BUILDING 6",
      codePostalEtablissement: "515000",
      libelleCommuneEtrangerEtablissement: "SHANTOUSHI",
      codePaysEtrangerEtablissement: "99216",
      libellePaysEtrangerEtablissement: "CHINE",
    });

    expect(adresse).toEqual({
      libelle: "NO. 305, BUILDING 6 515000 SHANTOUSHI CHINE",
      numeroVoie: null,
      voie: "NO. 305, BUILDING 6",
      complement: null,
      codePostal: "515000",
      commune: "SHANTOUSHI",
      arrondissement: null,
      codeCommune: null,
      isEtranger: true,
      pays: "CHINE",
      codePays: "99216",
    });
  });

  it("garde une adresse à l'étranger dont Sirene ne nomme pas le pays", () => {
    const adresse = toAdresse({
      ...NOTHING,
      numeroVoieEtablissement: "49",
      typeVoieEtablissement: "BD",
      libelleVoieEtablissement: "DU JARDIN EXOTIQUE",
      codePostalEtablissement: "98000",
      libelleCommuneEtrangerEtablissement: "MONACO",
      codePaysEtrangerEtablissement: "99138",
    });

    expect(adresse).toMatchObject({
      libelle: "49 BD DU JARDIN EXOTIQUE 98000 MONACO",
      isEtranger: true,
      pays: null,
      codePays: "99138",
    });
  });

  it("ne rend rien quand Sirene ne donne que le code du pays", () => {
    expect(toAdresse({ ...NOTHING, codePaysEtrangerEtablissement: "99138" })).toBeNull();
  });

  it("ne rend rien quand Sirene ne donne ni commune ni pays", () => {
    expect(toAdresse(NOTHING)).toBeNull();
  });

  it("ne rend rien en France pour un code postal qui n'a pas cinq chiffres", () => {
    expect(toAdresse({ ...PARIS, codePostalEtablissement: "7501" })).toBeNull();
  });
});
