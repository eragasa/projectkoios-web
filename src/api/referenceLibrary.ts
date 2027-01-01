import type { DeploymentProfile } from "../app/deploymentProfile.js";
import type { components } from "./schema.generated.js";

type Schemas = components["schemas"];
type Catalog = Schemas["ReferenceLibraryResponse"];
type Detail = Schemas["ReferenceLibraryDocumentDetailResponse"];
type Window = Schemas["ReferenceSearchResponse"];
export type ReferenceSummary = Readonly<Catalog["documents"][number]>;
export type ReferenceDetail = Readonly<Omit<Detail, "authors">> & {
  readonly authors: readonly string[];
};
export type PageSearch = Readonly<Pick<Window, "query" | "offset" | "limit">>;
export type PageMatches = Readonly<Omit<Window, "results">> & {
  readonly results: readonly Readonly<Window["results"][number]>[];
};

// The generated response types are closed on the wire, unlike TypeScript's
// structural types. Check the keys before retaining any server object.
const catalogKeys = ["total_documents", "documents"] satisfies (keyof Catalog)[];
const summaryKeys = [
  "catalog_status",
  "citekey_status",
  "collection_id",
  "collection_label",
  "detail_href",
  "document_id",
  "filename",
  "identity_status",
  "indexed_page_count",
  "publication_eligibility",
  "reader_href",
  "review_status",
  "search_status",
  "search_status_reason",
  "searchable_page_count",
  "source_asset_count",
  "source_href",
  "source_status",
  "title",
  "transcript_href",
] satisfies (keyof ReferenceSummary)[];
const detailKeys = [
  ...summaryKeys,
  "authors",
  "entry_type",
  "year",
] satisfies (keyof Detail)[];
const windowKeys = [
  "limit",
  "next_offset",
  "offset",
  "query",
  "result_count",
  "results",
  "total_hits",
] satisfies (keyof Window)[];
const hitKeys = [
  "catalog_document_href",
  "document_id",
  "filename",
  "pdf_page_href",
  "physical_page",
  "printed_page_label",
  "rank",
  "reader_href",
  "score",
  "snippet",
  "title",
  "transcript_page_href",
] satisfies (keyof Window["results"][number])[];

export const referenceId = /^doc-[0-9]{2,5}$/u;
export class InvalidLibraryResponse extends Error {}

/** Validate the audience and request binding before putting any JSON in the UI cache. */
export class ReferenceLibraryResponses {
  catalog(value: unknown, profile: DeploymentProfile): readonly ReferenceSummary[] {
    if (
      !this.record(value, catalogKeys) ||
      !Array.isArray(value.documents) ||
      value.total_documents !== value.documents.length ||
      value.documents.length > 10_000
    ) {
      throw new InvalidLibraryResponse();
    }
    const documents: ReferenceSummary[] = [];
    let previous = "";
    for (const item of value.documents) {
      if (
        !this.record(item, summaryKeys) ||
        !this.document(item, profile) ||
        item.document_id <= previous
      ) {
        throw new InvalidLibraryResponse();
      }
      previous = item.document_id;
      documents.push(item);
    }
    return documents;
  }

  detail(value: unknown, profile: DeploymentProfile, id: string): ReferenceDetail {
    if (!this.record(value, detailKeys)) throw new InvalidLibraryResponse();
    const { entry_type, authors, year } = value;
    if (
      !this.document(value, profile) ||
      value.document_id !== id ||
      !this.text(entry_type, 100) ||
      !/^[a-z][a-z0-9-]*$/u.test(entry_type) ||
      !Array.isArray(authors) ||
      authors.length > 100 ||
      !authors.every((author: unknown) => this.text(author, 500)) ||
      (year != null && (typeof year !== "string" || !/^[0-9]{4}$/u.test(year)))
    ) {
      throw new InvalidLibraryResponse();
    }
    return { ...value, entry_type, authors, year: year ?? null };
  }

  matches(value: unknown, request: PageSearch): PageMatches {
    const { query, limit, offset } = request;
    if (
      !this.record(value, windowKeys) ||
      value.query !== query ||
      value.limit !== limit ||
      value.offset !== offset ||
      !this.integer(value.total_hits, 0, 1_000_000_000) ||
      !Array.isArray(value.results) ||
      value.result_count !== value.results.length ||
      value.results.length > limit
    ) {
      throw new InvalidLibraryResponse();
    }
    const consumed = offset + value.results.length;
    const next = consumed < value.total_hits && consumed <= 1_000 ? consumed : null;
    if (
      (value.next_offset ?? null) !== next ||
      (value.results.length ? consumed > value.total_hits : offset < value.total_hits)
    ) {
      throw new InvalidLibraryResponse();
    }
    const results = value.results.map((item: unknown, index: number) => {
      if (!this.hit(item, offset + index + 1)) throw new InvalidLibraryResponse();
      return item;
    });
    return {
      query,
      limit,
      offset,
      total_hits: value.total_hits,
      next_offset: next,
      result_count: results.length,
      results,
    };
  }

