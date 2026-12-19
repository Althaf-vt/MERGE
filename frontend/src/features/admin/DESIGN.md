---
name: "MERGE Admin Portal"
description: "An evidence-led operational workspace with precise typography, quiet violet accents, and light and dark themes."
colors:
  canvas-light: "#f7f7fa"
  surface-light: "#ffffff"
  surface-secondary-light: "#f3f3f7"
  elevated-light: "#ffffff"
  border-light: "#dedee7"
  border-control-light: "#7c8594"
  text-primary-light: "#17171c"
  text-secondary-light: "#52525b"
  text-muted-light: "#61616b"
  hover-light: "#eeeef4"
  canvas-dark: "#0c0c10"
  surface-dark: "#15151b"
  surface-secondary-dark: "#1d1d25"
  elevated-dark: "#23232d"
  border-dark: "#3f3f4a"
  border-control-dark: "#9292a3"
  text-primary-dark: "#f4f4f5"
  text-secondary-dark: "#c0c0ca"
  text-muted-dark: "#a0a0af"
  hover-dark: "#2a2a35"
  action-light: "#6d28d9"
  on-action-light: "#ffffff"
  action-hover-light: "#5b21b6"
  action-dark: "#d8b4fe"
  on-action-dark: "#261538"
  action-hover-dark: "#e9d5ff"
  selected-surface-light: "#f5f3ff"
  selected-text-light: "#5b21b6"
  selected-surface-dark: "#301f45"
  selected-text-dark: "#e9d5ff"
  focus-light: "#6d28d9"
  focus-dark: "#d8b4fe"
  info-surface-light: "#eff6ff"
  info-text-light: "#1d4ed8"
  info-surface-dark: "#1b273d"
  info-text-dark: "#bfdbfe"
  success-surface-light: "#ecfdf5"
  success-text-light: "#067647"
  success-surface-dark: "#153022"
  success-text-dark: "#86efac"
  warning-surface-light: "#fffbeb"
  warning-text-light: "#92400e"
  warning-surface-dark: "#362818"
  warning-text-dark: "#fcd34d"
  danger-surface-light: "#fef2f2"
  danger-text-light: "#991b1b"
  danger-surface-dark: "#341c25"
  danger-text-dark: "#fda4af"
typography:
  page-title:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.33
  section-title:
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.33
  body:
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  table-body:
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  control-label:
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.43
  technical:
    fontFamily: "'JetBrains Mono', ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  control: "8px"
  table: "8px"
  panel: "12px"
  badge: "9999px"
spacing:
  inline: "0.5rem"
  control: "0.75rem"
  group: "1rem"
  list: "1.5rem"
  workspace: "2rem"
components:
  navigation-item:
    typography: "{typography.control-label}"
    rounded: "{rounded.control}"
    padding: "0.5rem 0.75rem"
  button-primary:
    typography: "{typography.control-label}"
    rounded: "{rounded.control}"
    height: "2.25rem"
    padding: "0.5rem 0.75rem"
  button-secondary:
    typography: "{typography.control-label}"
    rounded: "{rounded.control}"
    height: "2.25rem"
    padding: "0.5rem 0.75rem"
  button-destructive:
    typography: "{typography.control-label}"
    rounded: "{rounded.control}"
    height: "2.25rem"
    padding: "0.5rem 0.75rem"
  list-control:
    typography: "{typography.control-label}"
    rounded: "{rounded.control}"
    height: "2.25rem"
    padding: "0.5rem 0.75rem"
  table:
    typography: "{typography.table-body}"
    rounded: "{rounded.table}"
  status-badge:
    typography: "{typography.control-label}"
    rounded: "{rounded.badge}"
    padding: "0.125rem 0.5rem"
  dialog:
    rounded: "{rounded.panel}"
  evidence-panel:
    rounded: "{rounded.panel}"
    padding: "1.5rem"
---

# MERGE Admin Portal Design System

## Overview

The admin portal is a professional workspace for moderation, trust and safety, and operations. Aim for quiet, precise layouts with tonal surfaces, clear type, restrained violet accents, and selective use of monospaced data. The MERGE icon, a restrained grid motif on the sign-in surface, and the precise presentation of identifiers and evidence give the portal its own visual personality.

