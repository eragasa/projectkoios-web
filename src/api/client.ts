import type { DeploymentProfile } from "../app/deploymentProfile.js";
import {
  ReferenceLibraryResponses,
  referenceId,
  type PageMatches,
  type PageSearch,
  type ReferenceDetail,
  type ReferenceSummary,
} from "./referenceLibrary.js";
import type { components, paths } from "./schema.generated";

type GeneratedHealthResponse =
  paths["/health"]["get"]["responses"][200]["content"]["application/json"];

export type HealthResponse = GeneratedHealthResponse & {
  status: string;
};

export type GitHubTaskDashboard = components["schemas"]["GitHubTaskDashboard"];
export type GitHubRepositoryTaskProjection =
  components["schemas"]["GitHubRepositoryTaskProjection"];
export type GitHubTaskSequence = components["schemas"]["GitHubTaskSequence"];
export type PublicCourseCatalog = components["schemas"]["PublicCourseCatalog"];
export type PublicCourseInstitution = components["schemas"]["PublicCourseInstitution"];
export type PublicCourseRecord = components["schemas"]["PublicCourseRecord"];
export type CourseReferenceQueue =
  paths["/courses/{course_id}/references"]["get"]["responses"][200]["content"]["application/json"];
export type CourseReferenceItem = CourseReferenceQueue["items"][number];
export type CourseReferenceIdentityDisposition =
  components["schemas"]["IdentityDisposition"];
export type CourseReferenceAssetDisposition = components["schemas"]["AssetDisposition"];
export type CourseReferenceIdentityPreviewRequest =
  paths["/courses/{course_id}/references/{item_id}/decision-preview"]["post"]["requestBody"]["content"]["application/json"];
export type CourseReferenceIdentityPreview =
  paths["/courses/{course_id}/references/{item_id}/decision-preview"]["post"]["responses"][200]["content"]["application/json"];
export type CourseReferenceIdentityDecisionRequest =
  paths["/courses/{course_id}/references/{item_id}/decision"]["put"]["requestBody"]["content"]["application/json"];
export type CourseReferenceAssetPreviewRequest =
  paths["/courses/{course_id}/references/{item_id}/asset-decision-preview"]["post"]["requestBody"]["content"]["application/json"];
export type CourseReferenceAssetPreview =
  paths["/courses/{course_id}/references/{item_id}/asset-decision-preview"]["post"]["responses"][200]["content"]["application/json"];
export type CourseReferenceAssetDecisionRequest =
  paths["/courses/{course_id}/references/{item_id}/asset-decision"]["put"]["requestBody"]["content"]["application/json"];
export type CourseReferenceDecisionReceipt =
  components["schemas"]["CourseReferenceDecisionReceiptResponse"];
export type CourseReferenceFailureCode =
  components["schemas"]["CourseReferenceFailureCode"];
export type PublicProjectCatalog = components["schemas"]["PublicProjectCatalog"];
export type PublicProjectRecord = components["schemas"]["PublicProjectRecord"];
export type PublicationCatalog = components["schemas"]["PublicationCatalog"];
export type PublicationRecord = components["schemas"]["PublicationRecord"];
export type ProjectMissingPdfList =
  paths["/project-reference-intake/ksdft2effmass/missing-pdfs"]["get"]["responses"][200]["content"]["application/json"];
export type ProjectMissingPdf = components["schemas"]["MissingPdfItemResponse"];
export type ProjectProvidedPdf =
  paths["/project-reference-intake/ksdft2effmass/missing-pdfs/{citekey}/document"]["post"]["responses"][200]["content"]["application/json"];
export type ProjectReceivedUnboundPdf =
  paths["/project-reference-intake/ksdft2effmass/missing-pdfs/{citekey}/document"]["post"]["responses"][409]["content"]["application/json"];
export type ProjectPdfProvisionResult = ProjectProvidedPdf | ProjectReceivedUnboundPdf;

