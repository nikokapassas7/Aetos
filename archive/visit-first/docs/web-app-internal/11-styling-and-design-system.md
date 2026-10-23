---
source_version: "apps/web@0.1.0; root@0.0.0"
last_verified_against_commit: "3d99ad6e76013ef73cf08190e82f4b551e4802f1"
source_worktree_state: "dirty"
---

<!-- Source snapshot: apps/web@0.1.0; root@0.0.0; HEAD 3d99ad6e76013ef73cf08190e82f4b551e4802f1; working tree dirty. -->

## 11. Styling and Design System

The app styles with Tailwind CSS v4 imports, CSS custom properties, and utility classes. Color and radius tokens are defined in `globals.css`; the dashboard also contains direct brand colors for statuses.

### 11.1 Styling Approach

Global CSS imports Tailwind, `tw-animate-css`, and shadcn’s Tailwind stylesheet. `components.json` configures Base Nova, CSS variables, and Lucide icons.

### 11.2 Design Tokens

Light and dark token sets are declared. The root currently sets `color-scheme: light`; no theme toggle or persisted theme preference was found.

### 11.3 Responsive Breakpoints

Tokens cover background, foreground, cards, primary/secondary colors, borders, rings, charts, and sidebar. Tailwind maps them through `@theme inline`.

### 11.4 Using Design Tokens in Components

`HomeDashboard` uses responsive utilities at multiple breakpoints. Some status colors are hard-coded directly in that component.

### 11.5 Styling Do's and Don'ts

Use named CSS variables for shared surfaces. Current preview-specific color classes are not an external theming contract.

### Evidence

- [../../apps/web/src/app/globals.css#L1](../../apps/web/src/app/globals.css#L1)
- [../../apps/web/src/app/globals.css#L7](../../apps/web/src/app/globals.css#L7)
- [../../apps/web/components.json#L1](../../apps/web/components.json#L1)
- [../../apps/web/src/app/home-dashboard.tsx#L67](../../apps/web/src/app/home-dashboard.tsx#L67)
