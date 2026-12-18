import type { INestApplication } from "@nestjs/common";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { STATUT_DOSSIER, TYPE_PROJET } from "@etape/api-contract";
import type { NextFunction, Request, Response } from "express";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { FRONT, type Front } from "../auth/front.js";
import type { FrontRequest } from "../auth/front.guard.js";
import { SessionService } from "../auth/session/session.service.js";
import { createValidationPipe } from "../common/validation.pipe.js";
import { DossierController } from "./dossier.controller.js";
import { FakeDossierRepository } from "./dossier.repository.fake.js";
import { DossierRepository } from "./dossier.repository.js";
import { DossierService } from "./dossier.service.js";

const ACCOUNT_ID = "3b6f0c1e-58c5-4f0a-9a52-0d6f0e7f1a01";
const OTHER_ACCOUNT_ID = "3b6f0c1e-58c5-4f0a-9a52-0d6f0e7f1a02";

const repository = new FakeDossierRepository();
/** Le compte connecté, ou personne. */
let accountId: string | null;
let front: Front;

const sessions = {
  readSession: async () => accountId && { accountId },
  recordActivity: async (session: unknown) => session,
};

@Module({
  controllers: [DossierController],
  providers: [
    DossierService,
    { provide: DossierRepository, useValue: repository },
    { provide: SessionService, useValue: sessions },
  ],
})
class TestModule {}

describe("DossierController", () => {
  let app: INestApplication;
  let url: string;

  beforeAll(async () => {
    app = await NestFactory.create(TestModule, { logger: false });
    // Ce que fait `FrontGuard`, global dans l'app.
    app.use((request: Request, _response: Response, next: NextFunction) => {
      (request as FrontRequest).front = front;
      next();
    });
    app.useGlobalPipes(createValidationPipe());
    await app.listen(0, "127.0.0.1");
    url = `${await app.getUrl()}/dossier`;
  });

  beforeEach(() => {
    repository.dossiers.clear();
    accountId = ACCOUNT_ID;
    front = FRONT.FRONT_OFFICE;
  });

  afterAll(() => app.close());

  function post(body: unknown): Promise<globalThis.Response> {
    return fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  it("rattache le dossier au compte de la session, sans écouter le corps", async () => {
    const response = await post({
      typeProjet: TYPE_PROJET.FORMATION,
      accountId: OTHER_ACCOUNT_ID,
      statut: "ACCEPTE",
    });

    expect(response.status).toBe(201);
    const [dossier] = [...repository.dossiers.values()];
    expect(dossier).toMatchObject({ accountId: ACCOUNT_ID, statut: STATUT_DOSSIER.BROUILLON });
    expect(await response.json()).toEqual({
      id: dossier?.id,
      typeProjet: TYPE_PROJET.FORMATION,
      statut: STATUT_DOSSIER.BROUILLON,
    });
  });

  it("refuse un e-mail invalide sans rien créer", async () => {
    const response = await post({
      typeProjet: TYPE_PROJET.FORMATION,
      emailConseiller: "m.dupont@",
    });

    expect(response.status).toBe(400);
    expect(repository.dossiers.size).toBe(0);
  });

  it("ne rend un dossier qu'au compte qui l'a créé", async () => {
    const { id } = (await (await post({ typeProjet: TYPE_PROJET.FORMATION })).json()) as {
      id: string;
    };

    expect((await fetch(`${url}/${id}`)).status).toBe(200);
    accountId = OTHER_ACCOUNT_ID;
    expect((await fetch(`${url}/${id}`)).status).toBe(403);
  });

  it("exige une session", async () => {
    accountId = null;

    expect((await post({ typeProjet: TYPE_PROJET.FORMATION })).status).toBe(401);
  });

  it("refuse le back-office", async () => {
    front = FRONT.BACK_OFFICE;

    expect((await post({ typeProjet: TYPE_PROJET.FORMATION })).status).toBe(403);
    expect(repository.dossiers.size).toBe(0);
  });
});
