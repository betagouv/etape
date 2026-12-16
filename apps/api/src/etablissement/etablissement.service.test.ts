import { STATUT_DIFFUSION } from "@etape/api-contract";
import { HttpStatus } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";

import type { Env } from "../config/env.js";
import { EtablissementService } from "./etablissement.service.js";
import { fakeAdresse } from "./adresse-etablissement.fake.js";
import type { FoundAdresseEtablissement } from "./etablissement.types.js";
import {
  buildSireneAdressesRequestBody,
  buildSireneSearchUrl,
  toSearchEtablissementsResponse,
  type SireneSearchResponse,
} from "./sirene.js";

const API_SIRENE_URL = "https://sirene.test/api";
const INSEE_API_KEY = "cle-de-test";

const NO_ETABLISSEMENT = { etablissementCount: 0, etablissements: [] };

const SIRENE_RESPONSE: SireneSearchResponse = {
  header: { total: 45451 },
  etablissements: [
    {
      siret: "50393256800010",
      uniteLegale: {
        denominationUniteLegale: "ACME",
        nomUniteLegale: null,
        prenomUsuelUniteLegale: null,
      },
      adresseEtablissement: {
        complementAdresseEtablissement: null,
        numeroVoieEtablissement: "1",
        indiceRepetitionEtablissement: null,
        dernierNumeroVoieEtablissement: null,
        typeVoieEtablissement: "RUE",
        libelleVoieEtablissement: "DE LA PAIX",
        codePostalEtablissement: "75002",
        libelleCommuneEtablissement: "PARIS",
        libelleCommuneEtrangerEtablissement: null,
        codeCommuneEtablissement: "75102",
        codePaysEtrangerEtablissement: null,
        libellePaysEtrangerEtablissement: null,
      },
      periodesEtablissement: [
        { enseigne1Etablissement: null, activitePrincipaleEtablissement: "10.71C" },
      ],
    },
  ],
};

const fetchMock = vi.fn<typeof fetch>();

function createService(): EtablissementService {
  const values: Partial<Env> = { API_SIRENE_URL, INSEE_API_KEY };
  return new EtablissementService(new ConfigService<Env, true>(values));
}

describe("EtablissementService", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it("ne contacte pas Sirene sans aucun mot à chercher", async () => {
    await expect(createService().searchEtablissements("!!!")).resolves.toEqual(NO_ETABLISSEMENT);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("renvoie une liste vide quand Sirene répond 404", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: HttpStatus.NOT_FOUND }));

    await expect(createService().searchEtablissements("acme")).resolves.toEqual(NO_ETABLISSEMENT);
  });

  it("lève une exception quand Sirene répond une autre erreur", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: HttpStatus.INTERNAL_SERVER_ERROR }));

    await expect(createService().searchEtablissements("acme")).rejects.toThrow(
      "Sirene a répondu 500",
    );
  });

  it("lève une exception quand la réponse de Sirene n'a pas la forme attendue", async () => {
    fetchMock.mockResolvedValue(Response.json({ header: { total: 1 } }));

    await expect(createService().searchEtablissements("acme")).rejects.toThrow(ZodError);
  });

  it("renvoie les établissements trouvés, transformés pour le contrat", async () => {
    fetchMock.mockResolvedValue(Response.json(SIRENE_RESPONSE));

    await expect(createService().searchEtablissements("acme")).resolves.toEqual(
      toSearchEtablissementsResponse(SIRENE_RESPONSE),
    );
  });

  it("interroge Sirene avec la clé de l'API et un délai", async () => {
    fetchMock.mockResolvedValue(Response.json(SIRENE_RESPONSE));

    await createService().searchEtablissements("acme");

    const [url, init] = fetchMock.mock.lastCall ?? [];
    expect(String(url)).toBe(String(buildSireneSearchUrl(API_SIRENE_URL, "acme")));
    expect(init?.headers).toEqual({ "X-INSEE-Api-Key-Integration": INSEE_API_KEY });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });
});

