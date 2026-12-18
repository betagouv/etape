import { STATUT_DOSSIER, TYPE_PROJET } from "@etape/api-contract";
import { describe, expect, it } from "vitest";

import { toDossierResponse } from "./dossier.mapper.js";

describe("toDossierResponse", () => {
  it("n'expose ni le compte ni l'e-mail du conseiller", () => {
    const id = "3b6f0c1e-58c5-4f0a-9a52-0d6f0e7f1a03";

    expect(
      toDossierResponse({
        id,
        accountId: "3b6f0c1e-58c5-4f0a-9a52-0d6f0e7f1a01",
        typeProjet: TYPE_PROJET.FORMATION,
        statut: STATUT_DOSSIER.BROUILLON,
        emailConseiller: "m.dupont@cep-exemple.fr",
      }),
    ).toEqual({ id, typeProjet: TYPE_PROJET.FORMATION, statut: STATUT_DOSSIER.BROUILLON });
  });
});
