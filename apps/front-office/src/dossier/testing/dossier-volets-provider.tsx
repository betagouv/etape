import type { ReactNode } from "react";

import { DossierVoletsContext } from "../dossier-volets-context";
import { useDossierVoletsValue } from "../hooks/use-dossier-volets-value";

interface DossierVoletsProviderProps {
  children: ReactNode;
}

/** Pour les tests : les formulaires des volets, mis en contexte comme le fait `DossierScreen`. */
export function DossierVoletsProvider({ children }: DossierVoletsProviderProps) {
  return <DossierVoletsContext value={useDossierVoletsValue()}>{children}</DossierVoletsContext>;
}
