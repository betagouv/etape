import { describe, expect, it } from "vitest";

import { AdresseEtablissementSchema, AdresseSchema } from "./adresse.schemas.js";

const ADRESSE = {
  libelle: "10 Rue Nationale 75013 Paris 13e Arrondissement",
  numeroVoie: "10",
  voie: "Rue Nationale",
  complement: null,
  codePostal: "75013",
  commune: "Paris",
  arrondissement: "Paris 13e Arrondissement",
  codeCommune: "75113",
};

const ADRESSE_FRANCE = { ...ADRESSE, isEtranger: false, pays: null, codePays: null };

const ADRESSE_ETRANGER = {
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
};

describe("AdresseSchema", () => {
  it("accepte une adresse complète", () => {
    expect(AdresseSchema.safeParse(ADRESSE).success).toBe(true);
  });

  it("refuse un code postal qui n'a pas cinq chiffres", () => {
    expect(AdresseSchema.safeParse({ ...ADRESSE, codePostal: "1320" }).success).toBe(false);
  });

  it("refuse un libellé vide", () => {
    expect(AdresseSchema.safeParse({ ...ADRESSE, libelle: "" }).success).toBe(false);
  });

  it("refuse une adresse sans voie", () => {
    expect(AdresseSchema.safeParse({ ...ADRESSE, voie: null }).success).toBe(false);
  });
});

describe("AdresseEtablissementSchema", () => {
  it("accepte en France la commune seule d'une diffusion partielle", () => {
    const adresse = {
      ...ADRESSE_FRANCE,
      libelle: "AUJARGUES",
      numeroVoie: null,
      voie: null,
      codePostal: null,
      commune: "AUJARGUES",
      arrondissement: null,
      codeCommune: "30023",
    };

    expect(AdresseEtablissementSchema.safeParse(adresse).success).toBe(true);
  });

  it("refuse en France un code postal qui n'a pas cinq chiffres", () => {
    const adresse = { ...ADRESSE_FRANCE, codePostal: "1320" };

    expect(AdresseEtablissementSchema.safeParse(adresse).success).toBe(false);
  });

  it("refuse en France un pays", () => {
    const adresse = { ...ADRESSE_FRANCE, pays: "CHINE", codePays: "99216" };

    expect(AdresseEtablissementSchema.safeParse(adresse).success).toBe(false);
  });

  it("accepte à l'étranger un code postal sans format imposé", () => {
    expect(AdresseEtablissementSchema.safeParse(ADRESSE_ETRANGER).success).toBe(true);
  });

  it("accepte à l'étranger une adresse sans commune ni nom de pays", () => {
    const adresse = { ...ADRESSE_ETRANGER, commune: null, pays: null };

    expect(AdresseEtablissementSchema.safeParse(adresse).success).toBe(true);
  });

  it("refuse à l'étranger un libellé vide", () => {
    const adresse = { ...ADRESSE_ETRANGER, libelle: "" };

    expect(AdresseEtablissementSchema.safeParse(adresse).success).toBe(false);
  });

  it("refuse à l'étranger une adresse sans code de pays", () => {
    const adresse = { ...ADRESSE_ETRANGER, codePays: null };

    expect(AdresseEtablissementSchema.safeParse(adresse).success).toBe(false);
  });
});
