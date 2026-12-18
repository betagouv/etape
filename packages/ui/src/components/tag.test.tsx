import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Tag } from "@etape/ui/components/tag";

afterEach(cleanup);

describe("Tag multiline", () => {
  it("garde par défaut la hauteur du kit et son libellé sur une ligne", () => {
    render(<Tag size="sm">Étape 1</Tag>);

    const { classList } = screen.getByText("Étape 1");
    expect(classList).toContain("h-6");
    expect(classList).toContain("whitespace-nowrap");
  });

  it("laisse le libellé passer à la ligne, avec la hauteur du kit pour minimum", () => {
    render(<Tag multiline>Projet de création ou reprise d’entreprise</Tag>);

    const { classList } = screen.getByText(/Projet de création/);
    expect(classList).toContain("whitespace-normal");
    expect(classList).toContain("min-h-8");
    expect(classList).not.toContain("h-8");
    expect(classList).not.toContain("whitespace-nowrap");
  });
});
