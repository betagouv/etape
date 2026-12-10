import { useDocumentsForm } from "../documents/hooks/use-documents-form";
import { VOLET_ID } from "../domain/volet-id";
import type { DossierVolets } from "../dossier-volets-context";
import { useFormationForm } from "../formation/hooks/use-formation-form";
import { useFuturMetierForm } from "../futur-metier/hooks/use-futur-metier-form";
import { useInformationsForm } from "../informations/hooks/use-informations-form";
import { useProjetForm } from "../projet/hooks/use-projet-form";
import { useSituationProfessionnelleForm } from "../situation-professionnelle/hooks/use-situation-professionnelle-form";

/** Les formulaires des volets et leur avancement, que `DossierScreen` met en contexte. */
export function useDossierVoletsValue(): DossierVolets {
  const informations = useInformationsForm();
  const situationProfessionnelle = useSituationProfessionnelleForm();
  const futurMetier = useFuturMetierForm();
  const projet = useProjetForm();
  const formation = useFormationForm();
  const documents = useDocumentsForm();
  return {
    informations,
    situationProfessionnelle,
    futurMetier,
    projet,
    formation,
    documents,
    voletProgress: {
      [VOLET_ID.INFORMATIONS]: informations.progress,
      [VOLET_ID.SITUATION_PROFESSIONNELLE]: situationProfessionnelle.progress,
      [VOLET_ID.FUTUR_METIER]: futurMetier.progress,
      [VOLET_ID.PROJET]: projet.progress,
      [VOLET_ID.FORMATION]: formation.progress,
      [VOLET_ID.DOCUMENTS]: documents.progress,
    },
  };
}
