import {
  type FeedbackRequest,
  type FeedbackResponse,
  FeedbackResponseSchema,
  type DataExport,
  DataExportSchema,
  type ConfigResponse,
  ConfigResponseSchema,
  type DashboardResponse,
  type EssentialPlacesResponse,
  EssentialPlacesResponseSchema,
  type AutocompleteResponse,
  AutocompleteResponseSchema,
  type PlaceCategoryDto,
  type SavePlaceRequest,
  type SavedPlaceDto,
  SavedPlaceSchema,
  type SavedPlacesResponse,
  SavedPlacesResponseSchema,
  DashboardResponseSchema,
  ErrorEnvelopeSchema,
  type EvaluateHousingRequestInput,
  type EvaluateHousingResponse,
  EvaluateHousingResponseSchema,
  type HousingOptionDto,
  type HousingOptionListResponse,
  HousingOptionListResponseSchema,
  HousingOptionSchema,
  type HealthResponse,
  HealthResponseSchema,
  type MeResponse,
  MeResponseSchema,
  type OnboardingRequestInput,
  type RelocationResponse,
  RelocationResponseSchema,
  type SaveHousingOptionRequestInput,
  type UpdateHousingOptionRequest,
  type UpdateMeRequest,
  type UpdateRelocationRequest,
  type CreateTaskRequestInput,
  type NotificationListResponse,
  NotificationListResponseSchema,
  type PastPlansResponse,
  PastPlansResponseSchema,
  type PlanResponse,
  PlanResponseSchema,
  type TaskDto,
  type TaskListResponse,
  TaskListResponseSchema,
  TaskSchema,
  type UpdateTaskRequest,
} from "@slj/contracts";
import { z } from "zod";
import { ApiClientError } from "./errors.js";

export interface ApiClientOptions {
  /** "" for same origin. */
  baseUrl: string;
  fetch?: typeof fetch;
  getAuthHeaders?: () => Record<string, string> | Promise<Record<string, string>>;
  clientVersion: string;
}

export interface RequestOptions<TBody> {
  body?: TBody;
  idempotencyKey?: string;
  signal?: AbortSignal;
}

export interface ApiClient {
  request<TRes>(
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
    path: string,
    schema: z.ZodType<TRes>,
    opts?: RequestOptions<unknown>,
  ): Promise<TRes>;
  health(): Promise<HealthResponse>;
  config(): Promise<ConfigResponse>;
  me(): Promise<MeResponse>;
  updateMe(body: UpdateMeRequest): Promise<MeResponse>;
  completeOnboarding(body: OnboardingRequestInput): Promise<RelocationResponse>;
  getRelocation(): Promise<RelocationResponse>;
  updateRelocation(body: UpdateRelocationRequest): Promise<RelocationResponse>;
  dashboard(): Promise<DashboardResponse>;
  essentialPlaces(category: PlaceCategoryDto): Promise<EssentialPlacesResponse>;
  autocompleteCity(q: string): Promise<AutocompleteResponse>;
  listSavedPlaces(): Promise<SavedPlacesResponse>;
  savePlace(input: SavePlaceRequest): Promise<SavedPlaceDto>;
  removeSavedPlace(id: string): Promise<void>;
  /** `explain: false` asks for the numbers only (query `?explain=0`). */
  evaluateHousing(
    body: EvaluateHousingRequestInput,
    opts?: { explain?: boolean },
  ): Promise<EvaluateHousingResponse>;
  listHousingOptions(): Promise<HousingOptionListResponse>;
  saveHousingOption(
    body: SaveHousingOptionRequestInput,
    opts?: { idempotencyKey?: string },
  ): Promise<HousingOptionDto>;
  updateHousingOption(id: string, body: UpdateHousingOptionRequest): Promise<HousingOptionDto>;
  archiveHousingOption(id: string): Promise<void>;
  listTasks(filter?: { status?: TaskDto["status"] }): Promise<TaskListResponse>;
  /** Send a fresh `idempotencyKey` per user action so a retried request creates one task. */
  createTask(body: CreateTaskRequestInput, opts?: { idempotencyKey?: string }): Promise<TaskDto>;
  updateTask(id: string, body: UpdateTaskRequest): Promise<TaskDto>;
  deleteTask(id: string): Promise<void>;
  getPlan(): Promise<PlanResponse>;
  listPastPlans(): Promise<PastPlansResponse>;
  regeneratePlan(): Promise<PlanResponse>;
  /** The caller's reminders, newest first, with the unread count. */
  listNotifications(): Promise<NotificationListResponse>;
  markNotificationRead(id: string): Promise<void>;
  markAllNotificationsRead(): Promise<void>;
  /** Send a fresh `idempotencyKey` per dialog so a retried request stores one message. */
  sendFeedback(
    body: FeedbackRequest,
    opts?: { idempotencyKey?: string },
  ): Promise<FeedbackResponse>;
  /** Everything stored about the caller (three a day). */
  exportMyData(): Promise<DataExport>;
  /** Removes the account and all its data. The session ends with it. */
  deleteMyAccount(): Promise<void>;
}

