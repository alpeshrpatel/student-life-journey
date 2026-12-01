/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** Where "Open the app" and the start buttons lead. */
  readonly PUBLIC_APP_URL?: string;
  /** Set to "1" to preview sections whose app features have not shipped. Never set on a deploy. */
  readonly PUBLIC_PREVIEW_UPCOMING?: string;
}
