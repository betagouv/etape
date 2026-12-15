import { STATUT_DIFFUSION } from "@etape/api-contract";
import { describe, expect, it } from "vitest";

import {
  buildSireneAdressesRequestBody,
  buildSireneSearchUrl,
  sireneAdressesResponseSchema,
  SIRENE_MAX_SIRETS_PER_REQUEST,
  toAdressesEtablissement,
  toSearchEtablissementsResponse,
} from "./sirene.js";

const BASE_URL = "https://api.insee.fr/api-sirene/3.11";

const MASSY = {
  complementAdresseEtablissement: null,
  numeroVoieEtablissement: "93",
  indiceRepetitionEtablissement: null,
  dernierNumeroVoieEtablissement: null,
  typeVoieEtablissement: "AVENUE",
  libelleVoieEtablissement: "DE PARIS",
  codePostalEtablissement: "91300",
  libelleCommuneEtablissement: "MASSY",
  libelleCommuneEtrangerEtablissement: null,
  codeCommuneEtablissement: "91377",
  codePaysEtrangerEtablissement: null,
  libellePaysEtrangerEtablissement: null,
};

const query = (search: string): string | null | undefined =>
  buildSireneSearchUrl(BASE_URL, search)?.searchParams.get("q");

describe("buildSireneSearchUrl", () => {
  it("cherche un SIRET, espaces compris", () => {
    expect(query("503 932 568 00010")).toBe(
      "siret:50393256800010 AND statutDiffusionEtablissement:O",
    );
  });

  it.each(["503-932-568-00010", "503.932.568.00010"])("cherche un SIRET tapé « %s »", (search) => {
    expect(query(search)).toBe("siret:50393256800010 AND statutDiffusionEtablissement:O");
  });

  it("cherche chaque mot en début de nom ou de commune", () => {
    expect(query("carrefour le cannet")).toBe(
      "(raisonSociale:carrefour* OR libelleCommuneEtablissement:carrefour*) AND " +
        "(raisonSociale:le* OR libelleCommuneEtablissement:le*) AND " +
        "(raisonSociale:cannet* OR libelleCommuneEtablissement:cannet*) AND " +
        "statutDiffusionEtablissement:O",
    );
  });

  it("envoie les mots sans accent, saisie composée (NFC) ou décomposée (NFD)", () => {
    expect(query("Cre\u0301teil")).toBe(query("Créteil"));
    expect(query("créteil")).toContain("raisonSociale:creteil*");
  });

  it("écarte la syntaxe de requête de Sirene", () => {
    expect(query('car:"*)')).toBe(
      "(raisonSociale:car* OR libelleCommuneEtablissement:car*) AND statutDiffusionEtablissement:O",
    );
  });

  it("ne cherche rien sans aucun mot", () => {
    expect(buildSireneSearchUrl(BASE_URL, "***")).toBeNull();
  });
});

