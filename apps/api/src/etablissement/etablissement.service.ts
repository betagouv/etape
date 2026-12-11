import { HttpStatus, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { SearchEtablissementsResponse } from "@etape/api-contract";

import { RateLimitedCaller } from "../common/rate-limited-caller.js";
import type { Env } from "../config/env.js";
import type { FoundAdressesEtablissement } from "./etablissement.types.js";
import {
  buildSireneAdressesRequestBody,
  buildSireneSearchUrl,
  sireneAdressesResponseSchema,
  sireneSearchResponseSchema,
  toAdressesEtablissement,
  toSearchEtablissementsResponse,
} from "./sirene.js";

/** Au-delà, le front affiche « ne répond pas » plutôt que de laisser la personne attendre. */
const SIRENE_TIMEOUT_MS = 5_000;

// Une réponse de 1 000 établissements arrive en 1 s environ.
const SIRENE_ADRESSES_TIMEOUT_MS = 30_000;

// Sirene accepte 30 appels par minute : les appels en série s'espacent de 2 s.
const MIN_ADRESSES_CALL_INTERVAL_MS = 2_000;

// Attente après une 429 qui n'annonce aucun délai : la durée de la fenêtre du quota.
const RATE_LIMIT_WINDOW_MS = 60_000;

const NO_ETABLISSEMENT: SearchEtablissementsResponse = {
  etablissementCount: 0,
  etablissements: [],
};

const NO_ADRESSE: FoundAdressesEtablissement = { adresses: [], invalidSirets: [] };

/** Recherche dans le répertoire Sirene de l'Insee, que seule l'API peut appeler avec sa clé. */
@Injectable()
export class EtablissementService {
  private readonly adressesCaller = new RateLimitedCaller({
    minIntervalMs: MIN_ADRESSES_CALL_INTERVAL_MS,
    defaultRetryDelayMs: RATE_LIMIT_WINDOW_MS,
  });

  constructor(private readonly config: ConfigService<Env, true>) {}

  async searchEtablissements(search: string): Promise<SearchEtablissementsResponse> {
    const url = buildSireneSearchUrl(this.config.get("API_SIRENE_URL", { infer: true }), search);
    if (!url) return NO_ETABLISSEMENT;

    const response = await fetch(url, {
      headers: { "X-INSEE-Api-Key-Integration": this.config.get("INSEE_API_KEY", { infer: true }) },
      signal: AbortSignal.timeout(SIRENE_TIMEOUT_MS),
    });

    // Sirene répond 404 à une recherche sans résultat.
    if (response.status === HttpStatus.NOT_FOUND) return NO_ETABLISSEMENT;
    if (!response.ok) throw new Error(`Sirene a répondu ${response.status}`);

    return toSearchEtablissementsResponse(sireneSearchResponseSchema.parse(await response.json()));
  }

  /**
   * Adresse et statut de diffusion des établissements `sirets`, 1 000 par appel au plus. Un SIRET
   * que Sirene ne connaît pas est absent de la réponse, un établissement illisible est écarté et
   * signalé. Fait pour une série d'appels : deux appels s'espacent de 2 s, et une 429 est retentée
   * une fois, après le délai qu'elle annonce.
   */
  async findAdressesBySiret(sirets: string[]): Promise<FoundAdressesEtablissement> {
    if (sirets.length === 0) return NO_ADRESSE;

    const body = buildSireneAdressesRequestBody(sirets);
    const response = await this.adressesCaller.call(() =>
      fetch(`${this.config.get("API_SIRENE_URL", { infer: true })}/siret`, {
        method: "POST",
        headers: {
          "X-INSEE-Api-Key-Integration": this.config.get("INSEE_API_KEY", { infer: true }),
        },
        body,
        signal: AbortSignal.timeout(SIRENE_ADRESSES_TIMEOUT_MS),
      }),
    );

    // Sirene répond 404 quand aucun des SIRET n'existe.
    if (response.status === HttpStatus.NOT_FOUND) return NO_ADRESSE;
    if (!response.ok) throw new Error(`Sirene a répondu ${response.status}`);

    return toAdressesEtablissement(sireneAdressesResponseSchema.parse(await response.json()));
  }
}
