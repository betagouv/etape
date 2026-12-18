import type { PublicSession } from "@etape/api-contract";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";

import { SESSION_QUERY_KEY } from "./session";

/** La session en cache, avec l'heure de sa dernière mise à jour (`dataUpdatedAt`). */
export type UseCachedSessionResult = UseQueryResult<PublicSession | null>;

/**
 * La session déjà en cache, sans jamais la recharger : la garde de démarrage la
 * remplit, `expireSession` la vide (`null`).
 */
export function useCachedSession(): UseCachedSessionResult {
  return useQuery<PublicSession | null>({ queryKey: SESSION_QUERY_KEY, enabled: false });
}
