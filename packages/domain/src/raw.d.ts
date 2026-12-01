/** Vite / Vitest `?raw` imports return the file text (used by source-scanning tests). */
declare module "*?raw" {
  const text: string;
  export default text;
}
