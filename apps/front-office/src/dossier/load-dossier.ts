import { ApiError, HTTP_STATUS, type HttpStatus } from "@etape/api-client";
import { getDossier, type Dossier } from "@etape/api-contract";
import type { QueryClient } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";

import { createDossierQueryOptions } from "./dossier-query";

/** Absent, ou à quelqu'un d'autre : la personne voit la même page introuvable. */
const NOT_FOUND_STATUSES: ReadonlySet<number | undefined> = new Set<HttpStatus>([
  HTTP_STATUS.FORBIDDEN,
  HTTP_STATUS.NOT_FOUND,
]);

/** Charge le dossier de l'adresse, ou mène à la page introuvable. */
export async function loadDossier(queryClient: QueryClient, dossierId: string): Promise<Dossier> {
  if (!getDossier.params.safeParse({ id: dossierId }).success) throw notFound();

  try {
    return await queryClient.query(createDossierQueryOptions(dossierId));
  } catch (error) {
    if (error instanceof ApiError && NOT_FOUND_STATUSES.has(error.status)) throw notFound();
    throw error;
  }
}
