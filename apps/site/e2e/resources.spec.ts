import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const cards = (page: Page) => page.locator("[data-site]:visible");
const open = async (page: Page, path = "/resources") => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(path);
};

test("search narrows the list, announces the count and restores from the empty state", async ({
  page,
}) => {
  await open(page);
  const all = await cards(page).count();
  const requests: string[] = [];
  // Lazy pictures load as cards move into view; nothing else may leave the page.
  page.on("request", (request) => {
    if (request.resourceType() !== "image") requests.push(request.url());
  });

  const box = page.getByRole("searchbox", { name: "Search resources" });
  await box.fill("flights");
  await expect(page.getByRole("status")).toHaveText("5 sites");
  await expect(page.locator("[data-group]:visible h2")).toContainText(["Flights"]);
  await expect(page.locator('[data-site="skyscanner"]')).toBeVisible();
  await expect(page.locator('[data-site="zillow"]')).toBeHidden();

  await box.fill("zzzz");
  await expect(page.getByText("No sites match “zzzz”.")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(cards(page)).toHaveCount(all);

  expect(requests).toEqual([]);
  expect(await page.evaluate(() => [document.cookie, localStorage.length])).toEqual(["", 0]);
});

test("a group chip works with the keyboard and the address restores the view", async ({ page }) => {
  await open(page);
  await page.getByRole("radio", { name: "All groups" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("[data-group]:visible")).toHaveCount(1);
  await expect(page).toHaveURL(/group=admissions/);
  await open(page, "/resources?q=kayak");
  await expect(page.getByRole("searchbox")).toHaveValue("kayak");
  await expect(cards(page)).toHaveCount(1);
});

test("choosing a city shows its hub", async ({ page }) => {
  await open(page);
  await expect(page.locator("[data-hub]:visible")).toHaveCount(1);
  await page.locator('[data-city="boston"]').click();
  await expect(page.getByRole("heading", { level: 3, name: "Boston" })).toBeFocused();
  await expect(page.getByRole("link", { name: "r/bostonhousing" })).toBeVisible();
  await expect(page).toHaveURL(/city=boston/);
});

test("a need lands on its group, even while filtered", async ({ page }) => {
  await open(page, "/resources?q=kayak");
  await page.locator("a[data-need]", { hasText: "Find work" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Jobs" })).toBeFocused();
});

test("saved sites persist, copy and clear without any request", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page);
  const requests: string[] = [];
  await page.getByRole("button", { name: "Save Zillow" }).click();
  await expect(page.getByRole("button", { name: "Saved: Zillow" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.reload();
  page.on("request", (request) => requests.push(request.url()));
  await page.getByText("Your shortlist (1)").click();
  await page.getByRole("button", { name: "Copy list" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "Zillow https://www.zillow.com/rentals/",
  );
  await page.getByRole("button", { name: "Remove Zillow" }).click();
  await expect(page.getByText("Your shortlist (0)")).toBeVisible();
  expect(requests).toEqual([]);
});

test("a save in one tab shows in another", async ({ page, context }) => {
  await open(page);
  const other = await context.newPage();
  await open(other);
  await page.getByRole("button", { name: "Save Wise" }).click();
  await expect(other.getByText("Your shortlist (1)")).toBeVisible();
});

test("blocked storage hides the save controls without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error("blocked");
    };
  });
  await open(page);
  await expect(page.getByRole("searchbox")).toBeVisible();
  await expect(page.locator(".card__save:visible")).toHaveCount(0);
  await expect(page.locator("[data-shortlist]")).toBeHidden();
  expect(errors).toEqual([]);
});

test.describe("with scripts off", () => {
  test.use({ javaScriptEnabled: false });
  test("every city and site is there, with no dead control", async ({ page }) => {
    await open(page);
    await expect(page.locator("[data-hub]:visible")).toHaveCount(11);
    await expect(page.getByRole("searchbox")).toHaveCount(0);
    await expect(page.locator(".card__save:visible")).toHaveCount(0);
    expect(await cards(page).count()).toBeGreaterThan(60);
  });
});

// axe cannot run with JavaScript off, so the page's own script is blocked instead.
test("without the page's script, axe finds nothing serious", async ({ page }) => {
  await page.route("**/_astro/*.js", (route) => route.abort());
  await open(page);
  await expect(page.locator("[data-hub]:visible")).toHaveCount(11);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
});

test("keyboard only: search, filter, save and copy, with focus always visible", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page);
  const tabTo = async (name: RegExp) => {
    for (let i = 0; i < 200; i++) {
      await page.keyboard.press("Tab");
      const found = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        return {
          name: el.getAttribute("aria-label") ?? el.textContent?.trim() ?? "",
          outline: getComputedStyle(el).outlineStyle,
        };
      });
      if (name.test(found.name)) {
        expect(found.outline, String(name)).not.toBe("none");
        return;
      }
    }
    throw new Error(`never reached ${name}`);
  };
  await tabTo(/^Search resources$/);
  await page.keyboard.type("wise");
  await tabTo(/^All groups$/);
  await tabTo(/^Save Wise$/);
  await page.keyboard.press("Enter");
  // The shortlist sits above the search box: walk back to it.
  await page.locator("[data-shortlist] summary").focus();
  await page.keyboard.press("Enter");
  await tabTo(/^Copy list$/);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
});

