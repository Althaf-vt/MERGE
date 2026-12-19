---
name: "MERGE User Portal"
description: "A warm, compatibility-driven member experience with space for attraction and clear control over disclosure."
colors:
  canvas: "#faf9fc"
  surface: "#ffffff"
  surface-secondary: "#f5f3f8"
  text-primary: "#111827"
  text-secondary: "#4b5563"
  text-muted: "#616a79"
  border: "#e5e7eb"
  border-control: "#7c8594"
  action: "#6d28d9"
  on-action: "#ffffff"
  action-hover: "#5b21b6"
  selected-surface: "#f5f3ff"
  selected-text: "#5b21b6"
  focus: "#6d28d9"
  media-backdrop: "#0f172a"
  on-media: "#ffffff"
  info-surface: "#eff6ff"
  info-text: "#1d4ed8"
  success-surface: "#ecfdf5"
  success-text: "#067647"
  warning-surface: "#fffbeb"
  warning-text: "#92400e"
  danger-surface: "#fef2f2"
  danger-text: "#991b1b"
typography:
  display:
    fontFamily: "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  page-title:
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.25
  section-title:
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.4
  body:
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.43
  supporting:
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
rounded:
  compact: "8px"
  control: "12px"
  panel: "16px"
  feature-media: "24px"
  chip: "9999px"
spacing:
  inline: "0.5rem"
  control: "0.75rem"
  group: "1rem"
  section: "1.5rem"
  panel: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.on-action}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: "2.75rem"
    padding: "0.625rem 1rem"
  button-primary-hover:
    backgroundColor: "{colors.action-hover}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: "2.75rem"
    padding: "0.625rem 1rem"
  button-destructive:
    backgroundColor: "{colors.danger-surface}"
    textColor: "{colors.danger-text}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: "2.75rem"
    padding: "0.625rem 1rem"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    height: "2.75rem"
    padding: "0.625rem 0.75rem"
  chip-selected:
    backgroundColor: "{colors.selected-surface}"
    textColor: "{colors.selected-text}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    padding: "0.25rem 0.75rem"
  match-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.panel}"
    padding: "1rem"
  disclosure-confirmation:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.panel}"
    padding: "1.5rem"
---

# MERGE User Portal Design System

## Overview

MERGE helps LGBTQIA+ adults make considered decisions about serious relationships. The public experience is welcoming and editorial. The signed-in experience is calm, readable, and discreet. Use the overlapping shapes of the MERGE mark as a restrained visual motif on public surfaces. Express warmth in the pacing, language, and clarity of choices throughout the member journey.

- **Show the person and why they may be a fit.** Give authorized photos meaningful space for attraction. Make existing compatibility reasons and life-logistics alignment easy to see before a decision. Members must be able to consider a match with a visible photo, a blurred photo, or no photo.
- **Give members control over disclosure.** State what is optional, who can see it, and what a change will do. Recognize a decision to withhold information without implying a negative answer or a lower-quality profile.
- **Make assistance and action distinct.** MERGE can suggest and prepare. The member explicitly approves any outreach or disclosure. Use plain language about what happens next and about delays, reviews, or unavailable states.
- **Keep safety available.** Put supported privacy and safety controls within reach across layouts and membership tiers.

This specification covers public and member routes, with the [shared standards](../../DESIGN.md) as its baseline. [PRODUCT.md](../../../PRODUCT.md) governs product capabilities, permissions, and disclosure rules. Token values and behavior here describe the approved target.

## Colors

Use violet as the primary action and selection family. Use light neutral canvases and solid surfaces for forms, messages, settings, and sensitive flows. Keep the selected violet tint distinct from the keyboard focus indicator. Use the stronger control border where a boundary must be visible to identify the control. Keep pale borders for decorative separation.

Use paired foreground and surface tokens for information, success, warning, and danger. Include a label explaining the condition and any next step. Reserve danger emphasis for destructive actions, errors, and immediate safety concerns. Use the media backdrop for authorized photo containers or neutral placeholders. Keep identity, compatibility, and controls on readable surfaces. If text sits on media, use a predictable backing or scrim with verified contrast across the image states.

