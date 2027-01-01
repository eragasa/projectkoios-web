import { expect, test } from "@playwright/test";

const reference = {
  document_id: "doc-12",
  title: "Structure of the upper atmosphere",
  filename: "atmosphere.pdf",
  collection_id: "climate",
  collection_label: "Climate science",
  source_asset_count: 1,
  source_status: "observed-source-copy",
  catalog_status: "cataloged",
  review_status: "recorded",
  identity_status: "unaccepted-candidate",
  citekey_status: "proposed-noncanonical",
  publication_eligibility: "not-established",
  search_status: "indexed",
  search_status_reason: "Available for page search.",
  indexed_page_count: 12,
  searchable_page_count: 10,
  detail_href: "/api/references/doc-12",
  reader_href: null,
  source_href: null,
  transcript_href: null,
} as const;

for (const size of [
  { name: "desktop", width: 1280, height: 900 },
  { name: "phone", width: 320, height: 700 },
]) {
  test(`CONTROL library at ${size.name} width keeps page citations separate from resource access`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.route("**/health", (route) => route.fulfill({ json: { status: "ok" } }));
    await page.route("**/api/references", (route) =>
      route.fulfill({ json: { total_documents: 1, documents: [reference] } }),
    );
    await page.route("**/api/references/doc-12", (route) =>
      route.fulfill({
        json: {
          ...reference,
          entry_type: "article",
          authors: ["Quinn, A."],
          year: "2026",
        },
      }),
    );
    await page.route("**/reference-search?*", (route) =>
      route.fulfill({
        json: {
          query: "air & ice",
          offset: 0,
          limit: 20,
          result_count: 1,
          total_hits: 1,
          next_offset: null,
          results: [
            {
              rank: 1,
              score: 3,
              document_id: "doc-12",
              title: reference.title,
              filename: reference.filename,
              physical_page: 6,
              printed_page_label: "iv",
              snippet: "Ice & air <strong>layers</strong>",
              catalog_document_href: "/api/references/doc-12",
            },
          ],
        },
      }),
    );
    await page.goto("/control");
    const link = page.getByRole("link", { name: "Library", exact: true });
    await expect(link).toBeInViewport({ ratio: 1 });
    await link.click();
    await expect(page.getByText("Searchable pages: 10 of 12 indexed")).toBeVisible();
    const query = page.getByRole("searchbox", { name: "Search indexed pages" });
    await query.fill("air & ice");
    const request = page.waitForRequest("**/reference-search?*");
    await query.press("Enter");
    const sent = await request;
    expect(sent.method()).toBe("GET");
    expect(new URL(sent.url()).search).toBe("?query=air+%26+ice&limit=20&offset=0");
    await expect(page).toHaveURL(/\/library$/);
    await expect(page.getByText("Ice & air <strong>layers</strong>")).toBeVisible();
    await expect(page.getByText("1 · Physical page 6 · Printed iv")).toBeVisible();
    await page.getByRole("link", { name: reference.title }).click();
    await expect(page).toHaveURL(/\/library\/doc-12$/);
    await expect(page.getByText("Quinn, A.")).toBeVisible();
    await expect(page.getByText("Proposed, not canonical")).toBeVisible();
    await expect(page.getByText("Recorded (technical or human)")).toBeVisible();
    await expect(page.getByText("Unaccepted candidate")).toBeVisible();
    await expect(page.getByText("Not established", { exact: true })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(size.width);
    await expect(page.locator('main a[href*="transcript-processing"]')).toHaveCount(0);
    await page.getByRole("link", { name: /Back to matches/ }).click();
    await expect(query).toHaveValue("air & ice");
    await expect(page.getByRole("heading", { name: "Page matches" })).toBeVisible();
    await expect(page.getByText("1 · Physical page 6 · Printed iv")).toBeVisible();
    await page.getByRole("button", { name: "Show catalog" }).click();
    await expect(page.getByRole("heading", { name: "Catalog (1)" })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(size.width);
  });
}
