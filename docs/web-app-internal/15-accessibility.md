---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0, root@0.0.0, HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree contained uncommitted changes. -->
## 15. Accessibility

The inspected dashboard uses semantic `main`, `aside`, `nav`, `header`, `section`, `article`, heading, button, and label elements. The navigation has an accessible name, the project search has a visible-to-assistive-technology label, and decorative Lucide icons/status dots are hidden from assistive technology. The logo images have alt text. This is source inspection only; no WCAG conformance or assistive-technology testing claim is established.

**Evidence:** Observed markup and labels: [`home-dashboard.tsx`](../../apps/web/src/app/home-dashboard.tsx), [`layout.tsx`](../../apps/web/src/app/layout.tsx).

### 15.1 Accessibility Features

The source includes landmark structure and programmatic labeling for the search and main navigation. Status text accompanies colored status indicators. No dedicated accessibility test, automated audit, conformance target, or focus-management implementation was found in the scoped files. Keyboard behavior beyond native controls is not documented as tested.

### 15.2 ARIA Attributes

Observed attributes include `aria-label="Main navigation"`, `aria-current="page"` on Home, `aria-label="Project summary"`, `aria-label="Project stages distribution"`, `aria-hidden="true"` on decorative icons/dots, and a visually-hidden search label implemented with `sr-only`. These are examples present in the dashboard; no general guarantee is established for future screens.

**Evidence:** Dashboard attributes: [`home-dashboard.tsx`](../../apps/web/src/app/home-dashboard.tsx).
