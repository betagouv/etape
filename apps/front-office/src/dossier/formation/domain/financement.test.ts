import { describe, expect, it } from "vitest";

import {
  canAddFinancement,
  createCurrentFinancement,
  createFinancement,
  createFinancementsValues,
  EMPTY_CURRENT_FINANCEMENT,
  FINANCEUR,
  FINANCEUR_LABEL,
  findFinancementFields,
  findFinancementIntitule,
  findOpenFinancementFields,
  formatCancelAnnouncement,
  formatEditAnnouncement,
  formatEditCancelAnnouncement,
  formatEditLabel,
  formatFinancementAnnouncement,
  formatFinancementLabel,
  formatMontantDemande,
  formatRemovalAnnouncement,
  formatRemoveLabel,
  isFinancementFilled,
  isPrecisionFinanceurRequired,
  MAX_FINANCEMENTS_MESSAGE,
  NOMBRE_MAX_FINANCEMENTS,
  STATUT_DEMANDE,
  STATUT_DEMANDE_LABEL,
  STATUT_DEMANDE_TAG_LABEL,
  type CurrentFinancement,
  type Financement,
} from "./financement";
import { formatMontant } from "./montant";

const CPF: CurrentFinancement = {
  financeur: FINANCEUR.CPF,
  precisionFinanceur: "",
  montantDemande: "400",
  statutDemande: STATUT_DEMANDE.EN_COURS,
};

const AUTRE: CurrentFinancement = {
  financeur: FINANCEUR.AUTRE,
  precisionFinanceur: "Aide de ma commune",
  montantDemande: "3200",
  statutDemande: STATUT_DEMANDE.ACCORDEE,
};

const FINANCEMENT_AUTRE: Financement = {
  id: "b",
  financeur: FINANCEUR.AUTRE,
  precisionFinanceur: "Aide de ma commune",
  montantDemande: "3200",
  statutDemande: STATUT_DEMANDE.ACCORDEE,
};

describe("les listes", () => {
  it("propose trois financeurs, « Autre » en dernier", () => {
    expect(Object.values(FINANCEUR_LABEL)).toEqual([
      "Compte personnel de formation (CPF)",
      "France Travail",
      "Autre",
    ]);
  });

  it("propose trois réponses à « Où en est votre demande ? », et une étiquette pour chacune", () => {
    expect(Object.keys(STATUT_DEMANDE_LABEL)).toEqual([
      STATUT_DEMANDE.NON_ENVOYEE,
      STATUT_DEMANDE.EN_COURS,
      STATUT_DEMANDE.ACCORDEE,
    ]);
    expect(STATUT_DEMANDE_TAG_LABEL).toEqual({
      [STATUT_DEMANDE.NON_ENVOYEE]: "Demande non envoyée",
      [STATUT_DEMANDE.EN_COURS]: "Demande en cours",
      [STATUT_DEMANDE.ACCORDEE]: "Accordé",
    });
  });
});

describe("createFinancementsValues", () => {
  it("ouvre le volet sans financement, carte de saisie fermée", () => {
    expect(createFinancementsValues()).toEqual({
      currentFinancement: EMPTY_CURRENT_FINANCEMENT,
      hasCurrentFinancement: false,
      currentFinancementId: null,
      financements: [],
    });
  });
});

describe("findFinancementFields", () => {
  it("n'exige la précision que pour « Autre »", () => {
    expect(isPrecisionFinanceurRequired(FINANCEUR.AUTRE)).toBe(true);
    expect(isPrecisionFinanceurRequired(FINANCEUR.CPF)).toBe(false);
    expect(isPrecisionFinanceurRequired(undefined)).toBe(false);

    expect(findFinancementFields(FINANCEUR.CPF)).toEqual([
      "financeur",
      "montantDemande",
      "statutDemande",
    ]);
    expect(findFinancementFields(FINANCEUR.AUTRE)).toEqual([
      "financeur",
      "montantDemande",
      "precisionFinanceur",
      "statutDemande",
    ]);
  });
});

