---
name: "MERGE-Inclusive Web"
description: "Shared brand assets and browser defaults for the MERGE portals."
colors:
  mark-lavender: "#8F8BEC"
  mark-magenta: "#B93E8D"
  mark-coral: "#F98080"
  wordmark-ink: "#111827"
  ui-violet: "#6d28d9"
typography:
  base:
    fontFamily: "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
---

# MERGE-Inclusive Web Design System

## Overview

MERGE serves the member and admin portals from one Vite and React frontend. The two route trees start in [`src/app.tsx`](src/app.tsx). They share the MERGE mark, browser favicon, base stylesheet, and a violet accent family. Each portal owns its interface patterns and component styling.

| Interface | Design reference | Implementation |
| --- | --- | --- |
| User portal | [User portal design system](src/features/DESIGN.md) | Non-admin modules in `src/features/`, with member shells and navigation under `src/shared/` |
| Admin portal | [Admin portal design system](src/features/admin/DESIGN.md) | `/admin/*` routes in `src/features/admin/`, with themed primitives in `src/shared/admin/` |

## Colors

- The MERGE mark uses overlapping lavender, coral, and magenta shapes. The full lockup adds the ink wordmark. The logo fills are authoritative for the assets themselves.
- UI violet `#6d28d9` appears in member actions and progress, and as the light admin workspace accent. The dark admin workspace uses `#d8b4fe` for the equivalent accent role. Each portal defines its own surfaces, text colors, and state treatments.

## Typography

[`src/index.css`](src/index.css) loads Inter through Google Fonts at 400, 500, 600, 700, and 800, with system sans-serif fallbacks. The stylesheet establishes font inheritance for controls and pseudo-elements. The member profile shell and the admin shells override the base with a system sans-serif stack. Admin metadata and many operational components use JetBrains Mono locally.

## Layout

[`src/main.tsx`](src/main.tsx) imports the shared reset. It removes page margins and root width constraints, applies border-box sizing, and lets each route shell supply its background. The document sets a device-width viewport. The base CSS hides the browser scrollbar while preserving scrolling. The global `--top-nav-clearance` variable serves the member navigation and is documented with the user portal.

## Components

| Brand asset | Placement in code |
| --- | --- |
| [Full mark and wordmark](src/assets/logos/merge-logo-full.svg) | Member top navigation and maintenance screen |
| [Mark alone](src/assets/logos/merge-logo-icon.svg) | Admin workspace sidebar and admin authentication, paired with the text `MERGE ADMIN` |
| [Favicon](public/favicon.svg) | Shared [HTML entry point](index.html), which sets the browser title to `MERGE` |

## Do's and Don'ts

### Do

- **Do** use the existing logo asset for the corresponding shell and follow the portal reference for controls, layout, and states.

### Don't

- **Don't** use the SVG fills as substitutes for action or status colors. Those roles are defined by the portal styles.
