import { HttpStatus } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { fakeAdresse } from "../etablissement/adresse-etablissement.fake.js";
import type { Env } from "../config/env.js";
import { ListePubliqueClient } from "./liste-publique.client.js";

const LISTE_ORGANISMES_FORMATION_URL = "https://liste.test/listePubliqueOF?format=csv";

const LISTE_CSV =
  "numeroDeclarationActivite;numerosDeclarationActivitePrecedent;denomination;siretEtablissementDeclarant;" +
  "adressePhysiqueOrganismeFormation.voie;adressePhysiqueOrganismeFormation.codePostal;adressePhysiqueOrganismeFormation.ville;" +
  "adressePhysiqueOrganismeFormation.codeRegion;certifications.actionsDeFormation;certifications.bilansDeCompetences;" +
  "certifications.VAE;certifications.actionsDeFormationParApprentissage;\r\n" +
  '"11756782875";"11756782875,11930571893";"01 CONTROLE";"33506030700097";"4 ALLEE DU CARRE";"92230";"GENNEVILLIERS";"11";true;false;false;false;\r\n' +
  '"84691234569";"84691234569";"FORMA LYON";"9123456780001";"";"";"";"84";;;;;';

const fetchMock = vi.fn<typeof fetch>();

function createClient(): ListePubliqueClient {
  const values: Partial<Env> = { LISTE_ORGANISMES_FORMATION_URL };
  return new ListePubliqueClient(new ConfigService<Env, true>(values));
}

describe("ListePubliqueClient", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it("télécharge la liste et en lit les organismes, lignes illisibles comptées", async () => {
    fetchMock.mockResolvedValueOnce(new Response(LISTE_CSV));

    await expect(createClient().fetchListePublique()).resolves.toEqual({
      organismesFormation: [
        {
          numeroDeclarationActivite: "11756782875",
          previousNumerosDeclarationActivite: ["11930571893"],
          denomination: "01 CONTROLE",
          siret: "33506030700097",
          adresse: fakeAdresse({
            voie: "4 ALLEE DU CARRE",
            codePostal: "92230",
            commune: "GENNEVILLIERS",
          }),
          codeRegion: "11",
          isQualiopiActionFormation: true,
          isQualiopiBilanCompetences: false,
          isQualiopiVae: false,
          isQualiopiApprentissage: false,
        },
      ],
      invalidRowCount: 1,
    });

    const [[url, init]] = fetchMock.mock.calls;
    expect(url).toBe(LISTE_ORGANISMES_FORMATION_URL);
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("écarte et compte une ligne mal formée, sans perdre les suivantes", async () => {
    const [header = "", controle = ""] = LISTE_CSV.split("\r\n");
    const extraColumn = `${controle}"en trop";"encore"`;
    const unescapedQuote = controle.replace("01 CONTROLE", '01 "CONTROLE" FORMATION');
    fetchMock.mockResolvedValueOnce(
      new Response([header, extraColumn, unescapedQuote, controle].join("\r\n")),
    );

    const liste = await createClient().fetchListePublique();

    expect(liste.organismesFormation.map(({ denomination }) => denomination)).toEqual([
      "01 CONTROLE",
    ]);
    expect(liste.invalidRowCount).toBe(2);
  });

  it("refuse une réponse en erreur", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: HttpStatus.SERVICE_UNAVAILABLE }));

    await expect(createClient().fetchListePublique()).rejects.toThrow(
      "La liste publique des organismes de formation a répondu 503",
    );
  });

  it("échoue quand le téléchargement s'interrompt en cours de lecture", async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(LISTE_CSV.slice(0, 200)));
        controller.error(new Error("connexion coupée"));
      },
    });
    fetchMock.mockResolvedValueOnce(new Response(body));

    await expect(createClient().fetchListePublique()).rejects.toThrow("connexion coupée");
  });
});
