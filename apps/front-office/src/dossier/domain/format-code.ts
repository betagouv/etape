/** Un code de référentiel tel qu'il s'écrit : sans espace, en majuscules (« D1102 », « RNCP12345 »). */
export function formatCode(value: string): string {
  return value.replace(/\s/g, "").toUpperCase();
}
