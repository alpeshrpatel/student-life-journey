import { ApiClientError } from "@slj/api-client";
import type { SavePlaceRequest, SavedPlaceDto, SavedPlacesResponse } from "@slj/contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api.js";
import { invalidate, queryKeys } from "../query-keys.js";

export interface TogglePlaceVars {
  place: SavePlaceRequest;
  /** The saved copy when the place is already kept; then the toggle removes it. */
  saved: SavedPlaceDto | undefined;
}

/** Saves a place, or removes it when it is already saved. The list updates before the server answers. */
export function useTogglePlace() {
  const client = useQueryClient();
  return useMutation<
    unknown,
    ApiClientError,
    TogglePlaceVars,
    { previous: SavedPlacesResponse | undefined }
  >({
    mutationFn: ({ place, saved }) =>
      saved === undefined ? api.savePlace(place) : api.removeSavedPlace(saved.id),
    onMutate: async ({ place, saved }) => {
      await client.cancelQueries({ queryKey: queryKeys.savedPlaces });
      const previous = client.getQueryData<SavedPlacesResponse>(queryKeys.savedPlaces);
      const current = previous?.places ?? [];
      const places =
        saved === undefined
          ? [
              { ...place, id: `pending-${place.externalId}`, savedAt: new Date().toISOString() },
              ...current,
            ]
          : current.filter((p) => p.id !== saved.id);
      client.setQueryData<SavedPlacesResponse>(queryKeys.savedPlaces, { places });
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous !== undefined) {
        client.setQueryData(queryKeys.savedPlaces, context.previous);
      }
    },
    onSettled: () => invalidate(client, "savedPlaceChanged"),
  });
}

/** True when the server refused the save because 50 places are already kept (409). */
export function isSavedPlaceLimit(error: unknown): boolean {
  return error instanceof ApiClientError && error.status === 409;
}
