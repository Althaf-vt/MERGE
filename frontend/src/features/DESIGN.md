---
name: "MERGE User Portal"
description: "The light member interface for entry, discovery, conversations, and account management."
colors:
  violet: "#6d28d9"
  violet-hover: "#5b21b6"
  violet-tint: "#f5f3ff"
  white: "#ffffff"
  canvas: "#fafafa"
  ink: "#111827"
  secondary-text: "#4b5563"
  muted-text: "#6b7280"
  border: "#e5e7eb"
  media-backdrop: "#0f172a"
  success-text: "#059669"
  success-tint: "#ecfdf5"
  error-text: "#dc2626"
  error-tint: "#fef2f2"
typography:
  landing-display:
    fontFamily: "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 800
    letterSpacing: "-0.03em"
  auth-title:
    fontSize: "2rem"
    fontWeight: 800
    letterSpacing: "-0.02em"
  auth-supporting:
    fontSize: "0.95rem"
    lineHeight: 1.5
  nav-label:
    fontSize: "0.875rem"
    fontWeight: 600
rounded:
  compact: "8px"
  control: "12px"
  card: "16px"
  large-card: "24px"
  pill: "9999px"
spacing:
  compact: "0.75rem"
  base: "1rem"
  section: "1.5rem"
  wide: "2rem"
components:
  register-nav-button:
    backgroundColor: "{colors.violet}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "0.6rem 1.75rem"
  register-nav-button-hover:
    backgroundColor: "{colors.violet-hover}"
  landing-button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "1rem 2.5rem"
  auth-input:
    backgroundColor: "rgba(255, 255, 255, 0.9)"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "1rem 1.25rem"
  discovery-card:
    backgroundColor: "{colors.media-backdrop}"
    rounded: "{rounded.large-card}"
  lumen-card:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.card}"
---

# MERGE User Portal Design System

## Overview

The user portal spans the public landing page, account entry, onboarding, and the signed-in member experience. White and off-white surfaces, a floating translucent header, and rounded forms establish the visual language. Discovery and Lumen bring profile media into that same light interface through dark image treatments, readable overlays, and fallback initials. Profile settings, billing, and support use more conventional cards, forms, tables, and timelines.

This reference covers the feature directories beside this file, excluding `admin/`, and the member-facing layouts under `src/shared/`. See the [shared frontend reference](../../DESIGN.md) for brand assets and browser defaults and the [admin reference](admin/DESIGN.md) for `/admin/*`. Most colors and dimensions are repeated literals in CSS Modules. The frontmatter records observed values by role.

## Colors

| Role | Treatment |
| --- | --- |
| Actions and selection | Violet for the register link, the KYC progress fill, focus rings, active filters, and selected tabs or chips. Solid violet controls often darken to `#5b21b6` on hover. The landing hero has an ink button that darkens to black. |
| Surfaces and text | White cards sit on white, `#fafafa`, or feature-specific light gradients. Ink carries headings and body text, gray carries secondary copy, and pale borders separate fields and cards. Lumen and chat also use slate shades such as `#0f172a` and `#f8fafc`. |
| Status and feedback | Auth uses `#059669` on `#ecfdf5` for success and `#dc2626` on `#fef2f2` for errors. Password strength adds amber `#f59e0b`, violet, and green `#10b981` to its segmented meter. Feature-level status chips pair tint or fill with text. |
| Profile media | Discovery uses a dark slate base, a violet gradient for missing photos, and a dark scrim behind white text. Photo privacy also has a distinct blurred photo treatment controlled by the candidate's photo state. |

## Typography

- **Display.** The landing hero uses Inter at `3.5rem`, 800, with `-0.03em` tracking and a violet highlight. Landing section headings use `2.25rem` at 800. [`landing-page.module.css`](onboarding/components/landing-page.module.css)
- **Titles.** The auth form title uses `2rem` at 800. The Discovery deck title uses `1.25rem` at 800 with `-0.02em` tracking. [`login-form.module.css`](auth/components/login-form.module.css), [`discovery.module.css`](discovery/pages/discovery.module.css)
- **Body and labels.** Auth helper copy uses `0.95rem` at `1.5` line height. Standard top navigation links use `0.875rem` at 600. Chat empty-state copy uses `0.9rem` at `1.5` line height. Smaller text is used for counts, tags, and metadata. [`TopNav`](../shared/navigation/top-nav.module.css), [`chat-inbox.module.css`](chat/pages/chat-inbox.module.css)
- **Local font overrides.** The profile shell uses `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` for its inherited text. Individual nested modules can set their own family. [`profile.layout.module.css`](profile/components/profile.layout.module.css)

## Layout

| Surface | Structure and responsive behavior |
| --- | --- |
| Outer shell | `GlobalLayout` stacks `TopNav`, the routed content, and an optional public-settings footer. The fixed nav is `94%` wide with an `1180px` cap and `1fr auto 1fr` columns. At `768px` and below it becomes a two-column layout with a left-aligned logo, and the standard left links are hidden. `--top-nav-clearance` is `6.5rem`, decreasing to `5.5rem` at that same breakpoint. |
| Landing and entry | The landing stacks a centered hero, journey steps, and feature cards over the `Topography` background. Feature cards stack at `900px` and the journey wraps. Auth centers a `440px`-wide maximum form over an off-white radial background, with `7rem` of top padding in the shell. |
| Onboarding | `KycLayout` gives KYC and later onboarding forms a white background and a `1200px` content cap. It renders a `4px` progress track with a width tied to the KYC step. Its current markup places the track directly in the shell. |
| Discovery | The viewport-centered swipe deck uses a `min(370px, 88vw)` card frame and an action row. The side browsing controls become horizontal at `520px`. The separate profile detail grids stack at `860px`. |
| Profile and billing | A sticky `280px` profile sidebar holds the avatar and grouped links. A light content area wraps pages in a `1200px` maximum container. The billing hub stacks its main grids at `900px`. The profile shell itself has no breakpoint for the sidebar. |
| Connections, messages, and Lumen | Connections uses a tab strip with list states. Messages uses a `1440px` maximum split pane with a `clamp(300px, 26vw, 380px)` inbox column. At `768px`, it shows the inbox or the selected conversation. Lumen cards move from three columns to two at `1024px` and one at `640px`. Lumen detail stacks at `920px`. |

