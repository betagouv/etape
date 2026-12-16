import { createDemarchesDecouverteBinding } from "../../futur-metier/hooks/use-demarches-decouverte";
import { useDossierVolets } from "../../hooks/use-dossier-volets";
import { useIsAnswerOui } from "../../hooks/use-is-answer-oui";
import { createDemarchesConstructionBinding } from "../../projet/hooks/use-demarches-construction";

/**
 * Vrai dès qu'un volet a « oui » à ses démarches. Le formulaire ne lit que cela : abonné aux
 * démarches elles-mêmes, il se re-rendrait en entier à chaque fichier déposé sur l'une d'elles.
 */
export function useHasDemarchesGroups(): boolean {
  const { futurMetier, projet } = useDossierVolets();
  const hasDecouverte = useIsAnswerOui(
    futurMetier.form.control,
    createDemarchesDecouverteBinding(futurMetier.form).readAnswer,
  );
  const hasConstruction = useIsAnswerOui(
    projet.form.control,
    createDemarchesConstructionBinding(projet.form).readAnswer,
  );
  return hasDecouverte || hasConstruction;
}