- **Lead with the work.** Make the current queue, case, or task immediately recognizable. Place the evidence and controls required for a decision within the same working context.
- **Separate status, priority, and ownership.** Each answers a different operational question. Give them stable labels and visual hierarchy so reviewers can scan and act consistently.
- **Show who can act and what will happen.** Reflect the viewer's permissions and the available actions. Give material decisions clear targets and consequences. Use a plain, direct tone, including in failures and recovery.
- **Keep the member and the evidence in view.** Use neutral language, respect data visibility, and distinguish an observed record, a generated signal, and a staff decision when those are available.

This specification covers `/admin/*` and admin shared components. Use the [shared web standards](../../../DESIGN.md) for brand and interaction behavior. [PRODUCT.md](../../../../PRODUCT.md) governs product capabilities, permissions, and evidence availability. Token values and behavior here describe the approved target.

## Colors

Use light and dark as equivalent workspace themes. Respect a saved preference and the available system preference for first entry. A theme switch changes color roles while retaining the same component anatomy, geometry, and meaning. Use the dark family for admin entry as a distinct brand surface, with the same accessibility expectations.

| Role | Use |
| --- | --- |
| Canvas and surface | Canvas anchors the workspace. A surface groups the content that staff act on, such as a queue or evidence panel. Use the secondary surface for chrome and subordinate groups. Use the elevated surface for menus and dialogs. |
| Border and foreground | Use subtle borders between related surfaces and a stronger control border when needed to identify the control. Use primary text for evidence and decisions, secondary text for meaningful context, and muted text for ancillary metadata that still needs to be read. |
| Action, selection, and focus | Use solid violet for a meaningful primary action, an accent tint with a visible state cue for selection, and a consistent focus indicator. Use neutral styles for routine secondary controls. |
| State and priority | Map information, success, warning, and danger to paired text and surface tokens. Define queue labels by their actual operational meaning. Use neutral styling for ordinary status and ownership, and reserve warning or danger for urgency, risk, or destructive consequences where warranted. |

Resolve component colors through the current theme. Test text, focus, state badges, hovered and selected rows, and refresh indicators on their actual surfaces. Use text and structure to communicate category or urgency in addition to color.

## Typography

Use system sans and sentence case across page titles, evidence narratives, action labels, and controls. Give each page or dialog an obvious heading. Give decisions and action consequences normal reading prominence. Use the table-body role for scanning records and allow important cell text to wrap or make the full value available through an accessible control.

Use JetBrains Mono selectively for identifiers and technical values. Use tabular figures where aligning numbers improves comparison. Confine uppercase annotations to short, nonessential metadata or brand details. Do not apply console typography to explanations, error recovery, or irreversible decisions.

## Layout

| Pattern | Approved structure and responsive behavior |
| --- | --- |
| Workspace shell | Provide persistent, labelled navigation where the viewport has room. Move navigation into a compact, keyboard-accessible control before it crowds out the main task. Keep the active workspace and account or theme controls identifiable. Use one clear primary scrolling region and keep scroll boundaries visible. |
| Queue or list | Present title and task context, filters, results, and pagination. Put the columns and actions needed for routine triage first. Keep horizontal scrolling inside the table when needed. Keep filter controls, headings, detail links, and essential status or priority usable at narrow widths and zoom. Preserve query and return context where supported. |
| Case review and decisions | Keep case identity, current state, priority and ownership visible near the evidence and the decision area. Use adjacent evidence and context panels where they fit. In stacked layouts, organize the same information in a useful reading and focus order, with the context available before action. Keep sensitive evidence within the applicable visibility rules. |
| Dashboard and settings | Group metrics by the operational question they answer. Keep summaries and supporting data legible in both themes. Reflow widgets and forms before they become too narrow for readable labels and controls. Arrange settings in task-focused groups with a clear save scope. |
| Sign-in and recovery | Center a solid, readable form. Pair the mark with a clear admin label. Use the available supporting text and recovery action near the form. Keep any subtle brand grid outside the reading area or beneath an opaque surface. |

Start single-line table rows at `2.5–2.75rem` and allow growth for wrapping or larger controls. Measure density using representative queues and longer content before introducing a compact mode. Default to `1–1.5rem` content gutters at compact and intermediate widths and up to `2rem` on desktop. Verify queue triage and case decisions in wide, intermediate, and narrow windows, including the shared zoom and reflow checks. For touch layouts, use the shared touch target size.

## Elevation & Depth

Use tonal separation and fine borders for day-to-day work. Use quiet elevation for overlays and visually separate the active dialog from the surrounding workspace. Short transitions can indicate a drawer opening, a state update, or movement between task contexts. Keep them from slowing repeated work and honor reduced-motion settings.

