import { expect, test, type Page, type Route } from "@playwright/test";

// A full first window and a short final one reproduce the scroll clamp when
// the old results disappear. Titles and page numbers identify each match.
function windowFixture(offset: 0 | 20) {
  const ranks =
    offset === 0 ? Array.from({ length: 20 }, (_, n) => n + 1) : [21, 22, 23];
  return {
    query: "orbit",
    limit: 20,
    offset,
    total_hits: 23,
    result_count: ranks.length,
    next_offset: offset === 0 ? 20 : null,
    results: ranks.map((rank) => ({
      rank,
      score: 1,
      document_id: "doc-07",
      filename: "orbits.pdf",
      title: "Orbital motion",
      physical_page: rank,
      snippet: `Orbit example on physical page ${rank}.`,
      catalog_document_href: "/api/references/doc-07",
    })),
  };
}

async function openSearch(page: Page) {
  await page.route("**/health", (route) => route.fulfill({ json: { status: "ok" } }));
  await page.route("**/api/references", (route) =>
    route.fulfill({ json: { total_documents: 0, documents: [] } }),
  );
  await page.route("**/reference-search?*", (route) => {
    const offset = new URL(route.request().url()).searchParams.get("offset");
    if (offset !== "0" && offset !== "20") throw new Error("Unexpected cursor");
    return route.fulfill({ json: windowFixture(offset === "20" ? 20 : 0) });
  });
  await page.goto("/library");
  const field = page.getByRole("searchbox", { name: "Search indexed pages" });
  await field.fill("orbit");
  await field.press("Enter");
  await expect(page.getByText("Showing 1–20 of 23 for “orbit”")).toBeVisible();
  await expect(field).toBeFocused();
  return field;
}

async function checkWindow(page: Page, first: 1 | 21) {
  const region = page.getByRole("region", { name: "Page matches" });
  const heading = region.getByRole("heading", { name: "Page matches" });
  const summary = region.getByRole("status");
  const firstLink = region.getByRole("link").first();
  await expect(summary).toHaveText(
    first === 21 ? "Showing 21–23 of 23 for “orbit”" : "Showing 1–20 of 23 for “orbit”",
  );
  await expect(region.getByRole("listitem").first()).toContainText(
    `${first} · Physical page ${first}`,
  );
  // Visibility alone permits both off-screen content and sticky-header occlusion.
  const headerBottom = await page
    .getByRole("banner")
    .evaluate((element) => element.getBoundingClientRect().bottom);
  for (const target of [heading, summary, firstLink]) {
    const { top, bottom, height } = await target.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return { top: bounds.top, bottom: bounds.bottom, height: window.innerHeight };
    });
    expect(top).toBeGreaterThanOrEqual(Math.max(headerBottom, 0));
    expect(bottom).toBeLessThanOrEqual(height);
  }
  await expect(heading).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(firstLink).toBeFocused();
}

for (const viewport of [
  { name: "phone", width: 390, height: 844 },
  { name: "landscape", width: 844, height: 390 },
  { name: "desktop", width: 1280, height: 844 },
]) {
  for (const activation of ["pointer", "keyboard"]) {
    test(`${viewport.name} ${activation} pagination reveals the new window and puts its first match one Tab away`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await openSearch(page);
      for (const [name, first] of [
        ["Next matches", 21],
        ["Previous matches", 1],
      ] as const) {
        const button = page.getByRole("button", { name });
        await button.scrollIntoViewIfNeeded();
        if (activation === "pointer") await button.click();
        else {
          await button.focus();
          await page.keyboard.press("Enter");
        }
        await checkWindow(page, first);
      }
    });
  }
}

test("a delayed page response leaves an intervening search edit and focus alone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const field = await openSearch(page);
  const held: Route[] = [];
  await page.route("**/reference-search?*offset=20", (route) => {
    held.push(route);
  });
  await page.getByRole("button", { name: "Next matches" }).click();
  await expect(page.getByText("Searching indexed pages…")).toBeVisible();
  await expect.poll(() => held.length).toBe(1);
  await field.fill("second draft");
  await field.press("ArrowLeft");
  const scroll = await page.evaluate(() => window.scrollY);
  const [request] = held;
  if (!request) throw new Error("Missing second-window request");
  await request.fulfill({ json: windowFixture(20) });
  await expect(page.getByText("Showing 21–23 of 23 for “orbit”")).toBeVisible();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("second draft");
  expect(
    await field.evaluate((element: HTMLInputElement) => element.selectionStart),
  ).toBe(11);
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
});
