---
name: "MERGE Admin Portal"
description: "The themed operations workspace and its dark authentication flow."
colors:
  canvas-dark: "#09090b"
  canvas-light: "#ffffff"
  surface-dark: "#000000"
  surface-light: "#fafafa"
  sidebar-dark: "#111112"
  header-dark: "#0c0c0d"
  border-dark: "#27272a"
  border-light: "#e4e4e7"
  text-dark: "#fafafa"
  text-light: "#09090b"
  secondary-dark: "#a1a1aa"
  secondary-light: "#52525b"
  subtle: "#71717a"
  hover-dark: "#18181b"
  hover-light: "#f4f4f5"
  accent-dark: "#d8b4fe"
  accent-light: "#6d28d9"
  accent-tint-dark: "rgba(216, 180, 254, 0.1)"
  accent-tint-light: "rgba(109, 40, 217, 0.1)"
  danger-dark: "#f87171"
  danger-light: "#dc2626"
  ring-dark: "#d4d4d8"
  ring-light: "#18181b"
  auth-canvas: "#0a0a0b"
  auth-card: "#141417"
typography:
  workspace-title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 700
    letterSpacing: "-0.01em"
  list-title:
    fontFamily: "'JetBrains Mono', monospace"
    fontSize: "20px"
    fontWeight: 600
    letterSpacing: "-0.02em"
  table-body:
    fontFamily: "'JetBrains Mono', monospace"
    fontSize: "13px"
  list-control:
    fontFamily: "'JetBrains Mono', monospace"
    fontSize: "12px"
rounded:
  control: "4px"
  table: "6px"
  modal: "8px"
  auth-card: "12px"
  status-pill: "999px"
spacing:
  compact: "8px"
  field: "12px"
  block: "16px"
  list: "24px"
  workspace: "2rem"
components:
  sidebar-item-active-dark:
    backgroundColor: "{colors.accent-tint-dark}"
    textColor: "{colors.accent-dark}"
    padding: "0.85rem 1rem"
  sidebar-item-active-light:
    backgroundColor: "{colors.accent-tint-light}"
    textColor: "{colors.accent-light}"
    padding: "0.85rem 1rem"
  list-input-dark:
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.secondary-dark}"
    typography: "{typography.list-control}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  list-input-light:
    backgroundColor: "{colors.surface-light}"
    textColor: "{colors.secondary-light}"
    typography: "{typography.list-control}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
  table-dark:
    backgroundColor: "{colors.surface-dark}"
    typography: "{typography.table-body}"
    rounded: "{rounded.table}"
  table-light:
    backgroundColor: "{colors.surface-light}"
    typography: "{typography.table-body}"
    rounded: "{rounded.table}"
  auth-card:
    backgroundColor: "{colors.auth-card}"
    rounded: "{rounded.auth-card}"
    padding: "2.5rem"
---

# MERGE Admin Portal Design System

## Overview

The admin portal is a dense operations workspace. Its protected routes share a persistent sidebar, header, scrollable content pane, and a compact visual language built from tonal surfaces, thin borders, and monospaced data. Admin sign-in and recovery use a centered dark card on a faint technical grid. Both shells pair the MERGE icon with `MERGE ADMIN`.

This reference covers `/admin/*`, the feature modules under this directory, and the primitives in [`src/shared/admin/`](../../shared/admin/). The [shared frontend reference](../../../DESIGN.md) records the common brand and browser defaults. Start with [`AdminLayout`](dashboard/components/admin.layout.tsx) for authenticated routes and [`AdminAuthLayout`](auth/components/admin-auth.layout.tsx) for the sign-in visual shell.

## Colors

[`admin-global.css`](../../shared/admin/styles/admin-global.css) scopes the workspace palette to `.admin-portal-root`. Dark is the CSS base. `AdminLayout` restores `merge-admin-theme` from local storage or follows the browser's light preference on first entry. The header toggle updates the root's `data-theme` and saves the mode to local storage. Auth uses fixed dark colors from its own CSS Modules.

