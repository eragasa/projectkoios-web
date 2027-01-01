import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";

import { App } from "../../app/App.js";
import type { DeploymentProfile } from "../../app/deploymentProfile.js";

const published = {
  document_id: "doc-07",
  title: "An atlas of clouds",
  filename: "clouds.pdf",
  collection_id: "weather",
  collection_label: "Meteorology",
  source_asset_count: 1,
  source_status: "observed-source-copy",
  review_status: "not-established",
  catalog_status: "cataloged",
  identity_status: "unaccepted-candidate",
  citekey_status: "proposed-noncanonical",
  publication_eligibility: "eligible",
  search_status: "excluded",
  search_status_reason: "Private search is unavailable in the public profile.",
  indexed_page_count: 0,
  searchable_page_count: 0,
  detail_href: "/api/references/doc-07",
  reader_href: null,
  transcript_href: null,
  source_href: null,
} as const;
const bibliography = {
  entry_type: "book",
  authors: ["Ali, N.", "Chen, P."],
  year: "2025",
} as const;
const candidate = {
  ...published,
  publication_eligibility: "not-established",
  search_status: "indexed",
  search_status_reason: "Private page coverage",
  indexed_page_count: 8,
  searchable_page_count: 6,
} as const;
const hit = {
  rank: 1,
  score: 4,
  document_id: "doc-07",
  title: "An atlas of clouds",
  filename: "clouds.pdf",
  physical_page: 7,
  printed_page_label: "iv",
  snippet: "<em>Cirrus</em> & ice",
  catalog_document_href: "/api/references/doc-07",
} as const;
const firstWindow = {
  query: "ice & μ",
  limit: 20,
  offset: 0,
  total_hits: 2,
  result_count: 1,
  next_offset: 1,
  results: [hit],
} as const;

function library(
  profile: DeploymentProfile,
  responses: readonly Response[],
  path = "/library",
) {
  const requests: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url === "/health") return Response.json({ status: "ok" });
      requests.push(url);
      const response = responses[requests.length - 1];
      if (!response) throw new Error("Unexpected request");
      return response;
    }),
  );
  const user = userEvent.setup();
  const queryClient = new QueryClient();
  const app = (audience: DeploymentProfile) => (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <App profile={audience} />
      </MemoryRouter>
    </QueryClientProvider>
  );
  const view = render(app(profile));
  return { user, requests, switchToPublic: () => view.rerender(app("public")) };
}

afterEach(() => vi.unstubAllGlobals());

test("the public Library link opens an empty catalog without a private request", async () => {
  const { user, requests } = library(
    "public",
    [Response.json({ total_documents: 0, documents: [] })],
    "/publications/unknown",
  );
  await user.click(screen.getByRole("link", { name: "Library" }));
  expect(
    await screen.findByText("No references have been published yet."),
  ).toBeVisible();
  expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  expect(requests).toEqual(["/api/references"]);
});

test("public detail preserves author order and removes revoked metadata on refresh", async () => {
  const { user, requests } = library("public", [
    Response.json({ total_documents: 1, documents: [published] }),
    Response.json({ ...published, ...bibliography }),
    Response.json({ detail: "private diagnostics" }, { status: 404 }),
  ]);
  await user.click(await screen.findByRole("link", { name: published.title }));
  expect(await screen.findByText("Ali, N. · Chen, P.")).toBeVisible();
  expect(screen.getByText("2025")).toBeVisible();
  expect(screen.queryByText(/private search|citation key/i)).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Refresh record" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Reference not found");
  expect(document.body).not.toHaveTextContent(
    /atlas|Ali, N.|clouds.pdf|private diagnostics/,
  );
  expect(document.title).toBe("Reference details · Project Koios");
  expect(
    document.querySelector('meta[name="description"]')?.getAttribute("content"),
  ).not.toContain(published.title);
  expect(requests).toEqual([
    "/api/references",
    "/api/references/doc-07",
    "/api/references/doc-07",
  ]);
});

test("CONTROL shows recorded evidence without claiming approval or granting access", async () => {
  const reviewed = { ...candidate, review_status: "recorded" };
  const { user, requests } = library("control", [
    Response.json({ total_documents: 1, documents: [reviewed] }),
    Response.json({ ...reviewed, ...bibliography }),
    Response.json({ ...candidate, ...bibliography }),
  ]);
  await user.click(await screen.findByRole("link", { name: candidate.title }));
  expect(await screen.findByText("Recorded (technical or human)")).toBeVisible();
  expect(screen.getByText("Review evidence")).toBeVisible();
  expect(screen.getByText("Unaccepted candidate")).toBeVisible();
  expect(screen.getByText("Proposed, not canonical")).toBeVisible();
  expect(
    screen.getByText("Publication eligibility").nextElementSibling,
  ).toHaveTextContent("Not established");
  expect(screen.getByRole("article").querySelector("a")).toBeNull();
  expect(document.body).not.toHaveTextContent(/human review|approved/i);
  await user.click(screen.getByRole("button", { name: "Refresh record" }));
  expect(
    (await screen.findByText("Review evidence")).nextElementSibling,
  ).toHaveTextContent("Not established");
  expect(screen.queryByText(/Recorded/)).not.toBeInTheDocument();
  expect(requests).toEqual([
    "/api/references",
    "/api/references/doc-07",
    "/api/references/doc-07",
  ]);
});