describe("toSearchEtablissementsResponse", () => {
  const adresseEtablissement = MASSY;

  it("reprend l'établissement et le libellé NAF de son activité", () => {
    const response = toSearchEtablissementsResponse({
      header: { total: 40 },
      etablissements: [
        {
          siret: "65201405100732",
          uniteLegale: {
            denominationUniteLegale: "CARREFOUR",
            nomUniteLegale: null,
            prenomUsuelUniteLegale: null,
          },
          adresseEtablissement,
          periodesEtablissement: [
            {
              enseigne1Etablissement: "ASSURANCES CARREFOUR - SERVICES FIN",
              activitePrincipaleEtablissement: "64.20Z",
            },
          ],
        },
      ],
    });

    expect(response).toEqual({
      etablissementCount: 40,
      etablissements: [
        {
          siret: "65201405100732",
          denomination: "CARREFOUR",
          enseigne: "ASSURANCES CARREFOUR - SERVICES FIN",
          adresse: {
            libelle: "93 AVENUE DE PARIS 91300 MASSY",
            numeroVoie: "93",
            voie: "AVENUE DE PARIS",
            complement: null,
            codePostal: "91300",
            commune: "MASSY",
            arrondissement: null,
            codeCommune: "91377",
            isEtranger: false,
            pays: null,
            codePays: null,
          },
          secteurActivite: "Activités des sociétés holding",
        },
      ],
    });
  });

  it("nomme une entreprise individuelle par la personne, sans libellé hors NAF rév. 2", () => {
    const [etablissement] = toSearchEtablissementsResponse({
      header: { total: 1 },
      etablissements: [
        {
          siret: "10895344900015",
          uniteLegale: {
            denominationUniteLegale: null,
            nomUniteLegale: "CABRION",
            prenomUsuelUniteLegale: "SEPHORA",
          },
          adresseEtablissement,
          periodesEtablissement: [
            { enseigne1Etablissement: null, activitePrincipaleEtablissement: "90.11" },
          ],
        },
      ],
    }).etablissements;

    expect(etablissement.denomination).toBe("SEPHORA CABRION");
    expect(etablissement.secteurActivite).toBeNull();
  });

  it("laisse sans adresse l'établissement dont Sirene ne donne ni commune ni pays", () => {
    const [etablissement] = toSearchEtablissementsResponse({
      header: { total: 1 },
      etablissements: [
        {
          siret: "31218442700010",
          uniteLegale: {
            denominationUniteLegale: "ACME",
            nomUniteLegale: null,
            prenomUsuelUniteLegale: null,
          },
          adresseEtablissement: {
            ...adresseEtablissement,
            numeroVoieEtablissement: null,
            typeVoieEtablissement: null,
            libelleVoieEtablissement: null,
            codePostalEtablissement: null,
            libelleCommuneEtablissement: null,
            codeCommuneEtablissement: null,
          },
          periodesEtablissement: [],
        },
      ],
    }).etablissements;

    expect(etablissement.adresse).toBeNull();
  });
});

describe("buildSireneAdressesRequestBody", () => {
  it("demande chaque SIRET, autant de résultats que de SIRET, et les seuls champs de l'adresse", () => {
    const body = buildSireneAdressesRequestBody(["50393256800010", "65201405100732"]);

    expect(Object.fromEntries(body)).toEqual({
      q: "siret:50393256800010 OR siret:65201405100732",
      nombre: "2",
      champs:
        "siret,statutDiffusionEtablissement,complementAdresseEtablissement," +
        "numeroVoieEtablissement,indiceRepetitionEtablissement,dernierNumeroVoieEtablissement," +
        "typeVoieEtablissement,libelleVoieEtablissement,codePostalEtablissement," +
        "libelleCommuneEtablissement,libelleCommuneEtrangerEtablissement," +
        "codeCommuneEtablissement,codePaysEtrangerEtablissement,libellePaysEtrangerEtablissement",
    });
  });

  it("refuse plus de SIRET que Sirene n'en accepte par appel", () => {
    const sirets = Array.from(
      { length: SIRENE_MAX_SIRETS_PER_REQUEST + 1 },
      () => "50393256800010",
    );

    expect(() => buildSireneAdressesRequestBody(sirets)).toThrow(
      "Sirene accepte 1000 SIRET par appel au plus",
    );
  });

  it("refuse un SIRET qui porterait de la syntaxe de requête", () => {
    expect(() => buildSireneAdressesRequestBody(["50393256800010 OR siren:*"])).toThrow(
      "SIRET mal formé dans une recherche d'adresses",
    );
  });
});

