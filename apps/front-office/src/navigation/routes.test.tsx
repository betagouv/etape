// @vitest-environment jsdom
import { SESSION_FIXTURE } from "@etape/api-client/testing/session-fixture";
import { getSession, TYPE_PROJET, type Dossier } from "@etape/api-contract";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { TYPE_PROJET_LABELS } from "@/dossier/domain/type-projet";
import { VOLET_ID, type VoletId } from "@/dossier/domain/volet-id";
import { DOSSIER_FIXTURE } from "@/dossier/testing/dossier-fixture";
import { VOLET_PATH } from "./paths";
import { routeTree } from "./routes";

const { httpClient } = vi.hoisted(() => ({ httpClient: { get: vi.fn(), post: vi.fn() } }));
vi.mock("@/lib/clients", () => ({ API_BASE_URL: "/api", httpClient }));

const OTHER_DOSSIER: Dossier = {
  ...DOSSIER_FIXTURE,
  id: "3b6f0c1e-58c5-4f0a-9a52-0d6f0e7f1a04",
  typeProjet: TYPE_PROJET.CREATION_REPRISE_ENTREPRISE,
};

// Absents de jsdom.
beforeAll(() => {
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  );
});
afterAll(() => {
  vi.unstubAllGlobals();
});

beforeEach(() => {
  httpClient.get.mockReset();
  httpClient.get.mockImplementation(async (path: string) => {
    if (path === getSession.path) return { data: { session: SESSION_FIXTURE } };
    return { data: path.endsWith(OTHER_DOSSIER.id) ? OTHER_DOSSIER : DOSSIER_FIXTURE };
  });
  httpClient.post.mockResolvedValue({ data: { session: SESSION_FIXTURE } });
});
afterEach(cleanup);

async function openDossier() {
  const queryClient = new QueryClient();
  const router = createRouter({
    routeTree,
    context: { apiBaseUrl: "/api", httpClient: httpClient as never, queryClient },
    history: createMemoryHistory({ initialEntries: [`/dossiers/${DOSSIER_FIXTURE.id}`] }),
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  await screen.findByRole("heading", { name: "Mes informations" });

  return {
    goTo: (dossierId: string, voletId: VoletId) =>
      act(() => router.navigate({ to: VOLET_PATH, params: { dossierId, voletId } })),
  };
}

function getTelephoneField(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("textbox", { name: /téléphone/i });
}

describe("route d'un dossier", () => {
  it("s'ouvre sur « Mes informations », avec son type de projet", async () => {
    const { goTo } = await openDossier();
    expect(screen.getByText(TYPE_PROJET_LABELS[TYPE_PROJET.FORMATION])).toBeTruthy();

    await goTo(OTHER_DOSSIER.id, VOLET_ID.INFORMATIONS);
    expect(
      await screen.findByText(TYPE_PROJET_LABELS[TYPE_PROJET.CREATION_REPRISE_ENTREPRISE]),
    ).toBeTruthy();
  });

  it("garde la saisie d'un volet à l'autre, sans relire le dossier", async () => {
    const { goTo } = await openDossier();
    fireEvent.change(getTelephoneField(), { target: { value: "06 12 34 56 78" } });

    await goTo(DOSSIER_FIXTURE.id, VOLET_ID.PROJET);
    await goTo(DOSSIER_FIXTURE.id, VOLET_ID.INFORMATIONS);

    expect(getTelephoneField().value).toBe("06 12 34 56 78");
    const reads = httpClient.get.mock.calls.filter(([path]) => path !== getSession.path);
    expect(reads).toHaveLength(1);
  });

  it("ne passe pas la saisie d'un dossier à un autre", async () => {
    const { goTo } = await openDossier();
    fireEvent.change(getTelephoneField(), { target: { value: "06 12 34 56 78" } });

    await goTo(OTHER_DOSSIER.id, VOLET_ID.INFORMATIONS);

    expect(getTelephoneField().value).toBe("");
  });
});
