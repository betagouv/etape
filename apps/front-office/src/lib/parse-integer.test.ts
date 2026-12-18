import { describe, expect, it } from "vitest";

import { parseInteger } from "./parse-integer";

describe("parseInteger", () => {
  it("lit un nombre entier, espaces autour compris", () => {
    expect(parseInteger("400")).toBe(400);
    expect(parseInteger(" 35 ")).toBe(35);
    expect(parseInteger("0")).toBe(0);
  });

  it("refuse ce qui n'est pas un nombre entier", () => {
    expect(parseInteger("")).toBeUndefined();
    expect(parseInteger("35,5")).toBeUndefined();
    expect(parseInteger("35 h")).toBeUndefined();
    expect(parseInteger("-3")).toBeUndefined();
    expect(parseInteger("3 5")).toBeUndefined();
  });
});
