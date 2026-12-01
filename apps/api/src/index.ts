import * as Sentry from "@sentry/cloudflare";
import { buildApp } from "./app.js";
import { type SentryBindings, sentryOptions } from "./infra/observability/sentry.js";

const app = buildApp();

export default Sentry.withSentry((env: Env & SentryBindings) => sentryOptions(env), {
  fetch: app.fetch,
} satisfies ExportedHandler<Env & SentryBindings>);
