import { createRoute, type OpenAPIHono, z } from "@hono/zod-openapi";
import {
  CreateTaskRequestSchema,
  ErrorEnvelopeSchema,
  type TaskDto,
  TaskListQuerySchema,
  TaskListResponseSchema,
  TaskSchema,
  UpdateTaskRequestSchema,
} from "@slj/contracts";
import type { Task } from "@slj/domain";
import type { AppBindings } from "../bindings.js";
import { idempotent } from "../middleware/idempotency.js";
import { requireSession } from "../middleware/session.js";

export function toTaskDto(task: Task): TaskDto {
  return {
    id: task.id,
    title: task.title,
    reason: task.reason,
    priority: task.priority,
    phase: task.phase,
    dayIndex: task.dayIndex,
    category: task.category,
    status: task.status,
    source: task.source,
    templateKey: task.templateKey,
    estimateMinutes: task.estimateMinutes,
    dueDate: task.dueDate,
    sortOrder: task.sortOrder,
    completedAt: task.completedAt === null ? null : new Date(task.completedAt).toISOString(),
  };
}

const envelope = (description: string) => ({
  content: { "application/json": { schema: ErrorEnvelopeSchema } },
  description,
});
const json = <T extends z.ZodType>(schema: T, description: string) => ({
  content: { "application/json": { schema } },
  description,
});
const TaskParamsSchema = z.object({ id: z.string().min(1) });

const listRoute = createRoute({
  method: "get",
  path: "/api/v1/tasks",
  middleware: [requireSession] as const,
  request: { query: TaskListQuerySchema },
  responses: {
    200: json(TaskListResponseSchema, "The caller's tasks in sortOrder"),
    401: envelope("Signed out"),
    422: envelope("Invalid query"),
  },
});

const createTaskRoute = createRoute({
  method: "post",
  path: "/api/v1/tasks",
  middleware: [requireSession, idempotent()] as const,
  request: {
    body: { content: { "application/json": { schema: CreateTaskRequestSchema } }, required: true },
  },
  responses: {
    201: json(TaskSchema, "The new task"),
    401: envelope("Signed out"),
    409: envelope("ONBOARDING_REQUIRED or IDEMPOTENCY_CONFLICT"),
    422: envelope("Invalid"),
  },
});

const updateRoute = createRoute({
  method: "patch",
  path: "/api/v1/tasks/{id}",
  middleware: [requireSession] as const,
  request: {
    params: TaskParamsSchema,
    body: { content: { "application/json": { schema: UpdateTaskRequestSchema } }, required: true },
  },
  responses: {
    200: json(TaskSchema, "The updated task"),
    401: envelope("Signed out"),
    404: envelope("No such task for this user"),
    422: envelope("Invalid, or renaming a generated task"),
  },
});

const deleteRoute = createRoute({
  method: "delete",
  path: "/api/v1/tasks/{id}",
  middleware: [requireSession] as const,
  request: { params: TaskParamsSchema },
  responses: {
    204: { description: "Deleted" },
    401: envelope("Signed out"),
    404: envelope("No such task for this user"),
    409: envelope("Generated tasks are dismissed, not deleted"),
  },
});

export function registerTaskRoutes(app: OpenAPIHono<AppBindings>): void {
  app.openapi(listRoute, async (c) => {
    const { status } = c.req.valid("query");
    const tasks = await c.var.container.tasks.list(c.var.userId, status);
    return c.json({ tasks: tasks.map(toTaskDto) }, 200);
  });

  app.openapi(createTaskRoute, async (c) => {
    await c.var.container.budget.enforce(c.var.userId, "task_creates");
    const task = await c.var.container.tasks.create(c.var.userId, c.req.valid("json"));
    return c.json(toTaskDto(task), 201);
  });

  app.openapi(updateRoute, async (c) => {
    const { id } = c.req.valid("param");
    const task = await c.var.container.tasks.update(c.var.userId, id, c.req.valid("json"));
    return c.json(toTaskDto(task), 200);
  });

  app.openapi(deleteRoute, async (c) => {
    const { id } = c.req.valid("param");
    await c.var.container.tasks.remove(c.var.userId, id);
    return c.body(null, 204);
  });
}
