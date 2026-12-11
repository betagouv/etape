/** Une seule espace entre deux mots, aucune aux bords : les retours à la ligne comptent comme des espaces. */
export function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}