function isProjectReceivedUnboundPdf(
  value: unknown,
): value is ProjectReceivedUnboundPdf {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    item.project_id === "ksdft2effmass" &&
    typeof item.citekey === "string" &&
    /^[A-Za-z0-9][A-Za-z0-9._:+-]{0,199}$/u.test(item.citekey) &&
    Number.isInteger(item.byte_size) &&
    Number(item.byte_size) >= 1 &&
    Number(item.byte_size) <= 100_000_000 &&
    ["received", "source-observation-added", "already-present"].includes(
      String(item.receipt_disposition),
    ) &&
    item.binding_status === "received-unbound" &&
    item.document_status === "received-unreviewed" &&
    item.detail === "PDF was received but could not be bound"
  );
}

export type CitationDocumentCatalog =
  paths["/citation-documents"]["get"]["responses"][200]["content"]["application/json"];
export type CitationDocumentItem =
  components["schemas"]["CitationDocumentItemResponse"];
export type CitationDocumentReceipt =
  components["schemas"]["CitationDocumentReceiptResponse"];
export type CitationDocumentProcessRequest =
  paths["/citation-documents/{item_id}/process-private"]["post"]["requestBody"]["content"]["application/json"];
export type CitationDocumentProcessResponse =
  paths["/citation-documents/{item_id}/process-private"]["post"]["responses"][200]["content"]["application/json"];
export type CitationDocumentSourceGap =
  components["schemas"]["CitationSourceGapResponse"];

export type TranscriptCatalog =
  paths["/transcripts"]["get"]["responses"][200]["content"]["application/json"];
export type TranscriptDocument =
  paths["/transcripts/{document_id}"]["get"]["responses"][200]["content"]["application/json"];
export type TranscriptDocumentSummary =
  components["schemas"]["TranscriptDocumentSummaryResponse"];
export type TranscriptPage = components["schemas"]["TranscriptPageResponse"];
export type TranscriptStatus = components["schemas"]["TranscriptStatus"];

export type SearchRequest = components["schemas"]["SearchRequest"];
export type SearchResult = components["schemas"]["SearchResult"];
export type CitationDecisionDisposition =
  components["schemas"]["CitationDecisionDisposition"];
export type CitationDecisionRequest = components["schemas"]["CitationDecisionRequest"];
export type CitationDecisionResponse =
  components["schemas"]["CitationDecisionResponse"];
export type CitationReviewDetail =
  components["schemas"]["CitationReviewDetailResponse"];
export type CitationReviewQueue = components["schemas"]["CitationReviewQueueResponse"];
export type LiteratureReviewProgress =
  components["schemas"]["LiteratureReviewProgressResponse"];
export type EquationReviewQueueResponse =
  paths["/equation-reviews"]["get"]["responses"][200]["content"]["application/json"];
export type EquationReviewCandidate = EquationReviewQueueResponse["items"][number];
export type EquationReviewDecisionRequest =
  paths["/equation-reviews/{candidate_id}/decision"]["put"]["requestBody"]["content"]["application/json"];
export type EquationReviewDecisionResponse =
  paths["/equation-reviews/{candidate_id}/decision"]["put"]["responses"][200]["content"]["application/json"];
export type EquationReviewDisposition =
  components["schemas"]["EquationReviewDisposition"];
export type EquationDisplayMode = components["schemas"]["EquationDisplayMode"];
export type EquationReviewStatus = components["schemas"]["EquationReviewStatus"];
export type EquationReviewFailureCode =
  components["schemas"]["EquationReviewFailureCode"];
export type EquationReviewFailureResponse =
  components["schemas"]["EquationReviewFailureResponse"];
export type OrganizerControlRequest = components["schemas"]["OrganizerControlRequest"];
export type OrganizerEventList = components["schemas"]["OrganizerEventListResponse"];
export type OrganizerStatus = components["schemas"]["OrganizerStatusResponse"];
export type ProvidedReference = components["schemas"]["ProvidedReferenceResponse"];
export type ProvidedReferenceList =
  components["schemas"]["ProvidedReferenceListResponse"];

