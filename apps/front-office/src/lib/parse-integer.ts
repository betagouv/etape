const INTEGER_PATTERN = /^\d+$/;

/** Le nombre entier saisi, `undefined` si ce n'en est pas un (« 35,5 », « 35 h », « -3 »). */
export function parseInteger(value: string): number | undefined {
  const trimmed = value.trim();
  return INTEGER_PATTERN.test(trimmed) ? Number(trimmed) : undefined;
}
