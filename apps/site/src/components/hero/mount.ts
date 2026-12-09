/** Brings the server-rendered hero to life (see pin-to-porch.tsx). */
import { h, hydrate } from "preact";
import PinToPorch from "./pin-to-porch";

const root = document.querySelector<HTMLElement>("[data-hero-root]");
if (root) hydrate(h(PinToPorch, null), root);
