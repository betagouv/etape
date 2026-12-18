import { addDays, addYears } from "date-fns";
import { describe, expect, it } from "vitest";

import { ENTRY_MODE } from "../domain/entry-mode";
import { formatFieldDate } from "../domain/field-date";
import { LONGUEUR_MAX_TEXTE } from "../domain/longueur-max-texte";
import {
  createFinancementsValues,
  EMPTY_CURRENT_FINANCEMENT,
  FINANCEUR,
  STATUT_DEMANDE,
} from "./domain/financement";
import { MODALITE_FORMATION } from "./domain/modalite-formation";
import { formationSchema } from "./schema";

/** Une date à `days` jours d'aujourd'hui, au format des champs : le schéma compare au jour même. */
function inDays(days: number): string {
  return formatFieldDate(addDays(new Date(), days));
}

/** Une date à `years` ans et `days` jours d'aujourd'hui, au format des champs. */
function inYearsAndDays(years: number, days: number): string {
  return formatFieldDate(addDays(addYears(new Date(), years), days));
}

/** Les messages d'un champ ; un champ du financement en cours se nomme par son chemin. */
function findMessages(data: Record<string, unknown>, field: string): string[] {
  const issues = formationSchema.safeParse(data).error?.issues ?? [];
  return issues
    .filter((issue) => issue.path[0] === field || issue.path.join(".") === field)
    .map((issue) => issue.message);
}

const CERTIFICATION = {
  numeroFiche: "RNCP12345",
  repertoire: "RNCP",
  intitule: "Boulanger",
  abrege: "CAP",
  niveau: 3,
  certificateurs: [{ siret: "11004301500012", nom: "Ministère de l’Éducation nationale" }],
};

const ORGANISME_FORMATION = {
  numeroDeclarationActivite: "11756782875",
  siret: "33506030700097",
  denomination: "01 CONTROLE",
  adresse: {
    libelle: "4 ALLEE DU CARRE 92230 GENNEVILLIERS",
    numeroVoie: null,
    voie: "4 ALLEE DU CARRE",
    complement: null,
    codePostal: "92230",
    commune: "GENNEVILLIERS",
    arrondissement: null,
    codeCommune: null,
    isEtranger: false,
    pays: null,
    codePays: null,
  },
  statutDiffusion: null,
  isQualiopiActionFormation: true,
};

const EMPTY_FORM = {
  intituleFormation: "",
  certificationViseeEntryMode: ENTRY_MODE.SEARCH,
  certificationVisee: null,
  intituleCertificationVisee: "",
  numeroFiche: "",
  dureeFormation: "",
  heuresParSemaine: "",
  dateDebutFormation: "",
  dateFinFormation: "",
  modalitesFormation: [],
  contenuFormation: "",
  organismeFormationEntryMode: ENTRY_MODE.SEARCH,
  organismeFormation: null,
  denominationOrganismeFormation: "",
  adresseOrganismeFormation: "",
  siretOrganismeFormation: "",
  numeroDeclarationActivite: "",
  domaineFormation: "",
  telephoneOrganismeFormation: "",
  emailOrganismeFormation: "",
  lieuFormation: "",
  motivationChoixFormation: "",
  apportFormation: "",
  fraisPedagogiques: "",
  fraisInscription: "",
  ...createFinancementsValues(),
  financementResteACharge: "",
  autresFrais: "",
};

/** Tout est rempli, diplôme choisi dans les répertoires et organisme choisi dans la liste. */
const VALID_FORM = {
  ...EMPTY_FORM,
  intituleFormation: "CAP Boulanger en un an",
  certificationVisee: CERTIFICATION,
  dureeFormation: "800",
  heuresParSemaine: "35",
  dateDebutFormation: inDays(30),
  dateFinFormation: inDays(365),
  modalitesFormation: [MODALITE_FORMATION.PRESENTIEL, MODALITE_FORMATION.PRATIQUE_ENTREPRISE],
  contenuFormation: "Technologie, pratique professionnelle, hygiène et sécurité.",
  organismeFormation: ORGANISME_FORMATION,
  telephoneOrganismeFormation: "01 23 45 67 89",
  emailOrganismeFormation: "contact@organisme.fr",
  lieuFormation: "Gennevilliers",
  motivationChoixFormation: "Deux organismes comparés ; celui-ci propose l’alternance.",
  apportFormation: "Elle couvre la pratique en fournil qui me manque.",
  fraisPedagogiques: "6000",
  financementResteACharge: "Épargne personnelle.",
};

