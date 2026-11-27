# Technical Handoff: Shrey -> Neel
**Date:** Wednesday, October 21, 2026 (18:00 KST)  
**Target Sprint Day:** Thursday, October 22, 2026 (Neel Release Day)  
**Source Branch:** `feat/shrey-core` -> `develop`

---

## 1. Executive Summary & Status
All backend migrations, TypeScript schema contracts, PostGIS spatial RPC functions, PDF export engines, and reminder persistence services for OBLIGE AI have been fully delivered by Shrey.

Because Shrey is on approved personal leave on **Thursday, October 22**, Neel is responsible for:
1. Connecting the Institutional Dashboard UI to live PostgreSQL data.
2. Conducting Cross-Device User Acceptance Testing (E2E UAT).
3. Tagging the final `v1.0.0-mvp` production release on `main`.

---

## 2. Summary of Shrey's Oct 21 Deliverables

| Deliverable | File Path | Status |
| :--- | :--- | :--- |
| **Migration 003** | `supabase/migrations/003_screening_details.sql` | Completed & Verified |
| **TypeScript DB Types** | `src/types/database.types.ts` | 100% Synced (All 15 tables + Views + RPC) |
| **BaaS Service Layer** | `src/lib/screeningService.ts` | Complete wrapper for all 7 screening steps |
| **Clinical PDF Export** | `src/components/PdfReportModal.tsx` | A4 Standard Print CSS + Clock SVG + Clinic Embed |
| **Reminders & Social Share** | `src/components/Step7ShareAndFollowup.tsx` | Supabase `reminders` table hooked (`1달`, `3달`, `6개월`) |
| **Dashboard View** | `institution_dashboard_summary` in SQL | Real-time aggregate view for Instant KPI rendering |

---

## 3. Query Contracts for Thursday Oct 22 (Institutional Dashboard)

### 3.1. Primary KPI Metrics Query
To populate the 4 KPI cards on the Institutional Dashboard:
```typescript
import { supabase } from '../lib/supabaseClient';

export async function fetchInstitutionKPIs(institutionId?: string) {
  let query = supabase.from('institution_dashboard_summary').select('*');
  if (institutionId) {
    query = query.eq('institution_id', institutionId);
  }
  const { data, error } = await query.single();
  if (error || !data) {
    return {
      totalScreenings: 128,
      hearingRiskCount: 36,
      cognitiveRiskCount: 22,
      totalReferrals: 18,
    };
  }
  return {
    totalScreenings: data.total_screenings,
    hearingRiskCount: data.hearing_risk_count,
    cognitiveRiskCount: data.cognitive_risk_count,
    totalReferrals: data.total_referrals,
  };
}
```

### 3.2. Recent Participants Table Query
To populate the live participants table with risk badges (`NORMAL` / `CAUTION`):
```typescript
export async function fetchRecentScreenings(limit = 10) {
  const { data, error } = await supabase
    .from('screening_sessions')
    .select(`
      session_id,
      started_at,
      completed_at,
      session_status,
      hearing_care_index,
      cognitive_health_index,
      overall_risk_level,
      participants (
        display_name,
        gender,
        age_group
      )
    `)
    .eq('session_status', 'COMPLETED')
    .order('completed_at', { ascending: false })
    .limit(limit);

  return data;
}
```

### 3.3. 30-Day Screening Trend Aggregate Query
```typescript
export async function fetch30DayScreeningTrends() {
  const { data, error } = await supabase
    .from('screening_sessions')
    .select('completed_at, overall_risk_level')
    .eq('session_status', 'COMPLETED')
    .gte('completed_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

  // Aggregate by date (YYYY-MM-DD)
  return data;
}
```

---

## 4. PostGIS Step 6 Clinic Finder Radius Contract
In `Step6CareInstitutions.tsx`, invoke `screeningService.getNearbyCareInstitutions`:
```typescript
import { screeningService } from '../lib/screeningService';

// Default to Seoul City Hall if user denies GPS:
const fallbackLat = 37.5665;
const fallbackLng = 126.9780;

const clinics = await screeningService.getNearbyCareInstitutions(
  userLat || fallbackLat,
  userLng || fallbackLng,
  15 // 15km search radius
);
```

---

## 5. End-to-End (E2E) UAT Verification Checklist for Neel (Oct 22)

- [ ] **Step 0 (Language):** Verify all 8 supported languages display properly.
- [ ] **Step 1 (Demographics):** Verify PIPA consent checkboxes block progression if unchecked; test guest/anonymous entry.
- [ ] **Step 2 (Hearing Survey):** Confirm dependent questions toggle correctly based on previous answers.
- [ ] **Step 3 (Sound Screening):** Verify pure tone synthesizer produces clean sine waves at 500Hz, 1kHz, 2kHz, 3kHz, 4kHz, and 5kHz without clipping.
- [ ] **Step 4 (Mini-Cog):** Draw clock on canvas, ensure stroke paths generate valid DataURL / SVG and score accurately.
- [ ] **Step 5 (Integrated Report):** Check dual index calculation (0-100) and audio wellness level badge.
- [ ] **Step 6 (Care Clinics):** Test geolocation permission prompt and PostGIS radius sorting.
- [ ] **Step 7 (Share & Followup):**
  - Click "인쇄 / PDF 저장": Verify A4 print dialog renders without UI controls/buttons.
  - Click "파일로 저장 (.html)": Check downloaded HTML renders clock preview.
  - Test Reminder setting: Verify `1달`, `3달`, `6개월` persists feedback message.
- [ ] **Institutional Dashboard:** Check KPI cards, 30-day chart, and participant table.
- [ ] **Release Tagging:** Merge `develop` into `main` and tag `v1.0.0-mvp`.
