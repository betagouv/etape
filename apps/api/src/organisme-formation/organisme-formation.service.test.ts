import { STATUT_DIFFUSION } from "@etape/api-contract";
import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Env } from "../config/env.js";
import { EtablissementService } from "../etablissement/etablissement.service.js";
import { fakeAdresse } from "../etablissement/adresse-etablissement.fake.js";
import type { FoundAdresseEtablissement } from "../etablissement/etablissement.types.js";
import { ListePubliqueClient } from "./liste-publique.client.js";
import { FakeOrganismeFormationRepository } from "./organisme-formation.repository.fake.js";
import { OrganismeFormationService } from "./organisme-formation.service.js";
import {
  ORIGINE_ADRESSE,
  TYPE_CHANGEMENT,
  type ImportedOrganismeFormation,
} from "./organisme-formation.types.js";

const CONTROLE: ImportedOrganismeFormation = {
  numeroDeclarationActivite: "11756782875",
  previousNumerosDeclarationActivite: [],
  denomination: "01 CONTROLE",
  siret: "33506030700097",
  adresse: fakeAdresse({ voie: "4 ALLEE DU CARRE", codePostal: "92230", commune: "GENNEVILLIERS" }),
  codeRegion: "11",
  isQualiopiActionFormation: true,
  isQualiopiBilanCompetences: false,
  isQualiopiVae: false,
  isQualiopiApprentissage: false,
};

const FORMA_LYON: ImportedOrganismeFormation = {
  ...CONTROLE,
  numeroDeclarationActivite: "84691234569",
  denomination: "FORMA LYON",
  siret: "91234567800011",
  adresse: null,
  codeRegion: "84",
};

const GRETA: ImportedOrganismeFormation = {
  ...FORMA_LYON,
  numeroDeclarationActivite: "26210000021",
  denomination: "GRETA 21",
  siret: "19210000100015",
  codeRegion: "27",
};

const LYON: FoundAdresseEtablissement = {
  siret: FORMA_LYON.siret,
  adresse: fakeAdresse({ voie: "12 RUE DE LA REPUBLIQUE", codePostal: "69002", commune: "LYON" }),
  statutDiffusion: STATUT_DIFFUSION.DIFFUSIBLE,
};

function setup() {
  const config = new ConfigService<Env, true>({});
  const client = new ListePubliqueClient(config);
  const etablissementService = new EtablissementService(config);
  const repository = new FakeOrganismeFormationRepository();

  return {
    repository,
    service: new OrganismeFormationService(client, etablissementService, repository),
    fetchListePublique: vi.spyOn(client, "fetchListePublique"),
    // Sirene ne connaît aucun SIRET, sauf réponse préparée par le test.
    findAdressesBySiret: vi
      .spyOn(etablissementService, "findAdressesBySiret")
      .mockResolvedValue({ adresses: [], invalidSirets: [] }),
  };
}

async function importListe(
  { service, fetchListePublique }: ReturnType<typeof setup>,
  organismesFormation: ImportedOrganismeFormation[],
  invalidRowCount = 0,
): Promise<void> {
  fetchListePublique.mockResolvedValueOnce({ organismesFormation, invalidRowCount });
  await service.syncOrganismesFormation();
}