| Workspace role | CSS variable | Dark | Light |
| --- | --- | --- | --- |
| Canvas and table surface | `--admin-bg`, `--admin-surface` | `#09090b`, `#000000` | `#ffffff`, `#fafafa` |
| Sidebar and header | `--admin-sidebar`, `--admin-header` | `#111112`, `#0c0c0d` | `#ffffff`, `#ffffff` |
| Border, hover border, focus border | `--admin-border`, `--admin-border-hover`, `--admin-border-focus` | `#27272a`, `#3f3f46`, `#52525b` | `#e4e4e7`, `#d4d4d8`, `#a1a1aa` |
| Primary, secondary, and subtle text | `--admin-text-primary`, `--admin-text-secondary`, `--admin-text-subtle` | `#fafafa`, `#a1a1aa`, `#71717a` | `#09090b`, `#52525b`, `#71717a` |
| Row hover and keyboard ring | `--admin-hover`, `--admin-ring` | `#18181b`, `#d4d4d8` | `#f4f4f5`, `#18181b` |
| Accent text and tint | `--admin-accent-text`, `--admin-accent-bg` | `#d8b4fe`, `rgba(216, 180, 254, 0.1)` | `#6d28d9`, `rgba(109, 40, 217, 0.1)` |
| Danger text, tint, and border | `--admin-danger-text`, `--admin-danger-bg`, `--admin-danger-border` | `#f87171`, `rgba(220, 38, 38, 0.1)`, `rgba(248, 113, 113, 0.2)` | `#dc2626`, `rgba(220, 38, 38, 0.15)`, `rgba(220, 38, 38, 0.3)` |

Shared account badge pairs use green for active, orange for suspended, danger red for banned, and neutral gray for deleted. The theme changes both text and tint. Individual queues add local colors for their workflow states. The auth canvas `#0a0a0b` and card `#141417` use lavender for focus, red-toned error banners, and a green corner indicator from the auth stylesheet.

## Typography

- **Shell and dashboard.** The workspace and auth shells use `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`. Dashboard titles use `1.6rem` at 700, sidebar links use `0.9rem` at 500, and the sign-in heading uses `1.5rem` at 700. [`AdminLayout CSS`](dashboard/components/admin.layout.module.css), [`Dashboard CSS`](dashboard/pages/admin-dashboard.module.css), [`Sign-in CSS`](auth/pages/admin-login.module.css)
- **Operational headings and data.** JetBrains Mono appears across list pages, tables, pagination, dialogs, and dashboard metadata. The shared list title is uppercase `20px` at 600 with `-0.02em` tracking. Its subtitle is uppercase `11px`. Table text is `13px` and column headers use uppercase labels with `0.05em` tracking. [`List page styles`](../../shared/admin/styles/admin-list-page.module.css), [`AdminTable CSS`](../../shared/admin/components/admin-table.module.css)
- **Small controls and metadata.** Shared filters use `12px` mono, list actions use `11px` uppercase mono, and modal titles use `15px` at 600. Auth uses mono for small labels and corner annotations. [`AdminModal CSS`](../../shared/admin/components/admin-modal.module.css), [`AdminAuthLayout CSS`](auth/components/admin-auth.layout.module.css)

## Layout

| Surface | Structure and responsive behavior |
| --- | --- |
| Workspace shell | Full-height `100vh` flex frame with a `260px` sidebar, `72px` header, and independently scrolling content padded `2rem`. The sidebar owns its own scroll area and permission-filtered destinations. The shell keeps these dimensions in its stylesheet without a mobile collapse rule. |
| Lists and queues | Wrapped heading and filter rows above bordered tables. The shared list shell defaults to `24px` padding. Audit Logs uses `12px` at `768px` and below. `AdminTable` scrolls horizontally inside its wrapper when needed. |
| Dashboard | The content cap is `1180px`. KPI and chart widgets respond to available widget space. Revenue cards move from four to two columns at `1100px` and one at `560px`. |
| Record details | Report detail and support ticket detail stack their columns at `1080px` and `960px`, respectively. Review and moderation flows combine attachment or evidence panels, metadata, and dedicated action areas. |
| Authentication | Sign-in and recovery center a `420px` maximum card with `2.5rem` padding over a masked `40px` grid and corner annotations. At `640px`, the grid and corner elements are hidden, and the card uses `2rem` padding. Invite acceptance uses a standalone dark shell with its own `420px` card. |

Sources include [`AdminLayout CSS`](dashboard/components/admin.layout.module.css), [`Dashboard revenue CSS`](dashboard/components/admin-revenue-metrics.module.css), [`Audit Log CSS`](audit-logs/pages/admin-audit-logs.module.css), [`Report detail CSS`](reports/pages/admin-report-detail.module.css), and [`Support detail CSS`](support/pages/admin-support-ticket-detail.module.css).

