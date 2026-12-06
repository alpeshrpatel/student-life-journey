import { type CountryCode, destinationByCode } from "./destinations.js";
import { matchPlace } from "./onboarding-form.js";

export interface PlaceInfo {
  /** Three letters: the city's airport, the country's main one, or the first letters typed. */
  code: string;
  /** The tile country this place belongs to, when it is one of the twelve. */
  country: CountryCode | null;
}

/** What the plan screens show for a saved place such as "Toronto, Canada" or "Lagos". */
export function placeInfo(place: string): PlaceInfo {
  const match = matchPlace(place);
  const country = destinationByCode(match?.code);
  if (match !== null && country !== undefined) {
    const iata = country.cities.find((c) => c.name === match.city)?.iata ?? country.hub;
    return { code: iata, country: country.code };
  }
  return {
    code: place
      .replace(/[^\p{L}]/gu, "")
      .slice(0, 3)
      .toUpperCase(),
    country: null,
  };
}
