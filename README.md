<div align="center">

<img src="./frontend/src/assets/logos/merge-logo-icon.svg" width="104" height="104" alt="MERGE Logo" />

<h1>MERGE</h1>

<p><strong>Inclusive Dating &amp; Matrimony Platform &bull; Identity-Verified, Vector-Matched &amp; AI-Assisted</strong></p>

[![React](https://img.shields.io/badge/React-19.2-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![NestJS](https://img.shields.io/badge/NestJS-11.0-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Full_Stack-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas_Vector_%26_Geo-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Redis](https://img.shields.io/badge/Redis-BullMQ_%26_RBAC-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![Qdrant](https://img.shields.io/badge/Qdrant-Hybrid_RAG-DC244C?style=for-the-badge&logo=qdrant&logoColor=white)](https://qdrant.tech/)
[![Python](https://img.shields.io/badge/Python-FastAPI_%E2%80%A2_DeepFace-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://fastapi.tiangolo.com/)
[![OpenCV](https://img.shields.io/badge/OpenCV-4.8-5C3EE8?style=for-the-badge&logo=opencv&logoColor=white)](https://opencv.org/)
[![Google Gemini](https://img.shields.io/badge/Gemini-AI_%26_Decision_API-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![LangChain](https://img.shields.io/badge/LangChain-RAG_Pipeline-1C3C3C?style=for-the-badge&logo=langchain&logoColor=white)](https://js.langchain.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?style=for-the-badge&logo=socketdotio&logoColor=white)](https://socket.io/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

</div>

---

## 📋 Table of Contents

| Section | Description |
| :--- | :--- |
| [Overview](#overview) | Product thesis, 14-phase entry gate, vector compatibility, and AI suite |
| [System Architecture](#system-architecture) | End-to-end Mermaid topology connecting SPA, NestJS, Python worker, and data/AI |
| [Platform Modules](#platform-modules) | Summary of User Portal, Admin Console, and Backend Bounded Contexts |
| [Tech Stack](#tech-stack) | Consolidated full-stack technologies across client, API, biometrics, and RAG |
| [Repository Structure](#repository-structure) | Workspace layout and links to sub-project documentation |
| [Quickstart](#quickstart) | Local development setup for backend, biometric worker, Redis, and frontend |

---

<a id="overview"></a>
## ✨ Overview

**MERGE** is an inclusive dating-cum-matrimony platform built for the **LGBTQIA+ community**, combining strict identity verification, vector-based personality matching, real-time communication, and AI-assisted coaching:

- **Non-Negotiable Identity (14-Phase Entry Gate):** Every account passes email/Google OAuth + OTP verification, direct-to-S3 government ID upload, **Aadhaar Offline XML** multi-cert trust verification, QR mobile camera handoff, **MediaPipe Face Mesh** liveness checks, and **DeepFace (`Facenet512` + `MTCNN`)** 1:1 & duplicate-face matching before entering discovery.
- **Mathematical Compatibility:** The **Casting Director** AI interview synthesizes onboarding signals into a **Personality Vector** indexed in **MongoDB Atlas Vector Search** (`$vectorSearch`), paired with **`2dsphere` geospatial** (`Geoapify`) and hard-preference rule filtering.
- **AI Suite & Hybrid RAG:** Features **Lumen** (autonomous daily match-finding & opener drafts), **Scene Partner** (AI conversation rehearsal), **Knowledge Chat** (LangChain.js + **Qdrant** Hybrid Search + RRF + Gemini Embeddings + **Voyage AI** reranking), and **Gemini Decision API** (`gemini-decision-1`) triage for Support & Safety Reports.
- **Real-Time & Monetization:** Authenticated **Socket.IO** messaging, view-once S3 media, **WebRTC** audio/video calls (STUN/TURN), **Razorpay** subscriptions & priority credit packs, and a live Redis-backed **Admin RBAC** console.

---

<a id="system-architecture"></a>
## 🏛️ System Architecture

```mermaid
flowchart TB
    User["React 19 PWA (Vite + RTK Query + MediaPipe)\nUser Portal & Admin Console"]
    User -->|"REST (/api/v1) + JWT/Cookies"| API["NestJS 11 Modular Monolith\nStrict Clean Architecture & DDD (Port 3110)"]
    User <-->|"WebSockets (/socket.io) + WebRTC"| API
    User -->|"Presigned Direct Upload"| S3["AWS S3"]

    API --> Mongo[("MongoDB Atlas\nDocs, Vector Search & 2dsphere")]
    API --> Redis[("Redis 7\nSessions, Live RBAC, Rate Limits & BullMQ")]
    API --> Qdrant[("Qdrant\nKnowledge Hybrid RAG + RRF")]
    API --> Bio["Python Biometric Worker (Port 8000)\nFastAPI • DeepFace (Facenet512) • TensorFlow • OpenCV • MediaPipe"]
    API --> AI["Gemini & Decision API • OpenRouter • Voyage AI"]
    API --> S3
    API --> Ext["Razorpay • SMTP • STUN/TURN • ClamAV"]
```

---

<a id="platform-modules"></a>
## 🚀 Platform Modules

| Surface | Key Capabilities | Documentation |
| :--- | :--- | :--- |
| **Frontend (User Portal & Admin Console)** | 14-phase KYC & QR mobile handoff, MediaPipe liveness, Discovery, Connections, Socket.IO Chat & Calls, Casting Director, Lumen, Scene Partner, Knowledge Chat, Billing, Support/Appeals, Admin RBAC Console, and Installable PWA. | [Frontend README](./frontend/README.md) |
| **Backend (NestJS API & Biometric Worker)** | 15 DDD bounded contexts (`users`, `discovery`, `connections`, `chat`, `casting-director`, `lumen`, `scene-partner`, `knowledge-chat`, `billing`, `support`, `reports`, `admin`, `admin-dashboard`, `admin-user-inspector`, `system-settings`), BullMQ queues, and Python FastAPI biometric service. | [Backend README](./backend/README.md) |

---

<a id="tech-stack"></a>
## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript `~6.0`, Vite 8, Redux Toolkit & RTK Query (`async-mutex`), React Router 7, React Hook Form + Zod, `motion`, `@react-oauth/google`, `react-qr-code`, `socket.io-client`, `@mediapipe/face_mesh`, `vite-plugin-pwa` (Workbox) |
| **Backend & Architecture** | Node.js 20+, NestJS 11, Express, TypeScript `^5.7`, Clean Architecture + DDD, `@nestjs/event-emitter`, Consumer-Segregated Facades, global `MaintenanceModeGuard` |
| **Databases, Vectors & Queues** | MongoDB / Mongoose 9 (Atlas Vector Search + `2dsphere` Geoapify index), Redis 7 (`ioredis`), BullMQ (`@nestjs/bullmq`), Qdrant (`@qdrant/js-client-rest`) |
| **KYC, Biometrics & Liveness** | AWS S3 presigned URLs, Aadhaar Offline XML (`adm-zip`, `@xmldom/xmldom`, `xml-crypto`, UIDAI multi-cert trust store), HMAC-SHA256 blacklist hashing, Python `biometric-worker` (**FastAPI**, **Uvicorn**, **DeepFace** `Facenet512` + `MTCNN`, **TensorFlow**, **OpenCV**, **MediaPipe**, **NumPy**) |
| **AI, Decision & Hybrid RAG** | **Google Gemini & Decision API** (`@google/genai` `gemini-decision-1`, `@google/generative-ai`), OpenRouter, LangChain.js, `pdf-parse`, Qdrant Hybrid Search + RRF, Gemini Embeddings (`gemini-embedding-001`), Voyage AI Reranker (`rerank-2-lite`) |
| **Real-Time, Payments & DevOps** | Socket.IO, WebRTC (STUN/TURN), Razorpay, Nodemailer, ClamAV, Docker Compose, Caddy, Doppler |

---

<a id="repository-structure"></a>
## 📂 Repository Structure

```text
MERGE-Inclusive/
├── frontend/                   # React 19 + TypeScript + Vite PWA (User Portal & Admin Console)
│   └── README.md               # Detailed frontend architecture, routes, and setup
├── backend/                    # NestJS 11 modular monolith + Python biometric-worker
│   ├── src/modules/            # 15 DDD bounded contexts
│   ├── docker-compose.yml      # API, Redis 7, and biometric-worker services
│   └── README.md               # Detailed backend architecture, pipelines, and setup
├── doppler.yaml                # Doppler environment & secret configuration
└── .github/                    # GitHub workflows & repository configuration
```

---

<a id="quickstart"></a>
## 💻 Quickstart

### Prerequisites

- **Node.js** `>= 20` and **npm**
- **Docker** (for **Redis 7** and the Python **biometric-worker**)
- **MongoDB** (Atlas or local) and **Qdrant** (Cloud or local)

### 1. Start Backend Infrastructure & API

```bash
cd backend
cp .env.example .env
npm install

# Start Redis & the Python biometric-worker (port 8000)
docker compose up -d redis biometric-worker

# Start the NestJS API (port 3110)
npm run start:dev
```

The backend API runs at `http://localhost:3110/api/v1` (or use `npm run start:doppler` with Doppler).

### 2. Start Frontend Client

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api` and `/socket.io` requests to `http://localhost:3110` and supports `.ngrok-free.app` / `.ngrok-free.dev` hosts for mobile camera handoff testing.

---

> For detailed environment variables, module breakdowns, and scripts, see the [Frontend README](./frontend/README.md) and [Backend README](./backend/README.md).
