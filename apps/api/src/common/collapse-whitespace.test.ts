import { describe, expect, it } from "vitest";

import { collapseWhitespace } from "./collapse-whitespace.js";

describe("collapseWhitespace", () => {
  it("réduit chaque suite d'espaces, de tabulations ou de retours à la ligne à une espace", () => {
    expect(collapseWhitespace("  CQP\tBoulanger \r\n  pâtissier ")).toBe("CQP Boulanger pâtissier");
  });

  it("rend une chaîne vide quand il n'y a que des espaces", () => {
    expect(collapseWhitespace(" \n ")).toBe("");
  });
});
