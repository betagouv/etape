import { describe, expect, it } from "vitest";

import { LONGUEUR_MAX_TEXTE, LONGUEUR_MAX_TEXTE_MESSAGE } from "./domain/longueur-max-texte";
import { texteObligatoireSchema } from "./texte-obligatoire-schema";

const REQUIRED_MESSAGE = "Veuillez décrire le contenu de la formation.";
const schema = texteObligatoireSchema(REQUIRED_MESSAGE);

function findMessages(value: string): string[] {
  return schema.safeParse(value).error?.issues.map((issue) => issue.message) ?? [];
}

describe("texteObligatoireSchema", () => {
  it.each(["", "   ", " \n "])("exige un texte : %j est vide", (value) => {
    expect(findMessages(value)).toEqual([REQUIRED_MESSAGE]);
  });

  it("accepte un texte jusqu'à la limite, et le refuse au-delà", () => {
    expect(findMessages("a".repeat(LONGUEUR_MAX_TEXTE))).toEqual([]);
    expect(findMessages("a".repeat(LONGUEUR_MAX_TEXTE + 1))).toEqual([LONGUEUR_MAX_TEXTE_MESSAGE]);
  });

  it("ne compte pas les espaces autour du texte, et les retire", () => {
    const value = `  ${"a".repeat(LONGUEUR_MAX_TEXTE)}  `;

    expect(schema.parse(value)).toBe("a".repeat(LONGUEUR_MAX_TEXTE));
  });
});
