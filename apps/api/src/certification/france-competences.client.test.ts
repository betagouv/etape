import { HttpStatus } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createStreamedZip } from "../common/zip-entry.fake.js";
import type { Env } from "../config/env.js";
import { REPERTOIRE_CERTIFICATION, STATUT_CERTIFICATION } from "./certification.types.js";
import { FranceCompetencesClient } from "./france-competences.client.js";
import { buildExportResourcesUrl } from "./france-competences.js";

const FRANCE_COMPETENCES_RESOURCES_URL = "https://data.test/api/2/datasets/rncp/resources";
const RNCP_FILE_NAME = "export-fiches-rncp-v4-1-2026-12-03.zip";
const RS_FILE_NAME = "export-fiches-rs-v4-1-2026-12-03.zip";
const NOW = new Date("2026-12-03T03:00:00.000Z");
const DATE_ONLY = ["Date"] as const;

function resources(fileName: string): Response {
  return Response.json({
    data: [
      {
        title: fileName,
        url: `https://static.data.test/${fileName}`,
        last_modified: "2026-12-03T02:01:53.768000+00:00",
      },
    ],
  });
}

function exportZip(fiche: string): Response {
  return new Response(
    createStreamedZip(
      "export_fiches_2026-12-03.xml",
      `<?xml version="1.0" encoding="UTF-8"?><FICHES>${fiche}</FICHES>`,
    ),
  );
}

const RNCP_ZIP_FICHE = `
  <FICHE>
    <NUMERO_FICHE>RNCP42950</NUMERO_FICHE>
    <INTITULE>CQP Boulanger</INTITULE>
    <NOMENCLATURE_EUROPE><NIVEAU>NIV3</NIVEAU></NOMENCLATURE_EUROPE>
    <CERTIFICATEURS>
      <CERTIFICATEUR>
        <SIRET_CERTIFICATEUR>78435466400029</SIRET_CERTIFICATEUR>
        <NOM_CERTIFICATEUR>FEDERATION ENTREPRISES BOULANGERIE</NOM_CERTIFICATEUR>
        <ETAT_CERTIFICATEUR>Actif</ETAT_CERTIFICATEUR>
      </CERTIFICATEUR>
    </CERTIFICATEURS>
    <ACTIF>Oui</ACTIF>
  </FICHE>`;

const RS_ZIP_FICHE = `
  <FICHE>
    <NUMERO_FICHE>RS5547</NUMERO_FICHE>
    <INTITULE>Instructeur ULM</INTITULE>
    <ACTIF>Non</ACTIF>
  </FICHE>`;

const fetchMock = vi.fn<typeof fetch>();

function createClient(): FranceCompetencesClient {
  const values: Partial<Env> = { FRANCE_COMPETENCES_RESOURCES_URL };
  return new FranceCompetencesClient(new ConfigService<Env, true>(values));
}

describe("FranceCompetencesClient", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    // L'horloge seule : le délai d'attente d'une requête reste réel.
    vi.useFakeTimers({ now: NOW, toFake: [...DATE_ONLY] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it("télécharge le dernier export du RNCP puis celui du RS, et en lit les fiches", async () => {
    fetchMock
      .mockResolvedValueOnce(resources(RNCP_FILE_NAME))
      .mockResolvedValueOnce(exportZip(RNCP_ZIP_FICHE))
      .mockResolvedValueOnce(resources(RS_FILE_NAME))
      .mockResolvedValueOnce(exportZip(RS_ZIP_FICHE));

    await expect(createClient().fetchCertifications()).resolves.toEqual({
      fileNames: [RNCP_FILE_NAME, RS_FILE_NAME],
      certifications: [
        {
          numeroFiche: "RNCP42950",
          repertoire: REPERTOIRE_CERTIFICATION.RNCP,
          intitule: "CQP Boulanger",
          abrege: null,
          niveau: 3,
          statut: STATUT_CERTIFICATION.ACTIVE,
          certificateurs: [
            {
              siret: "78435466400029",
              nom: "FEDERATION ENTREPRISES BOULANGERIE",
              isInactif: false,
            },
          ],
        },
        {
          numeroFiche: "RS5547",
          repertoire: REPERTOIRE_CERTIFICATION.RS,
          intitule: "Instructeur ULM",
          abrege: null,
          niveau: null,
          statut: STATUT_CERTIFICATION.INACTIVE,
          certificateurs: [],
        },
      ],
    });

    const urls = fetchMock.mock.calls.map(([url]) => String(url));
    expect(urls).toEqual([
      String(
        buildExportResourcesUrl(FRANCE_COMPETENCES_RESOURCES_URL, REPERTOIRE_CERTIFICATION.RNCP),
      ),
      `https://static.data.test/${RNCP_FILE_NAME}`,
      String(
        buildExportResourcesUrl(FRANCE_COMPETENCES_RESOURCES_URL, REPERTOIRE_CERTIFICATION.RS),
      ),
      `https://static.data.test/${RS_FILE_NAME}`,
    ]);
    for (const [, init] of fetchMock.mock.calls) expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("ne télécharge rien quand la liste des ressources échoue", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: HttpStatus.SERVICE_UNAVAILABLE }));

    await expect(createClient().fetchCertifications()).rejects.toThrow("data.gouv a répondu 503");

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("signale un export introuvable", async () => {
    fetchMock
      .mockResolvedValueOnce(resources(RNCP_FILE_NAME))
      .mockResolvedValueOnce(new Response(null, { status: HttpStatus.NOT_FOUND }));

    await expect(createClient().fetchCertifications()).rejects.toThrow("data.gouv a répondu 404");
  });

  it("ne rend rien quand l'export du RS manque : pas d'import à moitié", async () => {
    fetchMock
      .mockResolvedValueOnce(resources(RNCP_FILE_NAME))
      .mockResolvedValueOnce(exportZip(RNCP_ZIP_FICHE))
      .mockResolvedValueOnce(Response.json({ data: [] }));

    await expect(createClient().fetchCertifications()).rejects.toThrow(
      "Aucun export XML du RS sur data.gouv",
    );
  });

  it("ne télécharge pas un export de plus de 7 jours", async () => {
    vi.setSystemTime(new Date("2026-12-11T03:00:00.000Z"));
    fetchMock.mockResolvedValueOnce(resources(RNCP_FILE_NAME));

    await expect(createClient().fetchCertifications()).rejects.toThrow(
      `Le dernier export XML du RNCP sur data.gouv a plus de 7 jours : ${RNCP_FILE_NAME}`,
    );

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("refuse un export sans contenu", async () => {
    fetchMock
      .mockResolvedValueOnce(resources(RNCP_FILE_NAME))
      .mockResolvedValueOnce(new Response(null));

    await expect(createClient().fetchCertifications()).rejects.toThrow(
      `data.gouv a rendu ${RNCP_FILE_NAME} sans contenu`,
    );
  });
});
