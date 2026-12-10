import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import { readFirstZipEntry } from "../common/zip-entry.js";
import type { Env } from "../config/env.js";
import {
  REPERTOIRE_CERTIFICATION,
  type CertificationExport,
  type ImportedCertification,
  type RepertoireCertification,
} from "./certification.types.js";
import {
  buildExportResourcesUrl,
  exportResourcesResponseSchema,
  findLatestExport,
  parseCertifications,
} from "./france-competences.js";

const REQUEST_TIMEOUT_MS = 60_000;
// Le zip du RNCP pèse 76 Mo.
const DOWNLOAD_TIMEOUT_MS = 300_000;

/** Exports quotidiens du RNCP et du RS que France compétences publie sur data.gouv, sans clé. */
@Injectable()
export class FranceCompetencesClient {
  constructor(private readonly config: ConfigService<Env, true>) {}

  async fetchCertifications(): Promise<CertificationExport> {
    const fileNames: string[] = [];
    const certifications: ImportedCertification[][] = [];

    // L'un après l'autre : un seul fichier en cours de lecture à la fois.
    for (const repertoire of Object.values(REPERTOIRE_CERTIFICATION)) {
      const { fileName, url } = await this.findLatestExport(repertoire);
      const response = await this.get(url, DOWNLOAD_TIMEOUT_MS);
      if (!response.body) throw new Error(`data.gouv a rendu ${fileName} sans contenu`);

      fileNames.push(fileName);
      certifications.push(await parseCertifications(readFirstZipEntry(response.body)));
    }

    return { fileNames, certifications: certifications.flat() };
  }

  private async findLatestExport(
    repertoire: RepertoireCertification,
  ): Promise<{ fileName: string; url: URL }> {
    const resourcesUrl = buildExportResourcesUrl(
      this.config.get("FRANCE_COMPETENCES_RESOURCES_URL", { infer: true }),
      repertoire,
    );
    const resources = exportResourcesResponseSchema.parse(
      await (await this.get(resourcesUrl, REQUEST_TIMEOUT_MS)).json(),
    );

    return findLatestExport(resources, repertoire, new Date());
  }

  private async get(url: URL, timeoutMs: number): Promise<Response> {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) throw new Error(`data.gouv a répondu ${response.status}`);

    return response;
  }
}
