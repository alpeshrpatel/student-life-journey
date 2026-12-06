import type { EvaluateHousingRequest } from "@slj/contracts";
import { useMutation } from "@tanstack/react-query";
import { api } from "../api.js";

/**
 * Asks the server to check the numbers the device already computed (S-R2-007). Nothing is saved.
 * It only matters when the cached budgets were stale, so a failure is silent: the local result stays.
 */
export function useEvaluateHousing() {
  return useMutation({
    mutationFn: (request: EvaluateHousingRequest) =>
      api.evaluateHousing(request, { explain: false }),
  });
}
