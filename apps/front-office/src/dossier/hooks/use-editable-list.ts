import { useRef, useState, type RefCallback, type RefObject } from "react";
import { useWatch, type FieldPath, type FieldValues, type UseFormReturn } from "react-hook-form";

import { useAnnouncement } from "@etape/ui/hooks/use-announcement";
import { isEnterKey, type KeyPress } from "@etape/ui/lib/keys";
import { formatOptionId } from "@etape/ui/lib/option-id";

import { removeById, replaceById, type Identified } from "@/lib/list-by-id";

import { isOui, OUI_NON, type OuiNon } from "../domain/oui-non";
import { useButtonRegistry } from "./use-button-registry";
import { useFocusAfterRender } from "./use-focus-after-render";
import { useIsAnswerOui } from "./use-is-answer-oui";
import {
  useListRemoval,
  type ListRemovalItem,
  type UseListRemovalResult,
} from "./use-list-removal";

/** Ce que la liste annonce dans la région `role="status"` ; `index` est le rang de l'élément. */
export interface EditableListAnnouncements {
  formatAdded: (index: number) => string;
  formatEdited: (index: number) => string;
  formatCancelled: (index: number) => string;
  formatEditCancelled: (index: number) => string;
  formatRemoved: (index: number) => string;
  /** Quand on veut modifier un élément pendant une autre saisie. */
  editBlocked: string;
}

/** Comment écrire la réponse dans le formulaire. */
export interface EditableListAnswerOptions {
  shouldValidate: boolean;
}

/** La question oui/non d'un volet, quand c'est elle qui ouvre la liste. */
export interface EditableListQuestion<TFieldValues extends FieldValues, TCurrent> {
  /** Le champ de la question : il reprend le focus quand un « non » est abandonné. */
  field: FieldPath<TFieldValues>;
  /** La réponse ; absente tant qu'elle n'a pas été donnée. */
  readAnswer: (values: TFieldValues) => OuiNon | undefined;
  setAnswer: (answer: OuiNon, options?: EditableListAnswerOptions) => void;
  /** Vrai dès que la saisie porte quelque chose à perdre : un « non » prévient qu'il l'emporte. */
  isCurrentStarted: (current: TCurrent) => boolean;
  /** Vrai quand la saisie peut s'abandonner, à ce nombre d'éléments validés. */
  canCancelCurrent: (itemCount: number) => boolean;
  /** Pour la région `role="status"`, après un « non » confirmé. */
  formatAllRemoved: (itemCount: number) => string;
}

/**
 * Ce qui relie la liste au formulaire d'un volet. Le volet lit et écrit lui-même ses champs :
 * react-hook-form ne type ni `setValue` ni la lecture par nom sur un formulaire générique.
 */
export interface EditableListBinding<
  TFieldValues extends FieldValues,
  TItem extends Identified,
  TCurrent,
> {
  readItems: (values: TFieldValues) => readonly TItem[];
  readCurrent: (values: TFieldValues) => TCurrent;
  /** L'élément validé que la saisie modifie ; `null` pour un nouvel élément. */
  readCurrentItemId: (values: TFieldValues) => string | null;
  readIsCurrentOpen: (values: TFieldValues) => boolean;
  setItems: (items: TItem[]) => void;
  setCurrent: (current: TCurrent, itemId: string | null) => void;
  setIsCurrentOpen: (isCurrentOpen: boolean) => void;
  /** Tous les champs de la saisie : contrôlés à la validation, erreurs effacées à la fermeture. */
  currentFields: readonly FieldPath<TFieldValues>[];
  /** Le champ qui prend le focus quand la carte de saisie s'ouvre. */
  firstField: FieldPath<TFieldValues>;
  /** Les champs qu'exige la saisie telle qu'elle est remplie, dans l'ordre de la page. */
  findRequiredFields: (current: TCurrent) => readonly FieldPath<TFieldValues>[];
  createEmptyCurrent: () => TCurrent;
  /** La saisie qui rouvre un élément validé. */
  createCurrent: (item: TItem) => TCurrent;
  /** L'élément validé à partir de la saisie ; rien tant qu'elle ne suffit pas à le créer. */
  createItem: (id: string, current: TCurrent) => TItem | undefined;
  isCurrentFilled: (current: TCurrent) => boolean;
  /** Vrai tant que la liste, à ce nombre d'éléments, peut en recevoir un de plus. */
  canAdd: (itemCount: number) => boolean;
  announcements: EditableListAnnouncements;
  /** Absente quand la liste est toujours affichée, sans question qui l'ouvre. */
  question?: EditableListQuestion<TFieldValues, TCurrent>;
}

