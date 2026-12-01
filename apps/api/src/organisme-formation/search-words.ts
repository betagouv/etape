import { normalizeForSearch } from "@etape/utils/text";

const NUMERO_SEPARATORS = /[\s.-]/g;
const NUMERO_PATTERN = /^\d+$/;

const WORD_PATTERN = /[\p{L}\p{N}]+/gu;

// La liste du ministère écrit « ST ETIENNE », Sirene « SAINT-ETIENNE » : seul le reste du nom se
// trouve dans les deux écritures.
const IGNORED_WORDS = new Set(["saint", "sainte", "st", "ste"]);

/**
 * Les mots à chercher, sans accents ni majuscules. Une saisie faite seulement de chiffres est un
 * seul numéro, même tapée avec des espaces, des points ou des tirets : un SIRET se lit
 * « 335 060 307 00097 » sur un devis. Sinon tout ce qui n'est ni lettre ni chiffre sépare deux
 * mots : « saint-etienne » et « côte d'or » se cherchent comme « saint etienne » et « cote d or ».
 */
export function toSearchWords(search: string): string[] {
  const numero = search.replace(NUMERO_SEPARATORS, "");
  if (NUMERO_PATTERN.test(numero)) return [numero];

  // Sans doublon : un mot répété ne filtre rien de plus, et coûte une comparaison sur chaque organisme.
  const words = [...new Set(normalizeForSearch(search).match(WORD_PATTERN) ?? [])];
  const searchedWords = words.filter((word) => !IGNORED_WORDS.has(word));

  // « saint » seul reste cherché : l'ignorer ne laisserait rien.
  return searchedWords.length > 0 ? searchedWords : words;
}
