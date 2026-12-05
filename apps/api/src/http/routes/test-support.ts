import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import type { Context, MiddlewareHandler } from "hono";
import { ConflictError, ForbiddenError, NotFoundError } from "../../shared/errors.js";
import { seedDemoUser } from "../../dev/demo-data.js";
import type { AppBindings } from "../bindings.js";

const TOKEN_HEADER = "x-test-support-token";

const TestSessionBodySchema = z.object({ email: z.string().email(), name: z.string().optional() });

/** Compares two strings without leaking where they differ through timing. */
function constantTimeEqual(a: string, b: string): boolean {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  let diff = left.length ^ right.length;
  for (let i = 0; i < left.length; i++) {
    diff |= (left[i] ?? 0) ^ (right[i % right.length] ?? 0);
  }
  return diff === 0;
}

/** Only `dev` and `test` know this route (404 elsewhere); the caller must present the token (403). */
const testSupportGuard: MiddlewareHandler<AppBindings> = async (c, next) => {
  const env = c.var.container.env;
  if (env.ENVIRONMENT !== "dev" && env.ENVIRONMENT !== "test") {
    throw new NotFoundError("Route");
  }
  const expected = env.TEST_SUPPORT_TOKEN;
  const given = c.req.header(TOKEN_HEADER);
  if (expected === undefined || given === undefined || !constantTimeEqual(given, expected)) {
    throw new ForbiddenError("Test support token is missing or wrong");
  }
  await next();
};

/** Same checks, but every failure is a plain 404 so the route does not reveal itself. */
const seedGuard: MiddlewareHandler<AppBindings> = async (c, next) => {
  const env = c.var.container.env;
  const expected = env.TEST_SUPPORT_TOKEN;
  const given = c.req.header(TOKEN_HEADER);
  const allowed =
    (env.ENVIRONMENT === "dev" || env.ENVIRONMENT === "test") &&
    expected !== undefined &&
    given !== undefined &&
    constantTimeEqual(given, expected);
  if (!allowed) throw new NotFoundError("Route");
  await next();
};

const SeedBodySchema = z.object({ email: z.string().email().optional() });
const DEMO_EMAIL = "alex@example.test";

const seedDemoRoute = createRoute({
  method: "post",
  path: "/api/test/seed-demo",
  hide: true,
  middleware: [seedGuard] as const,
  request: { body: { content: { "application/json": { schema: SeedBodySchema } } } },
  responses: {
    200: {
      content: {
        "application/json": {
          schema: z.object({
            userId: z.string(),
            counts: z.object({ tasks: z.number(), options: z.number(), places: z.number() }),
          }),
        },
      },
      description: "The demo mover is seeded and signed in",
    },
  },
});

/** Signs the test user up (or in when the email exists) and sets the session cookie on `c`. */
async function signInTestUser(
  c: Context<AppBindings>,
  email: string,
  name: string,
): Promise<{ userId: string }> {
  const { auth, env } = c.var.container;
  const password = `pw-${env.TEST_SUPPORT_TOKEN ?? ""}`;
  // Sign up; when the email is taken (422 USER_ALREADY_EXISTS) sign in instead.
  let res = await auth.api.signUpEmail({ body: { email, name, password }, asResponse: true });
  if (res.status === 422) {
    res = await auth.api.signInEmail({ body: { email, password }, asResponse: true });
  }
  if (!res.ok) {
    throw new ConflictError(`Test session failed with status ${String(res.status)}`);
  }
  const body: { user: { id: string } } = await res.json();
  for (const cookie of res.headers.getSetCookie()) {
    c.header("set-cookie", cookie, { append: true });
  }
  return { userId: body.user.id };
}

const testSessionRoute = createRoute({
  method: "post",
  path: "/api/test/session",
  hide: true,
  middleware: [testSupportGuard] as const,
  request: {
    body: { content: { "application/json": { schema: TestSessionBodySchema } }, required: true },
  },
  responses: {
    200: {
      content: { "application/json": { schema: z.object({ userId: z.string() }) } },
      description: "Signed in; the session cookie is set",
    },
  },
});

/** Test-only sign-in (threat TH-08). Never reachable in preview or production. */
export function registerTestSupportRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(testSessionRoute, async (c) => {
    const { email, name } = c.req.valid("json");
    const { userId } = await signInTestUser(c, email, name ?? "Test User");
    return c.json({ userId }, 200);
  });

  app.openapi(seedDemoRoute, async (c) => {
    const body = c.req.valid("json");
    const email = body?.email ?? DEMO_EMAIL;
    const { userId } = await signInTestUser(c, email, "Alex Rivera");
    const counts = await seedDemoUser(c.var.container, {
      id: userId,
      email,
      name: "Alex Rivera",
      image: null,
    });
    return c.json({ userId, counts }, 200);
  });
}
