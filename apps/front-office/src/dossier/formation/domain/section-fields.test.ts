import { describe, expect, it } from "vitest";

import { ENTRY_MODE } from "../../domain/entry-mode";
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
const REQUIRED_CONTACT_FIELDS = ["telephoneOrganismeFormation", "lieuFormation"];

/** Les mêmes, avec l'adresse e-mail, facultative mais contrôlée. */
const CONTACT_FIELDS = ["telephoneOrganismeFormation", "emailOrganismeFormation", "lieuFormation"];

const SEARCH: SectionFieldsAnswers = {
  certificationViseeEntryMode: ENTRY_MODE.SEARCH,
  organismeFormationEntryMode: ENTRY_MODE.SEARCH,
};

const MANUAL: SectionFieldsAnswers = {
  certificationViseeEntryMode: ENTRY_MODE.MANUAL,
  organismeFormationEntryMode: ENTRY_MODE.MANUAL,
};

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

  it("exige 3 champs pour l'organisme en recherche, dont l'organisme choisi, sans l'adresse e-mail", () => {
    expect(findSectionFields(SEARCH).organismeFormation).toEqual([
      "organismeFormation",
      ...REQUIRED_CONTACT_FIELDS,
    ]);
  });

  it("exige 5 champs pour l'organisme en saisie manuelle, sans le NDA ni le domaine", () => {
    expect(findSectionFields(MANUAL).organismeFormation).toEqual([
      "denominationOrganismeFormation",
      "adresseOrganismeFormation",
      "siretOrganismeFormation",
      ...REQUIRED_CONTACT_FIELDS,
    ]);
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

  it("contrôle aussi le NDA et l'adresse e-mail en saisie manuelle de l'organisme", () => {
    expect(findSectionValidatedFields(MANUAL).organismeFormation).toEqual([
      "denominationOrganismeFormation",
      "adresseOrganismeFormation",
      "siretOrganismeFormation",
      "numeroDeclarationActivite",
      ...CONTACT_FIELDS,
    ]);
  });

  it("se confond avec les champs exigés du diplôme en recherche", () => {
    expect(findSectionValidatedFields(SEARCH).formation).toEqual(
      findSectionFields(SEARCH).formation,
    );
  });

  it("contrôle aussi l'adresse e-mail quand l'organisme vient de la recherche", () => {
    expect(findSectionValidatedFields(SEARCH).organismeFormation).toEqual([
      "organismeFormation",
      ...CONTACT_FIELDS,
    ]);
  });
});
