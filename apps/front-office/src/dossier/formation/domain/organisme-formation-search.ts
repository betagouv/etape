import type { RemoteSearchTexts } from "../../domain/remote-search";

/** Les textes de la recherche de l'organisme de formation ; les titres des alertes sont aussi annoncés. */
export const ORGANISME_FORMATION_SEARCH_TEXTS: RemoteSearchTexts = {
  description:
    "Saisissez le numéro SIRET indiqué sur le devis, ou le nom de l’organisme suivi de la ville.",
  listLabel: "Organismes de formation",
  noResultTitle: "Aucun organisme ne correspond à cette recherche",
  noResultDescription:
    "Vérifiez l’orthographe, ajoutez la ville, ou saisissez le numéro SIRET indiqué sur le devis.",
  errorTitle: "La recherche d’organismes de formation ne répond pas pour le moment",
  errorDescription: "Vous pouvez saisir vous-même les informations de l’organisme.",
  manualEntryLabel: "Je ne trouve pas l’organisme",
  moreMessage: "Précisez votre recherche pour voir les autres organismes.",
  foundLabels: { one: "organisme trouvé", other: "organismes trouvés" },
};
