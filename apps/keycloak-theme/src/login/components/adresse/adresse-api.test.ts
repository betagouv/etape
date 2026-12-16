import { afterEach, describe, expect, it, vi } from "vitest";

import { findAdresses, parseAdresses, toSearchQuery } from "./adresse-api";

const feature = (properties: Record<string, string>) => ({ properties });
const PARIS = {
  postcode: "75002",
  city: "Paris",
  district: "Paris 2e Arrondissement",
  citycode: "75102",
};

describe("parseAdresses", () => {
  it("sépare le numéro de la voie et garde l'arrondissement", () => {
    const payload = {
      features: [
        feature({
          ...PARIS,
          type: "housenumber",
          name: "12 Rue de la Paix",
          housenumber: "12",
          street: "Rue de la Paix",
        }),
      ],
    };

    expect(parseAdresses(payload)).toEqual([
      {
        libelle: "12 Rue de la Paix 75002 Paris 2e Arrondissement",
        numeroVoie: "12",
        voie: "Rue de la Paix",
        complement: null,
        codePostal: "75002",
        commune: "Paris",
        arrondissement: "Paris 2e Arrondissement",
        codeCommune: "75102",
      },
    ]);
  });

  it("garde une voie sans numéro", () => {
    const payload = {
      features: [
        feature({ ...PARIS, type: "street", name: "Rue de la Paix", street: "Rue de la Paix" }),
      ],
    };

    expect(parseAdresses(payload)).toMatchObject([{ numeroVoie: null, voie: "Rue de la Paix" }]);
  });

  it("prend le nom d'un lieu-dit pour voie, la BAN ne lui en donnant pas", () => {
    const payload = {
      features: [
        feature({
          type: "locality",
          name: "Place de la Paix",
          locality: "Place de la Paix",
          postcode: "69001",
          city: "Lyon",
          district: "Lyon 1er Arrondissement",
          citycode: "69381",
        }),
      ],
    };

    expect(parseAdresses(payload)).toMatchObject([
      {
        libelle: "Place de la Paix 69001 Lyon 1er Arrondissement",
        numeroVoie: null,
        voie: "Place de la Paix",
      },
    ]);
  });

  it("laisse l'arrondissement vide hors de Paris, Lyon et Marseille", () => {
    const payload = {
      features: [
        feature({
          type: "housenumber",
          name: "9 Rue Victor Hugo",
          housenumber: "9",
          street: "Rue Victor Hugo",
          postcode: "33000",
          city: "Bordeaux",
          citycode: "33063",
        }),
      ],
    };

    expect(parseAdresses(payload)).toMatchObject([
      { libelle: "9 Rue Victor Hugo 33000 Bordeaux", arrondissement: null },
    ]);
  });

  it("écarte une commune seule et une adresse incomplète", () => {
    const payload = {
      features: [
        feature({ ...PARIS, type: "municipality", name: "Paris" }),
        feature({ type: "street", name: "Rue sans commune" }),
      ],
    };

    expect(parseAdresses(payload)).toEqual([]);
  });

  it("refuse une réponse inattendue", () => {
    expect(() => parseAdresses({})).toThrow();
  });
});

describe("findAdresses", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("n'appelle pas l'API quand il ne reste rien à chercher", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(findAdresses("-ab", new AbortController().signal)).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("envoie la requête nettoyée", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ features: [] }));
    vi.stubGlobal("fetch", fetchMock);

    await findAdresses("-rue victor", new AbortController().signal);

    const url = fetchMock.mock.calls[0]?.[0] as URL;
    expect(url.searchParams.get("q")).toBe("rue victor");
  });
});

describe("toSearchQuery", () => {
  it("retire ce que l'API refuse en tête de requête", () => {
    expect(toSearchQuery(" -rue victor hugo")).toBe("rue victor hugo");
    expect(toSearchQuery("«12 rue")).toBe("12 rue");
  });

  it("garde les lettres accentuées en tête", () => {
    expect(toSearchQuery("Étang de Berre")).toBe("Étang de Berre");
  });

  it("limite la longueur", () => {
    expect(toSearchQuery("a".repeat(250))).toHaveLength(200);
  });
});