export interface ProvideReferenceRequest {
  claimId: string;
  citationLabel: string;
  doiOrUrl: string;
  note: string;
  file: File;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export class ProjectKoiosApiClient {
  readonly baseUrl: string;

  constructor(baseUrl = "") {
    this.baseUrl = baseUrl.replace(/\/$/, "");
  }

  async health(signal?: AbortSignal): Promise<HealthResponse> {
    return this.request<HealthResponse>("/health", { signal });
  }

  private readonly library = new ReferenceLibraryResponses();

  async referenceCatalog(
    profile: DeploymentProfile,
    signal: AbortSignal,
  ): Promise<readonly ReferenceSummary[]> {
    const value = await this.libraryRead("/api/references", signal);
    return this.library.catalog(value, profile);
  }

  async referenceDetail(
    profile: DeploymentProfile,
    documentId: string,
    signal: AbortSignal,
  ): Promise<ReferenceDetail> {
    if (!referenceId.test(documentId)) throw new ApiError(404, "Unknown reference");
    const value = await this.libraryRead(`/api/references/${documentId}`, signal);
    return this.library.detail(value, profile, documentId);
  }

  async referenceSearch(
    request: PageSearch,
    signal: AbortSignal,
  ): Promise<PageMatches> {
    const { query, limit, offset } = request;
    if (
      !query.trim() ||
      Array.from(query).length > 256 ||
      query.trim().split(/\s+/u).length > 16 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 50 ||
      !Number.isInteger(offset) ||
      offset < 0 ||
      offset > 1_000
    ) {
      throw new ApiError(422, "Invalid reference search");
    }
    const params = new URLSearchParams({
      query,
      limit: String(limit),
      offset: String(offset),
    });
    const value = await this.libraryRead(`/reference-search?${params}`, signal);
    return this.library.matches(value, request);
  }

  private async libraryRead(path: string, signal: AbortSignal): Promise<unknown> {
    return this.request<unknown>(path, {
      signal,
      cache: "no-store",
      redirect: "error",
    });
  }

  async courses(signal?: AbortSignal): Promise<PublicCourseCatalog> {
    return this.request<PublicCourseCatalog>("/api/courses", { signal });
  }

  async courseReferences(
    courseId: string,
    signal?: AbortSignal,
  ): Promise<CourseReferenceQueue> {
    return this.request<CourseReferenceQueue>(
      `/courses/${encodeURIComponent(courseId)}/references`,
      { signal },
    );
  }

  async previewCourseReferenceIdentity(
    courseId: string,
    itemId: string,
    request: CourseReferenceIdentityPreviewRequest,
    signal?: AbortSignal,
  ): Promise<CourseReferenceIdentityPreview> {
    return this.request<CourseReferenceIdentityPreview>(
      `/courses/${encodeURIComponent(courseId)}/references/${encodeURIComponent(itemId)}/decision-preview`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal,
      },
    );
  }