Feature gutters and gaps commonly use `1rem`, `1.5rem`, or `2rem`, with smaller gaps inside controls. Sources include [`TopNav`](../shared/navigation/top-nav.module.css), [`AuthLayout`](../shared/components/layouts/auth.layout.module.css), [`KycLayout`](../shared/components/layouts/kyc.layout.module.css), [`ProfileLayout`](profile/components/profile.layout.module.css), and the feature CSS Modules.

## Elevation & Depth

- **Floating navigation.** Translucent white (`rgba(255, 255, 255, 0.7)`) uses `16px` backdrop blur, a translucent border, and layered lavender, neutral, and inset shadows. The first shadow layer is `0 8px 32px rgba(109, 40, 217, 0.08)`.
- **Auth glass.** The sign-in card pairs `20px` backdrop blur with an ambient `0 10px 40px -10px rgba(109, 40, 217, 0.12)` shadow and an inset white edge. Its entrance fades and travels `10px` over `0.4s`.
- **Content and overlays.** Settings cards use light borders and shallow shadows. Discovery's photo card uses a stronger purple and neutral shadow stack. The filter drawer uses a tinted full-screen scrim and a lateral `-8px 0 32px rgba(0, 0, 0, 0.12)` shadow. The landing background sits beneath the content and includes a reduced-motion CSS treatment.

## Shapes

Pills repeat in top navigation, unread counts, public CTAs, and status badges. Fully circular buttons and avatar crops recur in browsing and profile views. Login inputs use `12px` corners, compact profile controls commonly use `8px`, Lumen cards and the chat shell use `16px`, and the auth and Discovery media cards use `24px`. The photo/card shells clip their image and gradient layers together.

## Components

| Pattern | Anatomy and behavior | Source |
| --- | --- | --- |
| Top navigation | MERGE full lockup, public sign-in/register or signed-in destinations and logout, plus an unread count beside Messages. Destination visibility follows the member state and feature settings. Register is a filled violet pill with deeper hover color and a slight lift. | [`TopNav`](../shared/navigation/top-nav.component.tsx) |
| Auth forms | Centered title, helper copy, stacked rounded fields, optional trailing password visibility button, a full-width pill submit control, and inline alert banners. Fields use a violet border and `3px` tinted focus ring. Submit uses a skewed ink overlay that slides away on hover and drops to `0.65` opacity while disabled. | [`login-form.module.css`](auth/components/login-form.module.css), [`register-form.module.css`](auth/components/register-form.module.css) |
| Tabs, chips, and toggles | Connections uses an underline and count badge for its active tab. Lumen uses purple filled pills for selection. Discovery filters use rounded options and a separate active indicator on the filter button. | [`Connections tabs`](connections/components/connections-tabs-header.module.css), [`Lumen inbox`](lumen/pages/lumen-inbox.module.css), [`Discovery filters`](discovery/components/discovery-filter-drawer.module.css) |
| Discovery deck and filters | Photo or initial fallback, score and trust metadata over a scrim, and explicit decision buttons alongside swipe gestures. The right-hand filter drawer has a `440px` cap, a named dialog, a close button, and Escape handling. | [`Discovery card`](discovery/components/discovery-card.component.tsx), [`Decision actions`](discovery/components/discovery-actions.component.tsx), [`Filter drawer`](discovery/components/discovery-filter-drawer.component.tsx) |
| Lumen and Scene Partner | Lumen uses recommendation cards with cover imagery, assessment, status and compatibility tags, and a detail action. The detail page separates draft editing from approval. Scene Partner uses category tabs, scenario cards, a conversation surface, and coaching notes and summaries. | [`Lumen card`](lumen/components/lumen-recommendation-card.component.tsx), [`Draft editor`](lumen/components/lumen-draft-editor.component.tsx), [`Scene Partner components`](scene-partner/components/) |
| Chat and support | Chat combines a categorized inbox, thread header, message bubbles and composer, with feature-local dialogs for image viewing and sensitive actions. Support combines ticket list, form, thread, and attachments. Empty and error states are separate rendered treatments. | [`Chat components`](chat/components/), [`Support components`](support/components/) |
| Profile and billing | Grouped settings link to section cards with form controls, visibility choices, and feature-specific confirmation dialogs. Billing uses status and offer cards, purchase dialogs, and history tables. | [`Profile pages`](profile/pages/), [`Billing components`](billing/components/) |

## Do's and Don'ts

### Do

- **Do** retain the route shell's navigation clearance and use the feature's own breakpoints for dense or split layouts.
- **Do** pair color cues with the existing labels, icons, or explanatory copy. Preserve privacy states and explicit confirmation in discovery, messaging, and sensitive settings.

### Don't

- **Don't** make a gesture the only way to act on a discovery card. The current deck provides explicit buttons for member decisions.
- **Don't** assume every action is a violet pill. Follow the local variant, including the ink landing CTA and compact settings controls.
