import type { ReactNode } from "react";

import { Card } from "@etape/ui/components/card";

/** Ce que reçoit `HomeSection` : le titre qui la nomme et son contenu. */
export interface HomeSectionProps {
  /** L'`id` du titre qui nomme le bloc. */
  titleId: string;
  children: ReactNode;
}

/** Le cadre d'un bloc de l'accueil. */
export function HomeSection({ titleId, children }: HomeSectionProps) {
  return (
    <Card asChild variant="panel" className="lg:px-10 lg:py-9">
      <section aria-labelledby={titleId}>{children}</section>
    </Card>
  );
}
