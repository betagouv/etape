import { CONTENT_DISPOSITION } from "@etape/api-contract";
import { describe, expect, it } from "vitest";

import { buildContentDisposition } from "./content-disposition.js";

describe("buildContentDisposition", () => {
  it("garde un nom ASCII tel quel", () => {
    expect(buildContentDisposition(CONTENT_DISPOSITION.INLINE, "devis-2026.pdf")).toBe(
      "inline; filename=\"devis-2026.pdf\"; filename*=UTF-8''devis-2026.pdf",
    );
  });

  it("retire les accents du nom ASCII et les encode dans filename*", () => {
    expect(buildContentDisposition(CONTENT_DISPOSITION.ATTACHMENT, "Relevé d'activité.pdf")).toBe(
      "attachment; filename=\"Releve d'activite.pdf\"; filename*=UTF-8''Relev%C3%A9%20d%27activit%C3%A9.pdf",
    );
  });

  it("neutralise les guillemets, les antislashs et les retours à la ligne", () => {
    const header = buildContentDisposition(CONTENT_DISPOSITION.INLINE, 'a"b\\c\r\nd.pdf');

    expect(header).toContain('filename="a_b_c__d.pdf"');
    expect(header).not.toMatch(/[\r\n]/);
  });

  it("remplace un caractère sans équivalent ASCII", () => {
    expect(buildContentDisposition(CONTENT_DISPOSITION.INLINE, "CV 履歴書.pdf")).toContain(
      'filename="CV ___.pdf"',
    );
  });
});
