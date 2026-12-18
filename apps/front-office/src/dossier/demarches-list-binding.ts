import type { FieldPathByValue, FieldValues } from "react-hook-form";

import {
  canAddDemarche,
  canCancelDemarche,
  createCurrentDemarche,
  createDemarche,
  DEMARCHE_FIELDS,
  EDIT_BLOCKED_MESSAGE,
  EMPTY_CURRENT_DEMARCHE,
  findDemarcheFields,
  formatAllRemovedAnnouncement,
  formatCancelAnnouncement,
  formatDemarcheAnnouncement,
  formatEditAnnouncement,
  formatEditCancelAnnouncement,
  formatRemovalAnnouncement,
  isDemarcheFilled,
  isDemarcheStarted,
  type CurrentDemarche,
  type Demarche,
  type DemarchesValues,
} from "./domain/demarche";
import type { OuiNon } from "./domain/oui-non";
import type { PieceJustificative } from "./domain/piece-justificative";
import type {
  EditableListAnnouncements,
  EditableListAnswerOptions,
  EditableListBinding,
} from "./hooks/use-editable-list";

const ANNOUNCEMENTS: EditableListAnnouncements = {
  formatAdded: formatDemarcheAnnouncement,
  formatEdited: formatEditAnnouncement,
  formatCancelled: formatCancelAnnouncement,
  formatEditCancelled: formatEditCancelAnnouncement,
  formatRemoved: formatRemovalAnnouncement,
  editBlocked: EDIT_BLOCKED_MESSAGE,
};

/** Les champs du volet que le bloc des démarches affiche, contrôle et où il place le focus. */
export interface DemarchesFieldNames<TFieldValues extends FieldValues, TType extends string> {
  /** La question du volet : « oui » ouvre les démarches. */
  answer: FieldPathByValue<TFieldValues, OuiNon | undefined>;
  typeDemarche: FieldPathByValue<TFieldValues, TType | undefined>;
  precisionTypeDemarche: FieldPathByValue<TFieldValues, string>;
  apportDemarche: FieldPathByValue<TFieldValues, string>;
  piecesJustificatives: FieldPathByValue<TFieldValues, PieceJustificative[]>;
}

/**
 * Ce qui relie les démarches au formulaire d'un volet. Le volet écrit lui-même ses champs :
 * react-hook-form ne type pas `setValue` sur un formulaire générique.
 */
export interface DemarchesBinding<TFieldValues extends FieldValues, TType extends string> {
  fields: DemarchesFieldNames<TFieldValues, TType>;
  /** La réponse à la question du volet ; absente tant qu'elle n'a pas été donnée. */
  readAnswer: (values: TFieldValues) => OuiNon | undefined;
  setAnswer: (answer: OuiNon, options?: EditableListAnswerOptions) => void;
  setDemarches: (demarches: Demarche<TType>[]) => void;
  /** La saisie en cours et la démarche validée qu'elle modifie ; `null` pour une nouvelle démarche. */
  setCurrentDemarche: (current: CurrentDemarche<TType>, demarcheId: string | null) => void;
  setHasCurrentDemarche: (hasCurrentDemarche: boolean) => void;
}

/**
 * Ce que `useEditableList` reçoit pour les démarches d'un volet : la question du volet, ses
 * champs, et les règles des démarches, communes à « Mon futur métier » et « Mon projet ».
 */
export function createDemarchesListBinding<
  TFieldValues extends DemarchesValues<TType>,
  TType extends string,
>(
  binding: DemarchesBinding<TFieldValues, TType>,
): EditableListBinding<TFieldValues, Demarche<TType>, CurrentDemarche<TType>> {
  const { fields } = binding;

  return {
    // Lues dans le formulaire entier : par leur nom, leur type ne se réduit pas sur un formulaire générique.
    readItems: (values) => values.demarches,
    readCurrent: (values) => values.currentDemarche,
    readCurrentItemId: (values) => values.currentDemarcheId,
    readIsCurrentOpen: (values) => values.hasCurrentDemarche,
    setItems: binding.setDemarches,
    setCurrent: binding.setCurrentDemarche,
    setIsCurrentOpen: binding.setHasCurrentDemarche,
    currentFields: DEMARCHE_FIELDS.map((name) => fields[name]),
    firstField: fields.typeDemarche,
    findRequiredFields: ({ typeDemarche }) =>
      findDemarcheFields(typeDemarche).map((name) => fields[name]),
    createEmptyCurrent: () => ({
      ...EMPTY_CURRENT_DEMARCHE,
      piecesJustificatives: [...EMPTY_CURRENT_DEMARCHE.piecesJustificatives],
    }),
    createCurrent: createCurrentDemarche,
    createItem: createDemarche,
    isCurrentFilled: isDemarcheFilled,
    canAdd: canAddDemarche,
    announcements: ANNOUNCEMENTS,
    question: {
      field: fields.answer,
      readAnswer: binding.readAnswer,
      setAnswer: binding.setAnswer,
      isCurrentStarted: isDemarcheStarted,
      canCancelCurrent: canCancelDemarche,
      formatAllRemoved: formatAllRemovedAnnouncement,
    },
  };
}
