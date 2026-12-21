import { useAnnounce } from "@etape/session";
import { PendingScreen } from "@etape/ui/components/pending-screen";

const PENDING_MESSAGE = "Chargement de votre dossier…";

/** L'attente du dossier, quand sa lecture dure. */
export function DossierPendingScreen() {
  useAnnounce(PENDING_MESSAGE);

  return <PendingScreen message={PENDING_MESSAGE} isInMain />;
}
