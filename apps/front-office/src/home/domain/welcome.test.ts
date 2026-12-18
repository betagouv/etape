import { SESSION_FIXTURE } from "@etape/api-client/testing/session-fixture";
import type { PublicSession } from "@etape/api-contract";
import { describe, expect, it } from "vitest";

import { findPrenom, formatGreeting } from "./welcome";

function buildSession(claims: PublicSession["claims"]): PublicSession {
  return { ...SESSION_FIXTURE, claims };
}

describe("findPrenom", () => {
  it("lit le prénom du compte", () => {
    expect(findPrenom(buildSession({ given_name: "Valérie" }))).toBe("Valérie");
  });

  it.each([{}, { given_name: "" }, { given_name: "  " }, { given_name: 12 }])(
    "ne rend rien quand la session ne donne pas de prénom : %o",
    (claims) => {
      expect(findPrenom(buildSession(claims))).toBeNull();
    },
  );

  it("ne rend rien sans session", () => {
    expect(findPrenom(null)).toBeNull();
  });
});

describe("formatGreeting", () => {
  it("salue par le prénom, ou sans lui quand il manque", () => {
    expect(formatGreeting("Camille")).toBe("Bonjour Camille");
    expect(formatGreeting(null)).toBe("Bonjour");
  });
});
