import { useWatch } from "react-hook-form";

import { isOui } from "../../domain/oui-non";
import { useDossierVolets } from "../../hooks/use-dossier-volets";

/**
 * Vrai dès qu'un volet a « oui » à ses démarches. Le formulaire ne lit que cela : abonné aux
 * démarches elles-mêmes, il se re-rendrait en entier à chaque fichier déposé sur l'une d'elles.
 */
export function useHasDemarchesGroups(): boolean {
  const { futurMetier, projet } = useDossierVolets();
  const hasDecouverte = useWatch({
    control: futurMetier.form.control,
    compute: (values) => isOui(values.demarcheDecouverte),
  });
  const hasConstruction = useWatch({
    control: projet.form.control,
    compute: (values) => isOui(values.demarcheConstruction),
  });
  return hasDecouverte || hasConstruction;
}
