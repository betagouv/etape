import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { STATUT_DOSSIER, TYPE_PROJET } from "@etape/api-contract";
import { describe, expect, it } from "vitest";

import { FakeDossierRepository } from "./dossier.repository.fake.js";
import { DossierService } from "./dossier.service.js";

const ACCOUNT_ID = "3b6f0c1e-58c5-4f0a-9a52-0d6f0e7f1a01";
const OTHER_ACCOUNT_ID = "3b6f0c1e-58c5-4f0a-9a52-0d6f0e7f1a02";
const UNKNOWN_ID = "3b6f0c1e-58c5-4f0a-9a52-0d6f0e7f1a03";
const EMAIL_CONSEILLER = "m.dupont@cep-exemple.fr";

function createService(): { service: DossierService; repository: FakeDossierRepository } {
  const repository = new FakeDossierRepository();
  return { service: new DossierService(repository), repository };
}

describe("DossierService", () => {
  it.each(Object.values(TYPE_PROJET))(
    "crée un brouillon rattaché au compte, avec l'e-mail du conseiller : %s",
    async (typeProjet) => {
      const { service, repository } = createService();

      const dossier = await service.createDossier(ACCOUNT_ID, {
        typeProjet,
        emailConseiller: EMAIL_CONSEILLER,
      });

      expect(repository.dossiers.get(dossier.id)).toEqual({
        id: dossier.id,
        accountId: ACCOUNT_ID,
        typeProjet,
        statut: STATUT_DOSSIER.BROUILLON,
        emailConseiller: EMAIL_CONSEILLER,
      });
    },
  );

  it("crée un dossier sans e-mail de conseiller", async () => {
    const { service } = createService();

    const dossier = await service.createDossier(ACCOUNT_ID, { typeProjet: TYPE_PROJET.FORMATION });

    expect(dossier.emailConseiller).toBeUndefined();
  });

  it("laisse un même compte créer plusieurs dossiers du même type", async () => {
    const { service, repository } = createService();

    await service.createDossier(ACCOUNT_ID, { typeProjet: TYPE_PROJET.FORMATION });
    await service.createDossier(ACCOUNT_ID, { typeProjet: TYPE_PROJET.FORMATION });

    expect(repository.dossiers.size).toBe(2);
  });

  it("rend son dossier au compte qui l'a créé", async () => {
    const { service } = createService();
    const created = await service.createDossier(ACCOUNT_ID, { typeProjet: TYPE_PROJET.FORMATION });

    await expect(service.findDossier(ACCOUNT_ID, created.id)).resolves.toEqual(created);
  });

  it("refuse à un compte le dossier d'un autre", async () => {
    const { service } = createService();
    const created = await service.createDossier(ACCOUNT_ID, { typeProjet: TYPE_PROJET.FORMATION });

    await expect(service.findDossier(OTHER_ACCOUNT_ID, created.id)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it("signale un dossier inconnu", async () => {
    const { service } = createService();

    await expect(service.findDossier(ACCOUNT_ID, UNKNOWN_ID)).rejects.toThrow(NotFoundException);
  });
});