A faint static grid is an approved accent for admin entry when it stays subordinate to the task. Retain the mark, careful spacing, and precise data treatment as the workspace's distinctive cues. Display service status, build metadata, or progress only when it is meaningful and backed by the product. Avoid decorative loading or page entrances that interfere with repeated decisions.

## Shapes

Use the `8px` role for fields, buttons, and table wrappers. Use the `12px` role for panels and dialogs. Keep the radius consistent between themes and across variants. Use pills for concise status badges and circular geometry for avatars or icon controls where it fits. A rounded badge still needs a label that states what it means.

## Components

| Component | Approved contract |
| --- | --- |
| Workspace navigation | Pair labels with recognizable icons and use an accessible active state. Reflect the destinations and actions available to the signed-in operator. In compact navigation, preserve the same applicable destinations and return focus to the trigger on dismissal. |
| Filters and list controls | Provide visible labels, selected criteria, and a way to return to the default view where supported. Use sentence-case labels and a visible focus indicator. Distinguish disabled, busy, and read-only controls. Keep results and applied filters in sync with the available data. |
| Table and pagination | Use semantic headers and programmatically named controls. Provide a named link or button to open a record. Row click can supplement that control. Distinguish initial loading, refreshing, no work, filtered-empty, and error. Keep displayed rows readable while refreshing and announce updates when useful. Show page context and accessible boundary states. |
| Status, priority, and ownership | Label each dimension clearly. Use a compact badge for meaningful state, place ownership next to its role or record, and give urgent priority an explicit label as well as a visual cue. Keep feature-specific states truthful and map their presentation to the common semantic roles. |
| Evidence and decision panels | Present record identity, evidence and its available provenance, and the current decision context in a consistent sequence. Identify the action, target, and material consequence. Request a reason or confirmation where the workflow calls for it. Show pending, completion, and failure without losing the reviewing context. |
| Actions and dialogs | Use named routine, primary, and destructive actions with distinct emphasis. Use an in-flow review or disclosure where adequate. When a modal is needed, apply the shared naming, focus, scroll, and dismissal contract. Scope Escape to the topmost dialog and preserve the parent review context after closing a follow-up dialog. |
| Auth and recovery | Use a solid form surface, associated field labels, visible keyboard focus, a named password toggle, and a real recovery link. Announce errors and explain next steps. Apply the same field and feedback contract to recovery and invitation acceptance. |

## Do's and Don'ts

### Do

- **Do** use semantic theme roles and validate both light and dark presentations.
- **Do** keep evidence, ownership, and action outcomes traceable through the review flow.
- **Do** preserve the workspace's distinctive mark, muted violet details, and purposeful mono treatment.

### Don't

- **Don't** make a row click, badge color, or hover treatment the sole affordance for a decision.
- **Don't** present decorative telemetry as a verified state or use terminal jargon for ordinary feedback.
- **Don't** bury an important decision or status in low-contrast metadata.

### Temporary exceptions

Untouched queues may retain local badge styling and existing compact type and radius values until their shared primitives are migrated. Map new queue treatments to the common state vocabulary. The existing dark entry styles may remain during that surface's migration, including the separate invite shell. Legacy presentation allowances cover styling and leave accessible contrast, focus, and naming requirements in force.

### Existing implementation issues

| Priority | Observed gap |
| --- | --- |
| High | The shared modal lacks naming and focus handling at the primitive level. Nested KYC dialogs also attach separate window-level Escape handlers. [Admin modal](../../shared/admin/components/admin-modal.component.tsx) · [KYC review](kyc-escalation/components/kyc-review-modal.component.tsx) |
| High | The workspace sidebar has a fixed desktop width without a compact shell variant, leaving very limited content space at narrow widths or zoom. [Workspace shell](dashboard/components/admin.layout.module.css) |
| High | The current dark subtle text and representative light status badge pairs miss normal-text contrast requirements. [Current admin theme](../../shared/admin/styles/admin-global.css) |
| High | Admin login labels are visually present but unassociated with fields, the password toggle lacks a name, and recovery uses a clickable text element. [Admin login](auth/pages/admin-login.page.tsx) |
| Medium | The shared table supports row click without requiring a named examination control. Refresh dims record rows, and generic states need task-specific alternatives. [Admin table](../../shared/admin/components/admin-table.component.tsx) |
| Medium | Admin entry contains hard-coded network and build annotations. Preserve the intended visual character through the approved brand treatment as the auth shell is revised. [Admin auth shell](auth/components/admin-auth.layout.tsx) |