/** L'organisme saisi à la main, le diplôme restant choisi dans les répertoires. */
const MANUAL_ORGANISME_FORM = {
  ...VALID_FORM,
  organismeFormationEntryMode: ENTRY_MODE.MANUAL,
  organismeFormation: null,
  denominationOrganismeFormation: "01 Contrôle",
  adresseOrganismeFormation: "4 allée du Carré, 92230 Gennevilliers",
  siretOrganismeFormation: "335 060 307 00097",
};

const MANUAL_FORM = {
  ...VALID_FORM,
  certificationViseeEntryMode: ENTRY_MODE.MANUAL,
  certificationVisee: null,
  intituleCertificationVisee: "CAP Boulanger",
};

describe("formationSchema", () => {
  it("accepte un formulaire rempli, en recherche comme en saisie manuelle", () => {
    expect(formationSchema.safeParse(VALID_FORM).success).toBe(true);
    expect(formationSchema.safeParse(MANUAL_FORM).success).toBe(true);
    expect(formationSchema.safeParse(MANUAL_ORGANISME_FORM).success).toBe(true);
  });

  it("signale chaque champ vide dès le premier envoi, diplôme et organisme compris", () => {
    const issues = formationSchema.safeParse(EMPTY_FORM).error?.issues ?? [];

    expect(new Set(issues.map(({ path }) => path.join(".")))).toEqual(
      new Set([
        "intituleFormation",
        "certificationVisee",
        "dureeFormation",
        "heuresParSemaine",
        "dateDebutFormation",
        "dateFinFormation",
        "modalitesFormation",
        "contenuFormation",
        "organismeFormation",
        "telephoneOrganismeFormation",
        "emailOrganismeFormation",
        "lieuFormation",
        "motivationChoixFormation",
        "apportFormation",
        "fraisPedagogiques",
      ]),
    );
    expect(findMessages(EMPTY_FORM, "dureeFormation")[0]).toBe(
      "Veuillez indiquer la durée totale de la formation.",
    );
    expect(findMessages(EMPTY_FORM, "modalitesFormation")).toEqual([
      "Veuillez indiquer comment se déroule la formation.",
    ]);
  });

  it("exige le diplôme choisi en recherche", () => {
    const data = { ...VALID_FORM, certificationVisee: null };
    expect(findMessages(data, "certificationVisee")).toEqual([
      "Veuillez choisir le diplôme, titre ou certificat délivré.",
    ]);
  });

  it("exige en saisie manuelle l'intitulé du diplôme, pas le code ni le niveau", () => {
    const data = { ...MANUAL_FORM, intituleCertificationVisee: "  " };
    const issues = formationSchema.safeParse(data).error?.issues ?? [];

    expect(issues.map(({ path }) => path.join("."))).toEqual(["intituleCertificationVisee"]);
    expect(issues[0]?.message).toBe("Veuillez saisir l’intitulé du diplôme, titre ou certificat.");
  });

  it("met le code RNCP en forme et le contrôle s'il est rempli", () => {
    const result = formationSchema.safeParse({ ...MANUAL_FORM, numeroFiche: "rncp 12345" });
    expect(result.data?.numeroFiche).toBe("RNCP12345");

    expect(findMessages({ ...MANUAL_FORM, numeroFiche: "RS5547" }, "numeroFiche")).toEqual([
      "Le code RNCP comporte RNCP suivi de chiffres, par exemple RNCP12345.",
    ]);
  });

  it("refuse un nombre d'heures qui n'est pas un entier d'au moins 1", () => {
    expect(findMessages({ ...VALID_FORM, dureeFormation: "35,5" }, "dureeFormation")).toEqual([
      "Indiquez un nombre entier d’heures, par exemple 400.",
    ]);
    expect(findMessages({ ...VALID_FORM, heuresParSemaine: "0" }, "heuresParSemaine")).toEqual([
      "Indiquez au moins 1 heure.",
    ]);
  });

  it("accepte 48 heures par semaine et refuse au-delà", () => {
    expect(formationSchema.safeParse({ ...VALID_FORM, heuresParSemaine: "48" }).success).toBe(true);
    expect(findMessages({ ...VALID_FORM, heuresParSemaine: "350" }, "heuresParSemaine")).toEqual([
      "Indiquez au plus 48 heures par semaine.",
    ]);
  });

  it("refuse une formation déjà commencée ou trop lointaine", () => {
    expect(
      findMessages({ ...VALID_FORM, dateDebutFormation: inDays(-1) }, "dateDebutFormation"),
    ).toEqual([
      "La formation ne doit pas avoir commencé : choisissez une date à partir d’aujourd’hui.",
    ]);
    expect(
      findMessages(
        { ...VALID_FORM, dateDebutFormation: inYearsAndDays(3, 1) },
        "dateDebutFormation",
      ),
    ).toEqual(["Choisissez une date dans les 3 ans à venir."]);
    expect(
      findMessages({ ...VALID_FORM, dateFinFormation: inYearsAndDays(6, 1) }, "dateFinFormation"),
    ).toEqual(["Choisissez une date dans les 6 ans à venir."]);
  });

  it("accepte une formation qui commence dans trois ans et finit plus tard", () => {
    const data = {
      ...VALID_FORM,
      dateDebutFormation: inYearsAndDays(3, 0),
      dateFinFormation: inYearsAndDays(5, 0),
    };
    expect(formationSchema.safeParse(data).success).toBe(true);
  });

  it("exige une date de fin après la date de début", () => {
    const data = { ...VALID_FORM, dateDebutFormation: inDays(30), dateFinFormation: inDays(30) };
    expect(findMessages(data, "dateFinFormation")).toEqual([
      "La date de fin doit être après la date de début.",
    ]);
  });

  it.each(["contenuFormation", "motivationChoixFormation", "apportFormation"])(
    "refuse plus de 1000 caractères dans %s",
    (fieldName) => {
      const data = { ...VALID_FORM, [fieldName]: "a".repeat(LONGUEUR_MAX_TEXTE + 1) };
      expect(findMessages(data, fieldName)).toHaveLength(1);
    },
  );

  it("exige l'organisme choisi en recherche", () => {
    const data = { ...VALID_FORM, organismeFormation: null };
    expect(findMessages(data, "organismeFormation")).toEqual([
      "Veuillez choisir l’organisme de formation.",
    ]);
  });

  it("exige en saisie manuelle la dénomination, l'adresse et le SIRET, pas le NDA ni le domaine", () => {
    const data = {
      ...MANUAL_ORGANISME_FORM,
      denominationOrganismeFormation: "  ",
      adresseOrganismeFormation: "",
      siretOrganismeFormation: "",
    };
    const issues = formationSchema.safeParse(data).error?.issues ?? [];

    expect(issues.map(({ path, message }) => [path.join("."), message])).toEqual([
      [
        "denominationOrganismeFormation",
        "Veuillez saisir la dénomination de l’organisme de formation.",
      ],
      ["adresseOrganismeFormation", "Veuillez saisir l’adresse de l’organisme de formation."],
      ["siretOrganismeFormation", "Le numéro SIRET doit comporter 14 chiffres."],
    ]);
  });

  it("contrôle l'organisme saisi à la main même quand le diplôme vient de la recherche", () => {
    const data = { ...MANUAL_ORGANISME_FORM, siretOrganismeFormation: "335 060 307" };
    expect(findMessages(data, "siretOrganismeFormation")).toEqual([
      "Le numéro SIRET doit comporter 14 chiffres.",
    ]);
  });

  it("retire les espaces du NDA et le contrôle s'il est rempli", () => {
    const result = formationSchema.safeParse({
      ...MANUAL_ORGANISME_FORM,
      numeroDeclarationActivite: "11 75 67828 75",
    });
    expect(result.data?.numeroDeclarationActivite).toBe("11756782875");

    const withLetter = formationSchema.safeParse({
      ...MANUAL_ORGANISME_FORM,
      numeroDeclarationActivite: "93 13 p0102 13",
    });
    expect(withLetter.data?.numeroDeclarationActivite).toBe("9313P010213");

    expect(
      findMessages(
        { ...MANUAL_ORGANISME_FORM, numeroDeclarationActivite: "1175678287" },
        "numeroDeclarationActivite",
      ),
    ).toEqual(["Le numéro de déclaration d’activité doit comporter 11 chiffres ou lettres."]);
  });

  it("n'exige plus rien de la saisie manuelle une fois l'organisme choisi dans la liste", () => {
    const data = { ...VALID_FORM, siretOrganismeFormation: "335", numeroDeclarationActivite: "1" };
    expect(formationSchema.safeParse(data).success).toBe(true);
  });

  it("accepte le téléphone d'un organisme en 08 et refuse un numéro incomplet ou en 00", () => {
    const withTelephone = (telephoneOrganismeFormation: string) => ({
      ...VALID_FORM,
      telephoneOrganismeFormation,
    });

    expect(formationSchema.safeParse(withTelephone("08 00 12 34 56")).success).toBe(true);
    expect(findMessages(withTelephone("01 23 45"), "telephoneOrganismeFormation")).toEqual([
      "Le numéro doit comporter 10 chiffres.",
    ]);
    expect(findMessages(withTelephone("00 23 45 67 89"), "telephoneOrganismeFormation")).toEqual([
      "Le numéro doit commencer par 01 à 09.",
    ]);
  });

  it("exige une adresse e-mail bien formée", () => {
    expect(findMessages(EMPTY_FORM, "emailOrganismeFormation")).toEqual([
      "Veuillez saisir l’adresse e-mail de l’organisme.",
    ]);
    expect(
      findMessages(
        { ...VALID_FORM, emailOrganismeFormation: "contact@organisme" },
        "emailOrganismeFormation",
      ),
    ).toEqual(["Saisissez une adresse e-mail valide, par exemple contact@organisme.fr."]);
    expect(
      formationSchema.safeParse({
        ...VALID_FORM,
        emailOrganismeFormation: " contact@organisme.fr ",
      }).data?.emailOrganismeFormation,
    ).toBe("contact@organisme.fr");
  });

  it("exige le lieu de la formation", () => {
    expect(findMessages({ ...VALID_FORM, lieuFormation: " " }, "lieuFormation")).toEqual([
      "Veuillez indiquer le lieu de la formation.",
    ]);
  });

  it("exige des frais pédagogiques en euros entiers, d'au moins 1 €", () => {
    expect(findMessages({ ...VALID_FORM, fraisPedagogiques: "" }, "fraisPedagogiques")).toEqual([
      "Veuillez indiquer les frais pédagogiques.",
    ]);
    expect(
      findMessages({ ...VALID_FORM, fraisPedagogiques: "6000,50" }, "fraisPedagogiques"),
    ).toEqual(["Indiquez un montant en euros, sans centimes, par exemple 6000."]);
    expect(findMessages({ ...VALID_FORM, fraisPedagogiques: "0" }, "fraisPedagogiques")).toEqual([
      "Indiquez au moins 1\u00a0€.",
    ]);
    expect(formationSchema.safeParse({ ...VALID_FORM, fraisPedagogiques: "6 000" }).success).toBe(
      true,
    );
  });

  it("refuse un montant de plus de 7 chiffres", () => {
    expect(
      findMessages({ ...VALID_FORM, fraisPedagogiques: "10000000" }, "fraisPedagogiques"),
    ).toEqual(["Ce montant est trop élevé. Vérifiez votre saisie."]);
    expect(
      findMessages({ ...VALID_FORM, fraisInscription: "9".repeat(400) }, "fraisInscription"),
    ).toEqual(["Ce montant est trop élevé. Vérifiez votre saisie."]);
    expect(formationSchema.safeParse({ ...VALID_FORM, fraisPedagogiques: "9999999" }).success).toBe(
      true,
    );
  });

  it("accepte des frais d'inscription vides, et les contrôle s'ils sont remplis", () => {
    expect(formationSchema.safeParse({ ...VALID_FORM, fraisInscription: "150" }).success).toBe(
      true,
    );
    expect(findMessages({ ...VALID_FORM, fraisInscription: "0" }, "fraisInscription")).toEqual([
      "Indiquez au moins 1\u00a0€.",
    ]);
  });

  it("exige le financement du reste à charge tant qu'il reste quelque chose à charge", () => {
    expect(
      findMessages({ ...VALID_FORM, financementResteACharge: " " }, "financementResteACharge"),
    ).toEqual(["Veuillez indiquer comment vous financerez le reste à charge."]);
    expect(
      findMessages(
        {
          ...VALID_FORM,
          fraisPedagogiques: "",
          fraisInscription: "150",
          financementResteACharge: "",
        },
        "financementResteACharge",
      ),
    ).toEqual(["Veuillez indiquer comment vous financerez le reste à charge."]);
  });

  it("n'exige pas le financement du reste à charge quand aucun montant n'est lisible", () => {
    expect(
      findMessages(
        { ...VALID_FORM, fraisPedagogiques: "", financementResteACharge: "" },
        "financementResteACharge",
      ),
    ).toEqual([]);
    expect(
      findMessages(
        { ...VALID_FORM, fraisPedagogiques: "6000,50", financementResteACharge: "" },
        "financementResteACharge",
      ),
    ).toEqual([]);
  });

  it("exige les champs du financement en cours tant que sa carte est ouverte, et pas ensuite", () => {
    const open = { ...VALID_FORM, hasCurrentFinancement: true };

    expect(findMessages(open, "currentFinancement.financeur")).toEqual([
      "Veuillez choisir le financeur.",
    ]);
    expect(findMessages(open, "currentFinancement.montantDemande")).toEqual([
      "Veuillez indiquer le montant demandé.",
    ]);
    expect(findMessages(open, "currentFinancement.statutDemande")).toEqual([
      "Veuillez indiquer où en est votre demande.",
    ]);
    expect(findMessages(open, "currentFinancement.precisionFinanceur")).toEqual([]);
    expect(formationSchema.safeParse(VALID_FORM).success).toBe(true);
  });

  it("exige la précision du financeur pour « Autre » seulement", () => {
    const autre = {
      ...VALID_FORM,
      hasCurrentFinancement: true,
      currentFinancement: { ...EMPTY_CURRENT_FINANCEMENT, financeur: FINANCEUR.AUTRE },
    };

    expect(findMessages(autre, "currentFinancement.precisionFinanceur")).toEqual([
      "Veuillez préciser le financeur.",
    ]);
  });

  it("refuse un montant demandé avec des centimes sans cacher les autres champs à remplir", () => {
    const open = {
      ...VALID_FORM,
      hasCurrentFinancement: true,
      currentFinancement: { ...EMPTY_CURRENT_FINANCEMENT, montantDemande: "400,50" },
    };

    expect(findMessages(open, "currentFinancement.montantDemande")).toEqual([
      "Indiquez un montant en euros, sans centimes, par exemple 6000.",
    ]);
    expect(findMessages(open, "currentFinancement.financeur")).toEqual([
      "Veuillez choisir le financeur.",
    ]);
  });

  it("n'exige plus le financement du reste à charge quand les financements validés couvrent le coût", () => {
    const financement = {
      id: "a",
      financeur: FINANCEUR.CPF,
      precisionFinanceur: "",
      montantDemande: "6000",
      statutDemande: STATUT_DEMANDE.NON_ENVOYEE,
    };

    expect(
      findMessages(
        { ...VALID_FORM, financements: [financement], financementResteACharge: "" },
        "financementResteACharge",
      ),
    ).toEqual([]);
    expect(
      findMessages(
        {
          ...VALID_FORM,
          financements: [{ ...financement, montantDemande: "5999" }],
          financementResteACharge: "",
        },
        "financementResteACharge",
      ),
    ).toEqual(["Veuillez indiquer comment vous financerez le reste à charge."]);
  });

  it("limite les deux zones de texte de « Coût et financement » à 1000 caractères", () => {
    const tooLong = "a".repeat(LONGUEUR_MAX_TEXTE + 1);

    expect(
      findMessages({ ...VALID_FORM, financementResteACharge: tooLong }, "financementResteACharge"),
    ).toEqual(["Votre texte ne doit pas dépasser 1000 caractères."]);
    expect(findMessages({ ...VALID_FORM, autresFrais: tooLong }, "autresFrais")).toEqual([
      "Votre texte ne doit pas dépasser 1000 caractères.",
    ]);
    expect(formationSchema.safeParse({ ...VALID_FORM, autresFrais: "" }).success).toBe(true);
  });
});
