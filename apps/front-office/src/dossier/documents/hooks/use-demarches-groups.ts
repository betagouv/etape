import { VOLET_ID } from "../../domain/volet-id";
import {
  TYPE_DEMARCHE_LABEL as TYPE_DEMARCHE_DECOUVERTE_LABEL,
  TYPE_DEMARCHE_PIECES_DESCRIPTION as TYPE_DEMARCHE_DECOUVERTE_PIECES_DESCRIPTION,
  type TypeDemarche as TypeDemarcheDecouverte,
} from "../../futur-metier/domain/type-demarche";
import { createDemarchesDecouverteBinding } from "../../futur-metier/hooks/use-demarches-decouverte";
import { useDossierVolets } from "../../hooks/use-dossier-volets";
import {
  TYPE_DEMARCHE_LABEL as TYPE_DEMARCHE_CONSTRUCTION_LABEL,
  TYPE_DEMARCHE_PIECES_DESCRIPTION as TYPE_DEMARCHE_CONSTRUCTION_PIECES_DESCRIPTION,
  type TypeDemarche as TypeDemarcheConstruction,
} from "../../projet/domain/type-demarche";
import { createDemarchesConstructionBinding } from "../../projet/hooks/use-demarches-construction";
import {
  DEMARCHES_DISPLAY,
  type DemarchesTexts,
  type DemarchesVoletId,
} from "../domain/document-demarche";
import { useDocumentsDemarches, type UseDocumentsDemarchesResult } from "./use-documents-demarches";

const DECOUVERTE_TEXTS: DemarchesTexts<TypeDemarcheDecouverte> = {
  typeLabels: TYPE_DEMARCHE_DECOUVERTE_LABEL,
  pieceDescriptions: TYPE_DEMARCHE_DECOUVERTE_PIECES_DESCRIPTION,
};

const CONSTRUCTION_TEXTS: DemarchesTexts<TypeDemarcheConstruction> = {
  typeLabels: TYPE_DEMARCHE_CONSTRUCTION_LABEL,
  pieceDescriptions: TYPE_DEMARCHE_CONSTRUCTION_PIECES_DESCRIPTION,
};

/** Un groupe de « Justificatifs de vos démarches » : un volet, et ce qu'il montre. */
export interface DemarchesGroup extends UseDocumentsDemarchesResult {
  voletId: DemarchesVoletId;
}

/** Les démarches de « Mon futur métier » puis de « Mon projet », sans celles d'un volet qui n'a pas « oui ». */
export function useDemarchesGroups(): DemarchesGroup[] {
  const { futurMetier, projet } = useDossierVolets();
  const decouverte = useDocumentsDemarches(
    futurMetier.form,
    createDemarchesDecouverteBinding(futurMetier.form),
    DECOUVERTE_TEXTS,
  );
  const construction = useDocumentsDemarches(
    projet.form,
    createDemarchesConstructionBinding(projet.form),
    CONSTRUCTION_TEXTS,
  );
  const groups: DemarchesGroup[] = [
    { voletId: VOLET_ID.FUTUR_METIER, ...decouverte },
    { voletId: VOLET_ID.PROJET, ...construction },
  ];
  return groups.filter(({ display }) => display !== DEMARCHES_DISPLAY.HIDDEN);
}
