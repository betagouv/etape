/** Un élément d'une liste, reconnu par son `id` : le formulaire rend des copies, pas les objets qu'on lui a confiés. */
export interface Identified {
  id: string;
}

/** La liste où `item` a pris la place de l'élément qui porte son `id`. */
export function replaceById<TItem extends Identified>(
  items: readonly TItem[],
  item: TItem,
): TItem[] {
  return items.map((current) => (current.id === item.id ? item : current));
}

/** La liste sans l'élément qui porte cet `id` : les suivants remontent d'un rang. */
export function removeById<TItem extends Identified>(items: readonly TItem[], id: string): TItem[] {
  return items.filter((current) => current.id !== id);
}
