---
name: "MERGE-Inclusive Web"
description: "Shared design standards for the MERGE member and admin portals."
colors:
  brand-lavender: "#8f8bec"
  brand-magenta: "#b93e8d"
  brand-coral: "#f98080"
  wordmark-ink: "#111827"
  brand-violet: "#6d28d9"
  brand-violet-dark-surface: "#d8b4fe"
typography:
  sans:
    fontFamily: "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
  system-sans:
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
  mono:
    fontFamily: "'JetBrains Mono', ui-monospace, monospace"
rounded:
  compact: "4px"
  small: "8px"
  control: "12px"
  card: "16px"
  large: "24px"
  pill: "9999px"
spacing:
  tight: "0.25rem"
  inline: "0.5rem"
  control: "0.75rem"
  group: "1rem"
  section: "1.5rem"
  panel: "2rem"
  major: "3rem"
  landing: "4rem"
---

# MERGE-Inclusive Web Design System

## Overview

MERGE is a serious matrimony platform for LGBTQIA+ adults and an operations workspace for the people who support them. Share a recognizable mark, violet accent family, and predictable interaction behavior. Give each portal its own visual hierarchy and density. The member portal makes compatibility, attraction, and control over disclosure easy to understand. The admin portal makes evidence, ownership, and decisions easy to locate.

[PRODUCT.md](../PRODUCT.md) governs product capabilities, consent, permissions, data, and business rules. This file governs shared visual and interaction standards. The [user portal specification](src/features/DESIGN.md) and [admin portal specification](src/features/admin/DESIGN.md) govern their respective presentation. Where a design relies on an unavailable capability, use supported states and record the dependency for that feature. This specification establishes design targets for future work.

### Status of guidance

| Status | Meaning |
| --- | --- |
| Approved standard | The target for new and revised surfaces. Frontmatter defines target token values. Prose defines their use and the behavior of components. |
| Temporary exception | Existing presentation that can remain within the stated scope until that surface or shared primitive is revised. Accessibility, consent, and permissions still apply. |
| Existing implementation issue | An observed gap to address in the relevant module or shared primitive. The issue describes the current UI and carries no permission to repeat it. |

Unlabelled guidance in this document and the portal specifications is an approved standard. A stated validation item identifies design details to resolve through a representative layout or interaction. It carries no implied capability or commitment to a product change.

The corresponding `.impeccable/design.json` metadata supports design previews. Previews illustrate the approved target. The Markdown and its token frontmatter define the standard.

The frontend implements the shared primitives in [foundations.css](src/shared/styles/foundations.css), member semantic roles in [member-theme.css](src/shared/styles/member-theme.css), and the admin themes in [admin-global.css](src/shared/admin/styles/admin-global.css).

## Colors

Use the [full MERGE lockup](src/assets/logos/merge-logo-full.svg) when the member-facing brand has sufficient space. Use the [mark](src/assets/logos/merge-logo-icon.svg) with a clear MERGE Admin label in the workspace and admin entry. Preserve the geometry and colors of the supplied assets. The overlapping shapes can inform decorative illustrations on public pages. The favicon comes from the [shared asset](public/favicon.svg). Use page titles that identify the current portal and task.

| Semantic role | Use across portals |
| --- | --- |
| Canvas, surface, elevated surface | Establish the page, grouped content, and raised panel. Define distinct foreground and border roles where surfaces meet. |
| Primary, secondary, muted text | Allocate emphasis by reading order. Essential labels, explanations, and state text remain readable against their own surfaces. |
| Action, selection, focus | Map decisive interactive emphasis, persistent selection, and keyboard location independently. Pair selected color with a structural or semantic cue. |
| Success, information, warning, danger | Use a text and surface pair plus a meaningful label. Keep the meaning stable across themes and workflows. |
| Disabled, read-only, loading | Convey the actual interaction state. A disabled action is unavailable, read-only information remains readable, and loading names what is being retrieved or saved when that matters. |

Use the violet family for primary emphasis. Reuse the accent at an appropriate contrast in each theme. Reserve the mark fills for brand expression. Verify combinations on the actual background, including hover, selection, media overlays, and translucent layers.

## Typography

Use a clear sans-serif hierarchy for reading, interaction, and navigation. The portal specs choose the family, size, weight, and line height for each role. Use mono for values whose alignment or technical form helps the task. Use sentence case for readable labels, messages, and decisions. Keep important instructional, consent, and status text within the normal reading hierarchy.

Text and labels must survive resizing, text spacing overrides, wrapping, and long names. Use truncation for secondary summaries only when the full content remains available through an accessible interaction.