async function readJson(res: Response): Promise<unknown> {
  const text = await res.text();
  if (text === "") {
    return undefined;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

export function createApiClient(options: ApiClientOptions): ApiClient {
  const doFetch = options.fetch ?? ((input, init) => globalThis.fetch(input, init));

  async function request<TRes>(
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
    path: string,
    schema: z.ZodType<TRes>,
    opts: RequestOptions<unknown> = {},
  ): Promise<TRes> {
    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-Client-Version": options.clientVersion,
      ...(options.getAuthHeaders ? await options.getAuthHeaders() : {}),
    };
    if (opts.idempotencyKey !== undefined) {
      headers["Idempotency-Key"] = opts.idempotencyKey;
    }
    const init: RequestInit = { method, headers, credentials: "include" };
    if (opts.body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(opts.body);
    }
    if (opts.signal !== undefined) {
      init.signal = opts.signal;
    }

    let res: Response;
    try {
      res = await doFetch(`${options.baseUrl}${path}`, init);
    } catch {
      throw new ApiClientError(0, "NETWORK", "The network request failed");
    }

    const payload = res.status === 204 ? undefined : await readJson(res);

    if (!res.ok) {
      const envelope = ErrorEnvelopeSchema.safeParse(payload);
      if (!envelope.success) {
        throw new ApiClientError(
          res.status,
          "INVALID_RESPONSE",
          "The server sent an unreadable error",
        );
      }
      const { code, message, requestId, details } = envelope.data.error;
      throw new ApiClientError(res.status, code, message, requestId, details);
    }

    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      throw new ApiClientError(
        res.status,
        "INVALID_RESPONSE",
        "The server response did not match the contract",
      );
    }
    return parsed.data;
  }

  return {
    request,
    health: () => request("GET", "/api/v1/health", HealthResponseSchema),
    config: () => request("GET", "/api/v1/config", ConfigResponseSchema),
    me: () => request("GET", "/api/v1/me", MeResponseSchema),
    updateMe: (body) => request("PATCH", "/api/v1/me", MeResponseSchema, { body }),
    completeOnboarding: (body) =>
      request("PUT", "/api/v1/onboarding", RelocationResponseSchema, { body }),
    getRelocation: () => request("GET", "/api/v1/relocation", RelocationResponseSchema),
    updateRelocation: (body) =>
      request("PATCH", "/api/v1/relocation", RelocationResponseSchema, { body }),
    dashboard: () => request("GET", "/api/v1/dashboard", DashboardResponseSchema),
    essentialPlaces: (category) =>
      request(
        "GET",
        `/api/v1/places/essential?category=${encodeURIComponent(category)}`,
        EssentialPlacesResponseSchema,
      ),
    evaluateHousing: (body, opts = {}) =>
      request(
        "POST",
        opts.explain === false ? "/api/v1/housing/evaluate?explain=0" : "/api/v1/housing/evaluate",
        EvaluateHousingResponseSchema,
        { body },
      ),
    listHousingOptions: () =>
      request("GET", "/api/v1/housing/options", HousingOptionListResponseSchema),
    saveHousingOption: (body, opts = {}) =>
      request("POST", "/api/v1/housing/options", HousingOptionSchema, {
        body,
        ...(opts.idempotencyKey === undefined ? {} : { idempotencyKey: opts.idempotencyKey }),
      }),
    updateHousingOption: (id, body) =>
      request("PATCH", `/api/v1/housing/options/${encodeURIComponent(id)}`, HousingOptionSchema, {
        body,
      }),
    autocompleteCity: (q) =>
      request(
        "GET",
        `/api/v1/geo/autocomplete?q=${encodeURIComponent(q)}`,
        AutocompleteResponseSchema,
      ),
    listSavedPlaces: () => request("GET", "/api/v1/places/saved", SavedPlacesResponseSchema),
    savePlace: (input) =>
      request("POST", "/api/v1/places/saved", SavedPlaceSchema, { body: input }),
    removeSavedPlace: async (id) => {
      await request("DELETE", `/api/v1/places/saved/${encodeURIComponent(id)}`, z.undefined());
    },
    archiveHousingOption: async (id) => {
      await request("DELETE", `/api/v1/housing/options/${encodeURIComponent(id)}`, z.undefined());
    },
    listTasks: (filter = {}) =>
      request(
        "GET",
        filter.status === undefined ? "/api/v1/tasks" : `/api/v1/tasks?status=${filter.status}`,
        TaskListResponseSchema,
      ),
    createTask: (body, opts = {}) =>
      request("POST", "/api/v1/tasks", TaskSchema, {
        body,
        ...(opts.idempotencyKey === undefined ? {} : { idempotencyKey: opts.idempotencyKey }),
      }),
    updateTask: (id, body) =>
      request("PATCH", `/api/v1/tasks/${encodeURIComponent(id)}`, TaskSchema, { body }),
    deleteTask: async (id) => {
      await request("DELETE", `/api/v1/tasks/${encodeURIComponent(id)}`, z.undefined());
    },
    getPlan: () => request("GET", "/api/v1/plan", PlanResponseSchema),
    listPastPlans: () => request("GET", "/api/v1/plan/past", PastPlansResponseSchema),
    sendFeedback: (body, opts) =>
      request("POST", "/api/v1/feedback", FeedbackResponseSchema, {
        body,
        ...(opts?.idempotencyKey === undefined ? {} : { idempotencyKey: opts.idempotencyKey }),
      }),
    exportMyData: () => request("POST", "/api/v1/me/export", DataExportSchema),
    deleteMyAccount: async () => {
      await request("DELETE", "/api/v1/me", z.undefined(), { body: { confirm: "DELETE" } });
    },
    regeneratePlan: () => request("POST", "/api/v1/plan/regenerate", PlanResponseSchema),
    listNotifications: () =>
      request("GET", "/api/v1/notifications", NotificationListResponseSchema),
    markNotificationRead: async (id) => {
      await request("POST", `/api/v1/notifications/${encodeURIComponent(id)}/read`, z.undefined());
    },
    markAllNotificationsRead: async () => {
      await request("POST", "/api/v1/notifications/read-all", z.undefined());
    },
  };
}
