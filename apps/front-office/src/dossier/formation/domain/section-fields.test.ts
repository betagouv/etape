import { describe, expect, it } from "vitest";

import { ENTRY_MODE } from "../../domain/entry-mode";
import { EMPTY_CURRENT_FINANCEMENT, FINANCEUR } from "./financement";
import {
  findSectionFields,
  findSectionValidatedFields,
  type SectionFieldsAnswers,
} from "./section-fields";

/** Les champs exigés après le diplôme, dans l'ordre de la page. */
const FORMATION_FIELDS = [
  "dureeFormation",
  "heuresParSemaine",
  "dateDebutFormation",
  "dateFinFormation",
  "modalitesFormation",
  "contenuFormation",
];

/** Les champs exigés après l'organisme, dans l'ordre de la page. */
const CONTACT_FIELDS = ["telephoneOrganismeFormation", "emailOrganismeFormation", "lieuFormation"];

/** Les champs exigés dans « Votre choix », dans l'ordre de la page. */
const CHOIX_FIELDS = ["motivationChoixFormation", "apportFormation"];

const SEARCH: SectionFieldsAnswers = {
  certificationViseeEntryMode: ENTRY_MODE.SEARCH,
  organismeFormationEntryMode: ENTRY_MODE.SEARCH,
  fraisPedagogiques: "",
  fraisInscription: "",
  financements: [],
  currentFinancement: EMPTY_CURRENT_FINANCEMENT,
  hasCurrentFinancement: false,
};

const MANUAL: SectionFieldsAnswers = {
  ...SEARCH,
  certificationViseeEntryMode: ENTRY_MODE.MANUAL,
  organismeFormationEntryMode: ENTRY_MODE.MANUAL,
};

/** Des frais saisis : il reste 6000 € à la charge du bénéficiaire. */
const WITH_RESTE_A_CHARGE: SectionFieldsAnswers = { ...SEARCH, fraisPedagogiques: "6000" };

describe("findSectionFields", () => {
  it("exige 8 champs en recherche, dont le diplôme choisi", () => {
    expect(findSectionFields(SEARCH).formation).toEqual([
      "intituleFormation",
      "certificationVisee",
      ...FORMATION_FIELDS,
    ]);
  });

  it("exige 8 champs en saisie manuelle, dont l'intitulé du diplôme seul", () => {
    expect(findSectionFields(MANUAL).formation).toEqual([
      "intituleFormation",
      "intituleCertificationVisee",
      ...FORMATION_FIELDS,
    ]);
  });

  it("exige 4 champs pour l'organisme en recherche, dont l'organisme choisi", () => {
    expect(findSectionFields(SEARCH).organismeFormation).toEqual([
      "organismeFormation",
      ...CONTACT_FIELDS,
    ]);
  });

  it("exige 6 champs pour l'organisme en saisie manuelle, sans le NDA ni le domaine", () => {
    expect(findSectionFields(MANUAL).organismeFormation).toEqual([
      "denominationOrganismeFormation",
      "adresseOrganismeFormation",
      "siretOrganismeFormation",
      ...CONTACT_FIELDS,
    ]);
  });

  it("exige les deux zones de texte du choix, quel que soit le mode de saisie", () => {
    expect(findSectionFields(SEARCH).choix).toEqual(CHOIX_FIELDS);
    expect(findSectionFields(MANUAL).choix).toEqual(CHOIX_FIELDS);
  });

  it("n'exige que les frais pédagogiques tant qu'aucun montant n'est saisi, comme la maquette", () => {
    expect(findSectionFields(SEARCH).coutFinancement).toEqual(["fraisPedagogiques"]);
  });

  it("exige aussi le financement du reste à charge dès qu'il reste quelque chose à charge", () => {
    expect(findSectionFields(WITH_RESTE_A_CHARGE).coutFinancement).toEqual([
      "fraisPedagogiques",
      "financementResteACharge",
    ]);
    expect(findSectionFields({ ...SEARCH, fraisInscription: "150" }).coutFinancement).toEqual([
      "fraisPedagogiques",
      "financementResteACharge",
    ]);
  });

  it("exige les champs d'un financement tant que sa carte de saisie est ouverte", () => {
    expect(findSectionFields({ ...SEARCH, hasCurrentFinancement: true }).coutFinancement).toEqual([
      "fraisPedagogiques",
      "currentFinancement.financeur",
      "currentFinancement.montantDemande",
      "currentFinancement.statutDemande",
    ]);
    expect(
      findSectionFields({
        ...WITH_RESTE_A_CHARGE,
        hasCurrentFinancement: true,
        currentFinancement: { ...EMPTY_CURRENT_FINANCEMENT, financeur: FINANCEUR.AUTRE },
      }).coutFinancement,
    ).toEqual([
      "fraisPedagogiques",
      "currentFinancement.financeur",
      "currentFinancement.montantDemande",
      "currentFinancement.precisionFinanceur",
      "currentFinancement.statutDemande",
      "financementResteACharge",
    ]);
  });

  it("n'exige plus le financement du reste à charge quand les financements validés couvrent le coût", () => {
    expect(
      findSectionFields({ ...WITH_RESTE_A_CHARGE, financements: [{ montantDemande: "6000" }] })
        .coutFinancement,
    ).toEqual(["fraisPedagogiques"]);
  });

  it("ne lie pas le mode de saisie de l'organisme à celui du diplôme", () => {
    const fields = findSectionFields({ ...SEARCH, organismeFormationEntryMode: ENTRY_MODE.MANUAL });

    expect(fields.formation).toEqual(findSectionFields(SEARCH).formation);
    expect(fields.organismeFormation).toEqual(findSectionFields(MANUAL).organismeFormation);
  });
});

describe("findSectionValidatedFields", () => {
  it("contrôle aussi le code RNCP en saisie manuelle", () => {
    expect(findSectionValidatedFields(MANUAL).formation).toEqual([
      "intituleFormation",
      "intituleCertificationVisee",
      "numeroFiche",
      ...FORMATION_FIELDS,
    ]);
  });

  it("contrôle aussi le NDA en saisie manuelle de l'organisme", () => {
    expect(findSectionValidatedFields(MANUAL).organismeFormation).toEqual([
      "denominationOrganismeFormation",
      "adresseOrganismeFormation",
      "siretOrganismeFormation",
      "numeroDeclarationActivite",
      ...CONTACT_FIELDS,
    ]);
  });

  it("contrôle les deux zones de texte du choix", () => {
    expect(findSectionValidatedFields(MANUAL).choix).toEqual(CHOIX_FIELDS);
  });

  it("contrôle aussi les frais d'inscription et les autres frais, facultatifs", () => {
    expect(findSectionValidatedFields(SEARCH).coutFinancement).toEqual([
      "fraisPedagogiques",
      "fraisInscription",
      "autresFrais",
    ]);
    expect(findSectionValidatedFields(WITH_RESTE_A_CHARGE).coutFinancement).toEqual([
      "fraisPedagogiques",
      "fraisInscription",
      "financementResteACharge",
      "autresFrais",
    ]);
  });

  it("se confond avec les champs exigés en recherche, hors « Coût et financement »", () => {
    const validatedFields = findSectionValidatedFields(SEARCH);
    const requiredFields = findSectionFields(SEARCH);

    expect(validatedFields.formation).toEqual(requiredFields.formation);
    expect(validatedFields.organismeFormation).toEqual(requiredFields.organismeFormation);
    expect(validatedFields.choix).toEqual(requiredFields.choix);
  });
});