describe("toAdressesEtablissement", () => {
  it("rend l'adresse à la forme commune d'un établissement diffusible", () => {
    const response = sireneAdressesResponseSchema.parse({
      etablissements: [
        { siret: "65201405100732", statutDiffusionEtablissement: "O", adresseEtablissement: MASSY },
      ],
    });

    expect(toAdressesEtablissement(response)).toEqual({
      adresses: [
        {
          siret: "65201405100732",
          adresse: {
            libelle: "93 AVENUE DE PARIS 91300 MASSY",
            numeroVoie: "93",
            voie: "AVENUE DE PARIS",
            complement: null,
            codePostal: "91300",
            commune: "MASSY",
            arrondissement: null,
            codeCommune: "91377",
            isEtranger: false,
            pays: null,
            codePays: null,
          },
          statutDiffusion: STATUT_DIFFUSION.DIFFUSIBLE,
        },
      ],
      invalidSirets: [],
    });
  });

  it("ne rend que la commune d'un établissement en diffusion partielle", () => {
    const response = sireneAdressesResponseSchema.parse({
      etablissements: [
        {
          siret: "79123456700018",
          statutDiffusionEtablissement: "P",
          adresseEtablissement: {
            ...MASSY,
            numeroVoieEtablissement: "[ND]",
            typeVoieEtablissement: "[ND]",
            libelleVoieEtablissement: "[ND]",
            codePostalEtablissement: "[ND]",
            libelleCommuneEtablissement: "CALUIRE-ET-CUIRE",
            codeCommuneEtablissement: "69034",
          },
        },
      ],
    });

    const {
      adresses: [found],
      invalidSirets,
    } = toAdressesEtablissement(response);

    expect(found).toMatchObject({
      siret: "79123456700018",
      adresse: {
        libelle: "CALUIRE-ET-CUIRE",
        voie: null,
        codePostal: null,
        commune: "CALUIRE-ET-CUIRE",
        codeCommune: "69034",
      },
      statutDiffusion: STATUT_DIFFUSION.PARTIELLE,
    });
    expect(invalidSirets).toEqual([]);
  });

  it("rend sans adresse l'établissement dont Sirene ne donne ni commune ni pays", () => {
    const {
      adresses: [found],
    } = toAdressesEtablissement(
      sireneAdressesResponseSchema.parse({
        etablissements: [
          {
            siret: "31497181300022",
            statutDiffusionEtablissement: "O",
            adresseEtablissement: {
              ...MASSY,
              libelleCommuneEtablissement: null,
              codeCommuneEtablissement: null,
            },
          },
        ],
      }),
    );

    expect(found).toEqual({
      siret: "31497181300022",
      adresse: null,
      statutDiffusion: STATUT_DIFFUSION.DIFFUSIBLE,
    });
  });

  describe("établissement illisible", () => {
    const ADRESSE = MASSY;
    const READABLE = {
      siret: "31497181300022",
      statutDiffusionEtablissement: "O",
      adresseEtablissement: ADRESSE,
    };
    const ADRESSE_WITHOUT_VOIE = { ...MASSY, libelleVoieEtablissement: undefined };

    it.each([
      {
        label: "un statut de diffusion inconnu",
        unreadable: { statutDiffusionEtablissement: "N" },
      },
      {
        label: "un champ d'adresse absent",
        unreadable: { adresseEtablissement: ADRESSE_WITHOUT_VOIE },
      },
    ])("écarte l'établissement qui porte $label, et garde les autres", ({ unreadable }) => {
      const response = sireneAdressesResponseSchema.parse({
        etablissements: [READABLE, { ...READABLE, siret: "79123456700018", ...unreadable }],
      });

      const { adresses, invalidSirets } = toAdressesEtablissement(response);

      expect(adresses.map(({ siret }) => siret)).toEqual(["31497181300022"]);
      expect(invalidSirets).toEqual(["79123456700018"]);
    });

    it("refuse la réponse entière quand un établissement n'a pas de SIRET", () => {
      const withoutSiret = { statutDiffusionEtablissement: "O", adresseEtablissement: ADRESSE };

      expect(
        sireneAdressesResponseSchema.safeParse({ etablissements: [READABLE, withoutSiret] })
          .success,
      ).toBe(false);
    });
  });
});
