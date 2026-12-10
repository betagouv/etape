import { describe, expect, it } from "vitest";

import { formatCode } from "./format-code";

describe("formatCode", () => {
  it("retire les espaces et met en majuscules", () => {
    expect(formatCode(" d 1102 ")).toBe("D1102");
    expect(formatCode(" rncp 12 345 ")).toBe("RNCP12345");
  });

  it("laisse un code vide ou déjà formé tel quel", () => {
    expect(formatCode("")).toBe("");
    expect(formatCode("D1102")).toBe("D1102");
  });
});
