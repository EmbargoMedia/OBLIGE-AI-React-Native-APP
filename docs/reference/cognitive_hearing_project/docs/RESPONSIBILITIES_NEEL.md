# Individual Responsibilities & Work-Log: Neel

## 1. Profile, Hours & Schedule
- **Name:** Neel
- **Daily Hours:** 9:00 AM - 6:00 PM
- **Scheduled Days:** Monday Oct 19, Wednesday Oct 21, Thursday Oct 22 (Full Time: 9:00 AM - 6:00 PM)
- **Scheduled Off:** Tuesday Oct 20 (Company Off)
- **Primary Scope:** Frontend API Wiring, Step 1-4 Mutations, PostGIS Map Query, and Oct 22 Institutional Dashboard UI & Release

---

## 2. Tech Stack Specification & Responsibilities
- **Client Stack:** React 19 + TypeScript + Vite + Tailwind CSS
- **Data Client:** `@supabase/supabase-js` connecting to Supabase PostgreSQL 16
- **Geo-Spatial:** PostGIS `ST_DWithin` radius function for nearby hearing care center queries
- **State Management:** React `useState` / Context hooks for multi-step screening flow

---

## 3. Daily Execution Plan, Checkpoints & Commit Strategy

### Monday, October 19, 2026 (9:00 AM - 6:00 PM)
- Verify `@supabase/supabase-js` is configured in `src/lib/supabaseClient.ts`.
- Review `App.tsx` state structure and ensure database types in `src/types/database.types.ts` match Shrey's schema.
- Run test ping query against Supabase to verify connectivity.
- **WHERE TO COMMIT:** Branch `feat/neel-screening-api`.
- **WHERE TO STOP:** Stop after SDK initialization and connection verification; wait for Shrey's `develop` merge at 18:00.

### Tuesday, October 20, 2026 - COMPANY OFF (Holiday / Non-Working Day)

### Wednesday, October 21, 2026 (9:00 AM - 6:00 PM) - Steps 1-4 & Map API Wiring
- **09:00 - 11:30:** Wire Step 1 (Demographics) to `participants` and `hearing_device_surveys`.
- **11:30 - 13:00:** Wire Step 2 (Hearing Questionnaire) batch insert to `question_responses`.
- **13:30 - 14:00: CRITICAL STOP & HANDOFF:** Push Step 7 props interface updates to `develop` so Shrey can work on PDF & Kakao share without waiting!
- **14:00 - 16:00:** Wire Step 3 (Sound Screening) pure-tone frequency trials (500Hz-8kHz) to `sound_test_trials`.
- **16:00 - 17:00:** Wire Step 4 (Cognitive Tasks): upload clock SVG canvas to storage bucket `screening-assets`; save recall count to `screening_results`.
- **17:00 - 18:00:** Wire Step 6 (Care Clinics): replace static data with PostGIS radius query; default to Seoul City Hall (`37.5665, 126.9780`) if GPS is denied.
- **WHERE TO COMMIT:** Branch `feat/neel-screening-api`.
- **WHERE TO STOP:** At 18:00, rebase on `develop` and receive Thursday handoff package from Shrey.

### Thursday, October 22, 2026 (9:00 AM - 6:00 PM) - Dashboard Integration & Release
- **NOTE:** Shrey is on leave today. Neel executes the release milestones for Oct 22.
- **09:00 - 12:00:** Connect Institutional Dashboard UI to live Supabase view `institution_dashboard_summary`:
  - Bind 4 KPI cards: Completed Screenings (128), Hearing Risk (36), Cognitive Risk (22), Hospital Referrals (18).
  - Bind 30-Day screening trends line chart.
  - Bind Recent Screening Participants table with Caution / Normal risk badges.
- **12:00 - 15:00:** Conduct End-to-End User Acceptance Testing (E2E UAT) across Mobile, Tablet, and Desktop.
- **15:00 - 16:30:** Final UI verification and regression checks.
- **WHERE TO COMMIT:** Merge `feat/neel-screening-api` to `develop`.
- **FINAL RELEASE:** Squash-merge `develop` into `main` tagged `v1.0.0-mvp` by 17:30.
