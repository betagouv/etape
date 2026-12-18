import type { RefCallback } from "react";

import type { Identified } from "@/lib/list-by-id";

import { useButtonRegistry } from "./use-button-registry";
import { useRemovalDialog } from "./use-removal-dialog";

/** Un élément que la fenêtre de confirmation montre, et son rang. */
export interface ListRemovalItem<TItem extends Identified> {
  item: TItem;
  index: number;
}

/** La suppression qui attend sa confirmation : un élément par sa corbeille, ou tous après un « non ». */
export interface ListRemoval<TItem extends Identified> {
  items: readonly ListRemovalItem<TItem>[];
  /** Vrai quand la suppression répond à un « non » : confirmée, la réponse devient « non ». */
  isAnswerNon: boolean;
  /** Vrai quand ce « non » emporte aussi une saisie commencée : la fenêtre le dit. */
  isCurrentRemoved: boolean;
}

/**
 * Ce que la fenêtre demande à qui porte la liste. Chaque suppression rend de quoi placer le
 * focus : la fenêtre le retient tant qu'elle est là, il se place à sa fermeture.
 */
export interface ListRemovalActions<TItem extends Identified> {
  removeItem: (item: ListRemovalItem<TItem>) => () => void;
  removeAllItems: (itemCount: number) => () => void;
  /** Le focus revient à la question quand un « non » est abandonné. */
  focusAnswer: () => void;
}

/** Ce que renvoie `useListRemoval` : l'état de la fenêtre de confirmation et ses issues. */
export interface UseListRemovalResult<TItem extends Identified> {
  /** La suppression à confirmer ; gardée après la fermeture de la fenêtre, le temps qu'elle disparaisse. */
  removal: ListRemoval<TItem> | null;
  isRemovalOpen: boolean;
  /** La corbeille d'un élément validé : elle reprend le focus quand sa suppression est abandonnée. */
  registerRemoveButton: (itemId: string) => RefCallback<HTMLButtonElement>;
  requestRemoval: (item: TItem) => void;
  /** Tous les éléments validés, pour un « non » qui les emporterait, avec ou sans saisie commencée. */
  requestAllRemoval: (isCurrentRemoved: boolean) => void;
  cancelRemoval: () => void;
  confirmRemoval: () => void;
  /** À la fermeture de la fenêtre : le focus va là où la suppression, ou son abandon, l'a prévu. */
  restoreFocusAfterRemoval: () => void;
}

/**
 * La confirmation d'une suppression dans une liste : ce que la fenêtre montre, son ouverture,
 * et où va le focus quand elle se ferme. Ce qui change dans le formulaire reste à l'appelant.
 */
export function useListRemoval<TItem extends Identified>(
  items: readonly TItem[],
  { removeItem, removeAllItems, focusAnswer }: ListRemovalActions<TItem>,
): UseListRemovalResult<TItem> {
  const dialog = useRemovalDialog<ListRemoval<TItem>>();
  const { removal } = dialog;
  const removeButtons = useButtonRegistry();

  const requestRemoval = (item: TItem): void => {
    // Par son `id` : le formulaire rend des copies, pas les objets qu'on lui a confiés.
    const index = items.findIndex(({ id }) => id === item.id);
    if (index < 0) return;
    dialog.requestRemoval({
      items: [{ item, index }],
      isAnswerNon: false,
      isCurrentRemoved: false,
    });
  };

  const requestAllRemoval = (isCurrentRemoved: boolean): void => {
    dialog.requestRemoval({
      items: items.map((item, index) => ({ item, index })),
      isAnswerNon: true,
      isCurrentRemoved,
    });
  };

  const cancelRemoval = (): void => {
    if (removal === null) return;
    const [first] = removal.items;
    // Le focus revient d'où part la suppression : la question, ou la corbeille.
    dialog.closeRemoval(
      removal.isAnswerNon || first === undefined
        ? focusAnswer
        : () => removeButtons.focus(first.item.id),
    );
  };

  const confirmRemoval = (): void => {
    if (removal === null) return;
    const [first] = removal.items;
    if (removal.isAnswerNon) dialog.closeRemoval(removeAllItems(removal.items.length));
    else if (first !== undefined) dialog.closeRemoval(removeItem(first));
  };

  return {
    removal,
    isRemovalOpen: dialog.isRemovalOpen,
    registerRemoveButton: removeButtons.register,
    requestRemoval,
    requestAllRemoval,
    cancelRemoval,
    confirmRemoval,
    restoreFocusAfterRemoval: dialog.restoreFocusAfterRemoval,
  };
}
