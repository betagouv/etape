import type { PublicSession } from "@etape/api-contract";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";

import { SESSION_QUERY_KEY } from "./session";

/**
 * La session déjà en cache, sans jamais la recharger : la garde de démarrage la
 * remplit, `expireSession` la vide (`null`).
 */
export function useCachedSession(): UseQueryResult<PublicSession | null> {
  return useQuery<PublicSession | null>({ queryKey: SESSION_QUERY_KEY, enabled: false });
}