## Typography

Use Inter for member-facing UI. Reserve display scale for editorial landing content and scale it down when headings wrap poorly. Use page and section titles to establish orientation, body text for descriptions and material consequences, and supporting text for supplementary details. Give audience labels, privacy choices, and recovery steps normal reading prominence.

Keep forms comfortable to read with persistent labels and quieter nearby help. Allow names, pronouns, custom identity labels, translated strings, and compatibility explanations to wrap without losing meaning or pushing away core actions.

## Layout

| Pattern | Approved structure and responsive behavior |
| --- | --- |
| Public landing | Introduce the relationship proposition, the matching approach, and what joining involves. Use a clear primary next action and allow secondary information to follow in a readable sequence. Use a contained editorial composition that stacks naturally on small screens. |
| Account entry and guided task | Give the form or current task a clear heading, a readable measure, and an obvious next action. Aim for roughly `32–40rem` for single-column forms, with wider space only where a supported task needs it. Place help and recovery near the step. Respect the keyboard and short viewport heights. |
| Browse and match detail | On wider layouts, place authorized imagery alongside the member's identity and compatibility context where space allows. At narrow widths, keep the image and an informative compatibility summary in the same card, with the reasons available before the decision row. Allow the page to scroll vertically on short screens. Keep pass, save, and connect actions available wherever those actions are supported. |
| Settings, billing, and support | Use grouped navigation on wide screens. Collapse it to a labelled in-flow control or accessible compact navigation when it competes with the content. Give each page a clear title, a grouped form or list, and room for status and recovery. Keep account privacy and support reachable in the compact shell. |
| Messaging and paired views | Use list and detail panes where both fit. On compact layouts, show one pane at a time, preserve selection where supported, provide an explicit way back, and keep the composer reachable above the on-screen keyboard. |

Use shared spacing roles and consistent gutters, starting at `1rem` on compact layouts and increasing to `1.5–2rem` when space allows. Arrange sections by the decision the member is making. Verify public entry, discovery, account access, and messaging at compact, intermediate, and wide widths, including the shared reflow and text-resize checks.

## Elevation & Depth

Use solid navigation and panels throughout signed-in, authentication, and verification surfaces. A translucent header is permitted on the public landing only when text and controls remain readable over the background and the header has a solid fallback. Keep decoration away from tasks that require concentration or discretion.

Use a shallow shadow or border for grouped cards as needed. Reserve strong elevation for modal layers and drawers. Remove skew-fill and other decorative action transitions from revised forms. Use short state transitions and reduced-motion alternatives, including for gesture-driven browsing.

## Shapes

Use the `12px` control radius across actions and fields. Use `16px` panels for match cards, forms, and grouped work and `24px` when larger editorial media benefits from a softer crop. Rounded chips may carry short status, selection, or metadata. Keep chip shape distinct from the main action hierarchy and give selectable chips an accessible state. Keep avatar and icon geometry consistent.

## Components

| Component | Approved contract |
| --- | --- |
| Member navigation | Contain the MERGE lockup and applicable destinations. Provide an accessible compact alternative with equivalent routes and relevant counts. Show the current destination and keep safety and support within reach where available. Fixed or sticky chrome must leave focused content unobscured. |
| Buttons, fields, and feedback | Use solid violet for the primary action, a neutral secondary style, and a distinctly labelled destructive variant. Give fields persistent labels, help, and actionable errors. A busy action explains what is happening, prevents accidental repeat submission, and preserves the input on recoverable failure. Summaries and inline feedback use verified semantic pairs. |
| Discovery and recommendation cards | Show the available photo or the appropriate fallback, name or permitted identity label, a meaningful compatibility cue, and a route to detail. Explain a score when shown, and avoid substituting a score for a reason. Describe the visible or unavailable media state using supported information. Keep decisions explicit and keyboard-operable alongside any swipe gesture. |
| Visibility and optional disclosure | Name the affected information and each supported audience in plain language. Use a neutral, optional default as defined by the product. Distinguish undisclosed from an explicit response. When an audience expands for sensitive information, summarize what becomes visible and to whom, ask for explicit confirmation, and preserve edits on cancellation. Show the saved audience after success and distinguish it from pending edits. |
| Verification and onboarding | Show the current step, its purpose, what is needed, and the available next action. Represent progress only when backed by the workflow. Give review, handoff, retry and resubmission an understandable state and recovery path wherever supported. Keep language reassuring and neutral, especially when review takes time. |
| AI-assisted outreach and coaching | Identify what was prepared or suggested. Keep draft editing, approval, sending, and discard visually distinct. Before sending supported outreach, show the recipient and the content that will be sent. Keep rehearsal and coaching clearly labelled as practice. |
| Drawers, notices, and recovery | Use an in-flow explanation for ordinary help and a modal or drawer when the user needs a focused decision or filter task. Apply the shared focus and dismissal contract. Use field-level errors alongside a useful task summary when needed. Provide a clear path back from recoverable failures. |

