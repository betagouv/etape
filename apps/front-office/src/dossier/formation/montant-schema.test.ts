import { describe, expect, it } from "vitest";

import { montantFacultatifSchema, montantSchema } from "./montant-schema";

const REQUIRED_MESSAGE = "Veuillez indiquer le montant.";
const FORMAT_MESSAGE = "Indiquez un montant en euros, sans centimes, par exemple 6000.";
const MINIMUM_MESSAGE = "Indiquez au moins 1\u00a0€.";

function listMessages(result: ReturnType<typeof montantFacultatifSchema.safeParse>): string[] {
  return result.success ? [] : result.error.issues.map(({ message }) => message);
}

describe("montantSchema", () => {
  const schema = montantSchema(REQUIRED_MESSAGE);

  it("accepte un nombre entier d'euros, espaces comprises", () => {
    expect(listMessages(schema.safeParse("6000"))).toEqual([]);
    expect(listMessages(schema.safeParse("6 000"))).toEqual([]);
    expect(listMessages(schema.safeParse("1"))).toEqual([]);
  });

  it("exige un montant, avec le message du champ et lui seul", () => {
    expect(listMessages(schema.safeParse(""))).toEqual([REQUIRED_MESSAGE]);
    expect(listMessages(schema.safeParse("   "))).toEqual([REQUIRED_MESSAGE]);
  });

  it("refuse les centimes et le symbole", () => {
    expect(listMessages(schema.safeParse("6000,50"))).toEqual([FORMAT_MESSAGE]);
    expect(listMessages(schema.safeParse("6000 €"))).toEqual([FORMAT_MESSAGE]);
  });

  it("refuse 0", () => {
    expect(listMessages(schema.safeParse("0"))).toEqual([MINIMUM_MESSAGE]);
  });
});

describe("montantFacultatifSchema", () => {
  it("accepte un montant laissé vide", () => {
    expect(listMessages(montantFacultatifSchema.safeParse(""))).toEqual([]);
    expect(listMessages(montantFacultatifSchema.safeParse("150"))).toEqual([]);
  });

  it("refuse 0 et les centimes, comme un montant exigé", () => {
    expect(listMessages(montantFacultatifSchema.safeParse("0"))).toEqual([MINIMUM_MESSAGE]);
    expect(listMessages(montantFacultatifSchema.safeParse("150,50"))).toEqual([FORMAT_MESSAGE]);
  });
});