/** La carte de saisie d'un élément : son état et ses actions. */
export interface EditableListCurrentState {
  isOpen: boolean;
  /** L'élément validé que la saisie modifie ; `null` pour un nouvel élément. */
  itemId: string | null;
  /** Le rang de l'élément en cours de saisie : celui de l'élément modifié, ou le suivant. */
  index: number;
  /** Faux tant qu'un champ exigé de la saisie est vide : le bouton de validation est grisé. */
  isFilled: boolean;
  /** Faux pour le premier élément d'une liste ouverte par une question : il ne s'annule pas, on répond « non » (maquettes 10 et 13 de « Mon futur métier »). */
  canCancel: boolean;
  /** Vrai quand la carte d'un nouvel élément vient de s'ouvrir, tant que le focus ne l'a pas quittée. */
  isHighlighted: boolean;
  validate: () => Promise<void>;
  /** Entrée dans un champ d'une ligne valide la saisie, au lieu d'envoyer tout le volet. */
  validateOnEnter: (event: KeyPress) => void;
  cancel: () => void;
  removeHighlight: () => void;
}

/** Les éléments validés, et les boutons qui en ajoutent ou en modifient un. */
export interface EditableListState<TItem extends Identified> {
  items: readonly TItem[];
  /** Faux quand le nombre maximal d'éléments est atteint. */
  canAdd: boolean;
  /** L'élément qu'on a voulu modifier pendant une autre saisie : sa carte dit pourquoi rien ne se passe. */
  blockedItemId: string | null;
  /** Le bouton d'ajout : il prend le focus quand la carte d'une nouvelle saisie se referme. */
  addButtonRef: RefObject<HTMLButtonElement | null>;
  /** Le bouton « Modifier » d'un élément validé : il reprend le focus quand sa modification se referme. */
  registerEditButton: (itemId: string) => RefCallback<HTMLButtonElement>;
  add: () => void;
  edit: (item: TItem) => void;
}

/** Ce que renvoie `useEditableList` : la réponse à la question, l'annonce, la carte de saisie, les éléments validés et la fenêtre de suppression. */
export interface UseEditableListResult<TItem extends Identified> {
  /** Vrai après un « oui » à la question : la liste s'affiche. Toujours vrai sans question. */
  isAnswerOui: boolean;
  /** Après la réponse à la question : un « non » qui emporterait des éléments validés demande confirmation. */
  changeAnswer: (answer: OuiNon) => void;
  /** Pour la région `role="status"` de l'écran. */
  announcement: string;
  current: EditableListCurrentState;
  list: EditableListState<TItem>;
  /** La fenêtre qui confirme une suppression ; un « non » l'ouvre par `changeAnswer`. */
  removalDialog: Omit<UseListRemovalResult<TItem>, "requestAllRemoval">;
}

/**
 * Une liste d'éléments saisis un par un dans le formulaire d'un volet : valider la saisie en
 * cours l'ajoute à la liste, ou met à jour l'élément qu'elle modifie, et referme sa carte ; en
 * ajouter ou en modifier un la rouvre, et l'annuler la referme. Une seule saisie à la fois. Un
 * élément validé se supprime par sa corbeille, après confirmation (`useListRemoval`).
 *
 * Quand une question oui/non ouvre la liste, un « oui » montre toujours quelque chose : la
 * première saisie ne s'annule pas et se rouvre si la liste se vide ; un « non » emporte tout,
 * après confirmation lui aussi.
 */
/** Sans question, la liste est toujours affichée. */
function readOui(): OuiNon {
  return OUI_NON.OUI;
}

