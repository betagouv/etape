import { createDossier, type CreateDossierBody, type Dossier } from "@etape/api-contract";
import { useMutation, useQueryClient, type UseMutationResult } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { FIRST_VOLET_ID } from "@/dossier/domain/volets-dossier";
import { createDossierQueryOptions, DOSSIER_REQUEST_TIMEOUT_MS } from "@/dossier/dossier-query";
import { httpClient } from "@/lib/clients";
import { VOLET_PATH } from "@/navigation/paths";

/** Reconnaît une création en cours, quelle que soit la carte qui l'a lancée. */
export const CREATE_DOSSIER_MUTATION_KEY = ["dossier", "create"] as const;

async function postDossier(body: CreateDossierBody): Promise<Dossier> {
  const response = await httpClient.post<unknown>(createDossier.path, body, {
    timeout: DOSSIER_REQUEST_TIMEOUT_MS,
  });
  return createDossier.response.parse(response.data);
}

/** Crée le dossier, puis l'ouvre sur son premier volet. */
export function useCreateDossier(): UseMutationResult<Dossier, Error, CreateDossierBody> {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationKey: CREATE_DOSSIER_MUTATION_KEY,
    mutationFn: postDossier,
    // Hors ligne, l'envoi échoue au lieu de partir plus tard, une fois la fenêtre fermée.
    networkMode: "always",
    // Attendue : la création reste « en cours » jusqu'à l'affichage du dossier.
    onSuccess: async (dossier) => {
      queryClient.setQueryData(createDossierQueryOptions(dossier.id).queryKey, dossier);
      await navigate({
        to: VOLET_PATH,
        params: { dossierId: dossier.id, voletId: FIRST_VOLET_ID },
        state: { isNewDossier: true },
      });
    },
  });
}