  private record(
    value: unknown,
    keys: readonly string[],
  ): value is Record<string, unknown> {
    return (
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value) &&
      Object.keys(value).every((key) => keys.includes(key))
    );
  }

  private text(value: unknown, maximum: number): value is string {
    return (
      typeof value === "string" &&
      value.length > 0 &&
      value.length <= maximum * 2 &&
      Array.from(value).length <= maximum &&
      !/[\x00-\x1f\x7f]|sha256|(?<![a-f0-9])[a-f0-9]{64}(?![a-f0-9])/iu.test(value)
    );
  }

  private integer(value: unknown, min: number, max: number): value is number {
    return (
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= min &&
      value <= max
    );
  }

  private identity(item: Record<string, unknown>): boolean {
    return (
      typeof item.document_id === "string" &&
      referenceId.test(item.document_id) &&
      this.text(item.title, 1_000) &&
      this.text(item.filename, 500) &&
      !/[/\\]|^\.{1,2}$/u.test(item.filename)
    );
  }

  private document(
    item: Record<string, unknown>,
    profile: DeploymentProfile,
  ): item is ReferenceSummary {
    if (
      !this.identity(item) ||
      item.detail_href !== `/api/references/${item.document_id}` ||
      !this.text(item.collection_id, 100) ||
      !/^[a-z][a-z0-9._-]*$/u.test(item.collection_id) ||
      !this.text(item.collection_label, 200) ||
      !this.integer(item.source_asset_count, 1, 10_000) ||
      (item.source_status !== "observed-source-copy" &&
        item.source_status !== "managed-private-integrity-validated-source") ||
      (item.review_status !== "not-established" && item.review_status !== "recorded") ||
      item.catalog_status !== "cataloged" ||
      item.identity_status !== "unaccepted-candidate" ||
      item.citekey_status !== "proposed-noncanonical" ||
      (item.publication_eligibility !== "eligible" &&
        item.publication_eligibility !== "not-established") ||
      !this.text(item.search_status_reason, 500) ||
      !this.integer(item.indexed_page_count, 0, 10_000) ||
      !this.integer(item.searchable_page_count, 0, item.indexed_page_count)
    )
      return false;
    if (profile === "public") {
      return (
        item.publication_eligibility === "eligible" &&
        item.search_status === "excluded" &&
        item.search_status_reason ===
          "Private search is unavailable in the public profile." &&
        item.indexed_page_count === 0 &&
        item.source_href == null &&
        item.reader_href == null &&
        item.transcript_href == null
      );
    }
    const base = `/transcript-processing/documents/${item.document_id}`;
    return (
      (item.source_href == null || item.source_href === `${base}/source`) &&
      ((item.transcript_href == null && item.reader_href == null) ||
        (item.source_href != null &&
          item.transcript_href === `${base}/transcript` &&
          item.reader_href ===
            `/control/transcript-processing/${item.document_id}/transcript`)) &&
      (item.search_status === "indexed"
        ? item.indexed_page_count > 0
        : (item.search_status === "pending" || item.search_status === "excluded") &&
          item.indexed_page_count === 0)
    );
  }

  private hit(item: unknown, rank: number): item is Window["results"][number] {
    if (
      !this.record(item, hitKeys) ||
      !this.identity(item) ||
      item.rank !== rank ||
      typeof item.score !== "number" ||
      !Number.isFinite(item.score) ||
      item.score < 0 ||
      !this.integer(item.physical_page, 1, 10_000) ||
      !this.text(item.snippet, 4_000) ||
      (item.printed_page_label != null && !this.text(item.printed_page_label, 100)) ||
      item.catalog_document_href !== `/api/references/${item.document_id}`
    )
      return false;
    const base = `/transcript-processing/documents/${item.document_id}`;
    return (
      (item.pdf_page_href == null ||
        item.pdf_page_href === `${base}/source#page=${item.physical_page}`) &&
      ((item.transcript_page_href == null && item.reader_href == null) ||
        (item.pdf_page_href != null &&
          item.transcript_page_href ===
            `${base}/transcript/pages/${item.physical_page}` &&
          item.reader_href ===
            `/control/transcript-processing/${item.document_id}/transcript?page=${item.physical_page}`))
    );
  }
}
