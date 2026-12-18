import { useId } from "react";
import { InfoIcon } from "lucide-react";

import { Alert, AlertActions, AlertDescription, AlertTitle } from "@etape/ui/components/alert";
import { Button } from "@etape/ui/components/button";
import { ExternalLink } from "@etape/ui/components/external-link";
import { Tag } from "@etape/ui/components/tag";

import { NOM_DISPOSITIF_DD } from "@/dossier/domain/dispositif";
import { TYPE_PROJET } from "@/dossier/domain/type-projet";
import { HomeSection } from "./home-section";
import { TypeProjetCard } from "./type-projet-card";

const MON_CEP_URL = "https://mon-cep.org/";

/** Le choix du type de projet, affiché tant que le bénéficiaire n'a aucun projet. */
export function TypeProjetSection() {
  const titleId = useId();

  return (
    <HomeSection titleId={titleId}>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] xl:gap-5">
        <div className="flex flex-col justify-center gap-2">
          <div className="flex flex-col items-start gap-3">
            <Tag status="primary">Dispositif</Tag>
            <h2 id={titleId} className="font-heading text-heading-md">
              {NOM_DISPOSITIF_DD}
            </h2>
          </div>
          <p className="text-muted-foreground">
            Vous souhaitez démissionner pour vous lancer dans un projet de reconversion
            professionnelle&nbsp;?
          </p>
          <p className="text-muted-foreground">
            Choisissez celui qui vous correspond parmi ces deux types de projet&nbsp;:
          </p>
        </div>
        <ul className="grid gap-6 md:grid-cols-2">
          {Object.values(TYPE_PROJET).map((typeProjet) => (
            <TypeProjetCard key={typeProjet} typeProjet={typeProjet} />
          ))}
        </ul>
      </div>
      <Alert variant="info">
        <InfoIcon aria-hidden="true" />
        <AlertTitle>Rendez-vous CEP</AlertTitle>
        <AlertDescription>
          Avant de créer votre dossier et de démissionner, prenez rendez-vous avec un conseiller en
          évolution professionnelle (CEP). Cet accompagnement est obligatoire pour ce dispositif.
        </AlertDescription>
        <AlertActions placement="text">
          <Button asChild variant="link" size="sm">
            <ExternalLink href={MON_CEP_URL}>Je trouve mon conseiller</ExternalLink>
          </Button>
        </AlertActions>
      </Alert>
    </HomeSection>
  );
}
