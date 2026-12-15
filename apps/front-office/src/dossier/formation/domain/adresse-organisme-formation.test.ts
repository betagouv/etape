import { STATUT_DIFFUSION } from "@etape/api-contract";
import { describe, expect, it } from "vitest";

import { formatAdresseOrganismeFormation } from "./adresse-organisme-formation";

describe("formatAdresseOrganismeFormation", () => {
  it("rend l'adresse telle quelle quand elle est diffusée ou vient de la liste", () => {
    expect(
      formatAdresseOrganismeFormation({
        adresse: "12 RUE DE LA PAIX 75002 PARIS",
        statutDiffusion: STATUT_DIFFUSION.DIFFUSIBLE,
      }),
    ).toBe("12 RUE DE LA PAIX 75002 PARIS");
    expect(
      formatAdresseOrganismeFormation({ adresse: "12 RUE DE LA PAIX", statutDiffusion: null }),
    ).toBe("12 RUE DE LA PAIX");
  });

  it("signale qu'il ne s'agit que de la commune en diffusion partielle", () => {
    expect(
      formatAdresseOrganismeFormation({
        adresse: "LYON",
        statutDiffusion: STATUT_DIFFUSION.PARTIELLE,
      }),
    ).toBe("LYON (commune seule, adresse non diffusée)");
  });

  it("ne rend rien sans adresse", () => {
    expect(
      formatAdresseOrganismeFormation({
        adresse: null,
        statutDiffusion: STATUT_DIFFUSION.PARTIELLE,
      }),
    ).toBeNull();
  });
});