describe("OrganismeFormationService : import", () => {
  const log = vi.spyOn(Logger.prototype, "log");

  beforeEach(() => {
    log.mockImplementation(() => undefined);
  });

  afterEach(() => {
    log.mockReset();
  });

  it("importe les organismes de la liste, avec l'origine de leur adresse", async () => {
    const context = setup();

    await importListe(context, [CONTROLE, FORMA_LYON]);

    expect(context.repository.findByNumero("11756782875")).toMatchObject({
      ...CONTROLE,
      origineAdresse: ORIGINE_ADRESSE.LISTE_PUBLIQUE,
      isRetire: false,
    });
    expect(context.repository.findByNumero("84691234569")).toMatchObject({
      ...FORMA_LYON,
      origineAdresse: null,
    });
  });

  it("ne journalise que des compteurs, jamais une dénomination", async () => {
    const context = setup();
    await importListe(context, [CONTROLE, FORMA_LYON, GRETA]);
    log.mockClear();

    await importListe(context, [{ ...CONTROLE, siret: "33506030700105" }, GRETA], 1);

    expect(log.mock.calls).toEqual([
      [
        "Organismes de formation importés : 2 dans la liste, 1 lignes illisibles, 0 renumérotés, 1 retirés, 1 changements.",
      ],
      [
        "Adresses des organismes de formation vérifiées dans Sirene : 1 organismes, 1 au SIRET inconnu, 0 à l'établissement illisible, 0 changements.",
      ],
    ]);
  });

  it("marque retiré un organisme sorti de la liste, puis le rend à la liste s'il y revient", async () => {
    const context = setup();
    await importListe(context, [CONTROLE, FORMA_LYON, GRETA]);

    await importListe(context, [CONTROLE, GRETA]);
    expect(context.repository.findByNumero("84691234569")?.isRetire).toBe(true);

    await importListe(context, [CONTROLE, FORMA_LYON, GRETA]);
    expect(context.repository.findByNumero("84691234569")?.isRetire).toBe(false);
    expect(context.repository.organismesFormation.size).toBe(3);
  });

  it("garde la même ligne à un organisme qui change de numéro, et le note au journal", async () => {
    const context = setup();
    await importListe(context, [CONTROLE, FORMA_LYON]);
    const id = context.repository.findByNumero("84691234569")?.id;

    await importListe(context, [
      CONTROLE,
      {
        ...FORMA_LYON,
        numeroDeclarationActivite: "93130000013",
        previousNumerosDeclarationActivite: ["84691234569"],
      },
    ]);

    expect(context.repository.findByNumero("93130000013")).toMatchObject({ id, isRetire: false });
    expect(context.repository.findByNumero("84691234569")).toBeUndefined();
    expect(context.repository.changements).toEqual([
      {
        organismeFormationId: id,
        typeChangement: TYPE_CHANGEMENT.NUMERO_DECLARATION_ACTIVITE,
        previousValue: "84691234569",
        newValue: "93130000013",
      },
    ]);
  });

  it("refuse une liste vide, sans rien écrire", async () => {
    const context = setup();
    await importListe(context, [CONTROLE]);

    await expect(importListe(context, [], 3)).rejects.toThrow(
      "Liste publique des organismes de formation incomplète : 0 organismes lus, 3 lignes illisibles, 1 en base",
    );
    expect(context.repository.findByNumero("11756782875")?.isRetire).toBe(false);
  });

  it("refuse une liste deux fois plus courte que la base, sans rien retirer", async () => {
    const context = setup();
    await importListe(context, [CONTROLE, FORMA_LYON, GRETA]);

    await expect(importListe(context, [CONTROLE])).rejects.toThrow(
      "Liste publique des organismes de formation incomplète",
    );
    expect(context.repository.findByNumero("26210000021")?.isRetire).toBe(false);
  });
});

