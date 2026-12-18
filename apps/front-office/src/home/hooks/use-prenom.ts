import { useCachedSession } from "@etape/api-client";

import { findPrenom } from "../domain/welcome";

/** Le prénom du compte, lu dans la session en cours. */
export function usePrenom(): string | null {
  const { data: session = null } = useCachedSession();
  return findPrenom(session);
}