### Disability disclosure

- Show ambiguous legacy answers as **Prefer not to say** in the member's own profile settings. Preserve an explicit positive or negative answer only when reliable evidence establishes that the member chose it. Leave a disclosure untouched when the member saves unrelated fields.
- Let the member voluntarily clarify, update, or withdraw the answer in profile settings. Keep this choice optional and show the saved state after the update succeeds. Use the existing disclosure and audience rules for any information the member chooses to share.
- Keep unspecified and undisclosed answers and details private. Omit the field from other members' profiles and discovery views. Exclude it from compatibility explanations, scoring, and matchmaking eligibility or ranking. An unknown answer supplies neither a positive nor a negative signal.

## Do's and Don'ts

### Do

- **Do** make visual attraction and compatibility easy to consider together while preserving the member's control over photo visibility.
- **Do** keep important expectations, permissions, and effects visible at the point where the member acts.
- **Do** use humane, specific language and avoid implying that withheld information is a defect.

### Don't

- **Don't** make photo availability, a score, or a gesture the sole basis for evaluating or acting on a match.
- **Don't** give proposed outreach the same status as sent outreach.
- **Don't** infer sensitive facts from silence, a neutral default, or an ambiguous stored value.

### Temporary exceptions

Untouched routes may retain their present font overrides, button geometry, and decorative public treatments until the corresponding component or shell is revised. Use the new member roles when extending or replacing those patterns. The current auth glass and submit animation are migration-only visuals. This allowance covers styling and leaves the interaction and accessibility standards in force.

### Existing implementation issues

| Priority | Observed gap |
| --- | --- |
| Critical | Medical Info submits the expanded infectious-condition audience through the ordinary Save Changes flow without explicit confirmation in the UI. [Medical Info](profile/pages/medical-records.page.tsx) |
| High | A default or missing disability value can be presented as an explicit negative statement. The approved interpretation for ambiguous legacy answers is unspecified. Persisting voluntary clarification or withdrawal and applying the same interpretation to existing data and downstream consumers are a separate backend implementation task. [Medical Info](profile/pages/medical-records.page.tsx) |
| High | The compact top navigation hides primary destinations, and the profile shell retains a fixed sidebar without a compact replacement. [Top navigation](../shared/navigation/top-nav.module.css) · [Profile shell](profile/components/profile.layout.module.css) |
| High | Auth relies on placeholders for some field labels, suppresses primary submit focus styling, and uses feedback text pairs below the normal-text contrast target. [Login form](auth/components/login-form.component.tsx) · [Login styles](auth/components/login-form.module.css) |
| High | The Discovery deck gives the photo and score more visual prominence than the reason to consider a match. Validate the revised photo and compatibility balance with visible, blurred, and unavailable-photo examples in the module critique. [Discovery card](discovery/components/discovery-card.component.tsx) |
| Medium | KYC progress relies on a visual width change in the shared layout. Review accessible progress, active-step explanation, placement, and resume or recovery behavior against the supported workflow. [KYC layout](../shared/components/layouts/kyc.layout.component.tsx) |