export function useEditableList<
  TFieldValues extends FieldValues,
  TItem extends Identified,
  TCurrent,
>(
  form: UseFormReturn<TFieldValues>,
  binding: EditableListBinding<TFieldValues, TItem, TCurrent>,
): UseEditableListResult<TItem> {
  const { control } = form;
  const { announcements, question } = binding;
  const isAnswerOui = useIsAnswerOui(control, question?.readAnswer ?? readOui);
  const items = useWatch({ control, compute: (values: TFieldValues) => binding.readItems(values) });
  const isCurrentOpen = useWatch({
    control,
    compute: (values: TFieldValues) => binding.readIsCurrentOpen(values),
  });
  const currentItemId = useWatch({
    control,
    compute: (values: TFieldValues) => binding.readCurrentItemId(values),
  });
  // Calculé dans l'abonnement : la carte n'est pas re-rendue à chaque frappe.
  const isCurrentFilled = useWatch({
    control,
    compute: (values: TFieldValues) => binding.isCurrentFilled(binding.readCurrent(values)),
  });
  const { message: announcement, announce } = useAnnouncement();
  const [isHighlighted, setHighlighted] = useState(false);
  const [blockedItemId, setBlockedItemId] = useState<string | null>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const editButtons = useButtonRegistry();
  // Les cartes et les boutons se remplacent : le focus suit, une fois le remplaçant affiché.
  const focusAfterRender = useFocusAfterRender();

  const editedIndex = items.findIndex(({ id }) => id === currentItemId);
  const isEditing = editedIndex >= 0;
  const currentIndex = isEditing ? editedIndex : items.length;
  const canAdd = binding.canAdd(items.length);

  const focusAddButton = (): void => addButtonRef.current?.focus();
  const focusFirstField = (): void => form.setFocus(binding.firstField);

  /** Le focus revient au bouton « Modifier » de l'élément dont la modification se referme. */
  const focusEditButton = (itemId: string) => (): void => {
    editButtons.focus(itemId);
  };

  /** La saisie repart de champs vides, sans erreur, et ne modifie plus aucun élément. */
  const resetCurrent = (): void => {
    // Pas de `resetField` : il rendrait les valeurs de départ du formulaire, qui seront un jour
    // celles du dossier enregistré.
    binding.setCurrent(binding.createEmptyCurrent(), null);
    form.clearErrors(binding.currentFields);
    setHighlighted(false);
    setBlockedItemId(null);
  };

  /** Referme la carte de saisie sur des champs vides, puis place le focus. */
  const closeCurrent = (focus: () => void): void => {
    focusAfterRender(focus);
    binding.setIsCurrentOpen(false);
    resetCurrent();
  };

  /** Un élément, par sa corbeille : les suivants remontent d'un rang. */
  const removeItem = ({ item, index }: ListRemovalItem<TItem>): (() => void) => {
    const remaining = removeById(items, item.id);
    binding.setItems(remaining);
    // Sans élément ni saisie ouverte, le « oui » n'aurait plus rien à montrer : la saisie se rouvre.
    if (question !== undefined && remaining.length === 0 && !isCurrentOpen)
      binding.setIsCurrentOpen(true);
    setBlockedItemId(null);
    announce(announcements.formatRemoved(index));

    // L'élément qui prend la place, sinon le bouton d'ajout, sinon la saisie ouverte.
    const nextId = remaining[index]?.id;
    return () => {
      if (nextId !== undefined && editButtons.focus(nextId)) return;
      if (addButtonRef.current) addButtonRef.current.focus();
      else focusFirstField();
    };
  };

  /** Un « non » confirmé : tout ce qui touche à la liste repart de zéro. */
  const removeAllItems = (itemCount: number): (() => void) => {
    // Seul un « non » demande de tout supprimer : sans question, rien n'arrive ici.
    if (question === undefined) return focusAddButton;
    binding.setItems([]);
    resetCurrent();
    // Un « oui » à venir rouvrira la saisie du premier élément.
    binding.setIsCurrentOpen(true);
    question.setAnswer(OUI_NON.NON, { shouldValidate: true });
    announce(question.formatAllRemoved(itemCount));
    return () => document.getElementById(formatOptionId(question.field, OUI_NON.NON))?.focus();
  };

  const { requestAllRemoval, ...removalDialog } = useListRemoval(items, {
    removeItem,
    removeAllItems,
    focusAnswer: () => {
      if (question !== undefined) form.setFocus(question.field);
    },
  });

  const validate = async (): Promise<void> => {
    const isValid = await form.trigger(binding.currentFields);
    if (!isValid) {
      // Le bouton grisé reste cliquable : il mène au premier champ à remplir, erreur affichée.
      const invalidField = binding
        .findRequiredFields(binding.readCurrent(form.getValues()))
        .find((name) => form.getFieldState(name).invalid);
      if (invalidField) form.setFocus(invalidField);
      return;
    }

    const values = form.getValues();
    const itemId = binding.readCurrentItemId(values);
    const validatedItems = binding.readItems(values);
    const item = binding.createItem(itemId ?? crypto.randomUUID(), binding.readCurrent(values));
    if (item === undefined) return;

    if (itemId === null) {
      // Le bouton d'ajout s'arrête au maximum ; une saisie restée ouverte au-delà ne s'ajoute pas non plus.
      if (!binding.canAdd(validatedItems.length)) return;
      binding.setItems([...validatedItems, item]);
      closeCurrent(focusAddButton);
      announce(announcements.formatAdded(currentIndex));
    } else {
      binding.setItems(replaceById(validatedItems, item));
      closeCurrent(focusEditButton(item.id));
      announce(announcements.formatEdited(currentIndex));
    }
  };

  const validateOnEnter = (event: KeyPress): void => {
    if (!isEnterKey(event)) return;
    event.preventDefault();
    void validate();
  };

  const add = (): void => {
    if (!canAdd) return;
    focusAfterRender(focusFirstField);
    binding.setIsCurrentOpen(true);
    setHighlighted(true);
    announce("");
  };

  const edit = (item: TItem): void => {
    if (isCurrentOpen) {
      // Une seule saisie à la fois : la carte de l'élément dit quoi faire d'abord.
      setBlockedItemId(item.id);
      announce(announcements.editBlocked);
      return;
    }
    focusAfterRender(focusFirstField);
    binding.setCurrent(binding.createCurrent(item), item.id);
    binding.setIsCurrentOpen(true);
    announce("");
  };

  const cancel = (): void => {
    if (currentItemId !== null && isEditing) {
      closeCurrent(focusEditButton(currentItemId));
      announce(announcements.formatEditCancelled(currentIndex));
    } else {
      closeCurrent(focusAddButton);
      announce(announcements.formatCancelled(currentIndex));
    }
  };

  const changeAnswer = (nextAnswer: OuiNon): void => {
    if (question === undefined || isOui(nextAnswer)) return;
    if (items.length === 0) {
      // La saisie en cours n'est plus demandée : ses erreurs ne restent pas au résumé.
      form.clearErrors(binding.currentFields);
      return;
    }
    // Le « non » emporterait les éléments validés : la réponse reste « oui » jusqu'à la confirmation.
    question.setAnswer(OUI_NON.OUI);
    // Une modification porte sur un élément que la fenêtre liste déjà : seule une nouvelle saisie s'y ajoute.
    requestAllRemoval(
      currentItemId === null && question.isCurrentStarted(binding.readCurrent(form.getValues())),
    );
  };

  return {
    isAnswerOui,
    changeAnswer,
    announcement,
    current: {
      isOpen: isCurrentOpen,
      itemId: currentItemId,
      index: currentIndex,
      isFilled: isCurrentFilled,
      canCancel: question?.canCancelCurrent(items.length) ?? true,
      isHighlighted,
      validate,
      validateOnEnter,
      cancel,
      removeHighlight: () => setHighlighted(false),
    },
    list: {
      items,
      canAdd,
      blockedItemId,
      addButtonRef,
      registerEditButton: editButtons.register,
      add,
      edit,
    },
    removalDialog,
  };
}
