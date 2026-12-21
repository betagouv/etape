// @vitest-environment jsdom
import { ApiError } from "@etape/api-client";
import { createDossier, TYPE_PROJET } from "@etape/api-contract";
import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { VOLET_ID } from "@/dossier/domain/volet-id";
import { createDossierQueryOptions } from "@/dossier/dossier-query";
import { DOSSIER_FIXTURE } from "@/dossier/testing/dossier-fixture";
import { VOLET_PATH } from "@/navigation/paths";
import { renderWithRouter } from "@/testing/render-with-router";
import { CREATION_DOSSIER_FAILURE } from "../domain/creation-dossier";
import { EMAIL_CONSEILLER_LABEL } from "../conseiller-cep-schema";
import { ConseillerCepDialog } from "./conseiller-cep-dialog";

const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("@/lib/clients", () => ({ httpClient: { post } }));

const TRIGGER = "Ouvrir";
const EMAIL_CONSEILLER = "m.dupont@cep-exemple.fr";

beforeEach(() => {
  post.mockReset();
});
afterEach(cleanup);

async function openDialog() {
  const rendered = renderWithRouter(
    () => (
      <ConseillerCepDialog typeProjet={TYPE_PROJET.FORMATION}>
        <button type="button">{TRIGGER}</button>
      </ConseillerCepDialog>
    ),
    { routes: { [VOLET_PATH]: () => <p>Dossier ouvert</p> } },
  );
  fireEvent.click(await screen.findByRole("button", { name: TRIGGER }));
  return rendered;
}

function getEmailField(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("textbox", { name: EMAIL_CONSEILLER_LABEL });
}

function submit(): void {
  fireEvent.click(screen.getByRole("button", { name: "Créer mon projet" }));
}

describe("ConseillerCepDialog", () => {
  it("demande une adresse facultative, vide à l'ouverture", async () => {
    await openDialog();

    const dialog = screen.getByRole("dialog", { name: "Votre conseiller CEP" });
    expect(dialog.textContent).toContain("Projet de formation");
    expect(getEmailField().value).toBe("");
    expect(dialog.textContent).toContain("Format attendu\u00a0: nom@domaine.fr");
    expect(dialog.textContent).toContain(
      "Aucun e-mail n’est envoyé à votre conseiller à cette étape.",
    );
  });

  it("crée le projet sans adresse et ouvre le dossier sur « Mes informations »", async () => {
    post.mockResolvedValue({ data: DOSSIER_FIXTURE });
    const { router, queryClient } = await openDialog();

    submit();

    await screen.findByText("Dossier ouvert");
    expect(post).toHaveBeenCalledOnce();
    expect(post.mock.calls[0]?.slice(0, 2)).toEqual([
      createDossier.path,
      { typeProjet: TYPE_PROJET.FORMATION, emailConseiller: undefined },
    ]);
    expect(router.state.location.pathname).toBe(
      `/dossiers/${DOSSIER_FIXTURE.id}/${VOLET_ID.INFORMATIONS}`,
    );
    // Le dossier ouvert n'est pas relu : la création l'a déjà donné.
    expect(
      queryClient.getQueryData(createDossierQueryOptions(DOSSIER_FIXTURE.id).queryKey),
    ).toEqual(DOSSIER_FIXTURE);
  });

  it("transmet l'adresse saisie, sans ses espaces", async () => {
    post.mockResolvedValue({ data: DOSSIER_FIXTURE });
    await openDialog();

    fireEvent.change(getEmailField(), { target: { value: ` ${EMAIL_CONSEILLER} ` } });
    submit();

    await screen.findByText("Dossier ouvert");
    expect(post.mock.calls[0]?.[1]).toEqual({
      typeProjet: TYPE_PROJET.FORMATION,
      emailConseiller: EMAIL_CONSEILLER,
    });
  });

  it("refuse une adresse invalide, la garde à l'écran et ramène au champ", async () => {
    await openDialog();

    fireEvent.change(getEmailField(), { target: { value: "m.dupont@" } });
    submit();

    await waitFor(() => expect(document.activeElement).toBe(getEmailField()));
    expect(getEmailField().getAttribute("aria-invalid")).toBe("true");
    expect(getEmailField().value).toBe("m.dupont@");
    expect(screen.getByRole("status").textContent).toBe(
      `${EMAIL_CONSEILLER_LABEL} : Saisissez une adresse e-mail valide, par exemple nom@domaine.fr.`,
    );
    expect(post).not.toHaveBeenCalled();
  });

  it("n'envoie qu'une fois et ne se ferme pas pendant la création", async () => {
    let resolvePost: (response: { data: typeof DOSSIER_FIXTURE }) => void = () => {};
    post.mockReturnValue(new Promise((resolve) => (resolvePost = resolve)));
    await openDialog();

    submit();
    const submitButton = screen.getByRole("button", { name: "Créer mon projet" });
    await waitFor(() => expect(submitButton.getAttribute("aria-busy")).toBe("true"));
    expect(submitButton.hasAttribute("disabled")).toBe(false);

    submit();
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    fireEvent.click(screen.getByRole("button", { name: "Fermer" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("Création de votre projet en cours.");

    resolvePost({ data: DOSSIER_FIXTURE });
    await screen.findByText("Dossier ouvert");
    expect(post).toHaveBeenCalledOnce();
  });

  it("ne crée qu'un dossier pour deux clics arrivés avant le rendu", async () => {
    post.mockResolvedValue({ data: DOSSIER_FIXTURE });
    await openDialog();

    const submitButton = screen.getByRole("button", { name: "Créer mon projet" });
    act(() => {
      submitButton.click();
      submitButton.click();
    });

    await screen.findByText("Dossier ouvert");
    expect(post).toHaveBeenCalledOnce();
  });

  it("garde le focus dans le champ pendant l'appui sur un bouton", async () => {
    await openDialog();
    getEmailField().focus();

    // `false` : le comportement par défaut, qui déplacerait le focus, est annulé.
    expect(fireEvent.mouseDown(screen.getByRole("button", { name: "Créer mon projet" }))).toBe(
      false,
    );
  });

  it("signale un échec, garde l'adresse, et crée au nouvel essai", async () => {
    post.mockRejectedValueOnce(new ApiError("Network Error")).mockResolvedValueOnce({
      data: DOSSIER_FIXTURE,
    });
    await openDialog();

    fireEvent.change(getEmailField(), { target: { value: EMAIL_CONSEILLER } });
    submit();

    const dialog = screen.getByRole("dialog");
    await within(dialog).findByText(CREATION_DOSSIER_FAILURE.title);
    expect(screen.getByRole("status").textContent).toContain(CREATION_DOSSIER_FAILURE.title);
    expect(getEmailField().value).toBe(EMAIL_CONSEILLER);

    submit();
    await screen.findByText("Dossier ouvert");
  });

  it("oublie l'adresse et l'échec quand on la referme", async () => {
    post.mockRejectedValue(new ApiError("Network Error"));
    await openDialog();
    fireEvent.change(getEmailField(), { target: { value: EMAIL_CONSEILLER } });
    submit();
    await screen.findByText(CREATION_DOSSIER_FAILURE.title);

    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: TRIGGER }));

    expect(getEmailField().value).toBe("");
    expect(screen.queryByText(CREATION_DOSSIER_FAILURE.title)).toBeNull();
  });
});
