# Individual Responsibilities & Work-Log: Shrey

## 1. Profile & Schedule
- **Name:** Shrey
- **Daily Hours:** 9:00 AM - 6:00 PM
- **Active Workdays:**
  - **Monday, October 19, 2026 (9:00 AM - 6:00 PM):** Architecture, Supabase Setup, DDL Migration 001, Storage Bucket & PostGIS setup.
  - **Wednesday, October 21, 2026 (9:00 AM - 6:00 PM):** Full-Day Sprint - Supabase Migration 002, Edge Function scoring aggregator, PDF clinical report export (`PdfReportModal.tsx`), Kakao/SMS sharing & reminders (Step 7), and Neel Handoff package.
- **Scheduled Off Days:**
  - **Tuesday, October 20, 2026:** COMPANY OFF (Official Holiday)
  - **Thursday, October 22, 2026:** APPROVED OFF (Personal Leave)
- **Primary Scope:** Overall System Architecture, Database Schema, Supabase Backend, Scoring Logic, PDF & Sharing Engine, and Handoff to Neel.

---

## 2. Daily Execution Plan & Exact Deliverables

### Monday, October 19, 2026 (9:00 AM - 6:00 PM) - Architecture & Database Foundation
1. Finalize system architecture and database design based on `oblige_database_schema_updated.drawio` and `1_system_architecture_updated.drawio`.
2. Instantiate Supabase project instance (Region: Seoul / Tokyo).
3. Execute Migration `001_core_schema.sql`:
   - `institutions`, `staff_users`, `participants`, `participant_demographics`, `hearing_device_surveys`, `consents`, `care_institutions`.
4. Enable PostGIS extension (`CREATE EXTENSION IF NOT EXISTS postgis;`).
5. Seed certified clinic directory from `src/data/clinics.ts`.
6. Create Supabase storage bucket `screening-assets` for clock drawing SVGs.
7. Commit `src/lib/supabaseClient.ts` and database TypeScript interfaces to branch `feat/shrey-core`.
8. Merge to `develop` by 18:00 so Neel has full access Wednesday morning.

### Tuesday, October 20, 2026 - COMPANY OFF (Holiday)

### Wednesday, October 21, 2026 (9:00 AM - 6:00 PM) - Dedicated Full-Day Sprint & Neel Handoff
1. **09:00 - 11:00: Backend Migration 002 & Edge Functions**
   - Execute Migration `002_screening_details.sql`: `questionnaire_attempts`, `question_responses`, `sound_test_trials`, `screening_sessions`, `screening_results`, `referrals`, `reminders`.
   - Deploy Supabase Edge Function `calculate-screening-summary`: calculates `hearing_care_index` (0-100) and `cognitive_health_index` (0-100), caching risk levels (`NORMAL` / `CAUTION`) on `screening_episodes`.
2. **11:00 - 13:30: Clinical PDF Report Export Pipeline**
   - Connect `PdfReportModal.tsx` with print styling (`@media print`) to render standardized A4 clinical reports with participant info, dual indices, embedded clock SVG, and recommended clinics.
3. **14:00 - 16:30: Social Sharing & Follow-up Reminders**
   - In `Step7ShareAndFollowup.tsx`, implement KakaoTalk report sharing and one-click clipboard copy.
   - Hook up periodic reminder intervals (`1달`, `3달`, `6개월`) to insert records into Supabase `reminders` table.
4. **16:30 - 18:00: Complete Neel Handoff Package for Oct 22**
   - Create PostgreSQL aggregation view `institution_dashboard_summary` so the dashboard queries live metrics instantly.
   - Provide Neel with the exact query contracts for the Institutional Dashboard and UAT checklist.
   - Merge `feat/shrey-core` to `develop` by 18:00.

### Thursday, October 22, 2026 - SHREY IS OFF (Personal Leave)
- Neel manages the Institutional Dashboard UI integration, conducts cross-device testing, and tags the `v1.0.0-mvp` release.

---

## 3. Git Workflow & Integration Rules
- **Assigned Feature Branch:** `feat/shrey-core`
- **Target Branch:** `develop`
- **Commit Convention:**
  ```bash
  git checkout -b feat/shrey-core develop
  git add <files>
  git commit -m "feat(backend): implement core schema migrations and supabase client"
  git push origin feat/shrey-core
  ```

