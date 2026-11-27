import { useRef, useState, type RefCallback, type RefObject } from "react";
import { flushSync } from "react-dom";

import { useAnnouncement } from "@etape/ui/hooks/use-announcement";

import { joinAnnouncements } from "@/lib/join-announcements";
import { removeById } from "@/lib/list-by-id";

import {
  checkFichiers,
  createPieces,
  formatAddAnnouncement,
  formatRemoveAnnouncement,
  type PieceJustificative,
  type RejectedFichier,
} from "../domain/piece-justificative";
import { useButtonRegistry } from "./use-button-registry";

/** Un refus affiché : son `id` sert à le retrouver quand on ferme son message. */
export interface DisplayedRejection extends RejectedFichier {
  id: string;
}

/** Les refus d'un ajout, prêts à s'afficher : chacun sous un nouvel `id`. */
export function createDisplayedRejections(
  rejected: readonly RejectedFichier[],
): DisplayedRejection[] {
  return rejected.map((item) => ({ ...item, id: crypto.randomUUID() }));
}

/** Ce que renvoie `usePiecesJustificatives` : les refus à afficher, l'annonce, la suppression en attente et les actions de l'écran. */
export interface UsePiecesJustificativesResult {
  /** Les fichiers refusés au dernier ajout, tant que leur message n'est pas fermé. */
  rejections: readonly DisplayedRejection[];
  /** Pour la région `role="status"` de l'écran : ajout, refus ou retrait. */
  announcement: string;
  /** Le bouton d'ajout : il reprend le focus quand un fichier ou un message disparaît. */
  triggerRef: RefObject<HTMLButtonElement | null>;
  /** La pièce dont la suppression attend confirmation ; `null` sinon. */
  pendingRemovalId: string | null;
  /** « Annuler » de la confirmation : il prend le focus à son ouverture. */
  cancelRemovalRef: RefObject<HTMLButtonElement | null>;
  /** La référence de la corbeille d'une pièce : elle reprend le focus quand on annule. */
  registerRemoveButton: (id: string) => RefCallback<HTMLButtonElement>;
  addFichiers: (fichiers: File[]) => void;
  askRemoval: (piece: PieceJustificative) => void;
  cancelRemoval: () => void;
  confirmRemoval: () => void;
  dismissRejection: (id: string) => void;
}

/** Ce que le champ laisse à l'écran : l'annonce d'un changement ailleurs, et le retrait du dernier fichier. */
export interface PiecesJustificativesOptions {
  /** Ce que l'ajout ou le retrait change ailleurs, annoncé à la suite : le statut du volet. */
  describeChange?: (pieces: readonly PieceJustificative[]) => string;
  /**
   * Le retrait du dernier fichier, quand il emporte le document : l'écran le fait confirmer dans
   * sa fenêtre. Sans lui, la confirmation reste dans la ligne du fichier.
   */
  onLastPieceRemove?: (piece: PieceJustificative) => void;
  /** Les refus d'un dépôt fait avant que le champ n'existe : ceux de la carte qui ouvre la saisie. */
  initialRejections?: readonly DisplayedRejection[];
}

/**
 * Le dépôt de pièces justificatives d'un champ : contrôle des fichiers ajoutés, refus à afficher,
 * confirmation des suppressions et annonces. Les pièces elles-mêmes vivent dans le formulaire.
 */
export function usePiecesJustificatives(
  pieces: readonly PieceJustificative[],
  onChange: (pieces: PieceJustificative[]) => void,
  { describeChange, onLastPieceRemove, initialRejections = [] }: PiecesJustificativesOptions = {},
): UsePiecesJustificativesResult {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRemovalRef = useRef<HTMLButtonElement>(null);
  const removeButtons = useButtonRegistry();
  const [rejections, setRejections] = useState<readonly DisplayedRejection[]>(initialRejections);
  const [pendingRemovalId, setPendingRemovalId] = useState<string | null>(null);
  const { message: announcement, announce } = useAnnouncement();

  const addFichiers = (fichiers: File[]): void => {
    // Un dépôt sans fichier ne dit rien : les refus affichés restent.
    if (fichiers.length === 0) return;
    const checked = checkFichiers(fichiers);
    let change = "";
    if (checked.accepted.length > 0) {
      const next = [...pieces, ...createPieces(checked.accepted, new Date())];
      change = describeChange?.(next) ?? "";
      onChange(next);
    }
    // Les refus d'un ajout remplacent ceux du précédent : ils ne concernent plus ce qu'on vient de faire.
    setRejections(createDisplayedRejections(checked.rejected));
    announce(joinAnnouncements(formatAddAnnouncement(checked), change));
  };

  const askRemoval = (piece: PieceJustificative): void => {
    if (onLastPieceRemove && pieces.length === 1) {
      onLastPieceRemove(piece);
      return;
    }
    flushSync(() => setPendingRemovalId(piece.id));
    cancelRemovalRef.current?.focus();
  };

  const cancelRemoval = (): void => {
    const id = pendingRemovalId;
    flushSync(() => setPendingRemovalId(null));
    if (id !== null) removeButtons.focus(id);
  };

  const confirmRemoval = (): void => {
    const piece = pieces.find(({ id }) => id === pendingRemovalId);
    setPendingRemovalId(null);
    if (!piece) return;
    const next = removeById(pieces, piece.id);
    const change = describeChange?.(next) ?? "";
    onChange(next);
    announce(joinAnnouncements(formatRemoveAnnouncement(piece.fichier.name), change));
    // La ligne disparaît avec son bouton : sans cela, le focus retombe sur la page.
    triggerRef.current?.focus();
  };

  const dismissRejection = (id: string): void => {
    setRejections((current) => current.filter((item) => item.id !== id));
    triggerRef.current?.focus();
  };

  return {
    rejections,
    announcement,
    triggerRef,
    pendingRemovalId,
    cancelRemovalRef,
    registerRemoveButton: removeButtons.register,
    addFichiers,
    askRemoval,
    cancelRemoval,
    confirmRemoval,
    dismissRejection,
  };
}
