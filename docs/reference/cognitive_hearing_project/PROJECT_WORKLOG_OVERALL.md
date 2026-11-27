# Master Project Work-Log & Engineering Roadmap: OBLIGE AI Screening Platform

**Target Milestone:** Initial Functional Working Implementation (MVP v1.0.0) by **Thursday, October 22, 2026**  
**Team Structure:** 2-Person Engineering Team (**Shrey**, **Neel**)

---

## 1. Calendar Constraints, Dates & Working Hours

* **Monday, October 19, 2026 (Today):** Active Workday (9:00 AM - 6:00 PM)  
  * Shrey: Architecture, Supabase Migrations, PostGIS setup, SDK client initialization.
  * Neel: Supabase client connection & TypeScript interfaces alignment.
* **Tuesday, October 20, 2026:** **COMPANY OFF (Official Holiday / Non-Working Day for All Staff).**
* **Wednesday, October 21, 2026:** Active Workday (Full Team Sprint)  
  * Shrey: 9:00 AM - 6:00 PM (Migration 002, Scoring Edge Functions, PDF Export, Kakao Sharing, Neel Handoff).
  * Neel: 9:00 AM - 6:00 PM (Steps 1–4 persistent wiring, PostGIS clinic query, Step 7 handoff at 14:00).
* **Thursday, October 22, 2026:** Active Workday (Release & Delivery Milestone)  
  * Shrey: **APPROVED OFF (Personal Leave).**
  * Neel: 9:00 AM - 6:00 PM (Institutional Dashboard integration, cross-device UAT, v1.0.0-mvp release tag).

---

## 2. Technology Stack & Architectural Decision

| Layer | Selection | Justification |
| :--- | :--- | :--- |
| **Backend & DB** | **Supabase (PostgreSQL 16)** | Native relational integrity for 43 tables, multi-tenant Row-Level Security (`institution_id`), PostGIS spatial indexing for clinic search, and encrypted S3 object storage. |
| **Client Frontend** | **React 19 + TypeScript + Vite** | Active frontend repository in workspace. Integrated using `@supabase/supabase-js`. |
| **Edge Compute** | **Supabase Edge Functions (TypeScript)** | Serverless Deno functions for calculating `calculate-screening-summary` and managing asynchronous referral handshakes. |
| **Wearables (Future)** | **Decoupled Event Ingestion** | Smart ring integration is kept vendor-agnostic via an asynchronous event queue (`metrics.ingested`) to insulate web development from hardware delays. |

---

## 3. Master Work-Log: Phased Detailed Plan with Exact Dates

### Phase 1: Monday, October 19, 2026 (Architecture & Cloud Database Setup)
* **Shrey (9:00 AM - 6:00 PM):**
  * Finalize database architecture and deploy Supabase PostgreSQL instance.
  * Execute DDL `001_core_schema.sql` (`institutions`, `staff_users`, `participants`, `participant_demographics`, `hearing_device_surveys`, `consents`, `care_institutions`).
  * Enable PostGIS extension (`CREATE EXTENSION IF NOT EXISTS postgis;`).
  * Seed certified audiology clinic directory from `src/data/clinics.ts`.
  * Set up `screening-assets` storage bucket for clock SVG vectors.
  * Commit `src/lib/supabaseClient.ts` and database TypeScript interfaces to `develop`.
* **Neel (9:00 AM - 6:00 PM):**
  * Initialize `@supabase/supabase-js` client in `src/lib/supabaseClient.ts`.
  * Verify TypeScript database types in `src/types/database.types.ts`.
  * Verify basic connection ping to Supabase.
  * Stop at 18:00 and pull Shrey's `develop` branch.
* **Phase 1 Milestone (Oct 19, 18:00):** Live Supabase database operational and connected to React app.

### Tuesday, October 20, 2026: COMPANY OFF (Official Holiday / Non-Working Day)

### Phase 2: Wednesday, October 21, 2026 (Full Team Core Integration Sprint)
* **Shrey (9:00 AM - 6:00 PM):**
  * Execute DDL `002_screening_details.sql` (`questionnaire_attempts`, `question_responses`, `sound_test_trials`, `screening_sessions`, `screening_results`, `referrals`, `reminders`).
  * Deploy Edge Function `calculate-screening-summary` (computes dual indices and caches risk levels on `screening_episodes`).
  * Build clinical PDF export pipeline in `PdfReportModal.tsx` with clean print styling for standardized A4 medical reports.
  * Wire KakaoTalk message sharing and clipboard copy in `Step7ShareAndFollowup.tsx`.
  * Wire periodic reminder selections (1, 3, 6 months) to Supabase `reminders` table.
  * Package and hand off Institutional Dashboard view query contracts to Neel by 18:00.