describe("findOpenFinancementFields", () => {
  it("ne demande rien tant que la carte de saisie est fermée", () => {
    expect(
      findOpenFinancementFields({ currentFinancement: AUTRE, hasCurrentFinancement: false }),
    ).toEqual([]);
  });

  it("demande les champs de la carte ouverte, par leur chemin dans le formulaire", () => {
    expect(
      findOpenFinancementFields({
        currentFinancement: EMPTY_CURRENT_FINANCEMENT,
        hasCurrentFinancement: true,
      }),
    ).toEqual([
      "currentFinancement.financeur",
      "currentFinancement.montantDemande",
      "currentFinancement.statutDemande",
    ]);
    expect(
      findOpenFinancementFields({ currentFinancement: AUTRE, hasCurrentFinancement: true }),
    ).toContain("currentFinancement.precisionFinanceur");
  });
});

describe("isFinancementFilled", () => {
  it("attend le financeur, le montant et le statut", () => {
    expect(isFinancementFilled(EMPTY_CURRENT_FINANCEMENT)).toBe(false);
    expect(isFinancementFilled({ ...CPF, montantDemande: " " })).toBe(false);
    expect(isFinancementFilled({ ...CPF, statutDemande: undefined })).toBe(false);
    expect(isFinancementFilled(CPF)).toBe(true);
  });

  it("attend aussi la précision pour « Autre »", () => {
    expect(isFinancementFilled({ ...AUTRE, precisionFinanceur: "" })).toBe(false);
    expect(isFinancementFilled(AUTRE)).toBe(true);
  });
});

describe("createFinancement", () => {
  it("ne crée rien tant que le financeur ou le statut manque", () => {
    expect(createFinancement("a", { ...CPF, financeur: undefined })).toBeUndefined();
    expect(createFinancement("a", { ...CPF, statutDemande: undefined })).toBeUndefined();
  });

  it("garde la précision de « Autre », sans ses espaces", () => {
    expect(
      createFinancement("b", { ...AUTRE, precisionFinanceur: " Aide de ma commune " }),
    ).toEqual(FINANCEMENT_AUTRE);
  });

  it("ne garde pas la précision d'un financeur quitté", () => {
    expect(createFinancement("a", { ...CPF, precisionFinanceur: "Aide de ma commune" })).toEqual({
      id: "a",
      ...CPF,
    });
  });

  it("rouvre un financement validé tel qu'il a été saisi", () => {
    expect(createCurrentFinancement(FINANCEMENT_AUTRE)).toEqual(AUTRE);
  });
});

describe("ce que la carte d'un financement affiche", () => {
  it("le nomme par son rang et son financeur, ou sa précision pour « Autre »", () => {
    expect(formatFinancementLabel(0)).toBe("Financement 1");
    expect(findFinancementIntitule({ financeur: FINANCEUR.CPF, precisionFinanceur: "" })).toBe(
      "Compte personnel de formation (CPF)",
    );
    expect(findFinancementIntitule(FINANCEMENT_AUTRE)).toBe("Aide de ma commune");
  });

  it("affiche le montant sans espace des milliers, saisi avec ou sans", () => {
    expect(formatMontantDemande(FINANCEMENT_AUTRE)).toBe(formatMontant(3200));
    expect(formatMontantDemande({ montantDemande: "3 200" })).toBe(formatMontant(3200));
  });
});

describe("canAddFinancement", () => {
  it("s'arrête à 20 financements", () => {
    expect(canAddFinancement(NOMBRE_MAX_FINANCEMENTS - 1)).toBe(true);
    expect(canAddFinancement(NOMBRE_MAX_FINANCEMENTS)).toBe(false);
    expect(MAX_FINANCEMENTS_MESSAGE).toBe("Vous pouvez déclarer 20 financements au maximum.");
  });
});

describe("les annonces et les noms accessibles", () => {
  it("nomment le financement par son rang", () => {
    expect(formatFinancementAnnouncement(0)).toBe("Financement 1 enregistré.");
    expect(formatEditAnnouncement(1)).toBe("Financement 2 modifié.");
    expect(formatRemovalAnnouncement(0)).toBe("Financement 1 supprimé.");
    expect(formatCancelAnnouncement(1)).toBe("Saisie du financement 2 annulée.");
    expect(formatEditCancelAnnouncement(0)).toBe("Modification du financement 1 annulée.");
    expect(formatEditLabel(0)).toBe("Modifier le financement 1");
    expect(formatRemoveLabel(1)).toBe("Supprimer le financement 2");
  });
});
