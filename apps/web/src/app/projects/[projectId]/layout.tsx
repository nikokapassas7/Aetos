import { Suspense, type ReactNode } from "react";
import { ProjectFrame } from "./project-page";

// One frame for every project tab, so the header and tabs stay put while
// the content below them changes.
export default function ProjectLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <ProjectFrame>{children}</ProjectFrame>
    </Suspense>
  );
}
