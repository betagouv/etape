import { TYPE_PROJET, type TypeProjet } from "@etape/api-contract";
import { PlusIcon } from "lucide-react";

import { Button } from "@etape/ui/components/button";
import { Card, CardMedia } from "@etape/ui/components/card";
import { ExternalLink } from "@etape/ui/components/external-link";
import type { SurfaceTone } from "@etape/ui/components/surface";

import creationRepriseUrl from "@/assets/illustration-projet-creation-reprise.svg";
import formationUrl from "@/assets/illustration-projet-formation.svg";
import { TYPE_PROJET_LABELS } from "@/dossier/domain/type-projet";
import type { Illustration } from "../illustration";
import { ConseillerCepDialog } from "./conseiller-cep-dialog";

const DISPOSITIF_URL = "https://www.transitionspro.fr/nos-dispositifs/demission-reconversion/";

interface TypeProjetContent {
  description: string;
  illustration: Illustration;
  surface: SurfaceTone;
}

const TYPE_PROJET_CONTENTS: Record<TypeProjet, TypeProjetContent> = {
  [TYPE_PROJET.FORMATION]: {
    description:
      "Vous avez un projet de reconversion professionnelle nécessitant le suivi d’une formation.",
    illustration: { src: formationUrl, width: 180, height: 101 },
    surface: "warm-muted",
  },
  [TYPE_PROJET.CREATION_REPRISE_ENTREPRISE]: {
    description:
      "Vous avez un projet de création ou de reprise d’entreprise, nécessitant ou non le suivi d’une formation.",
    illustration: { src: creationRepriseUrl, width: 160, height: 94 },
    surface: "secondary",
  },
};

/** Ce que reçoit `TypeProjetCard` : le type de projet à présenter. */
export interface TypeProjetCardProps {
  typeProjet: TypeProjet;
}

/** Un type de projet à choisir : « Créer mon projet » ouvre l'étape « Votre conseiller CEP ». */
export function TypeProjetCard({ typeProjet }: TypeProjetCardProps) {
  const label = TYPE_PROJET_LABELS[typeProjet];
  const { description, illustration, surface } = TYPE_PROJET_CONTENTS[typeProjet];

  return (
    <Card asChild variant="panel" className="gap-4 px-4 pt-4 pb-7">
      <li>
        <CardMedia surface={surface} size="lg">
          <img {...illustration} alt="" />
        </CardMedia>
        <div className="flex flex-1 flex-col justify-between gap-3.5 sm:px-3">
          <div className="flex flex-col gap-1">
            <h3 className="font-heading text-heading-sm">{label}</h3>
            <p className="text-muted-foreground">{description}</p>
          </div>
          <div className="flex flex-col items-start gap-3.5">
            <Button asChild variant="link" multiline>
              <ExternalLink href={DISPOSITIF_URL}>En savoir plus sur le dispositif</ExternalLink>
            </Button>
            <ConseillerCepDialog typeProjet={typeProjet}>
              <Button type="button" className="w-full">
                <PlusIcon aria-hidden="true" />
                Créer mon projet
                <span className="sr-only">&nbsp;: {label}</span>
              </Button>
            </ConseillerCepDialog>
          </div>
        </div>
      </li>
    </Card>
  );
}