describe("OrganismeFormationService : adresses de Sirene", () => {
  const CHECKED_AT = new Date("2026-11-30T05:00:00.000Z");

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(CHECKED_AT);
    vi.spyOn(Logger.prototype, "log").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("demande à Sirene les seuls organismes dont la liste ne donne pas l'adresse, et la leur écrit", async () => {
    const context = setup();
    context.findAdressesBySiret.mockResolvedValueOnce({ adresses: [LYON], invalidSirets: [] });

    await importListe(context, [CONTROLE, FORMA_LYON]);

    expect(context.findAdressesBySiret).toHaveBeenCalledExactlyOnceWith([FORMA_LYON.siret]);
    expect(context.repository.findByNumero("84691234569")).toMatchObject({
      adresse: fakeAdresse({
        voie: "12 RUE DE LA REPUBLIQUE",
        codePostal: "69002",
        commune: "LYON",
      }),
      origineAdresse: ORIGINE_ADRESSE.SIRENE,
      statutDiffusion: STATUT_DIFFUSION.DIFFUSIBLE,
      sireneCheckedAt: CHECKED_AT,
    });
    expect(context.repository.changements).toEqual([]);
  });

  it("ne demande qu'une fois un SIRET que deux organismes partagent", async () => {
    const context = setup();

    await importListe(context, [FORMA_LYON, { ...GRETA, siret: FORMA_LYON.siret }]);

    expect(context.findAdressesBySiret).toHaveBeenCalledExactlyOnceWith([FORMA_LYON.siret]);
  });

  it("note au journal l'adresse que Sirene rend différente au passage suivant", async () => {
    const context = setup();
    context.findAdressesBySiret.mockResolvedValueOnce({ adresses: [LYON], invalidSirets: [] });
    await importListe(context, [FORMA_LYON]);
    const id = context.repository.findByNumero("84691234569")?.id;

    context.findAdressesBySiret.mockResolvedValueOnce({
      adresses: [
        {
          ...LYON,
          adresse: fakeAdresse({
            voie: "3 QUAI CLAUDE BERNARD",
            codePostal: "69007",
            commune: "LYON",
          }),
        },
      ],
      invalidSirets: [],
    });
    await importListe(context, [FORMA_LYON]);

    expect(context.repository.changements).toEqual([
      {
        organismeFormationId: id,
        typeChangement: TYPE_CHANGEMENT.ADRESSE,
        previousValue: "12 RUE DE LA REPUBLIQUE 69002 LYON",
        newValue: "3 QUAI CLAUDE BERNARD 69007 LYON",
      },
    ]);
  });

  it("garde la liste importée quand Sirene échoue, et redemande au passage suivant", async () => {
    const context = setup();
    context.findAdressesBySiret.mockRejectedValueOnce(new Error("Sirene a répondu 503"));

    await expect(importListe(context, [CONTROLE, FORMA_LYON])).rejects.toThrow(
      "Sirene a répondu 503",
    );
    expect(context.repository.organismesFormation.size).toBe(2);
    expect(context.repository.findByNumero("84691234569")?.sireneCheckedAt).toBeNull();

    context.findAdressesBySiret.mockResolvedValueOnce({ adresses: [LYON], invalidSirets: [] });
    await importListe(context, [CONTROLE, FORMA_LYON]);

    expect(context.repository.findByNumero("84691234569")?.adresse?.commune).toBe("LYON");
  });

  it("redemande dès la nuit suivante l'organisme qui a changé de SIRET et dont Sirene rend l'établissement illisible", async () => {
    const MOVED = { ...FORMA_LYON, siret: "91234567800029" };
    const MARSEILLE: FoundAdresseEtablissement = {
      ...LYON,
      siret: MOVED.siret,
      adresse: fakeAdresse({ voie: "3 QUAI DU PORT", codePostal: "13002", commune: "MARSEILLE" }),
    };
    const context = setup();
    context.findAdressesBySiret.mockResolvedValueOnce({ adresses: [LYON], invalidSirets: [] });
    await importListe(context, [FORMA_LYON]);

    context.findAdressesBySiret.mockResolvedValueOnce({
      adresses: [],
      invalidSirets: [MOVED.siret],
    });
    await importListe(context, [MOVED]);

    expect(context.repository.findByNumero("84691234569")).toMatchObject({
      siret: MOVED.siret,
      adresse: expect.objectContaining({ commune: "LYON" }),
      sireneCheckedAt: null,
    });

    context.findAdressesBySiret.mockResolvedValueOnce({ adresses: [MARSEILLE], invalidSirets: [] });
    await importListe(context, [MOVED]);

    expect(context.findAdressesBySiret).toHaveBeenLastCalledWith([MOVED.siret]);
    expect(context.repository.findByNumero("84691234569")).toMatchObject({
      adresse: expect.objectContaining({ commune: "MARSEILLE" }),
      origineAdresse: ORIGINE_ADRESSE.SIRENE,
    });
  });

  it("garde son adresse à l'organisme dont Sirene rend l'établissement illisible, et vérifie les autres", async () => {
    const NEXT_CHECKED_AT = new Date("2026-12-01T05:00:00.000Z");
    const DIJON: FoundAdresseEtablissement = {
      ...LYON,
      siret: GRETA.siret,
      adresse: fakeAdresse({ voie: "15 RUE DE LA LIBERTE", codePostal: "21000", commune: "DIJON" }),
    };
    const context = setup();
    context.findAdressesBySiret.mockResolvedValueOnce({ adresses: [LYON], invalidSirets: [] });
    await importListe(context, [FORMA_LYON, GRETA]);

    vi.setSystemTime(NEXT_CHECKED_AT);
    context.findAdressesBySiret.mockResolvedValueOnce({
      adresses: [DIJON],
      invalidSirets: [FORMA_LYON.siret],
    });
    await importListe(context, [FORMA_LYON, GRETA]);

    expect(context.repository.findByNumero("84691234569")).toMatchObject({
      adresse: expect.objectContaining({ voie: "12 RUE DE LA REPUBLIQUE", commune: "LYON" }),
      origineAdresse: ORIGINE_ADRESSE.SIRENE,
      sireneCheckedAt: NEXT_CHECKED_AT,
    });
    expect(context.repository.findByNumero("26210000021")).toMatchObject({
      adresse: expect.objectContaining({ commune: "DIJON" }),
      sireneCheckedAt: NEXT_CHECKED_AT,
    });
    expect(context.repository.changements).toEqual([]);
    expect(vi.mocked(Logger.prototype.log)).toHaveBeenLastCalledWith(
      "Adresses des organismes de formation vérifiées dans Sirene : 2 organismes, 0 au SIRET inconnu, 1 à l'établissement illisible, 0 changements.",
    );
  });
});

