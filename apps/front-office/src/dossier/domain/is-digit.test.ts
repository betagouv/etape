import { describe, expect, it } from "vitest";

import { isDigit } from "./is-digit";

describe("isDigit", () => {
  it("ne garde que les chiffres", () => {
    expect(isDigit("6")).toBe(true);
    expect(isDigit(" ")).toBe(false);
    expect(isDigit("+")).toBe(false);
    expect(isDigit("P")).toBe(false);
  });
});
