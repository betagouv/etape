import { Container } from "@etape/ui/components/container";
import { Surface } from "@etape/ui/components/surface";

import { NOM_DISPOSITIF_DD } from "@/dossier/domain/dispositif";
import { formatGreeting } from "../domain/welcome";

/** Ce que reçoit `WelcomeBanner` : le prénom du compte, ou `null` s'il est inconnu. */
export interface WelcomeBannerProps {
  prenom: string | null;
}

/** Le bandeau de bienvenue de l'accueil, que le premier bloc chevauche. */
export function WelcomeBanner({ prenom }: WelcomeBannerProps) {
  return (
    <Surface surface="warm-muted">
      <Container size="app" className="flex flex-col gap-4 pt-11 pb-33">
        <h1 className="font-heading text-heading-lg text-primary break-words">
          {formatGreeting(prenom)}
        </h1>
        <p className="max-w-210 text-xl font-medium">
          Bienvenue sur TransitionsPro, votre espace pour faire votre demande de{" "}
          <span className="whitespace-nowrap">
            <span className="text-primary">{NOM_DISPOSITIF_DD}</span>.
          </span>
        </p>
        <p className="text-muted-foreground max-w-210">
          Vous y remplissez votre dossier, votre conseiller CEP y complète sa partie, puis vous
          l’envoyez et suivez son traitement jusqu’à la décision.
        </p>
      </Container>
    </Surface>
  );
}
