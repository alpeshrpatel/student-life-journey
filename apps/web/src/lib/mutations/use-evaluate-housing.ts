import type { EvaluateHousingRequest } from "@slj/contracts";
import { useMutation } from "@tanstack/react-query";
import { api } from "../api.js";

/** Runs the numbers without the explanation, for an instant result (nothing is saved). */
export function useEvaluateHousing() {
  return useMutation({
    mutationFn: (request: EvaluateHousingRequest) =>
      api.evaluateHousing(request, { explain: false }),
  });
}
