import type { UseFormReturn } from "react-hook-form";

import {
  useEditableList,
  type EditableListAnnouncements,
  type UseEditableListResult,
} from "../../hooks/use-editable-list";
import {
  canAddFinancement,
  createCurrentFinancement,
  createFinancement,
  CURRENT_FINANCEMENT_PATH,
  EDIT_BLOCKED_MESSAGE,
  EMPTY_CURRENT_FINANCEMENT,
  FINANCEMENT_FIELDS,
  findFinancementFields,
  formatCancelAnnouncement,
  formatEditAnnouncement,
  formatEditCancelAnnouncement,
  formatFinancementAnnouncement,
  formatRemovalAnnouncement,
  isFinancementFilled,
  type Financement,
} from "../domain/financement";
import { FORMATION_FIELD, type FormationFormData } from "../schema";

const ANNOUNCEMENTS: EditableListAnnouncements = {
  formatAdded: formatFinancementAnnouncement,
  formatEdited: formatEditAnnouncement,
  formatCancelled: formatCancelAnnouncement,
  formatEditCancelled: formatEditCancelAnnouncement,
  formatRemoved: formatRemovalAnnouncement,
  editBlocked: EDIT_BLOCKED_MESSAGE,
};

/**
 * Les financements demandés : `useEditableList`, relié au formulaire « Ma formation », sans
 * question qui l'ouvre. `onFinancementsChange` suit chaque financement validé, modifié ou
 * supprimé : le reste à charge en dépend.
 */
export function useFinancements(
  form: UseFormReturn<FormationFormData>,
  onFinancementsChange: () => void,
): UseEditableListResult<Financement> {
  return useEditableList(form, {
    readItems: (values) => values.financements,
    readCurrent: (values) => values.currentFinancement,
    readCurrentItemId: (values) => values.currentFinancementId,
    readIsCurrentOpen: (values) => values.hasCurrentFinancement,
    setItems: (financements) => {
      form.setValue(FORMATION_FIELD.FINANCEMENTS, financements);
      onFinancementsChange();
    },
    setCurrent: (current, financementId) => {
      form.setValue(FORMATION_FIELD.CURRENT_FINANCEMENT_ID, financementId);
      form.setValue(FORMATION_FIELD.CURRENT_FINANCEMENT, current);
    },
    setIsCurrentOpen: (hasCurrentFinancement) =>
      form.setValue(FORMATION_FIELD.HAS_CURRENT_FINANCEMENT, hasCurrentFinancement),
    currentFields: FINANCEMENT_FIELDS.map((name) => CURRENT_FINANCEMENT_PATH[name]),
    firstField: FORMATION_FIELD.FINANCEUR,
    findRequiredFields: ({ financeur }) =>
      findFinancementFields(financeur).map((name) => CURRENT_FINANCEMENT_PATH[name]),
    createEmptyCurrent: () => ({ ...EMPTY_CURRENT_FINANCEMENT }),
    createCurrent: createCurrentFinancement,
    createItem: createFinancement,
    isCurrentFilled: isFinancementFilled,
    canAdd: canAddFinancement,
    announcements: ANNOUNCEMENTS,
  });
}
