import { useEffect, useRef, type RefObject } from "react";

import type { VoletId } from "../domain/volet-id";

/**
 * Focus sur le titre à chaque changement de volet, pour qu'il soit annoncé. Pas au premier
 * affichage, sauf `shouldFocusOnArrival` : le bouton qui a mené au dossier a disparu avec son
 * écran, et le focus avec lui.
 */
export function useVoletHeadingFocus(
  voletId: VoletId,
  shouldFocusOnArrival = false,
): RefObject<HTMLHeadingElement | null> {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownVoletId = useRef<VoletId | null>(shouldFocusOnArrival ? null : voletId);

  useEffect(() => {
    if (shownVoletId.current === voletId) return;
    shownVoletId.current = voletId;
    headingRef.current?.focus();
  }, [voletId]);

  return headingRef;
}