## Layout

Use the shared spacing scale to express relationships. Use tight and inline spacing within a control, control and group spacing within related fields or rows, section and panel spacing between groups, and major spacing between distinct sections. Keep the relationship between label, control, help, and error clear at every width.

The layout must keep the same destinations, core actions, and information available as the viewport narrows. Prefer reordering, stacking, or collapsing secondary chrome. Choose breakpoints based on where the content stops fitting. Verify the portal-specific layouts at narrow, intermediate and desktop widths, including a width equivalent to `320px` for reflow and text at `200%`. Keep horizontal scroll local to content that genuinely needs two dimensions. Scrolling content and its boundaries must be discoverable.

## Elevation & Depth

Use surface tone and borders for ordinary grouping. Reserve shadows and scrims for temporary layers and clear separation from the underlying task. Keep keyboard focus visible on the main surface, in sticky areas, and inside overlays. Give overlays an available scroll area when content exceeds the viewport.

Use `160ms ease` as the default for hover, selection, and brief state transitions. Honor reduced-motion preferences with a static state change or subtle opacity transition. Keep animation from delaying input, revealing essential information late, or forcing the layout to shift under an action.

## Shapes

Use the shared corner scale for related components. Smaller radii fit dense controls, larger radii fit panels or media. Apply the portal-specific radius consistently within a component family. Use pill and circular shapes for compact status labels, counts, and icon controls where the silhouette communicates their type. Give focused controls room for an outline and avoid clipping the focus indicator.

## Components

### Shared interaction contracts

| Component | Required behavior |
| --- | --- |
| Action | Use a native button for an action and a link for navigation. Label the outcome. Give the primary action clear priority within its task area. Define default, hover, focus, active, disabled, and pending states. Keep the outcome and available recovery visible after completion or failure. |
| Field and choice | Provide a persistent, programmatically associated label. Make instructions, errors, required status, and selection available to assistive technology. Group related choices semantically and distinguish disabled from read-only. Preserve entered values on recoverable errors. |
| Navigation and tabs | Expose current location and selected state. Preserve access to all applicable destinations in compact layouts. Provide a usable focus order and equivalent keyboard behavior for custom tab patterns. |
| Feedback | Use plain, specific text for loading, empty, filtered-empty, failure, and success. Where appropriate, announce changes without moving focus. Use an inline notice when the message is tied to a specific field or task. |
| Dialog or drawer | Give it an accessible name and intentional initial focus. Keep focus within a modal, make underlying content inert, and restore focus to a sensible location on close. Only the active dialog handles Escape. Define backdrop behavior explicitly. Keep a visible close or cancel action where dismissal is allowed. |
| Media and icon | Use descriptive alternatives for meaningful media and accessible names for icon-only actions. Decorative icons and graphics stay out of the accessibility tree. Use visible text or shape alongside color for state and status. |

### Accessibility requirements

- Meet [WCAG 2.1 AA](https://www.w3.org/TR/WCAG21/) across both portals. Check keyboard completion, visible focus, programmatic names and states, meaningful announcements, text resize, and reflow. Use standard platform semantics and the [W3C modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) for modal behavior.
- Meet `4.5:1` for normal text, `3:1` for large text, and `3:1` for required control and state indicators against adjacent colors where the success criteria apply. Verify the composited result for translucent surfaces and media. Test focus against both the control and surrounding surface.
- Provide a `44px` target for primary touch actions and icon buttons in touch layouts. Preserve spacing between adjacent controls and keep a visible, keyboard-operable equivalent for gestures.
- Use explicit action text, status labels, and non-stigmatizing language. Test long names, labels, and content at narrow widths. Verify that screen reader announcements convey pending, success, errors, and important changes without relying on a toast alone.

## Do's and Don'ts

### Do

- **Do** use a component's semantics, layout, and state vocabulary before choosing decorative treatment.
- **Do** keep safety, privacy, data availability, and permissions aligned with the product and service contracts.
- **Do** resolve visual tokens against the intended portal and theme.

### Don't

- **Don't** infer a design standard from a legacy stylesheet or component preview.
- **Don't** use color, pointer hover, motion, or a gesture as the only way to understand a state or complete an action.
- **Don't** present inferred or unavailable states as verified facts.

### Existing implementation issues

Feature-specific scroll regions and page titles still need review as their modules are revised. Shared foundations provide visible scroll affordances and distinct admin entry and workspace titles. [Shared foundation styles](src/shared/styles/foundations.css) · [Admin shell styles](src/features/admin/dashboard/components/admin.layout.module.css)
