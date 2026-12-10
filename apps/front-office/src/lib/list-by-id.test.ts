import { describe, expect, it } from "vitest";

import { removeById, replaceById } from "./list-by-id";

const SALON = { id: "a", label: "Salon" };
const IMMERSION = { id: "b", label: "Immersion" };

describe("replaceById", () => {
  it("remplace l'élément de même `id`, à sa place", () => {
    const modifie = { ...SALON, label: "Salon des métiers" };

    expect(replaceById([SALON, IMMERSION], modifie)).toEqual([modifie, IMMERSION]);
  });

  it("ne touche à rien quand aucun élément ne porte cet `id`", () => {
    expect(replaceById([SALON], IMMERSION)).toEqual([SALON]);
  });
});

describe("removeById", () => {
  it("retire l'élément de cet `id` et garde les autres dans l'ordre", () => {
    expect(removeById([SALON, IMMERSION], "a")).toEqual([IMMERSION]);
    expect(removeById([SALON, IMMERSION], "inconnu")).toEqual([SALON, IMMERSION]);
  });
});
