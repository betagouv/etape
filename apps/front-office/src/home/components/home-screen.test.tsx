// @vitest-environment jsdom
import { SESSION_QUERY_KEY } from "@etape/api-client";
import { SESSION_FIXTURE } from "@etape/api-client/testing/session-fixture";
import { TYPE_PROJET } from "@etape/api-contract";
import { QueryClient } from "@tanstack/react-query";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TYPE_PROJET_LABELS } from "@/dossier/domain/type-projet";
import { renderWithRouter } from "@/testing/render-with-router";
import { HomeScreen } from "./home-screen";

// L'app la lit dans son `.env`, absent des tests.
vi.mock("@/lib/clients", () => ({ httpClient: {} }));

afterEach(cleanup);

const DISPOSITIF_URL = "https://www.transitionspro.fr/nos-dispositifs/demission-reconversion/";
const DIALOG_TITLE = "Votre conseiller CEP";

async function renderHome(prenom: string): Promise<void> {
  const queryClient = new QueryClient();
  queryClient.setQueryData(SESSION_QUERY_KEY, {
    ...SESSION_FIXTURE,
    claims: { given_name: prenom },
  });

  renderWithRouter(HomeScreen, { queryClient });
  await screen.findByRole("heading", { level: 1 });
}

/** La carte d'un type de projet, trouvée par son titre. */
function getCard(label: string): HTMLElement {
  const card = screen.getByRole("heading", { level: 3, name: label }).closest("li");
  if (!card) throw new Error(`Carte « ${label} » introuvable.`);
  return card;
}

describe("HomeScreen", () => {
  it.each(["Camille", "Valérie"])("salue par le prénom du compte : %s", async (prenom) => {
    await renderHome(prenom);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(`Bonjour ${prenom}`);
  });

  it("affiche le choix du type de projet, puis les étapes de la demande", async () => {
    await renderHome("Camille");

    expect(
      screen.getAllByRole("heading", { level: 2 }).map(({ textContent }) => textContent),
    ).toEqual(["Démission-reconversion", "Comment se passe votre demande\u00a0?"]);
    expect(screen.queryByRole("button", { name: "Créer un nouveau projet" })).toBeNull();
  });

  it("montre les quatre étapes dans l'ordre, sans rien de cliquable", async () => {
    await renderHome("Camille");

    const steps = screen.getByRole("region", { name: /Comment se passe votre demande/ });
    expect(
      within(steps)
        .getAllByRole("listitem")
        .map((step) => [
          within(step).getByText(/^Étape \d$/).textContent,
          within(step).getByRole("heading").textContent,
        ]),
    ).toEqual([
      ["Étape 1", "Préparez votre dossier"],
      ["Étape 2", "Invitez votre CEP"],
      ["Étape 3", "Signez et envoyez"],
      ["Étape 4", "Recevez la décision"],
    ]);
    expect(within(steps).queryByRole("link")).toBeNull();
    expect(within(steps).queryByRole("button")).toBeNull();
  });

  it("ouvre les liens externes dans un nouvel onglet, et l'annonce", async () => {
    await renderHome("Camille");

    const links = screen.getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["En savoir plus sur le dispositif (nouvelle fenêtre)", DISPOSITIF_URL],
      ["En savoir plus sur le dispositif (nouvelle fenêtre)", DISPOSITIF_URL],
      ["Je trouve mon conseiller (nouvelle fenêtre)", "https://mon-cep.org/"],
    ]);
    for (const link of links) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    }
  });

  it.each(Object.values(TYPE_PROJET))(
    "ouvre « Votre conseiller CEP » avec le type choisi, et la referme sans rien créer : %s",
    async (typeProjet) => {
      await renderHome("Camille");
      const label = TYPE_PROJET_LABELS[typeProjet];
      const trigger = within(getCard(label)).getByRole("button", { name: /^Créer mon projet/ });
      expect(trigger.textContent).toBe(`Créer mon projet\u00a0: ${label}`);

      fireEvent.click(trigger);
      const dialog = screen.getByRole("dialog", { name: DIALOG_TITLE });
      expect(within(dialog).getByText(label)).toBeTruthy();

      fireEvent.click(within(dialog).getByRole("button", { name: "Annuler" }));
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(getCard(label)).toBeTruthy();
      // Radix rend le focus au tour suivant de la boucle d'événements.
      await waitFor(() => expect(document.activeElement).toBe(trigger));
    },
  );
});
