import { ApiClientError } from "@slj/api-client";
import type { FeedbackRequest, FeedbackResponse } from "@slj/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoAxeViolations } from "../../test/axe.js";
import { ToastProvider, ToastViewport } from "../../ui/toast.js";
import { FeedbackSection } from "./feedback-section.js";

const { sendFeedback } = vi.hoisted(() => ({
  sendFeedback:
    vi.fn<(b: FeedbackRequest, o?: { idempotencyKey?: string }) => Promise<FeedbackResponse>>(),
}));
vi.mock("../../lib/api.js", () => ({ api: { sendFeedback } }));

function renderIt() {
  const router = createMemoryRouter(
    [
      {
        path: "/tasks",
        element: (
          <main>
            <FeedbackSection />
          </main>
        ),
      },
    ],
    { initialEntries: ["/tasks?x=1"] },
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <RouterProvider router={router} />
        <ToastViewport />
      </ToastProvider>
    </QueryClientProvider>,
  );
}
const open = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(await screen.findByRole("button", { name: "Send feedback" }));
  return screen.getByLabelText("What happened, or what would help?");
};
const sendButton = () => screen.getByRole<HTMLButtonElement>("button", { name: "Send" });

beforeEach(() => {
  vi.clearAllMocks();
  sendFeedback.mockResolvedValue({ id: "f1" });
});

describe("FeedbackDialog (S-R2-059)", () => {
  it("AC1: sends the kind, the message and the route path, then thanks the person", async () => {
    const user = userEvent.setup();
    renderIt();
    const box = await open(user);
    await user.click(screen.getByRole("radio", { name: "Idea" }));
    await user.type(box, "Add a packing list");
    await user.click(sendButton());
    await waitFor(() => expect(sendFeedback).toHaveBeenCalledTimes(1));
    const [body, opts] = sendFeedback.mock.calls[0] ?? [];
    expect(body).toEqual({ kind: "idea", message: "Add a packing list", screen: "/tasks" });
    expect(opts?.idempotencyKey).toBeTruthy();
    expect(await screen.findByText("Thanks. We read every message.")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("AC5 (negative): Send waits for three characters and stops past 1,000", async () => {
    const user = userEvent.setup();
    renderIt();
    const box = await open(user);
    expect(sendButton().disabled).toBe(true);
    await user.type(box, "ab");
    expect(sendButton().disabled).toBe(true);
    await user.type(box, "c");
    expect(sendButton().disabled).toBe(false);
    expect(screen.getByText("3 / 1000")).toBeTruthy();
  });

  it("AC4 (negative): a failed send keeps the message and says so", async () => {
    sendFeedback.mockRejectedValue(new ApiClientError(429, "RATE_LIMITED", "Too many", "r1"));
    const user = userEvent.setup();
    renderIt();
    const box = await open(user);
    await user.type(box, "Something broke");
    await user.click(sendButton());
    expect(await screen.findByText("That didn't send. Try again.")).toBeTruthy();
    expect((box as HTMLTextAreaElement).value).toBe("Something broke");
  });

  it("AC6 (negative): a rejected card number shows the removal message", async () => {
    sendFeedback.mockRejectedValue(new ApiClientError(422, "VALIDATION_FAILED", "No", "r2"));
    const user = userEvent.setup();
    renderIt();
    const box = await open(user);
    await user.type(box, "my card is on file");
    await user.click(sendButton());
    expect(await screen.findByText("Please remove card numbers before sending.")).toBeTruthy();
  });

  it("closing clears the box; no axe violations while open", async () => {
    const user = userEvent.setup();
    renderIt();
    const box = await open(user);
    await user.type(box, "draft");
    await expectNoAxeViolations(document.body);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    const again = await open(user);
    expect((again as HTMLTextAreaElement).value).toBe("");
  });
});
