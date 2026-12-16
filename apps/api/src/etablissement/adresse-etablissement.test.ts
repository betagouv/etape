import { describe, expect, it } from "vitest";

import {
  buildAdresseEtablissement,
  toAdresseEtablissementParts,
  type AdresseEtablissementParts,
} from "./adresse-etablissement.js";

const NOTHING: AdresseEtablissementParts = {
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

const GENNEVILLIERS: AdresseEtablissementParts = {
  ...NOTHING,
  voie: "4 ALLEE DU CARRE",
  codePostal: "92230",
  commune: "GENNEVILLIERS",
};

const WAVRE: AdresseEtablissementParts = {
  ...NOTHING,
  voie: "7 RUE DE WAVRE",
  commune: "WAVRE",
  isEtranger: true,
  pays: "BELGIQUE",
  codePays: "99131",
};

describe("buildAdresseEtablissement", () => {
  it("ajoute le libellé et un arrondissement vide", () => {
    expect(buildAdresseEtablissement(GENNEVILLIERS)).toEqual({
      ...GENNEVILLIERS,
      libelle: "4 ALLEE DU CARRE 92230 GENNEVILLIERS",
      arrondissement: null,
    });
  });

  it("garde une adresse à l'étranger, son pays en fin de libellé", () => {
    expect(buildAdresseEtablissement(WAVRE)?.libelle).toBe("7 RUE DE WAVRE WAVRE BELGIQUE");
  });

  it.each([
    { label: "aucun champ", parts: NOTHING },
    { label: "pas de commune en France", parts: { ...GENNEVILLIERS, commune: null } },
    {
      label: "un code postal français de quatre chiffres",
      parts: { ...GENNEVILLIERS, codePostal: "1320" },
    },
    { label: "pas de code de pays à l'étranger", parts: { ...WAVRE, codePays: null } },
    {
      label: "le seul code du pays à l'étranger",
      parts: { ...NOTHING, isEtranger: true, codePays: "99131" },
    },
  ])("ne rend rien avec $label", ({ parts }) => {
    expect(buildAdresseEtablissement(parts)).toBeNull();
  });
});

describe("toAdresseEtablissementParts", () => {
  it("rend les champs dont l'adresse est faite", () => {
    expect(toAdresseEtablissementParts(buildAdresseEtablissement(WAVRE))).toEqual(WAVRE);
  });

  it("rend des champs vides sans adresse", () => {
    expect(toAdresseEtablissementParts(null)).toEqual(NOTHING);
  });
});
