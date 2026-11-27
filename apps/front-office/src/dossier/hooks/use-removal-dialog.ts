import { useRef, useState } from "react";

/** Ce que renvoie `useRemovalDialog` : la suppression qui attend sa confirmation, l'état de la fenêtre et le focus à sa fermeture. */
export interface UseRemovalDialogResult<TRemoval> {
  /** La suppression à confirmer ; gardée après la fermeture de la fenêtre, le temps qu'elle disparaisse. */
  removal: TRemoval | null;
  isRemovalOpen: boolean;
  requestRemoval: (removal: TRemoval) => void;
  /** Referme la fenêtre ; `focus` s'exécute quand elle a disparu. */
  closeRemoval: (focus: () => void) => void;
  /** À la fermeture de la fenêtre : le focus va là où la suppression, ou son abandon, l'a prévu. */
  restoreFocusAfterRemoval: () => void;
}

/**
 * La fenêtre qui fait confirmer une suppression : ce qu'elle montre, son ouverture, et le focus
 * à sa fermeture. Elle n'a pas de déclencheur à qui le rendre : chaque issue dit où il va, et la
 * fenêtre le retient tant qu'elle est là. Ce qui change dans le formulaire reste à l'appelant.
 */
export function useRemovalDialog<TRemoval>(): UseRemovalDialogResult<TRemoval> {
  const [removal, setRemoval] = useState<TRemoval | null>(null);
  const [isRemovalOpen, setRemovalOpen] = useState(false);
  const focusOnClose = useRef<(() => void) | null>(null);

  const requestRemoval = (next: TRemoval): void => {
    setRemoval(next);
    setRemovalOpen(true);
  };

  const closeRemoval = (focus: () => void): void => {
    focusOnClose.current = focus;
    setRemovalOpen(false);
  };

  const restoreFocusAfterRemoval = (): void => {
    focusOnClose.current?.();
    focusOnClose.current = null;
  };

  return { removal, isRemovalOpen, requestRemoval, closeRemoval, restoreFocusAfterRemoval };
}
