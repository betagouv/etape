/** Les parties non vides jointes par une espace ; `null` s'il n'en reste aucune. */
export function joinParts(parts: (string | null)[]): string | null {
  const filled = parts.filter(Boolean);
  return filled.length > 0 ? filled.join(" ") : null;
}
