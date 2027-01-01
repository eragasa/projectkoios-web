import { useQuery } from "@tanstack/react-query";
import { useRef, useState, type FormEvent, type ReactElement } from "react";
import { Link, useParams } from "react-router-dom";

import { apiClient, ApiError } from "../../api/client.js";
import {
  InvalidLibraryResponse,
  type ReferenceSummary,
} from "../../api/referenceLibrary.js";
import type { DeploymentProfile } from "../../app/deploymentProfile.js";
import { usePageMetadata } from "../../app/usePageMetadata.js";
import "./library.css";

type Audience = { readonly profile: DeploymentProfile };
type Search = {
  readonly query: string;
  readonly offsets: readonly number[];
  readonly submission: number;
};

// A failed refresh must replace the data, not leave a previously visible record
// or an earlier audience's search result on screen.
const libraryReads = {
  retry: false,
  // Attempt even when the browser reports offline. A paused refresh would
  // otherwise keep the previous success visible until reconnection.
  networkMode: "always",
  refetchOnReconnect: false,
  gcTime: 0,
  staleTime: 0,
  refetchOnWindowFocus: false,
} as const;

function LibraryError({
  error,
  retry,
}: {
  readonly error: unknown;
  readonly retry: () => void;
}) {
  const status = error instanceof ApiError ? error.status : undefined;
  const messages: Partial<Record<number, string>> = {
    404: "Reference not found in this library.",
    422: "Check your search. Use 1–16 terms and at most 256 characters.",
    502: "The library returned inconsistent data. Nothing from this response is shown.",
    503: "The library service is unavailable. Try again later.",
  };
  const message =
    error instanceof InvalidLibraryResponse || error instanceof SyntaxError
      ? messages[502]
      : (status && messages[status]) ||
        "Could not load this request. Check your connection and try again.";
  return (
    <div className="library-notice" role="alert">
      <p>{message}</p>
      {status !== 404 && status !== 422 && (
        <button type="button" className="button button--secondary" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
}

function Coverage({ item }: { readonly item: ReferenceSummary }) {
  return (
    <div className="library-coverage">
      <strong>
        {item.search_status === "indexed"
          ? `Searchable pages: ${item.searchable_page_count} of ${item.indexed_page_count} indexed`
          : item.search_status === "pending"
            ? "Indexing pending"
            : "Excluded from search"}
      </strong>
      <span>{item.search_status_reason}</span>
    </div>
  );
}

function Catalog({ profile }: Audience) {
  const catalog = useQuery({
    ...libraryReads,
    queryKey: ["reference-catalog", profile],
    queryFn: ({ signal }) => apiClient.referenceCatalog(profile, signal),
  });
  if (catalog.isPending || catalog.isFetching)
    return <p role="status">Loading references…</p>;
  if (catalog.isError)
    return <LibraryError error={catalog.error} retry={() => void catalog.refetch()} />;
  return (
    <section aria-label="Reference catalog">
      <div className="library-bar">
        <h2>
          Catalog <span>({catalog.data.length})</span>
        </h2>
        <button
          type="button"
          className="button button--secondary"
          onClick={() => void catalog.refetch()}
        >
          Refresh catalog
        </button>
      </div>
      {catalog.data.length === 0 ? (
        <p className="library-notice" role="status">
          {profile === "public"
            ? "No references have been published yet."
            : "No references are in this catalog yet."}
        </p>
      ) : (
        <ul className="library-list">
          {catalog.data.map((item) => (
            <li key={item.document_id}>
              <div>
                <p className="library-label">{item.collection_label}</p>
                <h3>
                  <Link to={`/library/${item.document_id}`}>{item.title}</Link>
                </h3>
                <p>{item.filename}</p>
              </div>
              {profile === "control" && <Coverage item={item} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ReferenceRecord({ profile, id }: Audience & { readonly id: string }) {
  const record = useQuery({
    ...libraryReads,
    queryKey: ["reference-detail", profile, id],
    queryFn: ({ signal }) => apiClient.referenceDetail(profile, id, signal),
  });
  if (record.isPending || record.isFetching)
    return <p role="status">Loading reference…</p>;
  if (record.isError)
    return <LibraryError error={record.error} retry={() => void record.refetch()} />;
  const item = record.data;
  return (
    <article>
      <p className="eyebrow">{item.collection_label}</p>
      <h1>{item.title}</h1>
      <p className="library-byline">
        {item.authors.join(" · ") || "Authors not listed"}
      </p>
      <dl className="library-facts">
        <div>
          <dt>Entry type</dt>
          <dd>{item.entry_type}</dd>
        </div>
        <div>
          <dt>Year</dt>
          <dd>{item.year ?? "Not listed"}</dd>
        </div>
        <div>
          <dt>File</dt>
          <dd>{item.filename}</dd>
        </div>
        {profile === "control" && (
          <>
            <div>
              <dt>Sources ({item.source_asset_count})</dt>
              <dd>
                {item.source_status === "observed-source-copy"
                  ? "Observed source copy"
                  : "Managed private source · integrity validated"}
              </dd>
            </div>
            <div>
              <dt>Catalog</dt>
              <dd>Cataloged</dd>
            </div>
            <div>
              <dt>Identity</dt>
              <dd>Unaccepted candidate</dd>
            </div>
            <div>
              <dt>Citation key</dt>
              <dd>Proposed, not canonical</dd>
            </div>
            <div>
              <dt>Review evidence</dt>
              <dd>
                {item.review_status === "recorded"
                  ? "Recorded (technical or human)"
                  : "Not established"}
              </dd>
            </div>
            <div>
              <dt>Publication eligibility</dt>
              <dd>
                {item.publication_eligibility === "eligible"
                  ? "Eligible"
                  : "Not established"}
              </dd>
            </div>
            <div>
              <dt>Page search</dt>
              <dd>
                <Coverage item={item} />
              </dd>
            </div>
          </>
        )}
      </dl>
      <button
        type="button"
        className="button button--secondary"
        onClick={() => void record.refetch()}
      >
        Refresh record
      </button>
    </article>
  );
}

type SearchResultsProps = {
  readonly search: Search;
  readonly change: (next: Search) => void;
};

function SearchResults({ search, change }: SearchResultsProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  function navigate(next: Search) {
    // The buttons disappear while loading. Move to a persistent target on
    // activation, never on response: the user may already be editing again.
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView?.({ block: "start", behavior: "instant" });
    change(next);
  }

  return (
    <section aria-label="Page matches">
      <h2 ref={heading} tabIndex={-1} className="library-results-heading">
        Page matches
      </h2>
      <SearchWindow search={search} change={navigate} />
    </section>
  );
}

function SearchWindow({ search, change }: SearchResultsProps) {
  const { query, offsets } = search;
  const request = { query, limit: 20, offset: offsets.at(-1) ?? 0 };
  const matches = useQuery({
    ...libraryReads,
    queryKey: ["reference-pages", "control", request],
    queryFn: ({ signal }) => apiClient.referenceSearch(request, signal),
  });
  if (matches.isPending || matches.isFetching)
    return <p role="status">Searching indexed pages…</p>;
  if (matches.isError)
    return <LibraryError error={matches.error} retry={() => void matches.refetch()} />;
  const { results, total_hits, next_offset, offset } = matches.data;
  return (
    <>
      <p role="status">
        {results.length
          ? `Showing ${offset + 1}–${offset + results.length} of ${total_hits} for “${query}”`
          : total_hits === 0
            ? `No matching pages for “${query}”.`
            : `No more pages in this window for “${query}”. Return to previous matches.`}
      </p>
      <ol className="library-list" start={offset + 1}>
        {results.map((hit) => (
          <li key={hit.rank}>
            <div>
              <p className="library-label">
                {hit.rank} · Physical page {hit.physical_page}
                {hit.printed_page_label && ` · Printed ${hit.printed_page_label}`}
              </p>
              <h3>
                <Link to={`/library/${hit.document_id}`}>{hit.title}</Link>
              </h3>
              <p>{hit.filename}</p>
              <p className="library-snippet">{hit.snippet}</p>
            </div>
          </li>
        ))}
      </ol>
      {next_offset == null && offset + results.length < total_hits && (
        <p>Search window limit reached. Narrow your search to see other pages.</p>
      )}
      <nav className="library-bar" aria-label="Page match navigation">
        {offsets.length > 0 && (
          <button
            className="button button--secondary"
            type="button"
            onClick={() => change({ ...search, offsets: offsets.slice(0, -1) })}
          >
            Previous matches
          </button>
        )}
        {next_offset != null && (
          <button
            className="button button--secondary"
            type="button"
            onClick={() => change({ ...search, offsets: [...offsets, next_offset] })}
          >
            Next matches
          </button>
        )}
      </nav>
    </>
  );
}

export function ReferenceLibraryPage({ profile }: Audience): ReactElement {
  const { documentId } = useParams();
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState<Search | null>(null);
  usePageMetadata(
    documentId ? "Reference details" : "Reference library",
    "Browse reference records and their bibliographic details.",
  );
  if (documentId)
    return (
      <div className="library">
        <Link className="library-back" to="/library">
          ← {search ? "Back to matches" : "Back to library"}
        </Link>
        <ReferenceRecord profile={profile} id={documentId} />
      </div>
    );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim()) return;
    setSearch({
      query: draft.trim(),
      offsets: [],
      submission: (search?.submission ?? 0) + 1,
    });
  }

  return (
    <div className="library">
      <header>
        <p className="eyebrow">
          {profile === "control" ? "Private workspace" : "Published knowledge"}
        </p>
        <h1>Reference library</h1>
      </header>
      {profile === "control" && (
        <form role="search" className="library-search" onSubmit={submit}>
          <label htmlFor="library-query">Search indexed pages</label>
          <div>
            <input
              id="library-query"
              aria-describedby="library-help"
              type="search"
              autoComplete="off"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <button
              className="button button--primary"
              type="submit"
              disabled={!draft.trim()}
            >
              Search pages
            </button>
            {search && (
              <button
                className="button button--secondary"
                type="button"
                onClick={() => {
                  setDraft("");
                  setSearch(null);
                }}
              >
                Show catalog
              </button>
            )}
          </div>
          <p id="library-help">
            All terms must appear on the same page. Use up to 16 terms and 256
            characters.
          </p>
        </form>
      )}
      {profile === "control" && search ? (
        <SearchResults key={search.submission} search={search} change={setSearch} />
      ) : (
        <Catalog profile={profile} />
      )}
    </div>
  );
}
