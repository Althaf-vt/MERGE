<div align="center">

<img src="./src/assets/logos/merge-logo-icon.svg" width="96" height="96" alt="MERGE Logo" />

<h1>MERGE Frontend</h1>

<p><strong>Inclusive Dating &amp; Matrimony Platform &bull; User Portal &amp; Admin Console</strong></p>

[![React](https://img.shields.io/badge/React-19.2-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.2-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2.12-764ABC?style=for-the-badge&logo=redux&logoColor=white)](https://redux-toolkit.js.org/)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-Face_Mesh-0097A7?style=for-the-badge&logo=google&logoColor=white)](https://developers.google.com/mediapipe)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?style=for-the-badge&logo=socketdotio&logoColor=white)](https://socket.io/)
[![WebRTC](https://img.shields.io/badge/WebRTC-Peer_Calls-333333?style=for-the-badge&logo=webrtc&logoColor=white)](https://webrtc.org/)
[![PWA](https://img.shields.io/badge/PWA-Workbox-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](https://vite-pwa-org.netlify.app/)

</div>

---

## 📋 Table of Contents

| Section | Description |
| :--- | :--- |
| [Overview](#overview) | Platform scope across the User Portal and Admin Console |
| [Key Capabilities](#key-capabilities) | Features for identity/KYC, AI suite, discovery, chat, billing, and admin |
| [Architecture](#architecture) | Feature-sliced modularity, Redux/RTK Query flow, and Mermaid diagram |
| [Tech Stack](#tech-stack) | Core libraries, state management, biometrics, and tooling |
| [Project Structure](#project-structure) | Directory layout of `frontend/` and `src/features/` |
| [Getting Started](#getting-started) | Prerequisites, environment variables, and local dev server setup |
| [Scripts](#scripts) | Available npm commands for dev, build, preview, lint, and format |

---

<a id="overview"></a>
## ✨ Overview

The **MERGE Frontend** is a Progressive Web Application (PWA) built with **React 19**, **TypeScript**, and **Vite**. It powers two cohesive interfaces within a single feature-sliced SPA:

1. **User Portal** — An identity-verified, AI-assisted dating-cum-matrimony experience designed for the LGBTQIA+ community, featuring biometric KYC onboarding, compatibility-driven discovery, real-time messaging, and AI conversation coaching.
2. **Admin Console (`/admin/*`)** — A role-based operations workspace for KYC escalation review, photo verification, user & billing management, safety moderation, knowledge-base administration, and audit logging.

---

<a id="key-capabilities"></a>
## 🚀 Key Capabilities

### 👤 User Portal

| Domain | Highlights |
| :--- | :--- |
| **Identity & Onboarding** | Email/password & Google OAuth (`@react-oauth/google`), OTP verification, direct-to-S3 document upload, QR mobile camera handoff (`react-qr-code` + Socket.IO), and client-side **MediaPipe Face Mesh** liveness checks (`@mediapipe/face_mesh`). |
| **AI Feature Suite** | **Casting Director** (behavioral onboarding interview), **Lumen** (background match-finding agent & opener drafts), **Scene Partner** (AI conversation rehearsal), and **Knowledge Chat** (platform Q&A). |
| **Discovery & Connections** | Vector-backed compatibility discovery, candidate detail views, and full connection lifecycle management. |
| **Real-Time Chat & Calls** | Low-latency messaging via `socket.io-client` and peer-to-peer calling support. |
| **Billing & Safety** | Subscription & credit pack management, billing/credit history, safety reporting, lock/ban appeals, privacy controls, and blocked-user management. |
| **Installable PWA** | Prompt-driven service worker updates (`vite-plugin-pwa` + Workbox) with `NetworkOnly` runtime rules for `/api/` and `/socket.io/`. |

### 🛡️ Admin Console

- **Operations & Oversight:** Live dashboard, user directory & detail views, admin management, and system audit logs.
- **Trust & Safety:** Photo verification queue, KYC escalation review, safety report triage, and support ticket resolution.
- **Platform Controls:** Scene Partner scenario management, Lumen oversight, billing/plan configuration, knowledge document ingestion, and global public/maintenance settings.

---

<a id="architecture"></a>
## 🏛️ Architecture

The application follows a **feature-sliced modular architecture** with strict canonical imports (no barrel/re-export files) and separates client state from server cache:

```mermaid
flowchart LR
    UI["React 19 Feature Pages & Components"] --> Store["Redux Toolkit Store"]
    UI --> Forms["React Hook Form + Zod"]
    UI --> Biometrics["MediaPipe Face Mesh & Camera API"]
    Store --> Slices["Client Slices (auth, adminAuth, kyc, discovery, publicSettings)"]
    Store --> RTK["RTK Query (rootApi, adminRootApi & feature APIs)"]
    RTK -->|"async-mutex JWT refresh + 503 guard"| Proxy["Vite Dev Proxy (/api, /socket.io)"]
    UI -->|"Real-time events & handoff"| Socket["Socket.IO Client"]
    Socket --> Proxy
    Proxy --> Backend["NestJS API (localhost:3110)"]
```

- **Resilient Auth & Maintenance Handling:** `base-api.ts` coordinates concurrent token refreshes using `async-mutex`, clears all RTK Query caches on logout, and intercepts `503 Service Unavailable` responses to surface maintenance state.
- **Motion & Styling:** Custom CSS / CSS Modules paired with `Inter` typography and `motion` animations.

---

<a id="tech-stack"></a>
## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Core Framework** | React 19 (`react`, `react-dom`), TypeScript (`~6.0.2`), Vite (`^8.2.2`) |
| **Routing** | React Router (`react-router-dom` v7) |
| **State & Data Fetching** | Redux Toolkit (`@reduxjs/toolkit`), React Redux, RTK Query, `async-mutex` |
| **Forms & Validation** | `react-hook-form`, `@hookform/resolvers`, `zod` |
| **Real-Time, Calls & Payments** | `socket.io-client`, WebRTC (`RTCPeerConnection` audio/video calls), Razorpay Checkout |
| **Auth & Mobile Handoff** | `@react-oauth/google`, `jwt-decode`, `react-qr-code` |
| **Biometrics & Motion** | `@mediapipe/face_mesh`, `@mediapipe/camera_utils`, `motion` (`motion/react`) |
| **PWA & Tooling** | `vite-plugin-pwa` (Workbox), ESLint 10 (`typescript-eslint`), Prettier 3 |

---

<a id="project-structure"></a>
## 📂 Project Structure

```text
frontend/
├── public/                     # Static PWA icons and favicon
├── src/
│   ├── app/                    # Redux store configuration & typed hooks
│   ├── assets/                 # Brand logos and static assets
│   ├── features/               # Domain-isolated modules
│   │   ├── admin/              # Admin Console (auth, dashboard, users, kyc-escalation, etc.)
│   │   ├── auth/               # Login, registration, password reset, Google OAuth
│   │   ├── billing/            # Subscriptions, credit packs, transaction history
│   │   ├── casting-director/   # AI behavioral interview
│   │   ├── chat/               # Real-time messaging
│   │   ├── connections/        # Match connections lifecycle
│   │   ├── discovery/          # Candidate discovery & profile inspection
│   │   ├── knowledge-chat/     # Platform knowledge assistant
│   │   ├── lumen/              # AI match-finding agent & recommendations
│   │   ├── onboarding/         # KYC, QR handoff, liveness, profile/lifestyle/bio setup
│   │   ├── profile/            # Profile editing, photos, privacy, security, insights
│   │   ├── reports/            # Safety reporting
│   │   ├── scene-partner/      # AI conversation rehearsal
│   │   └── support/            # Support center, tickets, and appeals
│   ├── shared/                 # Base APIs, route/endpoint constants, layouts, UI & motion primitives
│   ├── app.tsx                 # Root router & application shell
│   ├── main.tsx                # Entry point (Redux Provider + GoogleOAuthProvider)
│   └── index.css               # Global styles & typography
├── .env.example                # Environment variable template
├── eslint.config.js            # ESLint flat config
├── tsconfig.json               # TypeScript project references
└── vite.config.ts              # Vite, PWA Workbox & dev proxy configuration
```

Each feature module follows a consistent internal layout: `api/`, `components/`, `constants/`, `pages/`, `types/`, `utils/`, and `hooks/`.

---

<a id="getting-started"></a>
## 💻 Getting Started

### Prerequisites

- **Node.js** `>= 20` and **npm**
- Running **MERGE Backend** instance (defaults to `http://localhost:3110`)

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```env
VITE_API_BASE_URL=http://localhost:3110
VITE_GOOGLE_CLIENT_ID=replace_with_google_client_id
```

> **Note:** During local development, `vite.config.ts` proxies `/api` and `/socket.io` (with WebSocket support) directly to `http://localhost:3110`, and permits `.ngrok-free.app` / `.ngrok-free.dev` hosts for mobile camera handoff testing.

### 3. Start the Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173` (and on your local network via `--host` / `host: true`).

---

<a id="scripts"></a>
## 📜 Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server with HMR on port `5173`. |
| `npm run build` | Run TypeScript project build (`tsc -b`) and bundle production assets into `dist/`. |
| `npm run preview` | Preview the production `dist/` bundle locally. |
| `npm run lint` | Run ESLint across the workspace. |
| `npm run format` | Format `src/**/*.{ts,tsx,css}` files with Prettier. |
