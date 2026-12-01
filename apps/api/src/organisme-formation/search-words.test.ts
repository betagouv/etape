import { describe, expect, it } from "vitest";

import { toSearchWords } from "./search-words.js";

describe("toSearchWords", () => {
  it("sépare les mots, sans accents ni majuscules, quel que soit le nombre d'espaces", () => {
    expect(toSearchWords("  AFPA   Créteil ")).toEqual(["afpa", "creteil"]);
  });

  it.each(["335 060 307 00097", "335.060.307.00097", "335-060-307-00097"])(
    "lit « %s » comme un seul numéro",
    (search) => {
      expect(toSearchWords(search)).toEqual(["33506030700097"]);
    },
  );

  it("garde séparés un numéro et un mot", () => {
    expect(toSearchWords("92230 gennevilliers")).toEqual(["92230", "gennevilliers"]);
  });

  it("coupe sur le trait d'union et l'apostrophe, droite ou typographique", () => {
    expect(toSearchWords("caluire-et-cuire")).toEqual(["caluire", "et", "cuire"]);
    expect(toSearchWords("greta côte d'or")).toEqual(["greta", "cote", "d", "or"]);
    expect(toSearchWords("côte d’or")).toEqual(["cote", "d", "or"]);
  });

  it.each(["afpa saint-etienne", "afpa Saint Étienne", "afpa st etienne", "afpa ST-ETIENNE"])(
    "ignore « saint » et son abréviation dans « %s »",
    (search) => {
      expect(toSearchWords(search)).toEqual(["afpa", "etienne"]);
    },
  );

  it("ignore aussi « sainte » et « ste »", () => {
    expect(toSearchWords("sainte-luce")).toEqual(["luce"]);
    expect(toSearchWords("ste luce")).toEqual(["luce"]);
  });

  it("cherche « saint » quand il n'y a rien d'autre", () => {
    expect(toSearchWords("saint")).toEqual(["saint"]);
  });

  it("ne garde qu'une fois un mot répété", () => {
    expect(toSearchWords("afpa AFPA lyon afpa")).toEqual(["afpa", "lyon"]);
  });

  it("lit en un seul mot une saisie décomposée (NFD)", () => {
    expect(toSearchWords("Cre\u0301teil")).toEqual(["creteil"]);
  });

  it("ne rend aucun mot pour une saisie vide ou sans lettre ni chiffre", () => {
    expect(toSearchWords("   ")).toEqual([]);
    expect(toSearchWords("- ' -")).toEqual([]);
  });
});