describe("OrganismeFormationService : premier remplissage", () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, "log").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("importe la liste quand la base est vide", async () => {
    const context = setup();
    context.fetchListePublique.mockResolvedValueOnce({
      organismesFormation: [CONTROLE],
      invalidRowCount: 0,
    });

    await context.service.syncOrganismesFormationIfEmpty();

    expect(context.repository.organismesFormation.size).toBe(1);
  });

  it("ne télécharge rien dès qu'un organisme est en base", async () => {
    const context = setup();
    await importListe(context, [CONTROLE]);
    context.fetchListePublique.mockClear();

    await context.service.syncOrganismesFormationIfEmpty();

    expect(context.fetchListePublique).not.toHaveBeenCalled();
  });
});

describe("OrganismeFormationService : recherche d'un organisme", () => {
  const AFPA_MONTREUIL: ImportedOrganismeFormation = {
    ...CONTROLE,
    numeroDeclarationActivite: "11930000093",
    denomination: "AFPA ACCÈS À L'EMPLOI",
    siret: "82422814200108",
    adresse: fakeAdresse({ voie: "3 RUE FRANKLIN", codePostal: "93100", commune: "MONTREUIL" }),
  };
  const AFPA_RENNES: ImportedOrganismeFormation = {
    ...AFPA_MONTREUIL,
    numeroDeclarationActivite: "53350000035",
    siret: "82422814200207",
    adresse: fakeAdresse({
      voie: "6 AVENUE DU HAUT SANCE",
      codePostal: "35000",
      commune: "RENNES",
    }),
    codeRegion: "53",
  };
  const CENTRE_AFPA: ImportedOrganismeFormation = {
    ...AFPA_RENNES,
    numeroDeclarationActivite: "53350000043",
    denomination: "CENTRE AFPA",
    siret: "82422814200306",
  };

  async function setupWith(
    organismesFormation: ImportedOrganismeFormation[],
  ): Promise<ReturnType<typeof setup>> {
    const context = setup();
    vi.spyOn(Logger.prototype, "log").mockImplementation(() => undefined);
    await importListe(context, organismesFormation);

    return context;
  }

  const numeros = ({
    organismesFormation,
  }: Awaited<ReturnType<OrganismeFormationService["searchOrganismesFormation"]>>): string[] =>
    organismesFormation.map(({ numeroDeclarationActivite }) => numeroDeclarationActivite);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("trouve un organisme par ses mots et sa commune, quels que soient l'ordre, les accents et la casse", async () => {
    const { service } = await setupWith([AFPA_MONTREUIL, AFPA_RENNES, CONTROLE]);

    await expect(service.searchOrganismesFormation("  montreuil   Acces ")).resolves.toEqual({
      organismeFormationCount: 1,
      organismesFormation: [
        {
          numeroDeclarationActivite: "11930000093",
          siret: "82422814200108",
          denomination: "AFPA ACCÈS À L'EMPLOI",
          adresse: fakeAdresse({
            voie: "3 RUE FRANKLIN",
            codePostal: "93100",
            commune: "MONTREUIL",
          }),
          statutDiffusion: null,
          isQualiopiActionFormation: true,
        },
      ],
    });
  });

  it("trouve un organisme par son SIRET tapé avec des espaces, son numéro de déclaration ou son code postal", async () => {
    const { service } = await setupWith([AFPA_MONTREUIL, AFPA_RENNES, CONTROLE]);

    expect(numeros(await service.searchOrganismesFormation("335 060 307 00097"))).toEqual([
      "11756782875",
    ]);
    expect(numeros(await service.searchOrganismesFormation("53350000035"))).toEqual([
      "53350000035",
    ]);
    expect(numeros(await service.searchOrganismesFormation("afpa 93100"))).toEqual(["11930000093"]);
  });

  it("place d'abord la dénomination qui commence par le premier mot, puis trie par dénomination et commune", async () => {
    const { service } = await setupWith([CENTRE_AFPA, AFPA_RENNES, AFPA_MONTREUIL]);

    expect(numeros(await service.searchOrganismesFormation("afpa"))).toEqual([
      "11930000093",
      "53350000035",
      "53350000043",
    ]);
  });

  it("trouve une commune en « Saint », que la liste l'abrège ou que Sirene l'écrive en entier", async () => {
    const fromListe = {
      ...AFPA_RENNES,
      numeroDeclarationActivite: "84420000042",
      adresse: fakeAdresse({
        voie: "1 RUE DE LA GARE",
        codePostal: "42000",
        commune: "ST ETIENNE",
      }),
    };
    const fromSirene = {
      ...AFPA_RENNES,
      numeroDeclarationActivite: "84420000059",
      adresse: fakeAdresse({
        numeroVoie: "1",
        voie: "RUE DE LA GARE",
        codePostal: "42000",
        commune: "SAINT-ETIENNE",
        codeCommune: "42218",
      }),
    };
    const { service } = await setupWith([fromListe, fromSirene, AFPA_MONTREUIL]);

    // Même dénomination : « SAINT-ETIENNE » se range avant « ST ETIENNE ».
    for (const search of ["afpa saint-etienne", "afpa saint etienne", "afpa st etienne"]) {
      expect(numeros(await service.searchOrganismesFormation(search))).toEqual([
        "84420000059",
        "84420000042",
      ]);
    }
  });

  it("ne propose plus un organisme retiré de la liste", async () => {
    const context = await setupWith([AFPA_MONTREUIL, AFPA_RENNES, CONTROLE]);
    await importListe(context, [AFPA_MONTREUIL, CONTROLE]);

    expect(numeros(await context.service.searchOrganismesFormation("afpa"))).toEqual([
      "11930000093",
    ]);
  });

  it("compte tous les organismes trouvés et n'en rend que vingt", async () => {
    const many = Array.from({ length: 25 }, (_, index) => ({
      ...AFPA_RENNES,
      numeroDeclarationActivite: `533500001${String(index).padStart(2, "0")}`,
    }));
    const { service } = await setupWith(many);

    const result = await service.searchOrganismesFormation("afpa");

    expect(result.organismeFormationCount).toBe(25);
    expect(result.organismesFormation).toHaveLength(20);
  });

  it("n'interroge pas la base sans aucun mot", async () => {
    const { service, repository } = await setupWith([AFPA_MONTREUIL]);
    const search = vi.spyOn(repository, "searchOrganismesFormation");

    await expect(service.searchOrganismesFormation("   ")).resolves.toEqual({
      organismeFormationCount: 0,
      organismesFormation: [],
    });
    expect(search).not.toHaveBeenCalled();
  });
});
