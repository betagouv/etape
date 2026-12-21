import { Container } from "@etape/ui/components/container";

export interface PendingScreenProps {
  message: string;
  /** L'écran s'affiche déjà dans le `<main>` de la mise en page : il n'en pose pas un second. */
  isInMain?: boolean;
}

/**
 * Un écran d'attente. Son message est le contenu initial de la page, lu comme
 * le reste : sans `role="status"`, qu'une région insérée déjà remplie
 * n'annonce pas de façon fiable (`accessibilite.md`, § 2).
 */
export function PendingScreen({ message, isInMain = false }: PendingScreenProps) {
  const content = (
    <Container size="sm" className="py-12">
      <p className="text-content-secondary text-base">{message}</p>
    </Container>
  );

  return isInMain ? content : <main>{content}</main>;
}
