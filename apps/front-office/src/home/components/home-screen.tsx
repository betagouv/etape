import { Container } from "@etape/ui/components/container";

import { usePrenom } from "../hooks/use-prenom";
import { DossierStepsSection } from "./dossier-steps-section";
import { TypeProjetSection } from "./type-projet-section";
import { WelcomeBanner } from "./welcome-banner";

/** L'accueil d'un bénéficiaire qui n'a encore créé aucun projet. */
export function HomeScreen() {
  const prenom = usePrenom();

  return (
    <>
      <WelcomeBanner prenom={prenom} />
      <Container size="app" className="-mt-22 flex flex-col gap-10 pb-10">
        <TypeProjetSection />
        <DossierStepsSection />
      </Container>
    </>
  );
}