## Elevation & Depth

- **Workspace.** Chrome and standard list surfaces separate chiefly through solid fills and `1px` rules. Hovered table rows switch to the themed hover color while active navigation uses an accent tint.
- **Shared dialog.** The centered panel lifts off a `rgba(0, 0, 0, 0.65)` overlay with `4px` backdrop blur and `0 25px 50px -12px rgba(0, 0, 0, 0.65)` panel shadow. The overlay fades over `0.2s`. The panel shares the `0.6s` spring entrance parameters used by `AdminPageTransition`.
- **Authentication.** The centered card uses `0 25px 50px -12px rgba(0, 0, 0, 0.5)` plus a subtle white inset line. It enters with a `0.5s` slide and fade. Some dashboard and shared list styles include `prefers-reduced-motion` rules, with motion defined locally in each surface or component.

## Shapes

List fields, small action buttons, and pagination use `4px` corners. The shared table wrapper uses `6px`. The sidebar links and shared dialogs use `8px`. Auth cards use `12px` on wide screens and `16px` at `640px` and below. Avatars and the theme toggle use circular geometry, and the header's support duty badge uses a `999px` radius.

## Components

| Pattern | Anatomy and behavior | Source |
| --- | --- | --- |
| Workspace navigation | MERGE icon and wordmark, icon-and-label destinations, a secondary logout control, and a header with workspace label, theme toggle, and account entry. Active links use tinted violet. Logout gains the danger treatment on hover. | [`AdminLayout`](dashboard/components/admin.layout.tsx) |
| Filters and action buttons | Compact bordered mono controls. Shared filters move to primary text and a stronger border on focus. Shared list controls and actions receive a `2px` focus-visible ring with `2px` offset. Disabled shared list actions dim to `0.5` opacity. | [`List page styles`](../../shared/admin/styles/admin-list-page.module.css) |
| Tables and pagination | Semantic table, uppercase column headings, `12px 16px` cell padding, loading and empty rows, and hoverable data rows. Refetching dims rendered rows. Pagination places status and Previous/Next controls on opposite sides with disabled boundary states. | [`AdminTable`](../../shared/admin/components/admin-table.component.tsx), [`AdminPagination`](../../shared/admin/components/admin-pagination.component.tsx) |
| Status badges | Compact text plus a tinted status fill. Users and administrators use account states. Reports, KYC, photo verification, and support add their own queue states and priorities. | [`Theme variables`](../../shared/admin/styles/admin-global.css), [`Reports queue`](reports/pages/admin-reports-queue.page.tsx) |
| Dialogs | Shared overlay and themed panel with optional title, subtitle, header content, and close button. Width presets are `420px`, `520px`, `800px`, and `880px`. Escape and backdrop click call the close handler. The dialog locks body scrolling while open. Features supply its fields, evidence, and action footer. | [`AdminModal`](../../shared/admin/components/admin-modal.component.tsx), [`AdminModal CSS`](../../shared/admin/components/admin-modal.module.css) |
| Authentication | The login card uses explicit field labels, a password visibility control, lavender focus treatment, and a light submit button that turns lavender on hover. Invite acceptance uses a solid violet submit button and a separate password-strength meter. | [`Login CSS`](auth/pages/admin-login.module.css), [`Recovery CSS`](auth/pages/admin-forgot-password.module.css), [`Invite CSS`](management/pages/accept-invite.module.css) |
| Dashboard and review details | Dashboard widgets use range controls, KPI figures, charts, and loading or empty states. Review screens pair status and evidence with named actions and confirmations. Settings and account use grouped forms for operational and personal settings, respectively. | [`Dashboard`](dashboard/pages/admin-dashboard.page.tsx), [`KYC review`](kyc-escalation/components/kyc-review-modal.component.tsx), [`Settings`](settings/pages/system-settings.page.tsx), [`Account`](account/pages/admin-account.page.tsx) |

## Do's and Don'ts

### Do

- **Do** follow the `--admin-*` roles for workspace colors so controls keep their meaning in both themes.
- **Do** use the existing list, table, pagination, and dialog patterns where they fit the workflow, including their state labels and focus cues.

### Don't

- **Don't** apply the workspace theme toggle to the public admin auth shell. Its entry screens use their own dark palette and responsive layout.
- **Don't** treat queue badges as interchangeable. The label and its associated color come from the feature's status mapping.
