import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Env } from "../config/env.js";
import { EtablissementService } from "../etablissement/etablissement.service.js";
import {
  STATUT_DIFFUSION,
  type AdresseEtablissement,
} from "../etablissement/etablissement.types.js";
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
  adresse: "4 ALLEE DU CARRE",
  codePostal: "92230",
  commune: "GENNEVILLIERS",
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
  codePostal: null,
  commune: null,
  codeRegion: "84",
};

const GRETA: ImportedOrganismeFormation = {
  ...FORMA_LYON,
  numeroDeclarationActivite: "26210000021",
  denomination: "GRETA 21",
  siret: "19210000100015",
  codeRegion: "27",
};

const LYON: AdresseEtablissement = {
  siret: FORMA_LYON.siret,
  adresse: "12 RUE DE LA REPUBLIQUE",
  codePostal: "69002",
  commune: "LYON",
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
      .mockResolvedValue([]),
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
        "Adresses des organismes de formation vérifiées dans Sirene : 1 organismes, 1 au SIRET inconnu, 0 changements.",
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
    context.findAdressesBySiret.mockResolvedValueOnce([LYON]);

    await importListe(context, [CONTROLE, FORMA_LYON]);

    expect(context.findAdressesBySiret).toHaveBeenCalledExactlyOnceWith([FORMA_LYON.siret]);
    expect(context.repository.findByNumero("84691234569")).toMatchObject({
      adresse: "12 RUE DE LA REPUBLIQUE",
      codePostal: "69002",
      commune: "LYON",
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
    context.findAdressesBySiret.mockResolvedValueOnce([LYON]);
    await importListe(context, [FORMA_LYON]);
    const id = context.repository.findByNumero("84691234569")?.id;

    context.findAdressesBySiret.mockResolvedValueOnce([
      { ...LYON, adresse: "3 QUAI CLAUDE BERNARD", codePostal: "69007" },
    ]);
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

    context.findAdressesBySiret.mockResolvedValueOnce([LYON]);
    await importListe(context, [CONTROLE, FORMA_LYON]);

    expect(context.repository.findByNumero("84691234569")?.commune).toBe("LYON");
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
