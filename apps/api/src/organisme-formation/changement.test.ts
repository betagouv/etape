import { describe, expect, it } from "vitest";

import { findChangement } from "./changement.js";
import { TYPE_CHANGEMENT } from "./organisme-formation.types.js";

const find = (previousValue: string | null, newValue: string | null) =>
  findChangement("id-controle", TYPE_CHANGEMENT.SIRET, previousValue, newValue);

describe("findChangement", () => {
  it("note une valeur qui en remplace une autre", () => {
    expect(find("33506030700097", "33506030700105")).toEqual({
      organismeFormationId: "id-controle",
      typeChangement: TYPE_CHANGEMENT.SIRET,
      previousValue: "33506030700097",
      newValue: "33506030700105",
    });
  });

  it("note une valeur qui disparaît", () => {
    expect(find("33506030700097", null)).toMatchObject({
      previousValue: "33506030700097",
      newValue: null,
    });
  });

  it("ne note ni une valeur inchangée, ni un premier renseignement", () => {
    expect(find("33506030700097", "33506030700097")).toBeNull();
    expect(find(null, "33506030700097")).toBeNull();
  });
});