* **Neel (9:00 AM - 6:00 PM):**
  * Wire Step 1 (Demographics) to `participants` & `hearing_device_surveys`.
  * Wire Step 2 (Hearing Questionnaire) to `question_responses`.
  * Wire Step 3 (Sound Screening) to `sound_test_trials`.
  * Wire Step 4 (Cognitive Tasks) to `screening_results` and upload clock canvas SVG to storage bucket.
  * **CRITICAL STOP AT 14:00 (Oct 21):** Push Step 7 props interface updates to `develop` so Shrey can work on PDF and Kakao sharing without waiting.
  * Wire Step 6 (Care Clinics) to PostGIS radius query with fallback to Seoul City Hall if GPS denied.
  * Receive Thursday handoff package from Shrey at 18:00.
* **Phase 2 Milestone (Oct 21, 18:00):** Full screening journey operational; cloud data persistence active; PDF report and sharing working.

### Phase 3: Thursday, October 22, 2026 (Institutional Dashboard, QA & Release)
* **Shrey:** *On approved personal leave (OFF).*
* **Neel (9:00 AM - 6:00 PM):**
  * Connect Institutional Dashboard UI to live PostgreSQL aggregation view `institution_dashboard_summary`:
    * 4 KPI metric cards (Completed Screenings, Hearing Risk, Cognitive Risk, Hospital Referrals).
    * 30-day screening trends line chart.
    * Recent participants table with risk badges (`Caution` / `Normal`).
  * Conduct cross-browser and cross-device UAT (Mobile, Tablet, Desktop).
  * Resolve any final UI bugs.
  * Final squash-merge `develop` into `main` tagged `v1.0.0-mvp` by 17:30 (Oct 22).
* **Phase 3 Milestone (Oct 22, 18:00):** Enterprise B2B SaaS Institutional Dashboard operational; official MVP v1.0.0 release delivered.

---

## 4. Responsibility Matrix (RACI)

| Workstream | Shrey | Neel |
| :--- | :---: | :---: |
| **System Architecture & Schemas** | **Accountable** | Consulted |
| **Supabase Migrations & RLS** | **Accountable** | Informed |
| **Step 1–4 API Integration** | Consulted | **Accountable** |
| **Step 6 Map / Clinic PostGIS** | Supported | **Accountable** |
| **Step 5 & 7 PDF Report & Kakao Share** | **Accountable** | Supported |
| **Institutional Dashboard UI Wiring** | Consulted | **Accountable** |
| **AI Clock Vector Feature Parsing** | **Accountable** | Informed |
| **E2E Testing & Final Release Tag** | Consulted | **Accountable** |

---

## 5. Git Collaboration & Integration Protocol

### Repository Branch Structure
* `main`: Production protected branch. Tagged `v1.0.0-mvp` on October 22, 2026.
* `develop`: Shared integration and staging branch.
* `feat/shrey-core`: Shrey's backend migrations, edge functions, PDF engine, and sharing components.
* `feat/neel-screening-api`: Neel's frontend mutation hooks, map queries, and dashboard UI.

### Synchronization Stop Points with Exact Timestamps
1. **Monday, October 19, 2026 at 18:00:** Shrey merges base SDK and schema types to `develop`. Neel stops and pulls before Wednesday morning.
2. **Wednesday, October 21, 2026 at 14:00:** Neel pushes Step 7 props interface updates to `develop`. Shrey pulls and completes PDF/Kakao flows without waiting.
3. **Wednesday, October 21, 2026 at 18:00:** Shrey completes scoring Edge Functions, merges `feat/shrey-core` to `develop`, and hands off dashboard view query contracts to Neel.
4. **Thursday, October 22, 2026 at 17:30:** Neel completes Institutional Dashboard wiring, tests, and tags `v1.0.0-mvp` on `main`.

---

## 6. Project Documentation Index

* **Executive Report for CEO Jaimy Chang:** [`handoff_docs/OBLIGE_AI_Executive_Roadmap_and_Responsibilities_CEO.docx`](handoff_docs/OBLIGE_AI_Executive_Roadmap_and_Responsibilities_CEO.docx)
* **Shrey Handoff:** [`handoff_docs/Shrey_Worklog_and_Handoff.docx`](handoff_docs/Shrey_Worklog_and_Handoff.docx)
* **Neel Handoff:** [`handoff_docs/Neel_Worklog_and_Handoff.docx`](handoff_docs/Neel_Worklog_and_Handoff.docx)
* **Master Roadmap Docx:** [`handoff_docs/Master_Project_Worklog_and_Roadmap.docx`](handoff_docs/Master_Project_Worklog_and_Roadmap.docx)
* **Git Collaboration Guide:** [`docs/INTEGRATION_AND_GIT_WORKFLOW.md`](docs/INTEGRATION_AND_GIT_WORKFLOW.md)
