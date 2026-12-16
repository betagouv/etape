import type { ReactNode } from "react";
import { renderHook } from "@testing-library/react";

import type { DossierVolets } from "../dossier-volets-context";
import { useDossierVolets } from "../hooks/use-dossier-volets";
import { DossierVoletsProvider } from "./dossier-volets-provider";

/** Pour les tests : un composant sous les formulaires des volets, et ces formulaires pour y écrire. */
export function renderUnderDossier(ui: ReactNode): { current: DossierVolets } {
  const { result } = renderHook(() => useDossierVolets(), {
    wrapper: ({ children }) => (
      <DossierVoletsProvider>
        {children}
        {ui}
      </DossierVoletsProvider>
    ),
  });
  return result;
}
