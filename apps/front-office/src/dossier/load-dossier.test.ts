import { ApiError, HTTP_STATUS } from "@etape/api-client";
import { QueryClient } from "@tanstack/react-query";
import { isNotFound } from "@tanstack/react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { loadDossier } from "./load-dossier";
import { DOSSIER_FIXTURE } from "./testing/dossier-fixture";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/clients", () => ({ httpClient: { get } }));

function createClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

beforeEach(() => {
  get.mockReset();
});

describe("loadDossier", () => {
  it("lit le dossier une fois, puis le rend depuis le cache", async () => {
    get.mockResolvedValue({ data: DOSSIER_FIXTURE });
    const queryClient = createClient();

    await expect(loadDossier(queryClient, DOSSIER_FIXTURE.id)).resolves.toEqual(DOSSIER_FIXTURE);
    await expect(loadDossier(queryClient, DOSSIER_FIXTURE.id)).resolves.toEqual(DOSSIER_FIXTURE);

    expect(get).toHaveBeenCalledOnce();
    expect(get.mock.calls[0]?.[0]).toBe(`/dossier/${DOSSIER_FIXTURE.id}`);
  });

  it.each([HTTP_STATUS.NOT_FOUND, HTTP_STATUS.FORBIDDEN])(
    "mène à la page introuvable sur un %i",
    async (status) => {
      get.mockRejectedValue(new ApiError("Refusé", { status }));

      await expect(loadDossier(createClient(), DOSSIER_FIXTURE.id)).rejects.toSatisfy(isNotFound);
    },
  );

  it("n'interroge pas l'API pour un identifiant mal formé", async () => {
    await expect(loadDossier(createClient(), "abc")).rejects.toSatisfy(isNotFound);
    expect(get).not.toHaveBeenCalled();
  });

  it("laisse passer une panne de l'API", async () => {
    const error = new ApiError("Panne", { status: HTTP_STATUS.INTERNAL_SERVER_ERROR });
    get.mockRejectedValue(error);

    await expect(loadDossier(createClient(), DOSSIER_FIXTURE.id)).rejects.toBe(error);
  });
});
