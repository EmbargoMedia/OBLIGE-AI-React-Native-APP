# OBLIGE AI Healthcare Platform

> **Clinical Cognitive & Hearing Screening Platform**  
> An enterprise healthcare screening solution integrating dual non-diagnostic hearing care assessment and cognitive health screening (Mini-Cog / Clock Drawing), paired with PostGIS-powered audiology clinic referrals and a B2B institutional management dashboard.

---

## Leadership & Project Team

* **Chief Executive Officer (CEO):** Jaimy Chang
* **Engineering Team:** Shrey, Neel

---

## Platform Overview

The OBLIGE AI Screening Platform provides a multi-step, localized assessment workflow tailored for healthcare facilities, welfare centers, and clinical screening programs:

> 📘 **Clinical Documentation:** See [`CLINICAL_SCORING_STANDARDS.md`](./CLINICAL_SCORING_STANDARDS.md) for full mathematical formulas, clinical cutoff thresholds (WHO 2021, ASHA, Borson Mini-Cog©, K-HHIE, The Lancet Commission), and sensitivity/specificity data.

1. **Language Selection (Step 0):** Multi-language interface support (Korean, English, Japanese, Chinese, Hindi, Thai, Italian, French).
2. **Consent & Demographics (Step 1):** PIPA / HIPAA-compliant participant profile creation, guardian consent handling, and hearing device survey.
3. **Hearing Survey (Step 2):** Clinical hearing questionnaires with adaptive skip logic and SSQ-12 assessment.
4. **Sound Screening (Step 3):** WebAudio pure-tone frequency trials (500Hz – 8kHz) with left/right channel isolation.
5. **Cognitive Screening (Step 4):** Standardized Mini-Cog assessment with real-time vector-based Clock Drawing canvas.
6. **Integrated Clinical Report (Step 5):** Separate, non-diagnostic calculation of Hearing Care Index and Cognitive Health Index.
7. **Care Institutions & Referral (Step 6):** PostGIS-driven radius search (`ST_DWithin`) finding certified nearby ENT clinics and hearing care centers with Seoul City Hall coordinates fallback.
8. **Follow-Up & Sharing (Step 7):** Standardized A4 clinical print/PDF export, KakaoTalk report sharing, and periodic screening reminders (1, 3, 6 months).
9. **Institutional SaaS Dashboard:** Real-time KPI aggregate cards (screenings, hearing risk, cognitive risk, referrals), 30-day screening volume trends, and recent participant risk tables.

---

## Technology Stack

* **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons
* **Backend & Database:** Supabase (PostgreSQL 16), PostGIS spatial extension, Row-Level Security (RLS)
* **Compute Layer:** Supabase Edge Functions (Deno / TypeScript)
* **Storage:** Supabase Storage (`screening-assets` bucket for clock vectors and clinical reports)

---

## Getting Started

### Prerequisites
* [Node.js](https://nodejs.org/) (v18+ recommended)
* npm or pnpm

### Installation & Run

1. Clone or download the repository:
   ```bash
   git clone <REPO_URL>
   cd "Cognitive Hearing"
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Copy `.env.example` to `.env.local` and add your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Build for production:
   ```bash
   npm run build
   ```

---

## Project Documentation Index

* **Overall Worklog & Roadmap:** [`PROJECT_WORKLOG_OVERALL.md`](PROJECT_WORKLOG_OVERALL.md)
* **Clinical Screening Final Design:** [`docs/CLINICAL_SCREENING_FINAL_DESIGN.md`](docs/CLINICAL_SCREENING_FINAL_DESIGN.md)
* **Git Collaboration & Integration Protocol:** [`docs/INTEGRATION_AND_GIT_WORKFLOW.md`](docs/INTEGRATION_AND_GIT_WORKFLOW.md)
* **Technical Handoff (Oct 22):** [`docs/HANDOFF_TO_NEEL_OCT22.md`](docs/HANDOFF_TO_NEEL_OCT22.md)
* **Work-Log (Shrey):** [`docs/RESPONSIBILITIES_SHREY.md`](docs/RESPONSIBILITIES_SHREY.md)
* **Work-Log (Neel):** [`docs/RESPONSIBILITIES_NEEL.md`](docs/RESPONSIBILITIES_NEEL.md)
* **Executive Documents:** [`handoff_docs/`](handoff_docs/)
  * `OBLIGE_AI_Executive_Roadmap_and_Responsibilities_CEO.docx` (Prepared for CEO Jaimy Chang)
  * `Master_Project_Worklog_and_Roadmap.docx`
  * `Shrey_Worklog_and_Handoff.docx`
  * `Neel_Worklog_and_Handoff.docx`