describe("EtablissementService : adresses par SIRET", () => {
  const SIRETS = ["65201405100732", "79123456700018"];

  const ADRESSES_RESPONSE = {
    etablissements: [
      {
        siret: "65201405100732",
        statutDiffusionEtablissement: "O",
        adresseEtablissement: {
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
        },
      },
    ],
  };

  const ADRESSES: FoundAdresseEtablissement[] = [
    {
      siret: "65201405100732",
      adresse: fakeAdresse({
        numeroVoie: "93",
        voie: "AVENUE DE PARIS",
        codePostal: "91300",
        commune: "MASSY",
        codeCommune: "91377",
      }),
      statutDiffusion: STATUT_DIFFUSION.DIFFUSIBLE,
    },
  ];

  const CALL_INTERVAL_MS = 2_000;
  const RATE_LIMIT_WINDOW_MS = 60_000;

  function tooManyRequests(retryAfter?: string): Response {
    return new Response(null, {
      status: HttpStatus.TOO_MANY_REQUESTS,
      headers: retryAfter === undefined ? {} : { "Retry-After": retryAfter },
    });
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it("ne contacte pas Sirene sans aucun SIRET", async () => {
    await expect(createService().findAdressesBySiret([])).resolves.toEqual({
      adresses: [],
      invalidSirets: [],
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("envoie les SIRET en POST avec la clé de l'API, et rend les adresses trouvées", async () => {
    fetchMock.mockResolvedValueOnce(Response.json(ADRESSES_RESPONSE));

    await expect(createService().findAdressesBySiret(SIRETS)).resolves.toEqual({
      adresses: ADRESSES,
      invalidSirets: [],
    });

    const [url, init] = fetchMock.mock.lastCall ?? [];
    expect(url).toBe(`${API_SIRENE_URL}/siret`);
    expect(init?.method).toBe("POST");
    expect(init?.headers).toEqual({ "X-INSEE-Api-Key-Integration": INSEE_API_KEY });
    expect(String(init?.body)).toBe(String(buildSireneAdressesRequestBody(SIRETS)));
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("ne rend aucune adresse quand Sirene ne connaît aucun des SIRET", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: HttpStatus.NOT_FOUND }));

    await expect(createService().findAdressesBySiret(SIRETS)).resolves.toEqual({
      adresses: [],
      invalidSirets: [],
    });
  });

  it("signale l'établissement illisible, sans perdre les adresses des autres", async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({
        etablissements: [
          ...ADRESSES_RESPONSE.etablissements,
          { siret: "79123456700018", statutDiffusionEtablissement: "N" },
        ],
      }),
    );

    await expect(createService().findAdressesBySiret(SIRETS)).resolves.toEqual({
      adresses: ADRESSES,
      invalidSirets: ["79123456700018"],
    });
  });

  it("laisse 2 s entre deux appels", async () => {
    fetchMock.mockImplementation(async () => Response.json(ADRESSES_RESPONSE));
    const service = createService();

    await service.findAdressesBySiret(SIRETS);
    const second = service.findAdressesBySiret(SIRETS);

    await vi.advanceTimersByTimeAsync(CALL_INTERVAL_MS - 1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    await expect(second).resolves.toEqual({ adresses: ADRESSES, invalidSirets: [] });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("attend le délai annoncé par une 429, puis réessaie", async () => {
    fetchMock
      .mockResolvedValueOnce(tooManyRequests("7"))
      .mockResolvedValueOnce(Response.json(ADRESSES_RESPONSE));

    const adresses = createService().findAdressesBySiret(SIRETS);

    await vi.advanceTimersByTimeAsync(6_999);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    await expect(adresses).resolves.toEqual({ adresses: ADRESSES, invalidSirets: [] });
  });

  it("attend une minute après une 429 qui n'annonce aucun délai", async () => {
    fetchMock
      .mockResolvedValueOnce(tooManyRequests())
      .mockResolvedValueOnce(Response.json(ADRESSES_RESPONSE));

    const adresses = createService().findAdressesBySiret(SIRETS);

    await vi.advanceTimersByTimeAsync(RATE_LIMIT_WINDOW_MS - 1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    await expect(adresses).resolves.toEqual({ adresses: ADRESSES, invalidSirets: [] });
  });

  it("abandonne après une seconde 429", async () => {
    fetchMock.mockResolvedValueOnce(tooManyRequests()).mockResolvedValueOnce(tooManyRequests());

    const adresses = expect(createService().findAdressesBySiret(SIRETS)).rejects.toThrow(
      "Sirene a répondu 429",
    );

    await vi.advanceTimersByTimeAsync(RATE_LIMIT_WINDOW_MS);
    await adresses;
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("lève une exception quand Sirene répond une autre erreur", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: HttpStatus.SERVICE_UNAVAILABLE }));

    await expect(createService().findAdressesBySiret(SIRETS)).rejects.toThrow(
      "Sirene a répondu 503",
    );
  });
});