test("reduced motion: nothing animates and nothing is faded", async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  const faded = await page.evaluate(
    () =>
      [...document.querySelectorAll("main *")].filter((el) => getComputedStyle(el).opacity !== "1")
        .length,
  );
  expect(faded).toBe(0);
});

test("with motion on, loading shifts nothing and axe finds nothing serious", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  // The hard case, on any machine: a late web font over a much wider fallback.
  await page.route("**/resources*.css", async (route) => {
    const response = await route.fetch();
    const wide = 'main :not(svg *){font-family:"Archivo Variable",Courier,monospace !important}';
    await route.fulfill({ response, body: `${await response.text()}${wide}` });
  });
  await page.route("**/*.woff2", async (route) => {
    await new Promise((done) => setTimeout(done, 700));
    await route.continue();
  });
  await page.goto("/resources");
  await page.waitForTimeout(1500);
  const shift = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries())
            total += (entry as unknown as { value: number }).value;
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve(total), 300);
      }),
  );
  expect(shift).toBeLessThan(0.01);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
});

for (const width of [390, 1280]) {
  test(`screenshot of the first screen and a group at ${width} px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: info.outputPath(`top-${width}.png`) });
    await page.evaluate(() => document.querySelector("#renting")!.scrollIntoView());
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
    await page.screenshot({ path: info.outputPath(`group-${width}.png`) });
  });
}

test("the tips ticker runs, and the pointer stops it", async ({ page }) => {
  await page.goto("/resources");
  const state = () =>
    page.evaluate(() =>
      document
        .querySelector(".bulletin__track")!
        .getAnimations()
        .map((a) => a.playState),
    );
  await page.mouse.move(1, 400);
  await expect.poll(state).toEqual(["running"]);
  await page.locator(".bulletin__window").hover();
  await expect.poll(state).toEqual(["paused"]);
  await expect(page.getByRole("button", { name: /pause/i })).toHaveCount(0);
});

test("the city slideshow advances on its own and waits under the pointer", async ({ page }) => {
  await page.clock.install();
  await page.goto("/resources");
  await page.mouse.move(1, 1);
  const current = page.locator("[data-slide].is-current .slide__caption b");
  await expect(current).toHaveText("Phoenix");
  await expect(page.locator("[data-slides] button")).toHaveCount(0);
  await expect(page.locator("[data-slides]")).not.toContainText("Landing in");
  await page.clock.fastForward(6500);
  await expect(current).toHaveText("New York");

  await page.locator("[data-slides]").hover();
  await page.clock.fastForward(20000);
  await expect(current).toHaveText("New York");

  await page.locator("[data-slide].is-current .slide__caption").click();
  await expect(page.getByRole("heading", { level: 3, name: "New York" })).toBeFocused();
});

test("each group is one row that drifts, stops under the pointer, and takes the wheel", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/resources");
  await page.mouse.move(1, 1);
  const row = page.locator("#renting [data-row]");
  await row.scrollIntoViewIfNeeded();
  const left = () => row.evaluate((el) => el.scrollLeft);
  await expect.poll(left).toBeGreaterThan(10);

  await row.hover();
  const held = await left();
  await page.waitForTimeout(600);
  expect(await left()).toBe(held);

  const pageY = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 200);
  await expect.poll(left).toBeGreaterThan(held + 100);
  expect(await page.evaluate(() => scrollY)).toBe(pageY);
});

test("with reduced motion the ticker, slideshow and rows stand still", async ({ page }) => {
  await page.clock.install();
  await open(page);
  await page.clock.fastForward(20000);
  await expect(page.locator("[data-slide]:visible")).toHaveCount(1);
  await expect(page.locator("[data-slide].is-current .slide__caption b")).toHaveText("Phoenix");
  expect(await page.locator("#renting [data-row]").evaluate((el) => el.scrollLeft)).toBe(0);
});
