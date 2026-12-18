import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Button } from "@etape/ui/components/button";
import { ExternalLink } from "@etape/ui/components/external-link";

afterEach(cleanup);

describe("ExternalLink", () => {
  it("s'ouvre dans un nouvel onglet, l'annonce et garde l'apparence du bouton", () => {
    render(
      <Button asChild variant="link">
        <ExternalLink href="https://mon-cep.org/">Je trouve mon conseiller</ExternalLink>
      </Button>,
    );

    const link = screen.getByRole("link", { name: /^Je trouve mon conseiller/ });
    expect(link.textContent).toBe("Je trouve mon conseiller (nouvelle fenêtre)");
    expect(link.getAttribute("href")).toBe("https://mon-cep.org/");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.classList).toContain("underline");
  });
});
