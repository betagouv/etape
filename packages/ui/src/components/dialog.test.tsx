import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTopBar,
  DialogTrigger,
} from "@etape/ui/components/dialog";

afterEach(cleanup);

function openLargeDialog() {
  render(
    <Dialog>
      <DialogTrigger>Créer</DialogTrigger>
      <DialogContent size="lg" aria-describedby={undefined}>
        <DialogTopBar>Choix du projet</DialogTopBar>
        <DialogHeader>
          <DialogTitle>Votre conseiller</DialogTitle>
        </DialogHeader>
      </DialogContent>
    </Dialog>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Créer" }));
}

describe("Dialog", () => {
  it("s'ouvre en grande taille, nommé par son titre", () => {
    openLargeDialog();

    const dialog = screen.getByRole("dialog", { name: "Votre conseiller" });
    expect(dialog.dataset.size).toBe("lg");
  });

  it("n'a qu'une croix, celle de sa barre du haut, qui le referme", () => {
    openLargeDialog();

    fireEvent.click(screen.getByRole("button", { name: "Fermer" }));

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("laisse l'app changer sa largeur par défaut", () => {
    render(
      <Dialog open>
        <DialogContent className="sm:max-w-xl" aria-describedby={undefined}>
          <DialogTitle>Votre conseiller</DialogTitle>
        </DialogContent>
      </Dialog>,
    );

    const { classList } = screen.getByRole("dialog");
    expect(classList).toContain("sm:max-w-xl");
    expect([...classList].filter((name) => name.includes("max-w-lg"))).toEqual([]);
  });
});
