import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fakeAdresse } from "../etablissement/adresse-etablissement.fake.js";
import type { Env } from "../config/env.js";
import { EtablissementService } from "../etablissement/etablissement.service.js";
import { ListePubliqueClient } from "./liste-publique.client.js";
import { FakeOrganismeFormationRepository } from "./organisme-formation.repository.fake.js";
import { OrganismeFormationService } from "./organisme-formation.service.js";
import { OrganismeFormationSyncTask } from "./organisme-formation.task.js";
import type { ImportedOrganismeFormation, ListePublique } from "./organisme-formation.types.js";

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

const LISTE_PUBLIQUE: ListePublique = { organismesFormation: [CONTROLE], invalidRowCount: 0 };

function setup() {
  const config = new ConfigService<Env, true>({});
  const client = new ListePubliqueClient(config);
  const etablissementService = new EtablissementService(config);
  const repository = new FakeOrganismeFormationRepository();
  vi.spyOn(etablissementService, "findAdressesBySiret").mockResolvedValue({
    adresses: [],
    invalidSirets: [],
  });

  return {
    repository,
    task: new OrganismeFormationSyncTask(
      new OrganismeFormationService(client, etablissementService, repository),
    ),
    fetchListePublique: vi.spyOn(client, "fetchListePublique").mockResolvedValue(LISTE_PUBLIQUE),
  };
}

describe("OrganismeFormationSyncTask", () => {
  const log = vi.spyOn(Logger.prototype, "log");
  const logError = vi.spyOn(Logger.prototype, "error");

  beforeEach(() => {
    log.mockImplementation(() => undefined);
    logError.mockImplementation(() => undefined);
  });

  afterEach(() => {
    log.mockReset();
    logError.mockReset();
  });

  describe("au démarrage", () => {
    it("remplit la base quand rien n'y est", async () => {
      const { task, repository } = setup();

      task.onApplicationBootstrap();

      await vi.waitFor(() => {
        expect(repository.findByNumero("11756782875")).toBeDefined();
      });
    });

    it("ne télécharge rien quand un organisme est en base", async () => {
      const { task, repository, fetchListePublique } = setup();
      await task.syncDaily();
      fetchListePublique.mockClear();
      const hasOrganismeFormation = vi.spyOn(repository, "hasOrganismeFormation");

      task.onApplicationBootstrap();

      await vi.waitFor(() => {
        expect(hasOrganismeFormation).toHaveResolved();
      });
      expect(fetchListePublique).not.toHaveBeenCalled();
    });

    it("journalise une erreur du ministère sans la lever", async () => {
      const { task, repository, fetchListePublique } = setup();
      fetchListePublique.mockRejectedValue(
        new Error("La liste publique des organismes de formation a répondu 503"),
      );

      expect(() => {
        task.onApplicationBootstrap();
      }).not.toThrow();

      await vi.waitFor(() => {
        expect(logError).toHaveBeenCalledExactlyOnceWith(
          "La synchronisation des organismes de formation a échoué.",
          expect.stringContaining("a répondu 503"),
        );
      });
      expect(repository.organismesFormation.size).toBe(0);
    });
  });

  describe("chaque jour", () => {
    it("importe la liste même quand la base est remplie", async () => {
      const { task, fetchListePublique } = setup();
      await task.syncDaily();

      await task.syncDaily();

      expect(fetchListePublique).toHaveBeenCalledTimes(2);
    });

    it("journalise une erreur du ministère sans la lever", async () => {
      const { task, fetchListePublique } = setup();
      fetchListePublique.mockRejectedValue(new Error("a répondu 503"));

      await expect(task.syncDaily()).resolves.toBeUndefined();

      expect(logError).toHaveBeenCalledOnce();
    });
  });

  describe("sans chevauchement", () => {
    it("ignore la tâche du jour pendant l'import du démarrage", async () => {
      const { task, repository, fetchListePublique } = setup();
      let publishListe: (listePublique: ListePublique) => void = () => undefined;
      fetchListePublique.mockReturnValueOnce(
        new Promise((resolve) => {
          publishListe = resolve;
        }),
      );

      task.onApplicationBootstrap();
      await vi.waitFor(() => {
        expect(fetchListePublique).toHaveBeenCalledOnce();
      });

      await task.syncDaily();

      expect(fetchListePublique).toHaveBeenCalledOnce();
      expect(log).toHaveBeenCalledWith(
        "Synchronisation des organismes de formation déjà en cours : appel ignoré.",
      );

      publishListe(LISTE_PUBLIQUE);
      await vi.waitFor(() => {
        expect(repository.organismesFormation.size).toBe(1);
      });
    });

    it("libère le verrou après une erreur", async () => {
      const { task, fetchListePublique } = setup();
      fetchListePublique.mockRejectedValueOnce(new Error("a répondu 503"));

      await task.syncDaily();
      await task.syncDaily();

      expect(fetchListePublique).toHaveBeenCalledTimes(2);
    });
  });
});
