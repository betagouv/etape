import { describe, expect, it } from "vitest";

import {
  buildAdresse,
  buildManualAdresse,
  formatVoie,
  isCodePostalComplete,
  toCodePostal,
} from "./adresse";
import { parseAdresses, parseCommunes } from "./adresse-api";

const FIELDS = {
  numeroVoie: " 15 ",
  typeVoie: "Rue",
  nomVoie: "Victor Hugo",
  complement: "",
  codePostal: "33124",
};

const AILLAS = { nom: "Aillas", code: "33002" };

const banFeature = (properties: Record<string, unknown>) => ({ properties });

describe("toCodePostal", () => {
  it.each([
    ["86000", "86000"],
    [" 86000", "86000"],
    ["86 000", "86000"],
    ["860001", "86000"],
    ["8600a", "8600"],
    ["", ""],
  ])("réduit %j à %j", (input, expected) => {
    expect(toCodePostal(input)).toBe(expected);
  });
});

describe("buildAdresse", () => {
  const COMPLETE = {
    numeroVoie: "15",
    voie: "Rue Victor Hugo",
    complement: "",
    codePostal: "33124",
    commune: "Aillas",
    arrondissement: "",
    codeCommune: "33002",
  };

  it("rend l'adresse à la forme commune, les champs vides absents et le libellé assemblé", () => {
    expect(buildAdresse(COMPLETE)).toEqual({
      libelle: "15 Rue Victor Hugo 33124 Aillas",
      numeroVoie: "15",
      voie: "Rue Victor Hugo",
      complement: null,
      codePostal: "33124",
      commune: "Aillas",
      arrondissement: null,
      codeCommune: "33002",
    });
  });

  it("met l'arrondissement à la place de la commune dans le libellé", () => {
    expect(
      buildAdresse({
        ...COMPLETE,
        numeroVoie: "10",
        voie: "Rue Nationale",
        complement: "Bât. B",
        codePostal: "75013",
        commune: "Paris",
        arrondissement: "Paris 13e Arrondissement",
        codeCommune: "75113",
      })?.libelle,
    ).toBe("10 Rue Nationale Bât. B 75013 Paris 13e Arrondissement");
  });

  it.each(["voie", "codePostal", "commune", "codeCommune"] as const)(
    "ne rend rien sans %s",
    (key) => {
      expect(buildAdresse({ ...COMPLETE, [key]: "" })).toBeNull();
    },
  );

  it("ne rend rien pour un code postal qui n'a pas cinq chiffres", () => {
    expect(buildAdresse({ ...COMPLETE, codePostal: "3312" })).toBeNull();
  });
});

describe("buildManualAdresse", () => {
  it("garde le numéro à part, assemble la voie et reprend la commune choisie", () => {
    expect(buildManualAdresse(FIELDS, AILLAS)).toEqual({
      libelle: "15 Rue Victor Hugo 33124 Aillas",
      numeroVoie: "15",
      voie: "Rue Victor Hugo",
      complement: null,
      codePostal: "33124",
      commune: "Aillas",
      arrondissement: null,
      codeCommune: "33002",
    });
  });

  it("attend tous les champs obligatoires", () => {
    expect(buildManualAdresse({ ...FIELDS, typeVoie: "" }, AILLAS)).toBeNull();
    expect(buildManualAdresse({ ...FIELDS, nomVoie: "" }, AILLAS)).toBeNull();
    expect(buildManualAdresse({ ...FIELDS, codePostal: "331" }, AILLAS)).toBeNull();
    expect(buildManualAdresse(FIELDS, undefined)).toBeNull();
  });

  it("n'exige pas le numéro, un lieu-dit n'en a pas", () => {
    expect(buildManualAdresse({ ...FIELDS, numeroVoie: " " }, AILLAS)).toMatchObject({
      libelle: "Rue Victor Hugo 33124 Aillas",
      numeroVoie: null,
      voie: "Rue Victor Hugo",
    });
  });

  it("n'exige pas le complément", () => {
    expect(buildManualAdresse({ ...FIELDS, complement: " Bât. B " }, AILLAS)?.complement).toBe(
      "Bât. B",
    );
  });
});

describe("formatVoie", () => {
  it("met le numéro devant la voie, et la voie seule sans numéro", () => {
    const adresse = buildManualAdresse(FIELDS, AILLAS);
    const lieuDit = buildManualAdresse({ ...FIELDS, numeroVoie: "" }, AILLAS);

    expect(adresse && formatVoie(adresse)).toBe("15 Rue Victor Hugo");
    expect(lieuDit && formatVoie(lieuDit)).toBe("Rue Victor Hugo");
  });
});

describe("isCodePostalComplete", () => {
  it.each([
    ["33124", true],
    ["3312", false],
    ["331245", false],
    ["2A000", false],
  ])("%s → %s", (codePostal, expected) => {
    expect(isCodePostalComplete(codePostal)).toBe(expected);
  });
});

describe("parseAdresses", () => {
  it("lit une adresse de la BAN", () => {
    expect(
      parseAdresses({
        features: [
          banFeature({
            type: "housenumber",
            name: "9 Rue Victor Hugo",
            housenumber: "9",
            street: "Rue Victor Hugo",
            postcode: "33000",
            city: "Bordeaux",
            citycode: "33063",
          }),
        ],
      }),
    ).toEqual([
      {
        libelle: "9 Rue Victor Hugo 33000 Bordeaux",
        numeroVoie: "9",
        voie: "Rue Victor Hugo",
        complement: null,
        codePostal: "33000",
        commune: "Bordeaux",
        arrondissement: null,
        codeCommune: "33063",
      },
    ]);
  });

  it("écarte les communes seules et les résultats incomplets", () => {
    expect(
      parseAdresses({
        features: [
          banFeature({
            type: "municipality",
            name: "Bordeaux",
            postcode: "33000",
            city: "Bordeaux",
            citycode: "33063",
          }),
          banFeature({ type: "street", name: "Rue sans commune" }),
          "inattendu",
        ],
      }),
    ).toEqual([]);
  });

  it("signale une réponse inattendue plutôt qu'une absence de résultat", () => {
    expect(() => parseAdresses({ message: "service indisponible" })).toThrow();
  });
});

describe("parseCommunes", () => {
  it("lit la liste des communes et écarte le reste", () => {
    expect(parseCommunes([AILLAS, { nom: "Sans code" }, null])).toEqual([AILLAS]);
  });

  it("signale une réponse inattendue", () => {
    expect(() => parseCommunes({ message: "erreur" })).toThrow();
  });
});
