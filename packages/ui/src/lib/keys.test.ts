import { describe, expect, it } from "vitest";

import { isEnterKey, KEY } from "@etape/ui/lib/keys";

describe("isEnterKey", () => {
  it("reconnaît Entrée", () => {
    expect(isEnterKey({ key: KEY.ENTER, nativeEvent: { isComposing: false } })).toBe(true);
  });

  it("écarte une autre touche", () => {
    expect(isEnterKey({ key: "a", nativeEvent: { isComposing: false } })).toBe(false);
    expect(isEnterKey({ key: KEY.ESCAPE, nativeEvent: { isComposing: false } })).toBe(false);
  });

  it("écarte Entrée pendant une composition : elle y choisit un caractère", () => {
    expect(isEnterKey({ key: KEY.ENTER, nativeEvent: { isComposing: true } })).toBe(false);
  });
});
