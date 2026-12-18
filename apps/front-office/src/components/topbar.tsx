import { HOME_PATH } from "@etape/session";
import { Container } from "@etape/ui/components/container";
import { focusRing } from "@etape/ui/lib/focus";
import { cn } from "@etape/ui/lib/utils";
import { Link } from "@tanstack/react-router";

import logoUrl from "@/assets/logo-transitions-pro.svg";
import { LogoutDialog } from "./logout-dialog";

/** Barre commune aux écrans de l'espace bénéficiaire. */
export function Topbar() {
  return (
    <header className="bg-background border-b">
      <Container size="app" className="flex items-center justify-between gap-4 py-4">
        <Link to={HOME_PATH} className={cn("flex rounded-sm", focusRing)}>
          <img src={logoUrl} alt="Transitions Pro – Accueil" height={47} />
        </Link>
        <LogoutDialog />
      </Container>
    </header>
  );
}
