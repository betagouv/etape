import { buildRoutePath, getDossier, type Dossier } from "@etape/api-contract";
import { queryOptions, type DataTag, type UseQueryOptions } from "@tanstack/react-query";

import { httpClient } from "@/lib/clients";

/** Au-delà, une requête sur un dossier échoue au lieu de faire attendre sans fin. */
export const DOSSIER_REQUEST_TIMEOUT_MS = 10_000;

type DossierQueryKey = readonly ["dossier", string];

/** La requête qui lit un dossier, et sa clé de cache. */
export type DossierQueryOptions = UseQueryOptions<Dossier, Error, Dossier, DossierQueryKey> & {
  queryKey: DataTag<DossierQueryKey, Dossier, Error>;
};

async function fetchDossier(id: string): Promise<Dossier> {
  const response = await httpClient.get<unknown>(buildRoutePath(getDossier, { params: { id } }), {
    timeout: DOSSIER_REQUEST_TIMEOUT_MS,
  });
  return getDossier.response.parse(response.data);
}

/** Un dossier du bénéficiaire connecté. */
export function createDossierQueryOptions(id: string): DossierQueryOptions {
  return queryOptions({
    queryKey: ["dossier", id] as const,
    queryFn: () => fetchDossier(id),
    // Le type ne change jamais, et aucun écran ne fait encore évoluer le statut.
    staleTime: Infinity,
    // Comme la session : hors ligne, la requête échoue au lieu d'attendre sans fin.
    networkMode: "always",
  });
}
