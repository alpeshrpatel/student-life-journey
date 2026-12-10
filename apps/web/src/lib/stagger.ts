import type { CSSProperties } from "react";

/** `style` for the `rise-in` class: item i of a list enters 70 ms after item i-1 (app.css). */
export function stagger(index: number): CSSProperties {
  return { "--i": Math.min(index, 8) } as CSSProperties;
}
