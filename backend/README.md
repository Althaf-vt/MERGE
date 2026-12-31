<div align="center">

<img src="../frontend/src/assets/logos/merge-logo-icon.svg" width="96" height="96" alt="MERGE Logo" />

<h1>MERGE Backend</h1>

<p><strong>Inclusive Dating &amp; Matrimony Platform &bull; NestJS Modular Monolith &amp; Biometric/AI Services</strong></p>

[![NestJS](https://img.shields.io/badge/NestJS-11.0-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas_Vector_%26_Geo-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Redis](https://img.shields.io/badge/Redis-BullMQ_%26_RBAC-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![Qdrant](https://img.shields.io/badge/Qdrant-Hybrid_RAG-DC244C?style=for-the-badge&logo=qdrant&logoColor=white)](https://qdrant.tech/)
[![Python](https://img.shields.io/badge/Python-FastAPI_%E2%80%A2_DeepFace-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://fastapi.tiangolo.com/)
[![OpenCV](https://img.shields.io/badge/OpenCV-4.8-5C3EE8?style=for-the-badge&logo=opencv&logoColor=white)](https://opencv.org/)
[![Google Gemini](https://img.shields.io/badge/Gemini-AI_%26_Embeddings-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![LangChain](https://img.shields.io/badge/LangChain-RAG_Pipeline-1C3C3C?style=for-the-badge&logo=langchain&logoColor=white)](https://js.langchain.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?style=for-the-badge&logo=socketdotio&logoColor=white)](https://socket.io/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

</div>

---

## 📋 Table of Contents

| Section | Description |
| :--- | :--- |
| [Overview](#overview) | Core platform pillars: KYC, biometrics, AI suite, hybrid RAG, and real-time |
| [Architecture & Modules](#architecture-and-modules) | Strict Clean Architecture + DDD, Mermaid topology, and 15 domain modules |
| [Core Pipelines](#core-pipelines) | End-to-end KYC/biometric matching, Vector Discovery, and Hybrid RAG flows |
| [Tech Stack](#tech-stack) | Complete breakdown of frameworks, databases, KYC, biometrics, AI, and DevOps |
| [Project Structure](#project-structure) | Directory layout of `backend/`, `src/modules/`, and `src/shared/` |
| [Getting Started](#getting-started) | Prerequisites, Docker Compose services, and environment configuration |
| [Scripts](#scripts) | Available npm commands for development, builds, linting, and testing |

---

<a id="overview"></a>
## ✨ Overview

The **MERGE Backend** is a **NestJS 11** modular monolith built with **Strict Clean Architecture**, **Domain-Driven Design (DDD)**, and event-driven decoupling (`@nestjs/event-emitter`). It powers the **MERGE** inclusive dating-cum-matrimony platform across five core pillars:

- **Identity & 14-Phase Biometric KYC:** Email/password & Google OAuth, OTP verification, direct-to-S3 presigned uploads, **Aadhaar Offline e-KYC XML** multi-cert trust verification (`adm-zip`, `@xmldom/xmldom`, `xml-crypto`), **HMAC-SHA256** (`KYC_HASH_PEPPER`) national ID blacklist hashing, and a dedicated **Python Biometric Worker** (**FastAPI**, **DeepFace** `Facenet512` + `MTCNN`, **TensorFlow**, **OpenCV**, **MediaPipe**) for 512-D face-embedding extraction, 1:1 selfie-to-ID matching, occlusion/blur gates, and liveness analysis.
- **Vector Matchmaking & AI Suite:** **MongoDB Atlas Vector Search** (`$vectorSearch` on `personality_vector_index`) + **`2dsphere` geospatial** discovery (`Geoapify` location indexing + `DiscoveryPreferencePolicy`), **Casting Director** behavioral interviews, **Lumen** autonomous match-finding & opener drafts, and **Scene Partner** AI coaching via **Google Gemini** and **OpenRouter**.
- **Hybrid RAG Knowledge Chat:** **LangChain.js** ingestion (`pdf-parse` + text splitters), **Gemini** embeddings (`gemini-embedding-001`), **Qdrant** hybrid search with **Reciprocal Rank Fusion (RRF)**, and **Voyage AI** cross-encoder reranking (`rerank-2-lite`).
- **Real-Time, Calls & Monetization:** Authenticated **Socket.IO** messaging, private S3/view-once media, **WebRTC** call signaling (STUN/TURN), **BullMQ** async queues & recovery sweeps, and **Razorpay** subscriptions & priority credit packs.
- **Operations, Trust & Security:** Live Redis-backed granular **Admin RBAC**, AI-assisted support/report triage (**Gemini** structured decisions), MIME/magic-byte & optional **ClamAV** attachment scanning, signed appeal tokens (`X-Appeal-Token`), and audit logging.
- **Architecture & Conventions:** Enforces Clean Architecture (`infrastructure -> application -> domain`), single-action `execute()` use cases, dedicated Entity/DTO mappers, consumer-segregated module facades, and a global `MaintenanceModeGuard` (`503 Service Unavailable` with admin/health/appeal allowlists).

---

<a id="architecture-and-modules"></a>
## 🏛️ Architecture & Modules

Each bounded context under `src/modules/` enforces four concentric layers (`domain/`, `application/`, `infrastructure/`, `presentation/`), communicating across module boundaries via facades and domain events.

```mermaid
flowchart TB
    Client["React SPA & Mobile Camera Handoff"] -->|"REST (/api/v1) + Cookies/JWT"| API["NestJS API (Port 3110)"]
    Client <-->|"WebSockets (/socket.io)"| API
    Client -->|"Presigned Direct Upload"| S3["AWS S3"]

    API --> Mongo[("MongoDB Atlas\nDocs, Vector Search & 2dsphere")]
    API --> Redis[("Redis 7\nSessions, RBAC, Rate Limits & BullMQ")]
    API --> Qdrant[("Qdrant\nHybrid Search + RRF")]
    API --> Bio["Python Biometric Worker (Port 8000)\nFastAPI • DeepFace (Facenet512) • MediaPipe • OpenCV"]
    API --> AI["Gemini & Decision API • OpenRouter • Voyage AI"]
    API --> S3
    API --> Extra["Razorpay • SMTP • STUN/TURN • ClamAV"]
```

### Bounded Contexts (`src/modules/`)

| Module | Responsibility |
| :--- | :--- |
| `users` | Auth (JWT + Google OAuth + OTP), 14-phase KYC/liveness pipeline, Aadhaar Offline XML verification, Python biometric-worker integration, profile & privacy |
| `discovery` | Atlas `$vectorSearch` + `2dsphere` geospatial matchmaking with `DiscoveryPreferencePolicy` & cross-module exclusion vetoes |
| `connections` | Connection requests, acceptance, rejections, shortlist, review-later, and block lifecycle |
| `chat` | Real-time Socket.IO messaging, presigned media/view-once images, presence, and WebRTC (STUN/TURN) call signaling |
| `casting-director` | Structured AI behavioral interview synthesizing the user's Personality Vector |
| `lumen` | Autonomous background match-finding agent, timezone-aware daily quotas, compatibility rationale, and opener drafts |
| `scene-partner` | AI conversation rehearsal simulations (generic & match-based) and admin-managed scenarios |
| `knowledge-chat` | Hybrid RAG assistant (LangChain.js, `pdf-parse`, Qdrant Hybrid + RRF, Gemini embeddings, Voyage reranker, OpenRouter) |
| `billing` | Razorpay subscriptions, prorated upgrades, priority credit packs, webhooks, and entitlement ledgers |
| `support` | Support tickets, Gemini structured triage, BullMQ repeatable recovery/alert sweeps, ClamAV/MIME checks, and signed appeal flows |
| `reports` | Safety report intake (Profile/Chat/Audio/Video), S3 evidence handling, and claim-based moderation triage |
| `admin` | Admin authentication, email invitations, and live Redis-backed granular RBAC |
| `admin-dashboard` | Operational metrics and Super Admin revenue/platform analytics |
| `admin-user-inspector` | Deep user inspection, photo verification, moderation actions, and KYC escalation review |
| `system-settings` | Runtime platform configuration and maintenance-mode guard controls |

---

<a id="core-pipelines"></a>
## 🔬 Core Pipelines

### 1. KYC, Liveness & Biometric Face Pipeline
- **Document & Identity Verification:** Clients upload ID images directly to **AWS S3** via presigned URLs, while Indian Aadhaar submissions support **Offline e-KYC XML** validation (`adm-zip`, `@xmldom/xmldom`, `xml-crypto`) backed by a directory-scanned X.509 multi-cert & Sub-CA trust store (`AADHAAR_CERT_DIR`) with strict `ca`, validity, and UIDAI `O=` organization checks.
- **Biometric Matching & Liveness:** The NestJS `users` module dispatches selfies, profile photos, and liveness videos to the **Python Biometric Worker** (`biometric-worker` on port `8000`, built with **FastAPI**, **DeepFace** `Facenet512` + `MTCNN`, **TensorFlow**, **OpenCV** Haar Cascades, and **MediaPipe** Face Mesh) to extract 512-D embeddings, enforce proximity/blur/occlusion gates, verify blink/turn/smile/nod liveness, detect duplicate faces via Atlas Vector Search, and check **HMAC-SHA256** (`KYC_HASH_PEPPER`) blacklisted IDs.

### 2. Vector Discovery & Matchmaking Pipeline
- **Three-Stage Feed:** **MongoDB Atlas Vector Search** (`$vectorSearch` on `personality_vector_index`) proposes candidates -> `DiscoveryPreferencePolicy` + **`2dsphere` geo coordinates** (`Geoapify`) enforce hard age, identity, outness, and premium lifestyle filters -> cross-module exclusions veto existing connections, passes, and blocked users.

### 3. Hybrid RAG Pipeline (`knowledge-chat`)
- **Ingestion & Chunking:** Admin-uploaded knowledge documents (including PDFs parsed via `pdf-parse`) are split using `@langchain/textsplitters`, embedded with **Gemini** (`gemini-embedding-001`), and indexed into **Qdrant** collections (`knowledge_member_chunks`, `knowledge_admin_chunks`).
- **Retrieval & Generation:** Queries run **Qdrant Hybrid Search** combined with **Reciprocal Rank Fusion (RRF)**, optional **Voyage AI** cross-encoder reranking (`rerank-2-lite`), and grounded response generation via **OpenRouter** / **Gemini** with per-session concurrency and token budgets.

---

<a id="tech-stack"></a>
## 🛠️ Tech Stack

| Domain | Technologies & Tools |
| :--- | :--- |
| **Core Framework & Runtime** | Node.js 20+, NestJS 11 (`@nestjs/common`, `@nestjs/core`, `@nestjs/event-emitter`), Express, TypeScript `^5.7.3` |
| **Databases, Vectors & Queues** | MongoDB / Mongoose 9 (Atlas Vector Search + `2dsphere` geo index), Redis 7 (`ioredis`), BullMQ (`@nestjs/bullmq`), Qdrant (`@qdrant/js-client-rest`) |
| **KYC & Document Verification** | AWS S3 presigned URLs (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`), Aadhaar Offline XML verification (`adm-zip`, `@xmldom/xmldom`, `xml-crypto`, UIDAI multi-cert trust store), HMAC-SHA256 blacklist hashing |
| **Biometrics, Face & Liveness** | Python `biometric-worker` (**FastAPI**, **Uvicorn**, **DeepFace** `Facenet512` + `MTCNN`, **TensorFlow**, **tf-keras**, **OpenCV** Haar Cascades, **MediaPipe** Face Mesh, **NumPy**) for 512-D face embeddings, 1:1 matching, duplicate-face checks, occlusion/blur gates, and liveness analysis |
| **AI & Conversational Agents** | **Google Gemini & Gemini Decision API** (`@google/genai` `gemini-decision-1`, `@google/generative-ai`), OpenRouter (`openai` / `@langchain/openai`) for Casting Director, Lumen, Scene Partner, and Support/Report structured decision triage |
| **Knowledge Chat (Hybrid RAG)** | LangChain.js (`@langchain/core`, `@langchain/google-genai`, `@langchain/textsplitters`), `pdf-parse`, Qdrant Hybrid Search + Reciprocal Rank Fusion (RRF), Gemini Embeddings (`gemini-embedding-001`), Voyage AI Reranker (`rerank-2-lite`) |
| **Real-Time, Calls & Payments** | Socket.IO (`@nestjs/platform-socket.io`, `socket.io`), WebRTC (STUN/TURN signaling), Razorpay (`razorpay`), Nodemailer (`nodemailer`) |
| **Security, Auth & DevOps** | `helmet`, `bcrypt`, `passport-jwt`, `google-auth-library`, `cookie-parser`, `class-validator`, `class-transformer`, ClamAV attachment scanning, Docker Compose, Caddy (`Caddyfile`), Doppler |

---

<a id="project-structure"></a>
## 📂 Project Structure

```text
backend/
├── assets/                     # UIDAI Aadhaar public keys and static backend assets
├── scripts/                    # Utility and operational scripts
├── src/
│   ├── modules/                # 15 DDD bounded contexts (domain, application, infrastructure, presentation)
│   │   └── users/infrastructure/services/biometric-worker/  # Python FastAPI/DeepFace/MediaPipe microservice
│   ├── shared/                 # Cross-cutting domain events, exceptions, guards, filters, DB & storage adapters
│   ├── app.module.ts           # Root NestJS module wiring
│   ├── shared.module.ts        # Global shared providers
│   └── main.ts                 # Bootstrap: Helmet, no-cache headers, dynamic CORS, ValidationPipe, /api/v1 prefix
├── test/                       # Jest e2e configuration and test suites
├── .env.example                # Complete environment variable template
├── Caddyfile                   # Reverse proxy configuration for production
├── Dockerfile                  # Multi-stage container build
├── docker-compose.yml          # Local dev stack (api, redis, biometric-worker)
└── docker-compose.prod.yml     # Production container orchestration
```

---

<a id="getting-started"></a>
## 💻 Getting Started

### Prerequisites

- **Node.js** `>= 20` and **npm**
- **MongoDB** (local or MongoDB Atlas with Vector Search & `2dsphere` index)
- **Redis 7** & **Qdrant** (local or containerized)
- **Docker** (recommended for running `redis` and `biometric-worker`)

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and populate the required values:

```bash
cp .env.example .env
```

| Category | Key Variables |
| :--- | :--- |
| **Server & CORS** | `PORT` (`3110`), `NODE_ENV`, `FRONTEND_URL` (`http://localhost:5173`), `API_DOMAIN` |
| **Databases & Redis** | `MONGO_URI`, `REDIS_URL`, `REDIS_PASSWORD` |
| **Auth & Security** | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `GOOGLE_CLIENT_ID`, `KYC_HASH_PEPPER`, `SUPPORT_APPEAL_TOKEN_SECRET` |
| **Biometrics & KYC** | `ML_SERVICE_URL` (`http://localhost:8000/extract-embedding`), `ML_SERVICE_SECRET`, `AADHAAR_CERT_DIR`, `AADHAAR_ROOT_CERT_PATH` |
| **AWS & Email** | `AWS_REGION`, `AWS_S3_BUCKET_NAME`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` |
| **AI & Knowledge RAG** | `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `QDRANT_URL`, `QDRANT_API_KEY`, `KNOWLEDGE_S3_BUCKET`, `VOYAGE_API_KEY` |
| **Payments, Calls & AV** | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `WEBRTC_STUN_URLS`, `WEBRTC_TURN_URL`, `SUPPORT_CLAMAV_HOST` |

> **Note:** `main.ts` enables `trust proxy`, `helmet`, strict `no-cache` headers, `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`), and mounts all REST routes under the global `/api/v1` prefix. In production, `nest-cli.json` does not copy `assets/` into `dist/`, so ensure `backend/assets/kyc-docs-public-keys/` is present under `process.cwd()` (and inject secrets via **Doppler** behind **Caddy**).

### 3. Run Infrastructure & API

**Option A — Docker Compose (API + Redis + Biometric Worker):**

```bash
docker compose up -d
```

**Option B — Local NestJS with Dockerized Redis & Biometric Worker:**

```bash
docker compose up -d redis biometric-worker
npm run start:dev
```

The API listens on `http://localhost:3110/api/v1` by default, and the biometric worker runs on `http://localhost:8000`.

---

<a id="scripts"></a>
## 📜 Scripts

| Command | Description |
| :--- | :--- |
| `npm run start:dev` | Start NestJS in watch mode. |
| `npm run start:doppler` | Run `start:dev` with secrets injected via Doppler. |
| `npm run start:prod` | Run the compiled production build (`node dist/main`). |
| `npm run build` | Compile TypeScript into `dist/` via `nest build`. |
| `npm run lint` | Run ESLint with auto-fix across `src/` and `test/`. |
| `npm run format` | Format TypeScript files in `src/` and `test/` with Prettier. |
| `npm run test` | Run unit tests (excluding `*.integration.spec.ts`). |
| `npm run test:integration` | Run integration tests sequentially (`--runInBand`). |
| `npm run test:e2e` | Run end-to-end tests using `test/jest-e2e.json`. |
| `npm run test:cov` | Generate Jest test coverage report. |
