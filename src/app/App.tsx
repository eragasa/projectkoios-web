import { Route, Routes } from "react-router-dom";

import { CitationDocumentsPage } from "../features/citation-documents/CitationDocumentsPage";
import { CitationReviewPage } from "../features/citation-review/CitationReviewPage";
import { DashboardPage } from "../features/dashboard/DashboardPage";
import { EquationReviewPage } from "../features/equation-review/EquationReviewPage";
import { GitHubTasksPage } from "../features/github-tasks/GitHubTasksPage";
import {
  Ksdft2EffmassProjectPage,
  MissingPdfsPage,
} from "../features/ksdft2effmass/Ksdft2EffmassProjectPage";
import { LiteratureReviewPage } from "../features/literature-review/LiteratureReviewPage";
import { NoteReviewPage } from "../features/note-review/NoteReviewPage";
import { OrganizerPage } from "../features/organizer/OrganizerPage";
import { NotFoundPage } from "../features/publishing/NotFoundPage";
import { PublicHomePage } from "../features/publishing/PublicHomePage";
import { CoursesPage } from "../features/publishing/CoursesPage";
import { ProjectsPage } from "../features/publishing/ProjectsPage";
import { PublicationsPage } from "../features/publishing/PublicationsPage";
import { ReferenceLibraryPage } from "../features/reference-library/ReferenceLibraryPage.js";
import { SearchPage } from "../features/search/SearchPage";
import { ReferenceAuthorityPage } from "../features/courses/ReferenceAuthorityPage";
import {
  TranscriptCatalogPage,
  TranscriptDocumentPage,
} from "../features/transcripts/TranscriptsPage";
import { AppShell } from "./AppShell";
import { deploymentProfile, type DeploymentProfile } from "./deploymentProfile";

export function App({ profile = deploymentProfile }: { profile?: DeploymentProfile }) {
  const isControl = profile === "control";

  return (
    <Routes>
      <Route element={<AppShell profile={profile} />}>
        <Route index element={<PublicHomePage />} />
        <Route
          path="courses"
          element={<CoursesPage showReferenceControl={isControl} />}
        />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="publications" element={<PublicationsPage />} />
        <Route
          path="library/:documentId?"
          element={<ReferenceLibraryPage key={profile} profile={profile} />}
        />
        {isControl ? (
          <>
            <Route path="control" element={<DashboardPage />} />
            <Route path="control/github" element={<GitHubTasksPage />} />
            <Route
              path="control/courses/references"
              element={<ReferenceAuthorityPage />}
            />
            <Route
              path="control/projects/ksdft2effmass"
              element={<Ksdft2EffmassProjectPage />}
            />
            <Route
              path="control/projects/ksdft2effmass/missing-pdfs"
              element={<MissingPdfsPage />}
            />
            <Route path="control/search" element={<SearchPage />} />
            <Route path="control/organizer" element={<OrganizerPage />} />
            <Route path="control/note-review" element={<NoteReviewPage />} />
            <Route path="control/transcripts" element={<TranscriptCatalogPage />} />
            <Route
              path="control/transcripts/:documentId"
              element={<TranscriptDocumentPage />}
            />
            <Route path="control/equation-review" element={<EquationReviewPage />} />
            <Route
              path="control/citation-documents"
              element={<CitationDocumentsPage />}
            />
            <Route path="control/citation-review" element={<CitationReviewPage />} />
            <Route
              path="control/literature-review"
              element={<LiteratureReviewPage />}
            />
          </>
        ) : null}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
