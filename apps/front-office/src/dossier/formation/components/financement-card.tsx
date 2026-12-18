import { useId, type Ref } from "react";
import {
  CircleCheckIcon,
  Clock4Icon,
  EuroIcon,
  InfoIcon,
  NotebookPenIcon,
  type LucideIcon,
} from "lucide-react";

import {
  Card,
  CardDetail,
  CardDetailLabel,
  CardDetails,
  CardDetailValue,
  CardTitle,
} from "@etape/ui/components/card";
import { EditRemoveActions } from "@etape/ui/components/edit-remove-actions";
import { FieldDescription } from "@etape/ui/components/field";
import { Separator } from "@etape/ui/components/separator";
import { Tag, type TagStatus } from "@etape/ui/components/tag";

import {
  CURRENT_FINANCEMENT_FIELD_LABEL,
  CURRENT_FINANCEMENT_PATH,
  EDIT_LABEL,
  formatEditLabel,
  formatMontantDemande,
  formatRemoveLabel,
  STATUT_DEMANDE,
  STATUT_DEMANDE_TAG_LABEL,
  type Financement,
  type StatutDemande,
} from "../domain/financement";
import { FinancementTitle } from "./financement-title";

interface StatutDemandeTag {
  status: TagStatus;
  Icon: LucideIcon;
}

/** L'étiquette de chaque statut (maquettes 13 et 13 bis). */
const STATUT_DEMANDE_TAG: Record<StatutDemande, StatutDemandeTag> = {
  [STATUT_DEMANDE.NON_ENVOYEE]: { status: "neutral", Icon: InfoIcon },
  [STATUT_DEMANDE.EN_COURS]: { status: "warning", Icon: Clock4Icon },
  [STATUT_DEMANDE.ACCORDEE]: { status: "success", Icon: CircleCheckIcon },
};

/** La modification du financement : son action, et ce qui la fait attendre. */
export interface FinancementCardEdit {
  onClick: () => void;
  /** Vrai tant qu'une autre saisie est ouverte : « Modifier le financement » est grisé. */
  isDisabled: boolean;
  /** Ce qu'il faut faire d'abord, affiché quand on a cliqué le bouton grisé. */
  notice?: string;
  /** Le bouton reprend le focus quand la modification se referme. */
  buttonRef: Ref<HTMLButtonElement>;
}

/** La suppression du financement, par sa corbeille. */
export interface FinancementCardRemove {
  onClick: () => void;
  /** La corbeille reprend le focus quand la suppression est abandonnée. */
  buttonRef: Ref<HTMLButtonElement>;
}

/** Ce que reçoit `FinancementCard` : le financement validé, son rang et de quoi le modifier ou le supprimer. */
export interface FinancementCardProps {
  /** Le rang du financement dans la liste, à partir de 0. */
  index: number;
  financement: Financement;
  edit: FinancementCardEdit;
  remove: FinancementCardRemove;
}

/**
 * Un financement validé, à la place de sa carte de saisie : `front-office-form-card` de la
 * maquette FRONT-OFFICE (frame 13). « Modifier le financement » le rouvre en saisie ; la
 * corbeille demande confirmation avant de le supprimer.
 */
export function FinancementCard({ index, financement, edit, remove }: FinancementCardProps) {
  const titleId = useId();
  const noticeId = useId();
  const { status, Icon } = STATUT_DEMANDE_TAG[financement.statutDemande];

  return (
    <Card variant="secondary" role="group" aria-labelledby={titleId}>
      <div className="flex flex-col gap-2">
        {/* Sur un écran étroit, les boutons passent sous le titre au lieu de l’écraser. */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <CardTitle variant="label" asChild>
            <h4 id={titleId} className="min-w-0">
              <FinancementTitle index={index} financement={financement} />
            </h4>
          </CardTitle>
          {/* Grisé pendant une autre saisie, le bouton reste cliquable : un clic dit quoi faire d'abord. */}
          <EditRemoveActions
            edit={{
              label: EDIT_LABEL,
              accessibleLabel: formatEditLabel(index),
              onClick: edit.onClick,
              isDisabled: edit.isDisabled,
              describedBy: edit.notice ? noticeId : undefined,
            }}
            remove={{ accessibleLabel: formatRemoveLabel(index), onClick: remove.onClick }}
            editRef={edit.buttonRef}
            removeRef={remove.buttonRef}
            className="ml-auto"
          />
        </div>
        {edit.notice && <FieldDescription id={noticeId}>{edit.notice}</FieldDescription>}
      </div>
      <Separator />
      <CardDetails>
        <CardDetail>
          <CardDetailLabel>
            <EuroIcon aria-hidden="true" />
            {CURRENT_FINANCEMENT_FIELD_LABEL[CURRENT_FINANCEMENT_PATH.montantDemande]}
          </CardDetailLabel>
          <CardDetailValue>{formatMontantDemande(financement)}</CardDetailValue>
        </CardDetail>
        {/* L’étiquette, qui ne se coupe pas, passe sous son libellé quand la ligne est trop courte. */}
        <CardDetail className="flex-wrap gap-y-2">
          <CardDetailLabel>
            <NotebookPenIcon aria-hidden="true" />
            État de la demande
          </CardDetailLabel>
          <CardDetailValue>
            <Tag status={status}>
              <Icon aria-hidden="true" />
              {STATUT_DEMANDE_TAG_LABEL[financement.statutDemande]}
            </Tag>
          </CardDetailValue>
        </CardDetail>
      </CardDetails>
    </Card>
  );
}
