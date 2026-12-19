# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary Users:** LGBTQIA+ adults seeking serious matrimony (not casual dating), including individuals navigating varied levels of public outness, life-logistics alignment (adoption, immigration), and optional disability or medical transparency.
- **Secondary Users (Admin Portal):** Platform moderators, trust-and-safety reviewers, and operations admins handling KYC escalations, photo verification, user inspection, reports, support tickets, billing, Scene Partner/Lumen management, system settings, and audit logs.

## Product Purpose

MERGE-Inclusive is a serious matrimony platform for the LGBTQIA+ community, inclusive by design. It exists to provide a high-trust, safety-floored space where members form long-term partnerships based on verified identity, behavioral compatibility, and life-logistics alignment—while giving members granular, consent-forward control over outness, photos, and personal disclosures. Success means safe, authentic, mutually aligned matches reached through transparent human-in-the-loop workflows.

## Positioning

MERGE-Inclusive differentiates on a three-bet thesis that conventional dating and matrimony apps do not combine:
1. **Non-negotiable Identity Floor:** Every member passes a 14-phase entry gate (Email OTP, Government ID OCR via AWS Textract, HMAC-SHA256 blacklist check, MediaPipe liveness detection, ArcFace biometric face match and duplicate-face check, and manual escalation review) before a profile can exist—treating safety and outing protection as the baseline floor rather than a paid badge.
2. **Mathematical Compatibility First, Photos Last:** An AI behavioral interview (**Casting Director**) synthesizes a member's **Personality Vector** (stored and queried via MongoDB Atlas Vector Search). Matching prioritizes vector similarity, geospatial proximity, and symmetric hard preference rules; photos are secondary.
3. **Consent-Safe Agent Labor:** AI agents (**Lumen** and **Scene Partner**) handle heavy lifting—surfacing mutual matches, drafting openers, and rehearsing conversations—but never act autonomously; explicit human approval is required before anything is sent.

## Operating Context

- **Dual-Portal Web Architecture:** A member-facing **User Portal** (`frontend/src/features/**` excluding `admin`) and an operations **Admin Portal** (`frontend/src/features/admin/**`), backed by a NestJS/TypeScript API (`backend/`).
- **14-Phase Member Entry Gate:** Registration and Email OTP -> KYC document upload (presigned S3) & OCR -> live selfie/liveness & mobile handoff -> biometric verification & admin escalation if needed -> Onboarding (Persona, Lifestyle, Preferences, AI Bio) -> Phase 13 **Casting Director** behavioral interview -> Phase 14 **Personality Vector** synthesis, unlocking Discovery, **Lumen**, and **Scene Partner**.
- **Ongoing Member Workflows:** Daily discovery feed, **Lumen** Agent Inbox (scheduled in the user's local IANA timezone `09:00–22:00`, `1/day` Free, `5/day` Premium; requires explicit **Approve & Connect** or **Discard**), **Scene Partner** conversation rehearsal (Match-based using a connection's Personality Vector or Generic across predefined/custom scenarios with coaching takeaways), Connections & real-time Chat, peer-to-peer WebRTC audio/video calls (unrecorded), Profile & Medical Records, Subscriptions/Credits, and Support/Appeals.

## Capabilities and Constraints

- **No Phantom UI:** UI elements, fields, filters, and states must strictly match verified backend APIs and database contracts; mock or unbacked UI state is prohibited unless explicitly agreed.
- **Privacy & Data Boundaries:**
  - Government IDs upload directly from browser to private AWS S3 via presigned URLs; raw document numbers are never stored (checked via HMAC-SHA256 against an internal blacklist).
  - Extracted Date of Birth is locked as non-editable; profile photos are ArcFace-verified against the KYC selfie with human escalation instead of auto-rejection on low confidence.
  - Peer-to-peer WebRTC audio/video calls are not recorded.
  - Outbound AI prompts (e.g., Lumen) hydrate via `PUBLIC_PROFILE_FACADE`, strictly stripping `medicalRecord`, KYC docs, DOB, GPS, email, and phone.
- **Granular Outness & Visibility Controls:** Members control outness level, outness tolerance, photo blur, age/occupation visibility, full profile hiding, and discovery pausing (keeping existing matches while pausing new ones).
- **Medical & Disability Transparency:** Completely optional, self-declared, and unverified (no medical documents required), with every field defaulting to *Prefer not to say*. Infectious-condition visibility (HIV, Hepatitis B/C) is separately configurable as *Only after match* vs *Everyone*, requiring clear, high-consequence privacy copy and confirmation.
- **Legacy Disability Disclosure:** Treat ambiguous historical answers as unspecified. Preserve explicit positive and negative answers when reliable evidence establishes the member's choice. Members may voluntarily clarify, change, or withdraw a disclosure in profile settings. Unspecified and undisclosed information stays private and contributes no disability signal to discovery, compatibility assessment, or matchmaking.
- **Engineering Workflow Constraint:** Dedicated technical specification `.md` documents are required under `backend/local docs/weekly-task/` before implementing new features, respecting User Portal vs Admin Portal module boundaries.

## Brand Commitments

- **Name:** MERGE-Inclusive
- **Brand Voice:** Warm, respectful, non-judgmental, and explicitly consent-forward—especially regarding outness, KYC verification, and medical disclosure.
- **Existing Assets:**
  - `frontend/src/assets/logos/merge-logo-full.svg`
  - `frontend/src/assets/logos/merge-logo-icon.svg`

## Evidence on Hand

- **Authoritative Product & Module Docs:**
  - `backend/local docs/project-docs/MERGE - Platform Documentation (NEW).md`
  - `backend/local docs/project-docs/MERGE - Module List.md`
- **Frontend Governance & UI References:**
  - `backend/local docs/general-rules/frontend-rules/user-frontend-rules.md`
  - `backend/local docs/general-rules/frontend-rules/admin-frontend-rules.md`
  - `backend/local docs/UI-Reference/` (reference layouts; not binding styling)
- **Absences:** No external testimonials, press quotes, or public outcome benchmarks are present in the repository and must not be fabricated.

## Product Principles

1. **Safety and Outing Protection as the Floor:** Identity verification and privacy controls are foundational gates, never optional upgrades.
2. **Compatibility Before Appearance:** Behavioral alignment, life logistics, and symmetric preferences lead the matching experience; photos remain secondary and privacy-controllable.
3. **Human-in-the-Loop AI:** Agents prepare, explain, and rehearse, but members always hold explicit approval before any outreach or disclosure.
4. **Consent-Forward, Non-Coercive Defaults:** Sensitive disclosures (outness, disability, medical/infectious status) default to private or *Prefer not to say* and use clear confirmation for high-consequence choices.
5. **Backend-Truthful Interfaces:** Every surfaced control, status, and quota reflects real, persisted platform capabilities.

## Accessibility & Inclusion

- **Standard:** Target **WCAG 2.1 AA** across both the User Portal and Admin Portal (full keyboard navigation, screen-reader labels, and sufficient color contrast).
- **Inclusive Identity & Needs:** Support LGBTQIA+ identity fields (pronouns, intersex information, search category, custom label, outness level/tolerance), adoption and immigration alignment, and non-stigmatizing disability/medical self-declaration.
