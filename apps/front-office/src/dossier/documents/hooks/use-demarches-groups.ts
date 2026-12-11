import { VOLET_ID } from "../../domain/volet-id";
import { DEMARCHES_DECOUVERTE_TEXTS } from "../../futur-metier/domain/type-demarche";
import { createDemarchesDecouverteBinding } from "../../futur-metier/hooks/use-demarches-decouverte";
import { useDossierVolets } from "../../hooks/use-dossier-volets";
import { DEMARCHES_CONSTRUCTION_TEXTS } from "../../projet/domain/type-demarche";
import { createDemarchesConstructionBinding } from "../../projet/hooks/use-demarches-construction";
import type { DemarchesVoletId } from "../domain/document-demarche";
import { useDocumentsDemarches, type UseDocumentsDemarchesResult } from "./use-documents-demarches";

/** Un groupe de « Justificatifs de vos démarches » : un volet qui a « oui », et ce qu'il montre. */
export interface DemarchesGroup extends Omit<UseDocumentsDemarchesResult, "isAnswerOui"> {
  voletId: DemarchesVoletId;
}

/** Les démarches de « Mon futur métier » puis de « Mon projet », sans celles d'un volet qui n'a pas « oui ». */
export function useDemarchesGroups(): DemarchesGroup[] {
  const { futurMetier, projet } = useDossierVolets();
  const decouverte = useDocumentsDemarches(
    futurMetier.form,
    createDemarchesDecouverteBinding(futurMetier.form),
    DEMARCHES_DECOUVERTE_TEXTS,
  );
  const construction = useDocumentsDemarches(
    projet.form,
    createDemarchesConstructionBinding(projet.form),
    DEMARCHES_CONSTRUCTION_TEXTS,
  );
  const groups = [
    { voletId: VOLET_ID.FUTUR_METIER, ...decouverte },
    { voletId: VOLET_ID.PROJET, ...construction },
  ];
  return groups.filter(({ isAnswerOui }) => isAnswerOui);
}