test("PUBLIC accepts independently eligible metadata without displaying private review facts", async () => {
  const reviewed = { ...published, review_status: "recorded" };
  const { user } = library("public", [
    Response.json({ total_documents: 1, documents: [reviewed] }),
    Response.json({ ...reviewed, ...bibliography }),
  ]);
  await user.click(await screen.findByRole("link", { name: published.title }));
  expect(await screen.findByText("Ali, N. · Chen, P.")).toBeVisible();
  expect(screen.getByRole("article")).not.toHaveTextContent(
    /review|recorded|approved/i,
  );
  expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
});

test.each([
  { reason: "approval claim", status: "approved" },
  { reason: "case variant", status: "Recorded" },
  { reason: "missing status", status: undefined },
  { reason: "boolean", status: true },
])("CONTROL rejects a review $reason on refresh", async ({ status }) => {
  const { user } = library(
    "control",
    [
      Response.json({ ...candidate, ...bibliography }),
      Response.json({ ...candidate, ...bibliography, review_status: status }),
    ],
    "/library/doc-07",
  );
  await user.click(await screen.findByRole("button", { name: "Refresh record" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("inconsistent");
  expect(document.body).not.toHaveTextContent(/atlas|Ali, N.|approved|clouds.pdf/);
});

test.each([
  {
    reason: "recorded review without eligibility",
    fields: { review_status: "recorded", publication_eligibility: "not-established" },
  },
  { reason: "unsupported review", fields: { review_status: "accepted" } },
  {
    reason: "ineligible record",
    fields: { publication_eligibility: "not-established" },
  },
  {
    reason: "private reason",
    fields: { search_status_reason: "Private page coverage" },
  },
  {
    reason: "operational link",
    fields: { source_href: "/transcript-processing/documents/doc-07/source" },
  },
  {
    reason: "private coverage",
    fields: { indexed_page_count: 1, search_status: "indexed" },
  },
  { reason: "misbound detail", fields: { detail_href: "/api/references/doc-02" } },
  { reason: "non-basename file", fields: { filename: "private/clouds.pdf" } },
  { reason: "detail-only field", fields: { authors: ["Should not be present"] } },
])("PUBLIC refuses the entire catalog on $reason", async ({ fields }) => {
  const sibling = {
    ...published,
    document_id: "doc-02",
    detail_href: "/api/references/doc-02",
    title: "Valid sibling",
  };
  library("public", [
    Response.json({
      total_documents: 2,
      documents: [sibling, { ...published, ...fields }],
    }),
  ]);
  expect(await screen.findByRole("alert")).toHaveTextContent("inconsistent");
  expect(document.body).not.toHaveTextContent(
    /Valid sibling|atlas|Private page coverage/,
  );
});

test.each([
  {
    reason: "wrong identity",
    fields: { document_id: "doc-08", detail_href: "/api/references/doc-08" },
  },
  { reason: "private record", fields: candidate },
  { reason: "record with an unexpected key", fields: { internal: 12 } },
  { reason: "malformed authors", fields: { authors: [false] } },
])("PUBLIC cannot enter a $reason through a direct detail URL", async ({ fields }) => {
  library(
    "public",
    [Response.json({ ...published, ...bibliography, ...fields })],
    "/library/doc-07",
  );
  expect(await screen.findByRole("alert")).toHaveTextContent("inconsistent");
  expect(document.body).not.toHaveTextContent(/atlas|Ali, N.|Private page coverage/);
});

test("PUBLIC rejects a catalog envelope with unrecognized metadata", async () => {
  library("public", [
    Response.json({ total_documents: 1, documents: [published], operator: "private" }),
  ]);
  expect(await screen.findByRole("alert")).toHaveTextContent("inconsistent");
  expect(screen.queryByText(published.title)).not.toBeInTheDocument();
});

test("offline refresh cannot leave a previously eligible reference on screen", async () => {
  const { user } = library(
    "public",
    [Response.json({ ...published, ...bibliography })],
    "/library/doc-07",
  );
  await screen.findByText("Ali, N. · Chen, P.");
  const wasOnline = onlineManager.isOnline();
  try {
    onlineManager.setOnline(false);
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError("offline"));
    await user.click(screen.getByRole("button", { name: "Refresh record" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Check your connection");
    expect(document.body).not.toHaveTextContent(/atlas|Ali, N.|clouds.pdf/);
  } finally {
    onlineManager.setOnline(wasOnline);
  }
});

test("an invalid route ID is not sent to the API", async () => {
  const { requests } = library("public", [], "/library/doc-07%2Fprivate");
  expect(await screen.findByRole("alert")).toHaveTextContent("not found");
  expect(requests).toEqual([]);
});

test("a profile change never reuses a private response", async () => {
  const { switchToPublic, requests } = library("control", [
    Response.json({ total_documents: 1, documents: [candidate] }),
    Response.json({ total_documents: 0, documents: [] }),
  ]);
  expect(await screen.findByText("Private page coverage")).toBeVisible();
  switchToPublic();
  expect(screen.queryByText(candidate.title)).not.toBeInTheDocument();
  expect(await screen.findByText(/No references have been published/)).toBeVisible();
  expect(requests).toEqual(["/api/references", "/api/references"]);
});

const emptyCatalog = () => Response.json({ total_documents: 0, documents: [] });
async function search(...responses: Response[]) {
  const view = library("control", [emptyCatalog(), ...responses]);
  await screen.findByText(/No references are in this catalog/);
  await view.user.type(screen.getByRole("searchbox"), "ice & μ{Enter}");
  return view;
}

test("page search follows returned cursors, not a guessed full window, and renders snippets literally", async () => {
  const { user, requests } = await search(
    Response.json(firstWindow),
    Response.json({
      ...firstWindow,
      offset: 1,
      next_offset: null,
      results: [
        {
          ...hit,
          rank: 2,
          physical_page: 8,
          printed_page_label: null,
          snippet: "Frozen droplets",
        },
      ],
    }),
    Response.json(firstWindow),
  );
  expect(await screen.findByText("<em>Cirrus</em> & ice")).toBeVisible();
  expect(screen.getByText("1 · Physical page 7 · Printed iv")).toBeVisible();
  expect(screen.getByRole("link", { name: hit.title })).toHaveAttribute(
    "href",
    "/library/doc-07",
  );
  await user.click(screen.getByRole("button", { name: "Next matches" }));
  expect(await screen.findByText("2 · Physical page 8")).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Next matches" }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Previous matches" }));
  await screen.findByText(hit.snippet);
  expect(requests).toEqual([
    "/api/references",
    "/reference-search?query=ice+%26+%CE%BC&limit=20&offset=0",
    "/reference-search?query=ice+%26+%CE%BC&limit=20&offset=1",
    "/reference-search?query=ice+%26+%CE%BC&limit=20&offset=0",
  ]);
});

test.each([
  { reason: "unexpected envelope metadata", fields: { raw_query: "internal" } },
  {
    reason: "unexpected match metadata",
    fields: { results: [{ ...hit, chunk: "internal" }] },
  },
  { reason: "wrong query", fields: { query: "other" } },
  { reason: "wrong limit", fields: { limit: 10 } },
  { reason: "rank gap", fields: { results: [{ ...hit, rank: 2 }] } },
  { reason: "repeating cursor", fields: { next_offset: 0 } },
  {
    reason: "wrong document",
    fields: { results: [{ ...hit, catalog_document_href: "/api/references/doc-04" }] },
  },
  {
    reason: "missing first hit",
    fields: { results: [], result_count: 0, next_offset: 0 },
  },
])("CONTROL rejects a search response with $reason", async ({ fields }) => {
  await search(Response.json({ ...firstWindow, ...fields }));
  expect(await screen.findByRole("alert")).toHaveTextContent("inconsistent");
  expect(screen.queryByText(hit.snippet)).not.toBeInTheDocument();
});

test.each([
  { status: 422, message: "Check your search" },
  { status: 502, message: "inconsistent data" },
  { status: 503, message: "unavailable" },
])(
  "search $status replaces previous hits without leaking backend messages",
  async ({ status, message }) => {
    const { user, requests } = await search(
      Response.json(firstWindow),
      Response.json({ detail: "private diagnostics" }, { status }),
    );
    await screen.findByText(hit.snippet);
    await user.click(screen.getByRole("button", { name: "Search pages" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(document.body).not.toHaveTextContent(
      /Cirrus|private diagnostics|No matching pages/,
    );
    expect(requests).toHaveLength(3);
  },
);

test("an exhausted window retains the previous cursor without claiming zero matches", async () => {
  const { user } = await search(
    Response.json(firstWindow),
    Response.json({
      ...firstWindow,
      total_hits: 1,
      offset: 1,
      result_count: 0,
      results: [],
      next_offset: null,
    }),
    Response.json({ ...firstWindow, total_hits: 1, next_offset: null }),
  );
  await user.click(await screen.findByRole("button", { name: "Next matches" }));
  expect(await screen.findByText(/No more pages in this window/)).toBeVisible();
  expect(screen.queryByText(/No matching pages/)).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Previous matches" }));
  expect(await screen.findByText(hit.snippet)).toBeVisible();
});

test("a valid zero-result search is not an error", async () => {
  await search(
    Response.json({
      ...firstWindow,
      total_hits: 0,
      result_count: 0,
      next_offset: null,
      results: [],
    }),
  );
  expect(await screen.findByText(/No matching pages/)).toBeVisible();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