  async decideCourseReferenceIdentity(
    courseId: string,
    itemId: string,
    request: CourseReferenceIdentityDecisionRequest,
    signal?: AbortSignal,
  ): Promise<CourseReferenceDecisionReceipt> {
    return this.request<CourseReferenceDecisionReceipt>(
      `/courses/${encodeURIComponent(courseId)}/references/${encodeURIComponent(itemId)}/decision`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal,
      },
    );
  }

  async previewCourseReferenceAsset(
    courseId: string,
    itemId: string,
    request: CourseReferenceAssetPreviewRequest,
    signal?: AbortSignal,
  ): Promise<CourseReferenceAssetPreview> {
    return this.request<CourseReferenceAssetPreview>(
      `/courses/${encodeURIComponent(courseId)}/references/${encodeURIComponent(itemId)}/asset-decision-preview`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal,
      },
    );
  }

  async decideCourseReferenceAsset(
    courseId: string,
    itemId: string,
    request: CourseReferenceAssetDecisionRequest,
    signal?: AbortSignal,
  ): Promise<CourseReferenceDecisionReceipt> {
    return this.request<CourseReferenceDecisionReceipt>(
      `/courses/${encodeURIComponent(courseId)}/references/${encodeURIComponent(itemId)}/asset-decision`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal,
      },
    );
  }

  async projects(signal?: AbortSignal): Promise<PublicProjectCatalog> {
    return this.request<PublicProjectCatalog>("/api/projects", { signal });
  }

  async publications(signal?: AbortSignal): Promise<PublicationCatalog> {
    return this.request<PublicationCatalog>("/api/publications", { signal });
  }

  async projectMissingPdfs(signal?: AbortSignal): Promise<ProjectMissingPdfList> {
    return this.request<ProjectMissingPdfList>(
      "/project-reference-intake/ksdft2effmass/missing-pdfs",
      { signal },
    );
  }

  async provideProjectMissingPdf(
    citekey: string,
    file: File,
    signal?: AbortSignal,
  ): Promise<ProjectPdfProvisionResult> {
    const path =
      `/project-reference-intake/ksdft2effmass/missing-pdfs/` +
      `${encodeURIComponent(citekey)}/document`;
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/pdf" },
      body: file,
      signal,
    });
    if (response.status === 409) {
      const result: unknown = await response.json();
      if (!isProjectReceivedUnboundPdf(result)) {
        throw new ApiError(502, "Reference intake returned an invalid conflict result");
      }
      return result;
    }
    return this.response<ProjectProvidedPdf>(response);
  }

  async githubTasks(signal?: AbortSignal): Promise<GitHubTaskDashboard> {
    return this.request<GitHubTaskDashboard>("/github/tasks", { signal });
  }

  async citationDocuments(signal?: AbortSignal): Promise<CitationDocumentCatalog> {
    return this.request<CitationDocumentCatalog>("/citation-documents", { signal });
  }

  async provideCitationDocumentSource(
    itemId: string,
    file: File,
    signal?: AbortSignal,
  ): Promise<CitationDocumentReceipt> {
    return this.request<CitationDocumentReceipt>(
      `/citation-documents/${encodeURIComponent(itemId)}/source`,
      {
        method: "POST",
        headers: { "Content-Type": "application/pdf" },
        body: file,
        signal,
      },
    );
  }

  async processCitationDocumentPrivately(
    itemId: string,
    request: CitationDocumentProcessRequest,
    signal?: AbortSignal,
  ): Promise<CitationDocumentProcessResponse> {
    return this.request<CitationDocumentProcessResponse>(
      `/citation-documents/${encodeURIComponent(itemId)}/process-private`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal,
      },
    );
  }

  async transcripts(signal?: AbortSignal): Promise<TranscriptCatalog> {
    return this.request<TranscriptCatalog>("/transcripts", { signal });
  }

  async transcript(
    documentId: string,
    signal?: AbortSignal,
  ): Promise<TranscriptDocument> {
    return this.request<TranscriptDocument>(
      `/transcripts/${encodeURIComponent(documentId)}`,
      { signal },
    );
  }

  async organizerStatus(signal?: AbortSignal): Promise<OrganizerStatus> {
    return this.request<OrganizerStatus>("/organizer/status", { signal });
  }

  async setOrganizerMode(
    request: OrganizerControlRequest,
    signal?: AbortSignal,
  ): Promise<OrganizerStatus> {
    return this.request<OrganizerStatus>("/organizer/control", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal,
    });
  }

  async organizerEvents(after = 0, signal?: AbortSignal): Promise<OrganizerEventList> {
    const query = new URLSearchParams({ after: String(after) });
    return this.request<OrganizerEventList>(`/organizer/events?${query.toString()}`, {
      signal,
    });
  }

  async search(request: SearchRequest, signal?: AbortSignal): Promise<SearchResult[]> {
    return this.request<SearchResult[]>("/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
      signal,
    });
  }

  async citationReviews(signal?: AbortSignal): Promise<CitationReviewQueue> {
    return this.request<CitationReviewQueue>("/citation-reviews", { signal });
  }

  async equationReviews(
    documentId: string,
    signal?: AbortSignal,
  ): Promise<EquationReviewQueueResponse> {
    const query = new URLSearchParams({ document_id: documentId });
    return this.request<EquationReviewQueueResponse>(
      `/equation-reviews?${query.toString()}`,
      { signal },
    );
  }

  async saveEquationReviewDecision(
    candidateId: string,
    request: EquationReviewDecisionRequest,
    signal?: AbortSignal,
  ): Promise<EquationReviewDecisionResponse> {
    return this.request<EquationReviewDecisionResponse>(
      `/equation-reviews/${encodeURIComponent(candidateId)}/decision`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal,
      },
    );
  }

  equationRegionImageUrl(candidateId: string): string {
    const path = `/equation-reviews/${encodeURIComponent(candidateId)}/region`;
    return `${this.baseUrl}${path}`;
  }

  async literatureReviewProgress(
    signal?: AbortSignal,
  ): Promise<LiteratureReviewProgress> {
    return this.request<LiteratureReviewProgress>("/literature-review/progress", {
      signal,
    });
  }

  async providedLiteratureReferences(
    signal?: AbortSignal,
  ): Promise<ProvidedReferenceList> {
    return this.request<ProvidedReferenceList>("/literature-review/references", {
      signal,
    });
  }

  async provideLiteratureReference(
    request: ProvideReferenceRequest,
    signal?: AbortSignal,
  ): Promise<ProvidedReference> {
    const body = new FormData();
    body.set("claim_id", request.claimId);
    body.set("citation_label", request.citationLabel);
    body.set("note", request.note);
    body.set("reference_pdf", request.file);
    if (request.doiOrUrl.trim()) {
      body.set("doi_or_url", request.doiOrUrl.trim());
    }
    return this.request<ProvidedReference>("/literature-review/references", {
      method: "POST",
      body,
      signal,
    });
  }

  async citationReview(
    claimId: string,
    signal?: AbortSignal,
  ): Promise<CitationReviewDetail> {
    return this.request<CitationReviewDetail>(
      `/citation-reviews/${encodeURIComponent(claimId)}`,
      { signal },
    );
  }

  async saveCitationDecision(
    claimId: string,
    request: CitationDecisionRequest,
    signal?: AbortSignal,
  ): Promise<CitationDecisionResponse> {
    return this.request<CitationDecisionResponse>(
      `/citation-reviews/${encodeURIComponent(claimId)}/decision`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal,
      },
    );
  }

  citationSourceUrl(file: string, physicalPage: number): string {
    const path = `/citation-reviews/sources/${encodeURIComponent(file)}`;
    return `${this.baseUrl}${path}#page=${physicalPage}`;
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, init);
    return this.response<T>(response);
  }

  private async response<T>(response: Response): Promise<T> {
    if (!response.ok) {
      let message = `Project Koios API returned ${response.status}`;
      let code: string | undefined;
      try {
        const body = (await response.json()) as {
          code?: unknown;
          detail?:
            | string
            | {
                code?: unknown;
                detail?: unknown;
              };
        };
        if (typeof body.detail === "string") {
          message = body.detail;
        } else if (body.detail && typeof body.detail === "object") {
          if (typeof body.detail.detail === "string") {
            message = body.detail.detail;
          }
          if (typeof body.detail.code === "string") {
            code = body.detail.code;
          }
        }
        if (typeof body.code === "string") {
          code = body.code;
        }
      } catch {
        // The status code remains sufficient when the body is not JSON.
      }
      throw new ApiError(response.status, message, code);
    }
    return (await response.json()) as T;
  }
}

const configuredBaseUrl = import.meta.env.VITE_KOIOS_API_BASE_URL as string | undefined;

export const apiClient = new ProjectKoiosApiClient(configuredBaseUrl ?? "");
