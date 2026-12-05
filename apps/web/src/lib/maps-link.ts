/** A maps link from coordinates only; R2 replaces it with a platform-aware link. */
export function mapsUrl(place: { name: string; lat: number; lng: number }): string {
  return `https://www.google.com/maps/search/?api=1&query=${String(place.lat)},${String(place.lng)}`;
}
