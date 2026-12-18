/** Les valeurs de `KeyboardEvent.key` dont dépend un comportement clavier. */
export const KEY = {
  ARROW_DOWN: "ArrowDown",
  ARROW_UP: "ArrowUp",
  ENTER: "Enter",
  ESCAPE: "Escape",
} as const;

/** Ce qu'une garde clavier lit d'une frappe : le `KeyboardEvent` de React y répond. */
export interface KeyPress {
  key: string;
  nativeEvent: { isComposing: boolean };
  preventDefault: () => void;
}

/** Vrai pour Entrée, sauf pendant une composition (saisie assistée) : Entrée y choisit un caractère. */
export function isEnterKey({ key, nativeEvent }: Pick<KeyPress, "key" | "nativeEvent">): boolean {
  return key === KEY.ENTER && !nativeEvent.isComposing;
}
