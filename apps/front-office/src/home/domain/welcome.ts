import type { PublicSession } from "@etape/api-contract";

/** Le prénom du compte, ou `null` si la session ne le donne pas. */
export function findPrenom(session: PublicSession | null): string | null {
  const prenom = session?.claims.given_name;
  return typeof prenom === "string" && prenom.trim() !== "" ? prenom.trim() : null;
}

/** Le titre de l'accueil : « Bonjour Camille », ou « Bonjour » sans prénom connu. */
export function formatGreeting(prenom: string | null): string {
  return prenom === null ? "Bonjour" : `Bonjour ${prenom}`;
}
