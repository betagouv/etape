import { useId } from "react";

import { Card, CardDescription, CardMedia, CardTitle } from "@etape/ui/components/card";
import { SectionHeader } from "@etape/ui/components/section";
import { Tag } from "@etape/ui/components/tag";

import decisionUrl from "@/assets/illustration-etape-decision.svg";
import invitationCepUrl from "@/assets/illustration-etape-invitation-cep.svg";
import preparationUrl from "@/assets/illustration-etape-preparation.svg";
import signatureUrl from "@/assets/illustration-etape-signature.svg";
import type { Illustration } from "../domain/illustration";
import { HomeSection } from "./home-section";

const TITLE = "Comment se passe votre demande\u00a0?";

const SUBTEXT =
  "Votre demande se fait entièrement en ligne, en quatre étapes. Vous pouvez enregistrer votre dossier et y revenir à tout moment avant de l’envoyer.";

interface DossierStep {
  title: string;
  description: string;
  illustration: Illustration;
}

const DOSSIER_STEPS: DossierStep[] = [
  {
    title: "Préparez votre dossier",
    description: "Vous décrivez votre situation et votre projet, puis vous ajoutez vos documents.",
    illustration: { src: preparationUrl, width: 104, height: 59 },
  },
  {
    title: "Invitez votre CEP",
    description:
      "Vous envoyez un lien à votre conseiller CEP\u00a0: il complète et signe sa partie.",
    illustration: { src: invitationCepUrl, width: 130, height: 78 },
  },
  {
    title: "Signez et envoyez",
    description: "Vous signez votre dossier en ligne, puis vous l’envoyez.",
    illustration: { src: signatureUrl, width: 120, height: 71 },
  },
  {
    title: "Recevez la décision",
    description: "Transitions Pro instruit votre dossier et vous informe de sa décision.",
    illustration: { src: decisionUrl, width: 100, height: 70 },
  },
];

/** Les quatre étapes d'une demande, de la préparation du dossier à la décision. */
export function DossierStepsSection() {
  const titleId = useId();

  return (
    <HomeSection titleId={titleId}>
      <SectionHeader
        variant="panel"
        align="start"
        titleId={titleId}
        title={TITLE}
        subtext={SUBTEXT}
      />
      <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {DOSSIER_STEPS.map(({ title, description, illustration }, index) => (
          <Card key={title} asChild variant="outline" className="px-3 pt-3 pb-4">
            <li>
              <CardMedia>
                <img {...illustration} alt="" />
              </CardMedia>
              <div className="flex flex-col items-start gap-1 px-2.5">
                <Tag status="primary" size="sm">
                  Étape {index + 1}
                </Tag>
                <CardTitle variant="heading" asChild>
                  <h3>{title}</h3>
                </CardTitle>
                <CardDescription>{description}</CardDescription>
              </div>
            </li>
          </Card>
        ))}
      </ol>
    </HomeSection>
  );
}
