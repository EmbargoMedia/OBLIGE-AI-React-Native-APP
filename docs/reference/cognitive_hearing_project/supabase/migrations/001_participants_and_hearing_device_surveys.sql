-- ##################################################################
-- FILE: oblige_schema_001.sql
-- ##################################################################
-- =====================================================================
-- OBLIGE AI Hearing & Cognitive Screening : PostgreSQL schema v1
-- Derived from: frontend zip (React/Vite/Express) + EmbargoX developer spec
-- RULES BAKED IN (spec sections 4, 6, 7, 13, 14):
--   * profile / purchase intent / responses / results live in separate tables
--   * a missing answer is NULL, never 0
--   * scores/categories exist only when an APPROVED scoring rule produced them
--   * hearing questionnaire, sound test, Mini-Cog and EmbargoX tasks never share a score
--   * no diagnosis wording: result labels are fixed, spec-approved strings
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- gen_random_uuid()

-- ---------- 1. TENANCY & IDENTITY ------------------------------------
CREATE TABLE IF NOT EXISTS institutions (
  institution_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name           text NOT NULL,
  settings       jsonb NOT NULL DEFAULT '{}',   -- budget ranges, currency, locale, one_ear/both_ears
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS staff_users (
  staff_id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid REFERENCES institutions (institution_id),           -- NULL only for super_admin
  email          text NOT NULL UNIQUE,
  password_hash  text NOT NULL,                          -- argon2id / bcrypt
  role           text NOT NULL CHECK (role IN ('super_admin','institution_admin','clinician','examiner')),
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS participants (            -- spec "user_id"
  participant_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id  uuid REFERENCES institutions (institution_id),          -- NULL = self-service public user
  display_name    text CHECK (char_length(display_name) <= 50),   -- alias allowed
  gender          text CHECK (gender IN ('female','male')),       -- see note: frontend also has 'not selected'
  birth_year_month date,                                  -- store 1st of month; avoid full DOB
  age_group       text CHECK (age_group IN ('infant','adolescent','adult')),
  preferred_language text NOT NULL DEFAULT 'ko' CHECK (preferred_language IN ('ko','en','ja','zh','th','hi','it','fr')),
  guardian_participant_id uuid REFERENCES participants (participant_id),   -- minors
  access_token_hash text,                                 -- anonymous self-service access (frontend has no login)
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  deleted_at      timestamptz
);
CREATE INDEX IF NOT EXISTS ix_participants_inst ON participants (institution_id) WHERE deleted_at IS NULL;

-- ---------- 2. PROFILE (kept apart from results) ---------------------
CREATE TABLE IF NOT EXISTS participant_demographics (
  participant_id uuid PRIMARY KEY REFERENCES participants (participant_id),
  education_level text,
  education_respondent text NOT NULL DEFAULT 'self' CHECK (education_respondent IN ('self','caregiver')),
  perceived_economic_status text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS hearing_device_surveys (   -- device use + purchase intent. NEVER joined into scores.
  survey_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  hearing_device_usage_status text,                 -- none / aids / amplifier / both / past / unsure
  usage_duration text, usage_frequency text, satisfaction text, discomfort text,  -- optional (frontend deviceUsageDetails)
  hearing_aid_purchase_intention text,
  expected_purchase_timeline text,                  -- only when intention is buy/compare/consult
  purchase_preferences text[],                      -- multi-select priorities
  purchase_budget_range text,
  budget_scope text CHECK (budget_scope IN ('one_ear','both_ears')),
  survey_completed_at timestamptz
);

-- ---------- 3. CONSENT ------------------------------------------------
CREATE TABLE IF NOT EXISTS consent_documents (        -- versioned legal text shown to users
  document_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consent_type text NOT NULL,           -- terms, research_use, audio_recording, share_caregiver, share_institution, guardian, wearable_data
  version text NOT NULL,
  body_i18n jsonb NOT NULL,             -- {"ko": "...", "en": "..."}
  retention_period text,
  UNIQUE (consent_type, version)
);

CREATE TABLE IF NOT EXISTS consents (
  consent_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  document_id uuid NOT NULL REFERENCES consent_documents (document_id),
  granted boolean NOT NULL,             -- defaults come from the user's click, never pre-ticked
  granted_by text NOT NULL DEFAULT 'self' CHECK (granted_by IN ('self','guardian')),
  granted_at timestamptz NOT NULL DEFAULT now(),
  withdrawn_at timestamptz
);
CREATE INDEX IF NOT EXISTS ix_consents_participant ON consents (participant_id);

-- ---------- 4. HEARING QUESTIONNAIRES (config-driven, versioned) -----
CREATE TABLE IF NOT EXISTS questionnaires (
  questionnaire_id text PRIMARY KEY,    -- infant_4_6, infant_9_12, ... infant_66_71, adolescent, adult
  target_age_group text NOT NULL,
  min_age_months int, max_age_months int,         -- drives age->questionnaire matching
  respondent text NOT NULL                        -- caregiver / self
);

CREATE TABLE IF NOT EXISTS questionnaire_versions (
  qv_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  questionnaire_id text NOT NULL REFERENCES questionnaires (questionnaire_id),
  version text NOT NULL,
  title_i18n jsonb NOT NULL,
  source_reference text NOT NULL,       -- shown on start, completion, report (spec 7)
  source_url text,
  item_count int NOT NULL,
  permission_status text NOT NULL DEFAULT 'unverified'
        CHECK (permission_status IN ('unverified','verified')),   -- KHHIE permissions per spec
  is_active boolean NOT NULL DEFAULT false,
  UNIQUE (questionnaire_id, version)
);

CREATE TABLE IF NOT EXISTS questions (
  question_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  qv_id uuid NOT NULL REFERENCES questionnaire_versions (qv_id),
  item_number int NOT NULL,             -- restarts at 1 per questionnaire (matches frontend ids)
  domain text,                          -- e.g. adult subdomain
  text_i18n jsonb NOT NULL,
  is_required boolean NOT NULL DEFAULT true,
  depends_on_item int,                  -- skip logic, e.g. infant 4-6m Q5 depends on Q4 = yes
  depends_on_value text,
  UNIQUE (qv_id, item_number)
);

CREATE TABLE IF NOT EXISTS question_options (
  option_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES questions (question_id),
  value_code text NOT NULL,
  label_i18n jsonb NOT NULL,
  sort_order int NOT NULL
);

CREATE TABLE IF NOT EXISTS scoring_rules (
  rule_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  qv_id uuid NOT NULL REFERENCES questionnaire_versions (qv_id),
  rule_version text NOT NULL,
  config jsonb NOT NULL,                -- per-item score map, reverse items, missing handling, formula
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','retired')),
  approved_by uuid REFERENCES staff_users (staff_id),
  approved_at timestamptz,
  CHECK (status <> 'approved' OR (approved_by IS NOT NULL AND approved_at IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS questionnaire_attempts (
  attempt_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  qv_id uuid NOT NULL REFERENCES questionnaire_versions (qv_id),
  rule_id uuid REFERENCES scoring_rules (rule_id),            -- NULL until an approved rule exists
  answered_items int NOT NULL DEFAULT 0,
  completion_rate numeric(5,2),
  completion_status text NOT NULL DEFAULT 'in_progress'
        CHECK (completion_status IN ('in_progress','completed','incomplete','abandoned')),
  total_score numeric,                              -- NULL unless approved rule applied
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE INDEX IF NOT EXISTS ix_attempts_participant ON questionnaire_attempts (participant_id, completed_at);

CREATE TABLE IF NOT EXISTS question_responses (
  attempt_id uuid NOT NULL REFERENCES questionnaire_attempts (attempt_id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES questions (question_id),
  option_id uuid REFERENCES question_options (option_id),
  answer_value text,                                -- NULL = unanswered (never 0)
  skipped_by_logic boolean NOT NULL DEFAULT false,
  answered_at timestamptz,
  PRIMARY KEY (attempt_id, question_id)
);

-- ---------- 5. SOUND-PERCEPTION SCREENING (separate from questionnaire) --
CREATE TABLE IF NOT EXISTS sound_tests (
  sound_test_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  test_method text, device_info jsonb, earphone_info jsonb, ambient_noise_info jsonb,
  is_calibrated boolean NOT NULL DEFAULT false,
  result_label text NOT NULL DEFAULT 'Reference Sound-Perception Screening Result',
  validity_status text,
  completion_status text NOT NULL DEFAULT 'in_progress'
        CHECK (completion_status IN ('in_progress','completed','incomplete','abandoned')),
  started_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz
);

CREATE TABLE IF NOT EXISTS sound_test_trials (
  trial_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sound_test_id uuid NOT NULL REFERENCES sound_tests (sound_test_id) ON DELETE CASCADE,
  frequency_hz int NOT NULL CHECK (frequency_hz IN (500,1000,2000,3000,4000,5000,8000)), -- CONFIRM 5000 vs spec list
  ear text NOT NULL CHECK (ear IN ('left','right')),
  volume_step int NOT NULL,                         -- playback step. NOT dB HL.
  responded boolean NOT NULL,
  response_time_ms int,
  tested_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- 6. COGNITIVE SCREENING -------------------------------------
CREATE TABLE IF NOT EXISTS screening_sessions (
  session_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  institution_id uuid REFERENCES institutions (institution_id),
  examiner_id uuid REFERENCES staff_users (staff_id),
  status text NOT NULL DEFAULT 'in_progress'
        CHECK (status IN ('in_progress','completed','interrupted','abandoned')),
  current_step text,                                -- refresh / network recovery
  step_state jsonb NOT NULL DEFAULT '{}',           -- e.g. registered 3-word list
  started_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz
);
CREATE INDEX IF NOT EXISTS ix_sessions_inst_done ON screening_sessions (institution_id, completed_at);

CREATE TABLE IF NOT EXISTS cognitive_item_sets (
  item_set_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_type text NOT NULL CHECK (module_type IN ('visual_matching','visual_memory')),
  version text NOT NULL, is_active boolean NOT NULL DEFAULT false,
  UNIQUE (module_type, version)
);
CREATE TABLE IF NOT EXISTS cognitive_items (
  item_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_set_id uuid NOT NULL REFERENCES cognitive_item_sets (item_set_id),
  difficulty int, target_asset_id uuid, correct_asset_ids uuid[], options jsonb
);

CREATE TABLE IF NOT EXISTS screening_conditions (
  session_id uuid NOT NULL REFERENCES screening_sessions (session_id) ON DELETE CASCADE,
  module_type text NOT NULL, item_set_version text,
  presentation_duration_ms int, delay_duration_ms int, difficulty int,
  PRIMARY KEY (session_id, module_type)
);

CREATE TABLE IF NOT EXISTS screening_responses (
  response_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES screening_sessions (session_id) ON DELETE CASCADE,
  module_type text NOT NULL CHECK (module_type IN ('minicog','visual_matching','visual_memory')),
  phase text CHECK (phase IN ('registration','immediate','delayed')),
  item_id uuid REFERENCES cognitive_items (item_id),
  selected_answer text,
  is_correct boolean,
  error_type text CHECK (error_type IN ('missed_target','false_recognition','wrong_distractor')),
  response_time_ms int,
  answered_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS screening_results (
  result_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES screening_sessions (session_id) ON DELETE CASCADE,
  module_type text NOT NULL CHECK (module_type IN ('minicog','visual_matching','visual_memory')),
  result_kind text NOT NULL CHECK (result_kind IN ('standard_instrument','task_performance')),
  raw_score numeric,
  details jsonb NOT NULL DEFAULT '{}',              -- recall counts, per-difficulty stats, clock criteria
  result_label text NOT NULL,                       -- 'Task Performance Results' for B and C
  review_status text NOT NULL DEFAULT 'not_reviewed'
        CHECK (review_status IN ('not_reviewed','reviewed','referred')),
  reviewed_by uuid REFERENCES staff_users (staff_id), reviewed_at timestamptz,
  -- unvalidated EmbargoX tasks can never be filed as a standard-instrument score
  CHECK (module_type = 'minicog' OR result_kind = 'task_performance')
);

CREATE TABLE IF NOT EXISTS screening_assets (
  asset_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES screening_sessions (session_id) ON DELETE CASCADE,
  asset_type text NOT NULL CHECK (asset_type IN ('clock_drawing','audio','item_image')),
  storage_reference text NOT NULL,                  -- bucket key (not base64 in the DB)
  consent_id uuid REFERENCES consents (consent_id),              -- required for audio (enforced in service)
  retain_until date
);

-- ---------- 7. FOLLOW-UP, REPORTS, SHARING, CARE -----------------------
CREATE TABLE IF NOT EXISTS followup_flags (
  flag_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  domain text NOT NULL CHECK (domain IN ('hearing','cognitive')),
  source_type text NOT NULL, source_id uuid NOT NULL,
  set_by text NOT NULL CHECK (set_by IN ('approved_rule','clinician')),
  rule_id uuid REFERENCES scoring_rules (rule_id),
  set_by_staff uuid REFERENCES staff_users (staff_id),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewed','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (set_by <> 'approved_rule' OR rule_id IS NOT NULL),
  CHECK (set_by <> 'clinician'     OR set_by_staff IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS reports (
  report_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  hearing_attempt_id uuid REFERENCES questionnaire_attempts (attempt_id),
  sound_test_id uuid REFERENCES sound_tests (sound_test_id),
  session_id uuid REFERENCES screening_sessions (session_id),
  pdf_storage_reference text, generated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS report_shares (               -- frontend Step 7: Kakao / LINE / WhatsApp / PDF
  share_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES reports (report_id),
  channel text NOT NULL CHECK (channel IN ('pdf','kakao','line','whatsapp','caregiver','institution')),
  consent_id uuid NOT NULL REFERENCES consents (consent_id),     -- sharing needs consent
  shared_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS care_institutions (            -- replaces hardcoded clinics.ts
  care_institution_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL CHECK (category IN ('ent','hearing_aid_center','auditory_rehab','tinnitus_counseling')),
  address text, phone text, rating numeric DEFAULT 0, reviews_count integer DEFAULT 0,
  lat numeric(9,6), lng numeric(9,6),
  opening_hours text, tags text[], staff_info text, is_active boolean NOT NULL DEFAULT true
);

ALTER TABLE care_institutions ADD COLUMN IF NOT EXISTS rating numeric DEFAULT 0;
ALTER TABLE care_institutions ADD COLUMN IF NOT EXISTS reviews_count integer DEFAULT 0;

CREATE TABLE IF NOT EXISTS referrals (
  referral_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  institution_id uuid REFERENCES institutions (institution_id),
  care_institution_id uuid REFERENCES care_institutions (care_institution_id),
  reason text, status text NOT NULL DEFAULT 'requested'
      CHECK (status IN ('requested','accepted','completed','cancelled')),
  created_by uuid REFERENCES staff_users (staff_id), created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS appointments (
  appointment_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  referral_id uuid REFERENCES referrals (referral_id),
  care_institution_id uuid REFERENCES care_institutions (care_institution_id),
  scheduled_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','attended','missed','cancelled'))
);

CREATE TABLE IF NOT EXISTS reminders (                    -- frontend Step 7: re-check every 1 / 3 / 6 months
  reminder_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  interval_months int NOT NULL CHECK (interval_months IN (1,3,6)),
  channel text, next_due_at timestamptz, is_enabled boolean NOT NULL DEFAULT true
);

-- ---------- 8. WEARABLES (future: smart ring + hearing aid) ------------
CREATE TABLE IF NOT EXISTS devices (
  device_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  device_type text NOT NULL CHECK (device_type IN ('smart_ring','hearing_aid','sound_amplifier')),
  vendor text, model text, serial_hash text,
  linked_at timestamptz NOT NULL DEFAULT now(), unlinked_at timestamptz
);

CREATE TABLE IF NOT EXISTS health_metrics (               -- partition by month when volume grows
  device_id uuid NOT NULL REFERENCES devices (device_id),
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  metric_type text NOT NULL CHECK (metric_type IN ('heart_rate','hrv','steps')),
  value numeric NOT NULL, unit text,
  measured_at timestamptz NOT NULL,
  PRIMARY KEY (device_id, metric_type, measured_at)
);
CREATE INDEX IF NOT EXISTS ix_metrics_participant ON health_metrics (participant_id, metric_type, measured_at);

CREATE TABLE IF NOT EXISTS health_metrics_daily (
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  metric_type text NOT NULL, day date NOT NULL,
  avg numeric, min numeric, max numeric, sum numeric,
  PRIMARY KEY (participant_id, metric_type, day)
);

-- ---------- 9. GOVERNANCE ---------------------------------------------
CREATE TABLE IF NOT EXISTS deletion_requests (
  request_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  requested_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz, status text NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS audit_log (
  audit_id bigserial PRIMARY KEY,
  actor_id uuid, actor_type text NOT NULL, action text NOT NULL,
  entity_type text, entity_id uuid, ip inet, logged_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- 10. DASHBOARD VIEW (spec-compliant metrics only) -----------
-- No "risk", no "normal". Counts of completions, flags, referrals.
DROP VIEW IF EXISTS v_dashboard_daily;
CREATE VIEW v_dashboard_daily AS
SELECT i.institution_id, d.day,
       COUNT(*) FILTER (WHERE d.kind = 'hearing_questionnaire') AS hearing_questionnaires_completed,
       COUNT(*) FILTER (WHERE d.kind = 'cognitive_session')     AS cognitive_sessions_completed
FROM institutions i
JOIN (
  SELECT p.institution_id, date_trunc('day', a.completed_at)::date AS day, 'hearing_questionnaire' AS kind
    FROM questionnaire_attempts a JOIN participants p USING (participant_id)
   WHERE a.completion_status = 'completed'
  UNION ALL
  SELECT s.institution_id, date_trunc('day', s.completed_at)::date, 'cognitive_session'
    FROM screening_sessions s WHERE s.status = 'completed'
) d ON d.institution_id = i.institution_id
GROUP BY i.institution_id, d.day;

-- ##################################################################
-- FILE: oblige_schema_002_dashboard_ring.sql
-- ##################################################################
-- =====================================================================
-- OBLIGE AI migration 002 : unified dashboard (image parameters) + smart-ring analytics
-- Run AFTER oblige_schema.sql (001).
--
-- Image parameters covered:
--   Filters ........ Period (Last 1 Month ...), Institution (All Institutions)
--   KPI cards ...... Completed Screenings, Hearing, Cognitive, Hospital Referrals
--                    each with "compared to previous period" % change
--   Trend chart .... daily lines: Total Screenings, Hearing, Cognitive
--   Recent table ... Name, Age, Hearing Score, Cognitive Score, Risk Level, Screening Date, sort Latest
-- Added for the unified dashboard: smart-ring Heart Rate, HRV, Steps (cards, trend, per-person)
--
-- SPEC COMPLIANCE (display names differ from the mockup on purpose):
--   "Hearing Risk"   -> metric key hearing_followup   (UI: "Further Review Recommended")
--   "Cognitive Risk" -> metric key cognitive_followup (UI: "Follow-up Recommended")
--   "Risk Level"     -> review_status                 (Not reviewed / Reviewed / Referred)
--   "Hearing Score" / "Cognitive Score" -> NULL ("-") unless an approved rule / standard instrument produced it
--   Ring data is shown BESIDE screening data and never feeds hearing/cognitive flags.
-- =====================================================================
BEGIN;

-- ---------- A. One "screening" = one participant visit ---------------
-- Gives "Completed Screenings (128)" and the "Recent Screening Participants" rows a precise meaning.
CREATE TABLE IF NOT EXISTS screening_episodes (
  episode_id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id     uuid NOT NULL REFERENCES participants (participant_id),
  institution_id     uuid REFERENCES institutions (institution_id),
  hearing_attempt_id uuid REFERENCES questionnaire_attempts (attempt_id),
  sound_test_id      uuid REFERENCES sound_tests (sound_test_id),
  session_id         uuid REFERENCES screening_sessions (session_id),
  status             text NOT NULL DEFAULT 'in_progress'
                     CHECK (status IN ('in_progress','completed','abandoned')),
  review_status      text NOT NULL DEFAULT 'not_reviewed'          -- replaces the image's "Risk Level" column
                     CHECK (review_status IN ('not_reviewed','reviewed','referred')),
  reviewed_by        uuid REFERENCES staff_users (staff_id),
  reviewed_at        timestamptz,
  started_at         timestamptz NOT NULL DEFAULT now(),
  completed_at       timestamptz,
  CHECK (status <> 'completed' OR completed_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS ix_episodes_inst_done ON screening_episodes (institution_id, completed_at) WHERE status = 'completed';
CREATE INDEX IF NOT EXISTS ix_episodes_participant ON screening_episodes (participant_id, completed_at DESC);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS episode_id uuid REFERENCES screening_episodes (episode_id);

CREATE INDEX IF NOT EXISTS ix_flags_domain_created ON followup_flags (domain, created_at);
CREATE INDEX IF NOT EXISTS ix_referrals_inst_created ON referrals (institution_id, created_at);
CREATE INDEX IF NOT EXISTS ix_devices_participant ON devices (participant_id, device_type);

-- ---------- B. Smart-ring detail --------------------------------------
ALTER TABLE devices
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','unlinked')),
  ADD COLUMN IF NOT EXISTS last_synced_at timestamptz,
  ADD COLUMN IF NOT EXISTS battery_pct int CHECK (battery_pct BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS firmware_version text;

ALTER TABLE health_metrics
  ADD COLUMN IF NOT EXISTS context text NOT NULL DEFAULT 'unspecified'
        CHECK (context IN ('resting','active','sleep','unspecified')),
  ADD COLUMN IF NOT EXISTS hrv_method text CHECK (hrv_method IN ('rmssd','sdnn')),   -- depends on ring vendor; never mix methods
  ADD COLUMN IF NOT EXISTS quality text NOT NULL DEFAULT 'ok' CHECK (quality IN ('ok','low','invalid')),
  ADD COLUMN IF NOT EXISTS received_at timestamptz NOT NULL DEFAULT now();

DO $$
BEGIN
  ALTER TABLE health_metrics ADD CONSTRAINT ck_hrv_needs_method CHECK (metric_type <> 'hrv' OR hrv_method IS NOT NULL);
EXCEPTION WHEN duplicate_object THEN
  -- constraint already exists, ignore
END $$;

DO $$
BEGIN
  ALTER TABLE health_metrics ADD CONSTRAINT ck_value_plausible CHECK (
        (metric_type = 'heart_rate' AND value BETWEEN 20 AND 250)
     OR (metric_type = 'hrv'        AND value > 0)
     OR (metric_type = 'steps'      AND value >= 0));
EXCEPTION WHEN duplicate_object THEN
  -- constraint already exists, ignore
END $$;
-- NOTE: steps rows must be per-interval counts (not a running total). Convert in the ingestion service.

DROP TABLE IF EXISTS health_metrics_daily;     -- v1 table was empty; rebuilt so HRV methods and resting HR do not collide
CREATE TABLE IF NOT EXISTS health_metrics_daily (
  participant_id uuid NOT NULL REFERENCES participants (participant_id),
  metric_type    text NOT NULL,
  variant        text NOT NULL,     -- 'all' | 'resting' (heart_rate) | 'rmssd' | 'sdnn' (hrv)
  day            date NOT NULL,     -- local day in the rollup time zone
  avg numeric, min numeric, max numeric, sum numeric,
  sample_count int NOT NULL,
  PRIMARY KEY (participant_id, metric_type, variant, day)
);

-- Ring data is health data: only participants with a current wearable_data consent are shown.
DROP VIEW IF EXISTS v_wearable_consented;
CREATE VIEW v_wearable_consented AS
SELECT participant_id
FROM (
  SELECT DISTINCT ON (c.participant_id) c.participant_id, c.granted, c.withdrawn_at
  FROM consents c JOIN consent_documents d USING (document_id)
  WHERE d.consent_type = 'wearable_data'
  ORDER BY c.participant_id, c.granted_at DESC
) latest
WHERE granted AND withdrawn_at IS NULL;

-- Nightly job: SELECT fn_rollup_daily_metrics(current_date - 1);
CREATE OR REPLACE FUNCTION fn_rollup_daily_metrics(p_day date, p_tz text DEFAULT 'Asia/Seoul')
RETURNS void LANGUAGE sql AS $$
  INSERT INTO health_metrics_daily AS t (participant_id, metric_type, variant, day, avg, min, max, sum, sample_count)
  SELECT participant_id, metric_type, v.variant, p_day, avg(value), min(value), max(value), sum(value), count(*)
  FROM health_metrics m
  CROSS JOIN LATERAL (
    SELECT CASE WHEN m.metric_type = 'hrv' THEN m.hrv_method ELSE 'all' END AS variant
    UNION ALL
    SELECT 'resting' WHERE m.metric_type = 'heart_rate' AND m.context = 'resting'
  ) v
  WHERE m.quality <> 'invalid'
    AND m.measured_at >= (p_day::timestamp AT TIME ZONE p_tz)
    AND m.measured_at <  ((p_day + 1)::timestamp AT TIME ZONE p_tz)
  GROUP BY participant_id, metric_type, v.variant
  ON CONFLICT (participant_id, metric_type, variant, day) DO UPDATE
    SET avg = EXCLUDED.avg, min = EXCLUDED.min, max = EXCLUDED.max,
        sum = EXCLUDED.sum, sample_count = EXCLUDED.sample_count;
$$;

-- ---------- C. Dashboard: KPI cards -----------------------------------
-- p_institution NULL = "All Institutions" (API must allow this for super_admin only).
-- Window is [p_from, p_to). Previous period = same length immediately before.
CREATE OR REPLACE FUNCTION fn_metric_count(p_metric text, p_inst uuid, p_from timestamptz, p_to timestamptz)
RETURNS bigint LANGUAGE sql STABLE AS $$
  SELECT CASE p_metric
    WHEN 'completed_screenings' THEN (
      SELECT count(*) FROM screening_episodes e
      WHERE e.status = 'completed' AND e.completed_at >= p_from AND e.completed_at < p_to
        AND (p_inst IS NULL OR e.institution_id = p_inst))
    WHEN 'hearing_followup' THEN (
      SELECT count(DISTINCT f.participant_id) FROM followup_flags f
      JOIN participants p USING (participant_id)
      WHERE f.domain = 'hearing' AND f.created_at >= p_from AND f.created_at < p_to
        AND (p_inst IS NULL OR p.institution_id = p_inst))
    WHEN 'cognitive_followup' THEN (
      SELECT count(DISTINCT f.participant_id) FROM followup_flags f
      JOIN participants p USING (participant_id)
      WHERE f.domain = 'cognitive' AND f.created_at >= p_from AND f.created_at < p_to
        AND (p_inst IS NULL OR p.institution_id = p_inst))
    WHEN 'hospital_referrals' THEN (
      SELECT count(*) FROM referrals r
      WHERE r.created_at >= p_from AND r.created_at < p_to
        AND (p_inst IS NULL OR r.institution_id = p_inst))
  END;
$$;

CREATE OR REPLACE FUNCTION fn_dashboard_summary(p_institution uuid, p_from timestamptz, p_to timestamptz)
RETURNS TABLE (metric text, current_value bigint, previous_value bigint, pct_change numeric)
LANGUAGE sql STABLE AS $$
  WITH k(metric) AS (VALUES ('completed_screenings'),('hearing_followup'),('cognitive_followup'),('hospital_referrals')),
  v AS (
    SELECT metric,
           fn_metric_count(metric, p_institution, p_from, p_to) AS cur,
           fn_metric_count(metric, p_institution, p_from - (p_to - p_from), p_from) AS prev
    FROM k)
  SELECT metric, cur, prev,
         CASE WHEN prev = 0 THEN NULL ELSE round((cur - prev) * 100.0 / prev, 1) END
  FROM v;
$$;

-- ---------- D. Dashboard: Screening Trends chart ----------------------
CREATE OR REPLACE FUNCTION fn_dashboard_trends(p_institution uuid, p_from date, p_to date, p_tz text DEFAULT 'Asia/Seoul')
RETURNS TABLE (day date, total_screenings bigint, hearing_followup bigint, cognitive_followup bigint)
LANGUAGE sql STABLE AS $$
  SELECT g.day::date,
    (SELECT count(*) FROM screening_episodes e
      WHERE e.status = 'completed' AND (e.completed_at AT TIME ZONE p_tz)::date = g.day::date
        AND (p_institution IS NULL OR e.institution_id = p_institution)),
    (SELECT count(DISTINCT f.participant_id) FROM followup_flags f JOIN participants p USING (participant_id)
      WHERE f.domain = 'hearing' AND (f.created_at AT TIME ZONE p_tz)::date = g.day::date
        AND (p_institution IS NULL OR p.institution_id = p_institution)),
    (SELECT count(DISTINCT f.participant_id) FROM followup_flags f JOIN participants p USING (participant_id)
      WHERE f.domain = 'cognitive' AND (f.created_at AT TIME ZONE p_tz)::date = g.day::date
        AND (p_institution IS NULL OR p.institution_id = p_institution))
  FROM generate_series(p_from::timestamp, (p_to - 1)::timestamp, interval '1 day') AS g(day)
  ORDER BY 1;
$$;

-- ---------- E. Dashboard: Recent Screening Participants ---------------
-- Hearing Score  : only when the attempt used an APPROVED scoring rule, else NULL (show "-")
-- Cognitive Score: only Mini-Cog rows filed as standard_instrument (service sets this after permission check)
-- Ring columns   : latest daily values, only for participants with wearable_data consent
CREATE OR REPLACE FUNCTION fn_recent_participants(p_institution uuid, p_limit int DEFAULT 10, p_offset int DEFAULT 0)
RETURNS TABLE (
  episode_id uuid, participant_id uuid, name text, age_years int, age_months int,
  hearing_score numeric, cognitive_score numeric, review_status text, screening_date date,
  ring_avg_hr numeric, ring_avg_hrv numeric, ring_steps numeric)
LANGUAGE sql STABLE AS $$
  SELECT e.episode_id, p.participant_id, p.display_name,
         date_part('year',  age(p.birth_year_month))::int,
         (date_part('year', age(p.birth_year_month)) * 12 + date_part('month', age(p.birth_year_month)))::int,
         CASE WHEN r.status = 'approved' THEN a.total_score END,
         (SELECT sr.raw_score FROM screening_results sr
           WHERE sr.session_id = e.session_id AND sr.module_type = 'minicog'
             AND sr.result_kind = 'standard_instrument' LIMIT 1),
         e.review_status, e.completed_at::date,
         CASE WHEN wc.participant_id IS NOT NULL THEN (SELECT round(d2.avg,1) FROM health_metrics_daily d2
              WHERE d2.participant_id = p.participant_id AND d2.metric_type = 'heart_rate' AND d2.variant = 'all'
              ORDER BY d2.day DESC LIMIT 1) END,
         CASE WHEN wc.participant_id IS NOT NULL THEN (SELECT round(d2.avg,1) FROM health_metrics_daily d2
              WHERE d2.participant_id = p.participant_id AND d2.metric_type = 'hrv' AND d2.variant = 'rmssd'
              ORDER BY d2.day DESC LIMIT 1) END,
         CASE WHEN wc.participant_id IS NOT NULL THEN (SELECT d2.sum FROM health_metrics_daily d2
              WHERE d2.participant_id = p.participant_id AND d2.metric_type = 'steps' AND d2.variant = 'all'
              ORDER BY d2.day DESC LIMIT 1) END
  FROM screening_episodes e
  JOIN participants p ON p.participant_id = e.participant_id
  LEFT JOIN questionnaire_attempts a ON a.attempt_id = e.hearing_attempt_id
  LEFT JOIN scoring_rules r ON r.rule_id = a.rule_id
  LEFT JOIN v_wearable_consented wc ON wc.participant_id = p.participant_id
  WHERE e.status = 'completed' AND p.deleted_at IS NULL
    AND (p_institution IS NULL OR e.institution_id = p_institution)
  ORDER BY e.completed_at DESC
  LIMIT p_limit OFFSET p_offset;
$$;

-- ---------- F. Smart-ring KPI cards + trend (unified dashboard) -------
-- metrics: ring_linked_devices, avg_heart_rate, avg_resting_heart_rate, avg_hrv, avg_daily_steps
-- p_to is exclusive. HRV is averaged within ONE method only (default rmssd).
CREATE OR REPLACE FUNCTION fn_ring_value(p_metric text, p_inst uuid, p_from date, p_to date, p_hrv_method text DEFAULT 'rmssd')
RETURNS numeric LANGUAGE sql STABLE AS $$
  SELECT CASE p_metric
    WHEN 'ring_linked_devices' THEN (
      SELECT count(*)::numeric FROM devices dv JOIN participants p USING (participant_id)
      WHERE dv.device_type = 'smart_ring' AND dv.status = 'active' AND dv.unlinked_at IS NULL
        AND p.participant_id IN (SELECT participant_id FROM v_wearable_consented)
        AND (p_inst IS NULL OR p.institution_id = p_inst))
    ELSE (
      SELECT round(CASE p_metric WHEN 'avg_daily_steps' THEN avg(d.sum) ELSE avg(d.avg) END, 1)
      FROM health_metrics_daily d JOIN participants p USING (participant_id)
      WHERE d.day >= p_from AND d.day < p_to
        AND p.participant_id IN (SELECT participant_id FROM v_wearable_consented)
        AND (p_inst IS NULL OR p.institution_id = p_inst)
        AND d.metric_type = CASE p_metric WHEN 'avg_heart_rate' THEN 'heart_rate' WHEN 'avg_resting_heart_rate' THEN 'heart_rate'
                                          WHEN 'avg_hrv' THEN 'hrv' WHEN 'avg_daily_steps' THEN 'steps' END
        AND d.variant = CASE p_metric WHEN 'avg_resting_heart_rate' THEN 'resting' WHEN 'avg_hrv' THEN p_hrv_method ELSE 'all' END)
  END;
$$;

CREATE OR REPLACE FUNCTION fn_ring_summary(p_institution uuid, p_from date, p_to date, p_hrv_method text DEFAULT 'rmssd')
RETURNS TABLE (metric text, current_value numeric, previous_value numeric, pct_change numeric)
LANGUAGE sql STABLE AS $$
  WITH k(metric) AS (VALUES ('ring_linked_devices'),('avg_heart_rate'),('avg_resting_heart_rate'),('avg_hrv'),('avg_daily_steps')),
  v AS (
    SELECT metric,
           fn_ring_value(metric, p_institution, p_from, p_to, p_hrv_method) AS cur,
           fn_ring_value(metric, p_institution, p_from - (p_to - p_from), p_from, p_hrv_method) AS prev
    FROM k)
  SELECT metric, cur, prev,
         CASE WHEN prev IS NULL OR prev = 0 THEN NULL ELSE round((cur - prev) * 100.0 / prev, 1) END
  FROM v;
$$;

CREATE OR REPLACE FUNCTION fn_ring_trends(p_institution uuid, p_from date, p_to date, p_hrv_method text DEFAULT 'rmssd')
RETURNS TABLE (day date, avg_heart_rate numeric, avg_hrv numeric, avg_steps numeric, reporting_participants bigint)
LANGUAGE sql STABLE AS $$
  SELECT d.day,
         round(avg(d.avg) FILTER (WHERE d.metric_type = 'heart_rate' AND d.variant = 'all'), 1),
         round(avg(d.avg) FILTER (WHERE d.metric_type = 'hrv' AND d.variant = p_hrv_method), 1),
         round(avg(d.sum) FILTER (WHERE d.metric_type = 'steps' AND d.variant = 'all'), 0),
         count(DISTINCT d.participant_id)
  FROM health_metrics_daily d JOIN participants p USING (participant_id)
  WHERE d.day >= p_from AND d.day < p_to
    AND p.participant_id IN (SELECT participant_id FROM v_wearable_consented)
    AND (p_institution IS NULL OR p.institution_id = p_institution)
  GROUP BY d.day ORDER BY d.day;
$$;

-- v_dashboard_daily from 001 is superseded by fn_dashboard_trends
DROP VIEW IF EXISTS v_dashboard_daily;

COMMIT;

-- ##################################################################
-- FILE: oblige_schema_003_i18n.sql
-- ##################################################################
-- =====================================================================
-- OBLIGE AI migration 003 : multilingual architecture
-- Run AFTER 001 and 002. Database encoding must be UTF8.
--
-- GOAL: add a new language = INSERT rows (language + translations). No schema change,
--       no backend deploy, no UI rebuild.
--
-- RULES
--  1. Stored answers and codes are language-NEUTRAL (value_code like 'always', 'yes', 'female').
--     Labels are looked up at display time. Scoring never reads translated text.
--  2. Every language has a fallback chain (ja -> en). Missing text never shows a blank.
--  3. Health content (questionnaires, Mini-Cog word lists) carries a per-language review status;
--     only 'approved' translations are offered to participants.
--  4. Records remember which language the participant actually saw.
--  5. Fixed result wording is stored as KEYS (e.g. result.task_performance), never as text.
-- =====================================================================
BEGIN;

-- ---------- A. Language registry --------------------------------------
CREATE TABLE IF NOT EXISTS languages (
  language_code text PRIMARY KEY,                    -- BCP 47: ko, en, ja, zh, th, hi, it, fr, ar ...
  name_native   text NOT NULL,
  name_en       text NOT NULL,
  direction     text NOT NULL DEFAULT 'ltr' CHECK (direction IN ('ltr','rtl')),   -- Arabic/Hebrew later
  fallback_code text REFERENCES languages (language_code),
  is_enabled    boolean NOT NULL DEFAULT false,      -- shown in the language picker
  sort_order    int NOT NULL DEFAULT 100
);
-- English is the root fallback: it carries the spec's exact approved wording, so every chain ends there.
INSERT INTO languages (language_code, name_native, name_en, fallback_code, is_enabled, sort_order) VALUES
  ('en', 'English',  'English',  NULL, true, 2)
ON CONFLICT (language_code) DO NOTHING;
INSERT INTO languages (language_code, name_native, name_en, fallback_code, is_enabled, sort_order) VALUES
  ('ko', '한국어',   'Korean',   'en', true, 1),
  ('ja', '日本語',   'Japanese', 'en', true, 3),
  ('zh', '中文',     'Chinese',  'en', true, 4),
  ('th', 'ไทย',      'Thai',     'en', true, 5),
  ('hi', 'हिन्दी',    'Hindi',    'en', true, 6),
  ('it', 'Italiano', 'Italian',  'en', true, 7),
  ('fr', 'Français', 'French',   'en', true, 8)
ON CONFLICT (language_code) DO NOTHING;

-- Replace the hardcoded 8-language CHECK from migration 001 with a foreign key.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'participants_preferred_language_check') THEN
    ALTER TABLE participants DROP CONSTRAINT participants_preferred_language_check;
  END IF;
EXCEPTION WHEN OTHERS THEN
  -- ignore if already handled
END $$;

DO $$
BEGIN
  ALTER TABLE participants ADD CONSTRAINT fk_participants_language
    FOREIGN KEY (preferred_language) REFERENCES languages (language_code);
EXCEPTION WHEN duplicate_object THEN
  -- constraint already exists, ignore
END $$;

ALTER TABLE institutions
  ADD COLUMN IF NOT EXISTS default_language text NOT NULL DEFAULT 'ko' REFERENCES languages (language_code),
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'Asia/Seoul';      -- dates/rollups per market

-- Remember which language the person actually saw (audit + report reproducibility)
ALTER TABLE questionnaire_attempts ADD COLUMN IF NOT EXISTS language_code text NOT NULL DEFAULT 'ko' REFERENCES languages (language_code);
ALTER TABLE screening_sessions     ADD COLUMN IF NOT EXISTS language_code text NOT NULL DEFAULT 'ko' REFERENCES languages (language_code);
ALTER TABLE sound_tests            ADD COLUMN IF NOT EXISTS language_code text NOT NULL DEFAULT 'ko' REFERENCES languages (language_code);
ALTER TABLE reports                ADD COLUMN IF NOT EXISTS language_code text NOT NULL DEFAULT 'ko' REFERENCES languages (language_code);
ALTER TABLE reminders              ADD COLUMN IF NOT EXISTS language_code text NOT NULL DEFAULT 'ko' REFERENCES languages (language_code);

-- ---------- B. UI strings served by the API (replaces translations.ts) --
CREATE TABLE IF NOT EXISTS ui_translations (
  language_code text NOT NULL REFERENCES languages (language_code),
  namespace     text NOT NULL,                       -- common, profile, questionnaire, sound, cognitive, report, result, review, dashboard, errors
  key           text NOT NULL,
  value         text NOT NULL,                       -- may contain {placeholders}
  status        text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','reviewed','approved')),
  updated_by    uuid REFERENCES staff_users (staff_id),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (language_code, namespace, key)
);

-- Fallback-aware lookups (used by the API; the UI just receives final strings)
CREATE OR REPLACE FUNCTION fn_pick_i18n(p_i18n jsonb, p_lang text) RETURNS text LANGUAGE sql STABLE AS $$
  WITH RECURSIVE chain(code, depth) AS (
    SELECT language_code, 0 FROM languages WHERE language_code = p_lang
    UNION ALL
    SELECT l.fallback_code, c.depth + 1 FROM chain c JOIN languages l ON l.language_code = c.code
    WHERE l.fallback_code IS NOT NULL AND c.depth < 5)
  SELECT p_i18n ->> code FROM chain WHERE p_i18n ->> code IS NOT NULL ORDER BY depth LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION fn_ui_bundle(p_lang text, p_namespace text DEFAULT NULL) RETURNS jsonb LANGUAGE sql STABLE AS $$
  WITH RECURSIVE chain(code, depth) AS (
    SELECT language_code, 0 FROM languages WHERE language_code = p_lang
    UNION ALL
    SELECT l.fallback_code, c.depth + 1 FROM chain c JOIN languages l ON l.language_code = c.code
    WHERE l.fallback_code IS NOT NULL AND c.depth < 5),
  picked AS (
    SELECT DISTINCT ON (t.namespace, t.key) t.namespace, t.key, t.value
    FROM ui_translations t JOIN chain c ON c.code = t.language_code
    WHERE p_namespace IS NULL OR t.namespace = p_namespace
    ORDER BY t.namespace, t.key, c.depth)
  SELECT COALESCE(jsonb_object_agg(namespace || '.' || key, value), '{}'::jsonb) FROM picked;
$$;

-- ---------- C. Health content: translation review per language --------
-- text_i18n / label_i18n / title_i18n / body_i18n (001) stay as jsonb: {"ko": "...", "en": "..."}.
CREATE TABLE IF NOT EXISTS questionnaire_version_languages (
  qv_id          uuid NOT NULL REFERENCES questionnaire_versions (qv_id),
  language_code  text NOT NULL REFERENCES languages (language_code),
  translation_status text NOT NULL DEFAULT 'draft' CHECK (translation_status IN ('draft','reviewed','approved')),
  is_validated_instrument boolean NOT NULL DEFAULT false,  -- true ONLY where the source instrument was validated in that language
  translator    text,
  reviewed_by   uuid REFERENCES staff_users (staff_id),
  reviewed_at   timestamptz,
  notes         text,
  PRIMARY KEY (qv_id, language_code),
  CHECK (translation_status <> 'approved' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL))
);
-- Languages a participant may be offered for each questionnaire version
DROP VIEW IF EXISTS v_questionnaire_available_languages;
CREATE VIEW v_questionnaire_available_languages AS
SELECT v.qv_id, v.language_code, v.is_validated_instrument
FROM questionnaire_version_languages v JOIN languages l USING (language_code)
WHERE v.translation_status = 'approved' AND l.is_enabled;

-- Controlled vocabularies for profile fields (education, economic status, device use,
-- purchase intent, timeline, priorities, budget ranges). Frontend stored Korean strings; now codes.
CREATE TABLE IF NOT EXISTS profile_options (
  option_id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid REFERENCES institutions (institution_id),   -- NULL = global; set = market override (budget ranges)
  field_key      text NOT NULL,                      -- gender, education_level, perceived_economic_status, ...
  value_code     text NOT NULL,
  label_i18n     jsonb NOT NULL,
  sort_order     int NOT NULL DEFAULT 0,
  is_active      boolean NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_profile_options
  ON profile_options (COALESCE(institution_id, '00000000-0000-0000-0000-000000000000'::uuid), field_key, value_code);

-- Mini-Cog word list per language (official lists + permission must be confirmed per spec section 16)
CREATE TABLE IF NOT EXISTS cognitive_word_lists (
  list_id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  language_code  text NOT NULL REFERENCES languages (language_code),
  version        text NOT NULL,
  words          jsonb NOT NULL,                     -- [{"word":"...","category":"..."} x3]
  source_reference text,
  permission_status text NOT NULL DEFAULT 'unverified' CHECK (permission_status IN ('unverified','verified')),
  is_active      boolean NOT NULL DEFAULT false,
  UNIQUE (language_code, version),
  CHECK (jsonb_typeof(words) = 'array' AND jsonb_array_length(words) = 3)
);

-- Language-specific audio prompts / instructions (image items are language-neutral and need none)
CREATE TABLE IF NOT EXISTS localized_assets (
  asset_key      text NOT NULL,                      -- e.g. minicog.instructions, minicog.word1
  language_code  text NOT NULL REFERENCES languages (language_code),
  asset_type     text NOT NULL CHECK (asset_type IN ('audio','image','document')),
  storage_reference text NOT NULL,
  PRIMARY KEY (asset_key, language_code)
);

-- Clinics: base row keeps the default-language text; other languages here
CREATE TABLE IF NOT EXISTS care_institution_i18n (
  care_institution_id uuid NOT NULL REFERENCES care_institutions (care_institution_id),
  language_code  text NOT NULL REFERENCES languages (language_code),
  name           text NOT NULL,
  address        text,
  opening_hours  text,
  staff_info     text,
  tags           jsonb,
  PRIMARY KEY (care_institution_id, language_code)
);

-- ---------- D. Fixed wording stored as keys, not text -----------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'sound_tests' AND column_name = 'result_label'
  ) THEN
    ALTER TABLE sound_tests RENAME COLUMN result_label TO result_label_key;
  END IF;
EXCEPTION WHEN OTHERS THEN
  -- ignore
END $$;

DO $$
BEGIN
  ALTER TABLE sound_tests ALTER COLUMN result_label_key SET DEFAULT 'result.sound_reference';
EXCEPTION WHEN OTHERS THEN
  -- ignore
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'screening_results' AND column_name = 'result_label'
  ) THEN
    ALTER TABLE screening_results RENAME COLUMN result_label TO result_label_key;
  END IF;
EXCEPTION WHEN OTHERS THEN
  -- ignore
END $$;

-- Spec-mandated wording. English is the spec's own text (approved); Korean is a DRAFT for professional review.
INSERT INTO ui_translations (language_code, namespace, key, value, status) VALUES
 ('en','result','sound_reference',    'Reference Sound-Perception Screening Result','approved'),
 ('en','result','task_performance',   'Task Performance Results','approved'),
 ('en','result','hearing_summary',    'Hearing Health Screening Result','approved'),
 ('en','result','further_review',     'Further Review Recommended','approved'),
 ('en','result','consult_audiology',  'Consult an Audiology Professional','approved'),
 ('en','result','non_diagnostic',     'This screening is not a diagnosis and does not determine hearing-loss severity or the need for a hearing aid.','approved'),
 ('en','review','not_reviewed',       'Not reviewed','approved'),
 ('en','review','reviewed',           'Reviewed','approved'),
 ('en','review','referred',           'Referred','approved'),
 ('en','dashboard','completed_screenings','Completed Screenings','approved'),
 ('en','dashboard','hearing_followup',    'Hearing: Further Review Recommended','approved'),
 ('en','dashboard','cognitive_followup',  'Cognitive: Follow-up Recommended','approved'),
 ('en','dashboard','hospital_referrals',  'Hospital Referrals','approved'),
 ('en','dashboard','avg_heart_rate',      'Average Heart Rate','approved'),
 ('en','dashboard','avg_hrv',             'Average HRV','approved'),
 ('en','dashboard','avg_daily_steps',     'Average Daily Steps','approved'),
 ('ko','result','sound_reference',    '참고용 소리 인지 선별 결과','draft'),
 ('ko','result','task_performance',   '과제 수행 결과','draft'),
 ('ko','result','further_review',     '추가 확인 권고','draft'),
 ('ko','review','not_reviewed',       '검토 전','draft'),
 ('ko','review','reviewed',           '검토 완료','draft'),
 ('ko','review','referred',           '의뢰됨','draft'),
 ('ko','dashboard','completed_screenings','완료된 선별검사','draft'),
 ('ko','dashboard','hospital_referrals',  '병원 의뢰','draft')
ON CONFLICT (language_code, namespace, key) DO NOTHING;

INSERT INTO profile_options (field_key, value_code, label_i18n, sort_order) VALUES
 ('gender','female','{"ko":"여성","en":"Female"}',1),
 ('gender','male',  '{"ko":"남성","en":"Male"}',2)
ON CONFLICT DO NOTHING;

COMMIT;

-- ##################################################################
-- FILE: oblige_schema_004_mvp_access.sql
-- ##################################################################
-- =====================================================================
-- OBLIGE AI migration 004 : MVP access rules + clinic search
-- Run AFTER 001, 002 and 003.
--
-- WHY: migrations 001-003 create tables but no access rules. Supabase exposes every
--      public table to the browser (anon key), so without this file health data is readable.
--
-- RULES
--  1. Every table is locked by default (Row-Level Security on, no policy = no access).
--  2. The browser (anon) may only INSERT participant-facing rows and READ reference data.
--     It can never read participants, answers, results or consents back.
--  3. Staff read access per institution is NOT included yet (added with the dashboard work).
--  4. Clinic search uses the existing care_institutions table (lat/lng) - no PostGIS needed.
-- =====================================================================
BEGIN;

-- ---------- A. Lock every table in public ------------------------------
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.tablename);
  END LOOP;
END $$;

-- ---------- B. Browser may INSERT participant-facing rows --------------
-- The frontend has no login. Rows are linked by an unguessable participant_id generated in the browser.
-- Insert without RETURNING: the client must not chain .select() on these inserts.
DROP POLICY IF EXISTS ins_participants ON participants;
CREATE POLICY ins_participants ON participants
  FOR INSERT TO anon, authenticated WITH CHECK (institution_id IS NULL);   -- self-service users only

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'participant_demographics','consents','hearing_device_surveys',
    'questionnaire_attempts','question_responses',
    'sound_tests','sound_test_trials',
    'screening_sessions','screening_responses','screening_results','screening_assets']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS ins_%1$s ON %1$I', t);
    EXECUTE format('CREATE POLICY ins_%1$s ON %1$I FOR INSERT TO anon, authenticated WITH CHECK (true)', t);
  END LOOP;
END $$;

-- ---------- C. Browser may READ reference data only --------------------
DROP POLICY IF EXISTS read_languages          ON languages                 ;
CREATE POLICY read_languages          ON languages                  FOR SELECT TO anon, authenticated USING (is_enabled);
DROP POLICY IF EXISTS read_ui_translations    ON ui_translations           ;
CREATE POLICY read_ui_translations    ON ui_translations            FOR SELECT TO anon, authenticated USING (true);   -- UI labels only; health content is gated by questionnaire_version_languages
DROP POLICY IF EXISTS read_questionnaires     ON questionnaires            ;
CREATE POLICY read_questionnaires     ON questionnaires             FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS read_q_versions         ON questionnaire_versions    ;
CREATE POLICY read_q_versions         ON questionnaire_versions     FOR SELECT TO anon, authenticated USING (is_active);
DROP POLICY IF EXISTS read_questions          ON questions                 ;
CREATE POLICY read_questions          ON questions                  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM questionnaire_versions v WHERE v.qv_id = questions.qv_id AND v.is_active));
DROP POLICY IF EXISTS read_question_options   ON question_options          ;
CREATE POLICY read_question_options   ON question_options           FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS read_qv_languages       ON questionnaire_version_languages;
CREATE POLICY read_qv_languages       ON questionnaire_version_languages FOR SELECT TO anon, authenticated USING (translation_status = 'approved');
DROP POLICY IF EXISTS read_consent_documents  ON consent_documents         ;
CREATE POLICY read_consent_documents  ON consent_documents          FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS read_profile_options    ON profile_options           ;
CREATE POLICY read_profile_options    ON profile_options            FOR SELECT TO anon, authenticated USING (is_active);
DROP POLICY IF EXISTS read_care_institutions  ON care_institutions         ;
CREATE POLICY read_care_institutions  ON care_institutions          FOR SELECT TO anon, authenticated USING (is_active);
DROP POLICY IF EXISTS read_care_inst_i18n     ON care_institution_i18n     ;
CREATE POLICY read_care_inst_i18n     ON care_institution_i18n      FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS read_cog_item_sets      ON cognitive_item_sets       ;
CREATE POLICY read_cog_item_sets      ON cognitive_item_sets        FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS read_cog_items          ON cognitive_items           ;
CREATE POLICY read_cog_items          ON cognitive_items            FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS read_cog_word_lists     ON cognitive_word_lists      ;
CREATE POLICY read_cog_word_lists     ON cognitive_word_lists       FOR SELECT TO anon, authenticated USING (is_active);
DROP POLICY IF EXISTS read_localized_assets   ON localized_assets          ;
CREATE POLICY read_localized_assets   ON localized_assets           FOR SELECT TO anon, authenticated USING (true);
-- scoring_rules, staff_users, audit_log, deletion_requests, reports, referrals ... stay closed.

-- Views run as their owner and would bypass the rules above. Make them obey the caller's access.
ALTER VIEW v_wearable_consented                SET (security_invoker = true);
ALTER VIEW v_questionnaire_available_languages SET (security_invoker = true);

-- ---------- D. Clinic search (replaces get_nearby_clinics / PostGIS) ----
DO $migration$
BEGIN
  DROP FUNCTION IF EXISTS fn_nearby_care_institutions(double precision, double precision, double precision, text);
  CREATE FUNCTION fn_nearby_care_institutions(
    p_lat double precision,
    p_lng double precision,
    p_radius_km double precision DEFAULT 5,
    p_category text DEFAULT NULL           -- ent | hearing_aid_center | auditory_rehab | tinnitus_counseling
  ) RETURNS TABLE (
    care_institution_id uuid, name text, category text, address text, phone text,
    rating numeric, reviews_count integer, lat numeric, lng numeric,
    opening_hours text, tags text[], staff_info text,
    distance_km double precision
  ) LANGUAGE sql STABLE AS $$
    SELECT x.* FROM (
      SELECT c.care_institution_id, c.name, c.category, c.address, c.phone,
             c.rating, c.reviews_count, c.lat, c.lng,
             c.opening_hours, c.tags, c.staff_info,
             round((6371 * 2 * asin(least(1, sqrt(
               power(sin(radians(c.lat::double precision - p_lat) / 2), 2) +
               cos(radians(p_lat)) * cos(radians(c.lat::double precision)) *
               power(sin(radians(c.lng::double precision - p_lng) / 2), 2)))))::numeric, 2)::double precision AS distance_km
      FROM care_institutions c
      WHERE c.is_active AND c.lat IS NOT NULL AND c.lng IS NOT NULL
        AND (p_category IS NULL OR c.category = p_category)
    ) x
    WHERE x.distance_km <= p_radius_km
    ORDER BY x.distance_km;
  $$;
END $migration$;

-- ---------- E. Private storage for clock drawings ----------------------
DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (id, name, public) VALUES ('screening-assets', 'screening-assets', false)
      ON CONFLICT (id) DO UPDATE SET public = false;
    EXECUTE $p$DROP POLICY IF EXISTS screening_assets_insert ON storage.objects$p$;
    EXECUTE $p$CREATE POLICY screening_assets_insert ON storage.objects FOR INSERT TO anon, authenticated
                WITH CHECK (bucket_id = 'screening-assets')$p$;
  END IF;
END $$;

-- ---------- F. Approved consent texts (terms of service & research use) ----
INSERT INTO consent_documents (consent_type, version, body_i18n, retention_period) VALUES
  ('terms',        '1.0', '{"ko":"본 서비스(오블리주 AI 청각 및 인지 선별검사)는 웰니스 선별 목적으로만 제공되며, 의학적 진단이나 청력 손실 정도를 판단하지 않습니다. 수집된 개인정보는 선별 결과 제공 및 케어 연계 목적으로만 사용되며, 개인정보보호법(PIPA) 및 해당 데이터보호법령에 따라 처리됩니다. 귀하는 언제든지 개인정보 삭제를 요청할 수 있습니다. 본 선별 결과는 의료적 진단을 대체할 수 없으며, 증상이나 우려 사항이 있는 경우 이비인후과 전문의 또는 청능사와의 상담을 권장합니다.","en":"This service (Oblige AI Hearing & Cognitive Screening) is provided for wellness screening purposes only and does not constitute medical diagnosis or determine the degree of hearing loss. Collected personal information is used solely for providing screening results and care referrals, and is processed in accordance with PIPA and applicable data protection laws. You may request deletion of your personal information at any time. Screening results do not substitute for medical diagnosis; if you have symptoms or concerns, consultation with an ENT specialist or audiologist is recommended."}','3 years'),
  ('research_use', '1.0', '{"ko":"연구 및 통계 목적의 비식별 데이터 활용에 동의합니다. 수집된 데이터는 비식별 처리되어 통계 분석 및 서비스 개선을 위해 사용되며, 개인을 식별할 수 있는 정보는 포함되지 않습니다. 연구 목적의 데이터 이용은 별도 동의를 받아 진행되며, 익명화된 형태로만 사용됩니다.","en":"Consent to use of de-identified data for research and statistical purposes. Collected data is de-identified and used for statistical analysis and service improvement only, without any personally identifiable information. Research use of data requires separate consent and is used only in anonymized form."}','5 years')
ON CONFLICT (consent_type, version) DO NOTHING;

-- ---------- Seed adult questionnaire reference data (required for Step 2) ----------
INSERT INTO questionnaires (questionnaire_id, target_age_group, min_age_months, max_age_months, respondent)
VALUES ('adult', 'adult', NULL, NULL, '본인')
ON CONFLICT (questionnaire_id) DO NOTHING;

WITH v AS (
  INSERT INTO questionnaire_versions (questionnaire_id, version, title_i18n, source_reference, item_count, permission_status, is_active)
  VALUES (
    'adult',
    '1.0',
    '{"ko": "성인·노인 청각 문진 (KHHIE 기반 41문항)", "en": "Adult·Senior Hearing Questionnaire (KHHIE-based 41 items)"}',
    'Koo, H.-R., & Kim, J.-S. (2000). Test–retest reliability of the Korean Hearing Handicap Inventory for the Elderly (KHHIE). Korean Journal of Communication Disorders, 5(1), 133–154.',
    41,
    'verified',
    true
  )
  ON CONFLICT (questionnaire_id, version) DO NOTHING
  RETURNING qv_id
)
INSERT INTO questions (qv_id, item_number, domain, text_i18n, is_required, depends_on_item, depends_on_value)
SELECT v.qv_id, q.item_number, q.domain, q.text_i18n::jsonb, true, NULL, NULL
FROM v,
(VALUES
  (1, '사회·정서적 영향', '{"ko": "난청 때문에 전화 통화하기가 불편하십니까?"}'),
  (2, '사회·정서적 영향', '{"ko": "난청 때문에 낯선 사람을 만나거나 집에 누가 오면 싫으십니까?"}'),
  (3, '사회·정서적 영향', '{"ko": "친척, 친구 또는 이웃과 만나는 것을 회피하십니까?"}'),
  (4, '사회·정서적 영향', '{"ko": "사회적 모임에 참여하는 것이 어렵습니까?"}'),
  (5, '사회·정서적 영향', '{"ko": "난청 때문에 본인의 성격이 부정적으로 변했다고 느끼십니까?"}'),
  (6, '사회·정서적 영향', '{"ko": "병원이나 관공서에서 상담 내용을 알아듣기 어렵습니까?"}'),
  (7, '청력 손실의 영향', '{"ko": "모임이나 잔치에서 여러 사람과 대화하기 어렵습니까?"}'),
  (8, '청력 손실의 영향', '{"ko": "난청 때문에 짜증이 나거나 자신이 바보같이 느껴집니까?"}'),
  (9, '청력 손실의 영향', '{"ko": "다른 사람이 작은 목소리로 속삭이거나 대화할 때 듣기 어렵습니까?"}'),
  (10, '청력 손실의 영향', '{"ko": "TV를 보거나 라디오를 들을 때 내용을 이해하기 어렵습니까?"}'),
  (11, '청력 손실의 영향', '{"ko": "식당에서 대화할 때 어렵습니까?"}'),
  (12, '청력 손실의 영향', '{"ko": "강당이나 종교시설 등 넓은 장소에서 강의나 설교 내용을 알아듣기 어렵습니까?"}'),
  (13, '청력 손실의 영향', '{"ko": "넓은 장소에서 일대일로 대화할 때 듣기 어렵습니까?"}'),
  (14, '난청에 대한 대처 및 인식', '{"ko": "여러 사람과 대화할 때 엉뚱한 말로 실수할까 봐 말하기가 두렵습니까?"}'),
  (15, '난청에 대한 대처 및 인식', '{"ko": "난청이 있어도 다른 사람의 도움이 필요하지 않다고 느끼십니까?"}'),
  (16, '난청에 대한 대처 및 인식', '{"ko": "다른 사람의 말을 잘 알아듣지 못해 본인 이야기만 하십니까?"}'),
  (17, '난청에 대한 대처 및 인식', '{"ko": "난청이 있어도 자신 있고 당당하게 생활하십니까?"}'),
  (18, '난청에 대한 대처 및 인식', '{"ko": "본인에게 난청이 있다는 사실을 다른 사람에게 알리기 싫습니까?"}'),
  (19, '주변 사람의 이해 및 의사소통', '{"ko": "난청 때문에 가족이 화를 내거나 다툰 적이 있습니까?"}'),
  (20, '주변 사람의 이해 및 의사소통', '{"ko": "가족, 친지 또는 주변 사람들과 대화할 때 긴장되십니까?"}'),
  (21, '주변 사람의 이해 및 의사소통', '{"ko": "TV나 라디오를 너무 크게 들어 주변 사람과 다툰 적이 있습니까?"}'),
  (22, '주변 사람의 이해 및 의사소통', '{"ko": "가족이나 친지들이 당신의 말을 듣고 이해하는 데 어려움을 겪습니까?"}'),
  (23, '주변 사람의 이해 및 의사소통', '{"ko": "가족과 친지들이 당신의 난청을 잘 이해해 줍니까?"}'),
  (24, '보청기에 대한 인식 및 사용 경험', '{"ko": "보청기를 착용한 후 물 내리는 소리나 식기 부딪히는 소리 등 주변 소리가 크게 들려 불편하십니까?"}'),
  (25, '보청기에 대한 인식 및 사용 경험', '{"ko": "보청기를 착용하면 더 늙어 보인다고 느끼십니까?"}'),
  (26, '보청기에 대한 인식 및 사용 경험', '{"ko": "보청기를 착용한 모습을 다른 사람이 볼까 봐 두렵습니까?"}'),
  (27, '보청기에 대한 인식 및 사용 경험', '{"ko": "난청 때문에 보청기 착용이 필요하다고 느끼십니까?"}'),
  (28, '보청기에 대한 인식 및 사용 경험', '{"ko": "보청기 착용에 대해 다른 사람이 이야기하면 기분이 나쁩니까?"}'),
  (29, '보청기에 대한 인식 및 사용 경험', '{"ko": "보청기를 착용하면 다른 사람들이 당신을 무시하거나 낮춰 본다고 느끼십니까?"}'),
  (30, '보청기에 대한 인식 및 사용 경험', '{"ko": "보청기 착용에 불만족스럽습니까?"}'),
  (31, '양쪽 귀의 청력 차이', '{"ko": "왼쪽 귀와 오른쪽 귀 중 어느 쪽이 더 잘 들립니까?"}'),
  (32, '양쪽 귀의 청력 차이', '{"ko": "오른쪽 귀에 청력 문제가 있다고 느끼십니까?"}'),
  (33, '양쪽 귀의 청력 차이', '{"ko": "왼쪽 귀에 청력 문제가 있다고 느끼십니까?"}'),
  (34, '양쪽 귀의 청력 차이', '{"ko": "양쪽 귀의 청력 손실 정도가 비슷하다고 생각하십니까?"}'),
  (35, '소리 주파수 및 귀 질환 이력', '{"ko": "높은 음의 소리를 듣는 데 어려움을 느끼십니까? (예: 여성이나 어린이의 목소리)"}'),
  (36, '소리 주파수 및 귀 질환 이력', '{"ko": "중저음 소리를 듣는 데 어려움을 느끼십니까? (예: 남성의 목소리, 저음 악기 소리)"}'),
  (37, '소리 주파수 및 귀 질환 이력', '{"ko": "과거에 중이염을 진단받은 적이 있습니까?"}'),
  (38, '소리 주파수 및 귀 질환 이력', '{"ko": "고막이 파열된 적이 있습니까?"}'),
  (39, '소리 주파수 및 귀 질환 이력', '{"ko": "귀에서 물이나 분비물이 나온 적이 있습니까?"}'),
  (40, '보청기 필요성', '{"ko": "청력 손실로 일상적인 대화에 어려움을 겪고 있다고 느끼십니까?"}'),
  (41, '보청기 필요성', '{"ko": "보청기가 청력 문제 해결에 도움이 될 것이라고 생각하십니까?"}')
) AS q(item_number, domain, text_i18n)
ON CONFLICT (qv_id, item_number) DO NOTHING;

-- Options for adult Q31 (ear comparison)
WITH q31 AS (
  SELECT question_id FROM questions WHERE item_number = 31
)
INSERT INTO question_options (question_id, value_code, label_i18n, sort_order)
SELECT q31.question_id, q.value_code, q.label_i18n::jsonb, q.sort_order
FROM q31,
(VALUES
  ('both_similar', '{"ko": "양쪽 비슷함", "en": "Both ears similar"}', 1),
  ('right_better', '{"ko": "오른쪽이 더 잘 들림", "en": "Right ear better"}', 2),
  ('left_better', '{"ko": "왼쪽이 더 잘 들림", "en": "Left ear better"}', 3),
  ('dont_know', '{"ko": "잘 모르겠음", "en": "Don''t know"}', 4)
) AS q(value_code, label_i18n, sort_order)
WHERE NOT EXISTS (
  SELECT 1 FROM question_options qo WHERE qo.question_id = q31.question_id AND qo.value_code = q.value_code
);

-- ---------- Seed care institutions from src/data/clinics.ts ----------
DELETE FROM care_institutions;
INSERT INTO care_institutions (name, category, address, phone, rating, reviews_count, lat, lng, opening_hours, tags, staff_info, is_active)
VALUES
  ('서울청력센터 이비인후과', 'ent', '서울특별시 서초구 강남대로 381, 두산베어스텔 4층', '02-532-8275', 4.8, 125, 37.4981, 127.0276, '평일 09:00 ~ 18:30 (토요일 09:00 ~ 14:00)', ARRAY['정밀청력검사','이명 상담','보청기 처방','어지럼증 클리닉'], '이비인후과 전문의 2인 상주 (대한이과학회 정회원)', true),
  ('맑은소리 청각재활 & 보청기센터', 'hearing_aid_center', '서울특별시 서초구 서초중앙로 125, 로얄빌딩 3층', '02-588-1990', 4.6, 89, 37.4925, 127.0142, '평일 09:30 ~ 18:00 (사전예약제)', ARRAY['보청기 적합 피팅','무료 청력평가','실이측정(REM)','사후관리'], '청능사 전문인증 1급 청능사 직접 상담', true),
  ('연세이비인후과의원 청각재활클리닉', 'ent', '서울특별시 강남구 테헤란로 115, 삼원빌딩 5층', '02-555-7582', 4.9, 204, 37.4998, 127.0321, '평일 09:00 ~ 19:00 (점심시간 13:00~14:00)', ARRAY['청각유발전위(ABR)','유소아 청력정밀검사','급성난청 골든타임'], '대학병원 외래교수 출신 청각 전문의', true),
  ('다온 청각언어재활센터', 'auditory_rehab', '서울특별시 강남구 역삼로 180, 정일빌딩 2층', '02-567-3310', 4.7, 64, 37.4938, 127.0385, '평일 10:00 ~ 19:00 (토요일 09:30 ~ 15:00)', ARRAY['청능훈련 프로그램','언어발달 촉진','인공와우 매핑 지원','아동 청각상담'], '언어재활사 1급, 청능치료 전문', true),
  ('소리숲 이명·난청 전문상담센터', 'tinnitus_counseling', '서울특별시 송파구 올림픽로 289, 시그마타워 6층', '02-414-9119', 4.8, 142, 37.5146, 127.1059, '평일 09:00 ~ 18:00', ARRAY['이명재훈련치료(TRT)','사운드 테라피','인지행동치료 연계','심리상담'], '청각심리학 및 이명케어 전문 연구원 상주', true),
  ('오티콘·포낙 공인 프리미엄 보청기연구소', 'hearing_aid_center', '서울특별시 마포구 마포대로 63-1, 신보빌딩 7층', '02-717-0099', 4.9, 178, 37.5412, 126.9472, '월~금 09:00 ~ 18:00, 토 09:00 ~ 14:00', ARRAY['세계 6대 브랜드 비교','30일 무료 체험','국가지원금(보조금) 신청 대행'], '보청기 적합 전문 청능평가팀 운영', true);

-- ---------- Seed ui_translations from src/data/translations.ts ----------
DELETE FROM ui_translations;
INSERT INTO ui_translations (language_code, namespace, key, value, status) VALUES
  -- KOREAN
  ('ko', 'stepTitles', '0', '기본정보', 'approved'),
  ('ko', 'stepTitles', '1', '청각문진', 'approved'),
  ('ko', 'stepTitles', '2', '소리선별', 'approved'),
  ('ko', 'stepTitles', '3', '인지검사', 'approved'),
  ('ko', 'stepTitles', '4', '검사결과', 'approved'),
  ('ko', 'stepTitles', '5', '기관추천', 'approved'),
  ('ko', 'stepTitles', '6', '공유·관리', 'approved'),
  ('ko', 'buttons', 'next', '다음 단계', 'approved'),
  ('ko', 'buttons', 'prev', '이전 단계', 'approved'),
  ('ko', 'buttons', 'start', '선택한 언어로 시작하기', 'approved'),
  ('ko', 'buttons', 'confirm', '확인', 'approved'),
  ('ko', 'buttons', 'cancel', '취소', 'approved'),
  ('ko', 'buttons', 'savePdf', 'PDF 결과 리포트 저장 / 인쇄', 'approved'),
  ('ko', 'buttons', 'share', '결과 공유하기', 'approved'),
  ('ko', 'buttons', 'soundHeard', '소리가 들려요 (인식)', 'approved'),
  ('ko', 'buttons', 'soundMissed', '잘 안 들려요 (미흡)', 'approved'),
  ('ko', 'buttons', 'listenSound', '소리 듣기 (클릭)', 'approved'),
  ('ko', 'buttons', 'clockComplete', '시계 그리기 완료 (자동 다음 이동)', 'approved'),
  ('ko', 'buttons', 'sampleComplete', '예시 완성', 'approved'),
  ('ko', 'buttons', 'clear', '지우기', 'approved'),
  ('ko', 'buttons', 'fillHealthy', '건강 기준 일괄 응답 채우기', 'approved'),
  ('ko', 'buttons', 'restart', '새로운 검사 시작하기', 'approved'),
  ('ko', 'buttons', 'subscribeMonthly', '매달 1회 카카오톡, 라인, 왓츠앱을 통해 자동검사링크 받아보기', 'approved'),
  ('ko', 'buttons', 'connectOblige', '오블리주 바이오 헬스케어 계정 연결하기', 'approved'),
  ('ko', 'buttons', 'findWay', '길찾기', 'approved'),
  ('ko', 'buttons', 'bookAppointment', '예약하기', 'approved'),
  ('ko', 'banners', 'step1Title', '사전동의 및 기본 인구통계 조사', 'approved'),
  ('ko', 'banners', 'step1Sub', '안전하고 정밀한 청각 및 인지 웰니스 분석을 위해 필수 동의와 기본 설문을 진행합니다.', 'approved'),
  ('ko', 'banners', 'step2Title', '연령별 임상 표준 청각 위험 문진', 'approved'),
  ('ko', 'banners', 'step3Title', '소리 인지 반응 선별 검사', 'approved'),
  ('ko', 'banners', 'step3Sub', '40, 50, 60, 70 순으로 500, 1,000, 2,000, 3,000, 4,000, 5,000 순서대로 소리를 들려드립니다.', 'approved'),
  ('ko', 'banners', 'step4Title', '신경인지기능 선별 검사 (Mini-Cog & 패턴)', 'approved'),
  ('ko', 'banners', 'step4Sub', '시계 그리기, 도형 패턴 맞추기 4문항, 단어 지연 회상 과제를 차례대로 수행합니다.', 'approved'),
  ('ko', 'banners', 'step5Title', '통합 검사 결과 리포트 (6.3 임상 규정)', 'approved'),
  ('ko', 'banners', 'step6Title', '주변 청각케어 전문기관 추천', 'approved'),
  ('ko', 'banners', 'step7Title', '결과 공유 및 정기 사후관리', 'approved'),
  ('ko', 'labels', 'soundVolumeStep', '테스트 음량 단계', 'approved'),
  ('ko', 'labels', 'soundPerceptionResponse', '소리 인지 반응', 'approved'),
  ('ko', 'labels', 'earRight', '오른쪽 귀 (우측)', 'approved'),
  ('ko', 'labels', 'earLeft', '왼쪽 귀 (좌측)', 'approved'),
  ('ko', 'labels', 'hearingCareIndex', '청각 케어 지수', 'approved'),
  ('ko', 'labels', 'cognitiveHealthIndex', '인지 건강 지수', 'approved'),
  ('ko', 'labels', 'audioWellnessLevel', '오디오 웰니스 레벨', 'approved'),
  ('ko', 'labels', 'monthlyLinkTitle', '매달 1회 카카오톡, 라인, 왓츠앱 자동검사링크 신청', 'approved'),
  ('ko', 'labels', 'retestReminderTitle', '정기 재검사 알림 주기 설정', 'approved'),
  ('ko', 'labels', 'oneMonth', '1달', 'approved'),
  ('ko', 'labels', 'threeMonths', '3달', 'approved'),
  ('ko', 'labels', 'sixMonths', '6개월', 'approved'),
  ('ko', 'labels', 'underConstructionTitle', '서비스 준비 중', 'approved'),
  ('ko', 'labels', 'underConstructionMsg', '보다 편리한 전문의 실시간 예약 서비스를 위해 시스템을 준비 중입니다.', 'approved'),
  -- ENGLISH
  ('en', 'stepTitles', '0', 'Profile', 'approved'),
  ('en', 'stepTitles', '1', 'Hearing Survey', 'approved'),
  ('en', 'stepTitles', '2', 'Sound Test', 'approved'),
  ('en', 'stepTitles', '3', 'Cognitive', 'approved'),
  ('en', 'stepTitles', '4', 'Results', 'approved'),
  ('en', 'stepTitles', '5', 'Clinics', 'approved'),
  ('en', 'stepTitles', '6', 'Share & Care', 'approved'),
  ('en', 'buttons', 'next', 'Next Step', 'approved'),
  ('en', 'buttons', 'prev', 'Previous Step', 'approved'),
  ('en', 'buttons', 'start', 'Start with English', 'approved'),
  ('en', 'buttons', 'confirm', 'Confirm', 'approved'),
  ('en', 'buttons', 'cancel', 'Cancel', 'approved'),
  ('en', 'buttons', 'savePdf', 'Save / Print PDF Report', 'approved'),
  ('en', 'buttons', 'share', 'Share Results', 'approved'),
  ('en', 'buttons', 'soundHeard', 'I Hear It (Detected)', 'approved'),
  ('en', 'buttons', 'soundMissed', 'Cannot Hear (Missed)', 'approved'),
  ('en', 'buttons', 'listenSound', 'Play Sound (Click)', 'approved'),
  ('en', 'buttons', 'clockComplete', 'Clock Drawing Complete (Auto Next)', 'approved'),
  ('en', 'buttons', 'sampleComplete', 'Sample Clock', 'approved'),
  ('en', 'buttons', 'clear', 'Clear', 'approved'),
  ('en', 'buttons', 'fillHealthy', 'Fill with Standard Healthy Answers', 'approved'),
  ('en', 'buttons', 'restart', 'Start New Assessment', 'approved'),
  ('en', 'buttons', 'subscribeMonthly', 'Receive Monthly Test Link via KakaoTalk, LINE, WhatsApp', 'approved'),
  ('en', 'buttons', 'connectOblige', 'Connect Oblige Bio Healthcare Account', 'approved'),
  ('en', 'buttons', 'findWay', 'Directions', 'approved'),
  ('en', 'buttons', 'bookAppointment', 'Book Visit', 'approved'),
  ('en', 'banners', 'step1Title', 'Consent & Demographic Profile', 'approved'),
  ('en', 'banners', 'step1Sub', 'Please review informed consent terms and profile details for your hearing & cognitive screening.', 'approved'),
  ('en', 'banners', 'step2Title', 'Clinical Standard Hearing Risk Questionnaire', 'approved'),
  ('en', 'banners', 'step3Title', 'Sound Perception Response Screening', 'approved'),
  ('en', 'banners', 'step3Sub', 'Testing volume levels 40, 50, 60, 70 across 500, 1,000, 2,000, 3,000, 4,000, 5,000 in sequence.', 'approved'),
  ('en', 'banners', 'step4Title', 'Neurocognitive Screening (Mini-Cog & Pattern Matching)', 'approved'),
  ('en', 'banners', 'step4Sub', 'Complete the clock drawing, 4 pattern matching puzzles, and delayed word recall task.', 'approved'),
  ('en', 'banners', 'step5Title', 'Integrated Screening Report (Section 6.3 Standards)', 'approved'),
  ('en', 'banners', 'step6Title', 'Recommended Hearing Care Clinics Nearby', 'approved'),
  ('en', 'banners', 'step7Title', 'Share Results & Follow-up Care', 'approved'),
  ('en', 'labels', 'soundVolumeStep', 'Test Volume Level', 'approved'),
  ('en', 'labels', 'soundPerceptionResponse', 'Sound Perception Response', 'approved'),
  ('en', 'labels', 'earRight', 'Right Ear', 'approved'),
  ('en', 'labels', 'earLeft', 'Left Ear', 'approved'),
  ('en', 'labels', 'hearingCareIndex', 'Hearing Care Index', 'approved'),
  ('en', 'labels', 'cognitiveHealthIndex', 'Cognitive Health Index', 'approved'),
  ('en', 'labels', 'audioWellnessLevel', 'Audio Wellness Level', 'approved'),
  ('en', 'labels', 'monthlyLinkTitle', 'Monthly Automated Screening Link via Kakao, LINE, WhatsApp', 'approved'),
  ('en', 'labels', 'retestReminderTitle', 'Set Periodic Re-examination Reminder', 'approved'),
  ('en', 'labels', 'oneMonth', '1 Month', 'approved'),
  ('en', 'labels', 'threeMonths', '3 Months', 'approved'),
  ('en', 'labels', 'sixMonths', '6 Months', 'approved'),
  ('en', 'labels', 'underConstructionTitle', 'Service Under Preparation', 'approved'),
  ('en', 'labels', 'underConstructionMsg', 'Real-time specialist appointment service is currently under preparation.', 'approved'),
  -- JAPANESE
  ('ja', 'stepTitles', '0', '基本情報', 'approved'),
  ('ja', 'stepTitles', '1', '聴覚問診', 'approved'),
  ('ja', 'stepTitles', '2', '音選別', 'approved'),
  ('ja', 'stepTitles', '3', '認知検査', 'approved'),
  ('ja', 'stepTitles', '4', '検査結果', 'approved'),
  ('ja', 'stepTitles', '5', '施設推薦', 'approved'),
  ('ja', 'stepTitles', '6', '共有・管理', 'approved'),
  ('ja', 'buttons', 'next', '次のステップ', 'approved'),
  ('ja', 'buttons', 'prev', '前のステップ', 'approved'),
  ('ja', 'buttons', 'start', '日本語で始める', 'approved'),
  ('ja', 'buttons', 'confirm', '確認', 'approved'),
  ('ja', 'buttons', 'cancel', 'キャンセル', 'approved'),
  ('ja', 'buttons', 'savePdf', 'PDFレポート保存 / 印刷', 'approved'),
  ('ja', 'buttons', 'share', '結果を共有', 'approved'),
  ('ja', 'buttons', 'soundHeard', '聞こえます（認識）', 'approved'),
  ('ja', 'buttons', 'soundMissed', '聞こえません（未認識）', 'approved'),
  ('ja', 'buttons', 'listenSound', '音を聞く（クリック）', 'approved'),
  ('ja', 'buttons', 'clockComplete', '時計描画完了（自動遷移）', 'approved'),
  ('ja', 'buttons', 'sampleComplete', '見本入力', 'approved'),
  ('ja', 'buttons', 'clear', '消去', 'approved'),
  ('ja', 'buttons', 'fillHealthy', '正常基準で一括入力', 'approved'),
  ('ja', 'buttons', 'restart', '新しい検査を開始', 'approved'),
  ('ja', 'buttons', 'subscribeMonthly', 'KakaoTalk・LINE・WhatsAppで毎月検査リンクを受信', 'approved'),
  ('ja', 'buttons', 'connectOblige', 'Oblige Bio Healthcareアカウント連携', 'approved'),
  ('ja', 'buttons', 'findWay', '道案内', 'approved'),
  ('ja', 'buttons', 'bookAppointment', '予約する', 'approved'),
  ('ja', 'banners', 'step1Title', '同意事項および基本プロフィール', 'approved'),
  ('ja', 'banners', 'step1Sub', '正確な聴覚および認知ウェルネス分析のため、基本情報の入力と同意をお願いします。', 'approved'),
  ('ja', 'banners', 'step2Title', '年齢別標準聴覚リスク問診', 'approved'),
  ('ja', 'banners', 'step3Title', '音知覚反応スクリーニング検査', 'approved'),
  ('ja', 'banners', 'step3Sub', '音量40, 50, 60, 70の順で、500, 1,000, 2,000, 3,000, 4,000, 5,000の音を順次検査します。', 'approved'),
  ('ja', 'banners', 'step4Title', '認知機能スクリーニング（時計描画・図形照合）', 'approved'),
  ('ja', 'banners', 'step4Sub', '時計描画、図形パズル4問、単語想起課題を順番に行います。', 'approved'),
  ('ja', 'banners', 'step5Title', '総合検査結果レポート（6.3臨床基準準拠）', 'approved'),
  ('ja', 'banners', 'step6Title', '周辺聴覚ケア専門機関の推奨', 'approved'),
  ('ja', 'banners', 'step7Title', '結果共有および定期アフターケア', 'approved'),
  ('ja', 'labels', 'soundVolumeStep', 'テスト音量段階', 'approved'),
  ('ja', 'labels', 'soundPerceptionResponse', '音知覚反応', 'approved'),
  ('ja', 'labels', 'earRight', '右耳', 'approved'),
  ('ja', 'labels', 'earLeft', '左耳', 'approved'),
  ('ja', 'labels', 'hearingCareIndex', '聴覚ケア指数', 'approved'),
  ('ja', 'labels', 'cognitiveHealthIndex', '認知健康指数', 'approved'),
  ('ja', 'labels', 'audioWellnessLevel', 'オーディオウェルネスレベル', 'approved'),
  ('ja', 'labels', 'monthlyLinkTitle', 'KakaoTalk・LINE・WhatsApp 月1回自動検査リンク申請', 'approved'),
  ('ja', 'labels', 'retestReminderTitle', '定期再検査リマインダー設定', 'approved'),
  ('ja', 'labels', 'oneMonth', '1ヶ月', 'approved'),
  ('ja', 'labels', 'threeMonths', '3ヶ月', 'approved'),
  ('ja', 'labels', 'sixMonths', '6ヶ月', 'approved'),
  ('ja', 'labels', 'underConstructionTitle', 'サービス準備中', 'approved'),
  ('ja', 'labels', 'underConstructionMsg', '専門医リアルタイム予約システムを準備中です。', 'approved'),
  -- CHINESE
  ('zh', 'stepTitles', '0', '基本信息', 'approved'),
  ('zh', 'stepTitles', '1', '听力问诊', 'approved'),
  ('zh', 'stepTitles', '2', '声音筛查', 'approved'),
  ('zh', 'stepTitles', '3', '认知测试', 'approved'),
  ('zh', 'stepTitles', '4', '检查结果', 'approved'),
  ('zh', 'stepTitles', '5', '机构推荐', 'approved'),
  ('zh', 'stepTitles', '6', '分享管理', 'approved'),
  ('zh', 'buttons', 'next', '下一步', 'approved'),
  ('zh', 'buttons', 'prev', '上一步', 'approved'),
  ('zh', 'buttons', 'start', '以中文开始', 'approved'),
  ('zh', 'buttons', 'confirm', '确认', 'approved'),
  ('zh', 'buttons', 'cancel', '取消', 'approved'),
  ('zh', 'buttons', 'savePdf', '保存 / 打印 PDF 报告', 'approved'),
  ('zh', 'buttons', 'share', '分享结果', 'approved'),
  ('zh', 'buttons', 'soundHeard', '能听到（已感知）', 'approved'),
  ('zh', 'buttons', 'soundMissed', '听不清（未感知）', 'approved'),
  ('zh', 'buttons', 'listenSound', '试听声音（点击）', 'approved'),
  ('zh', 'buttons', 'clockComplete', '画钟完成（自动进入下一题）', 'approved'),
  ('zh', 'buttons', 'sampleComplete', '标准示例', 'approved'),
  ('zh', 'buttons', 'clear', '清除', 'approved'),
  ('zh', 'buttons', 'fillHealthy', '一键填充健康基准答案', 'approved'),
  ('zh', 'buttons', 'restart', '重新开始测试', 'approved'),
  ('zh', 'buttons', 'subscribeMonthly', '通过KakaoTalk、LINE、WhatsApp每月接收自动测试链接', 'approved'),
  ('zh', 'buttons', 'connectOblige', '连接 Oblige Bio Healthcare 账号', 'approved'),
  ('zh', 'buttons', 'findWay', '导航路线', 'approved'),
  ('zh', 'buttons', 'bookAppointment', '在线预约', 'approved'),
  ('zh', 'banners', 'step1Title', '个人知情同意与基本信息登记', 'approved'),
  ('zh', 'banners', 'step1Sub', '为进行精准的听力与认知健康筛查，请确认知情同意书并填写基本信息。', 'approved'),
  ('zh', 'banners', 'step2Title', '临床标准分龄听力风险问卷', 'approved'),
  ('zh', 'banners', 'step3Title', '声音感知反应筛查测试', 'approved'),
  ('zh', 'banners', 'step3Sub', '音量按40, 50, 60, 70顺序，音调按500, 1000, 2000, 3000, 4000, 5000依序进行测试。', 'approved'),
  ('zh', 'banners', 'step4Title', '神经认知功能筛查（画钟测试与图案匹配）', 'approved'),
  ('zh', 'banners', 'step4Sub', '依次完成画钟测试、4道图案匹配选择题及词语延迟回忆任务。', 'approved'),
  ('zh', 'banners', 'step5Title', '综合检测报告（符合6.3临床规范）', 'approved'),
  ('zh', 'banners', 'step6Title', '周边专业听力康复机构推荐', 'approved'),
  ('zh', 'banners', 'step7Title', '报告分享与随访健康管理', 'approved'),
  ('zh', 'labels', 'soundVolumeStep', '测试音量等级', 'approved'),
  ('zh', 'labels', 'soundPerceptionResponse', '声音感知反应', 'approved'),
  ('zh', 'labels', 'earRight', '右耳', 'approved'),
  ('zh', 'labels', 'earLeft', '左耳', 'approved'),
  ('zh', 'labels', 'hearingCareIndex', '听力健康指数', 'approved'),
  ('zh', 'labels', 'cognitiveHealthIndex', '认知健康指数', 'approved'),
  ('zh', 'labels', 'audioWellnessLevel', '音频健康等级', 'approved'),
  ('zh', 'labels', 'monthlyLinkTitle', '申请每月一次 KakaoTalk / LINE / WhatsApp 自动测试链接', 'approved'),
  ('zh', 'labels', 'retestReminderTitle', '设置定期复查提醒周期', 'approved'),
  ('zh', 'labels', 'oneMonth', '1个月', 'approved'),
  ('zh', 'labels', 'threeMonths', '3个月', 'approved'),
  ('zh', 'labels', 'sixMonths', '6个月', 'approved'),
  ('zh', 'labels', 'underConstructionTitle', '服务筹备中', 'approved'),
  ('zh', 'labels', 'underConstructionMsg', '实时专家就诊预约系统正在完善中，敬请期待。', 'approved'),
  -- THAI
  ('th', 'stepTitles', '0', 'ข้อมูล', 'approved'),
  ('th', 'stepTitles', '1', 'แบบสอบถาม', 'approved'),
  ('th', 'stepTitles', '2', 'ทดสอบเสียง', 'approved'),
  ('th', 'stepTitles', '3', 'ความรู้คิด', 'approved'),
  ('th', 'stepTitles', '4', 'ผลตรวจ', 'approved'),
  ('th', 'stepTitles', '5', 'แนะนำคลินิก', 'approved'),
  ('th', 'stepTitles', '6', 'แชร์และดูแล', 'approved'),
  ('th', 'buttons', 'next', 'ขั้นตอนถัดไป', 'approved'),
  ('th', 'buttons', 'prev', 'ขั้นตอนก่อนหน้า', 'approved'),
  ('th', 'buttons', 'start', 'เริ่มต้นด้วยภาษาไทย', 'approved'),
  ('th', 'buttons', 'confirm', 'ยืนยัน', 'approved'),
  ('th', 'buttons', 'cancel', 'ยกเลิก', 'approved'),
  ('th', 'buttons', 'savePdf', 'บันทึก / พิมพ์รายงาน PDF', 'approved'),
  ('th', 'buttons', 'share', 'แชร์ผลตรวจ', 'approved'),
  ('th', 'buttons', 'soundHeard', 'ได้ยินเสียง (รับรู้แล้ว)', 'approved'),
  ('th', 'buttons', 'soundMissed', 'ไม่ได้ยิน (ไม่ตอบสนอง)', 'approved'),
  ('th', 'buttons', 'listenSound', 'ฟังเสียง (คลิก)', 'approved'),
  ('th', 'buttons', 'clockComplete', 'วาดนาฬิกาเสร็จสิ้น (ไปต่ออัตโนมัติ)', 'approved'),
  ('th', 'buttons', 'sampleComplete', 'ตัวอย่างนาฬิกา', 'approved'),
  ('th', 'buttons', 'clear', 'ล้างภาพ', 'approved'),
  ('th', 'buttons', 'fillHealthy', 'กรอกคำตอบเกณฑ์สุขภาพดี', 'approved'),
  ('th', 'buttons', 'restart', 'เริ่มทำแบบทดสอบใหม่', 'approved'),
  ('th', 'buttons', 'subscribeMonthly', 'รับลิงก์ตรวจประจำเดือนผ่าน KakaoTalk, LINE, WhatsApp', 'approved'),
  ('th', 'buttons', 'connectOblige', 'เชื่อมต่อบัญชี Oblige Bio Healthcare', 'approved'),
  ('th', 'buttons', 'findWay', 'นำทาง', 'approved'),
  ('th', 'buttons', 'bookAppointment', 'นัดหมายแพทย์', 'approved'),
  ('th', 'banners', 'step1Title', 'ความยินยอมและข้อมูลประชากรพื้นฐาน', 'approved'),
  ('th', 'banners', 'step1Sub', 'โปรดยืนยันความยินยอมและกรอกข้อมูลเบื้องต้นเพื่อการประเมินการได้ยินและการรับรู้ที่แม่นยำ', 'approved'),
  ('th', 'banners', 'step2Title', 'แบบสอบถามความเสี่ยงด้านการได้ยินตามช่วงอายุ', 'approved'),
  ('th', 'banners', 'step3Title', 'การตรวจคัดกรองการรับรู้เสียง', 'approved'),
  ('th', 'banners', 'step3Sub', 'ทดสอบระดับเสียง 40, 50, 60, 70 ตามลำดับความถี่ 500, 1000, 2000, 3000, 4000, 5000', 'approved'),
  ('th', 'banners', 'step4Title', 'การตรวจคัดกรองการทำงานของสมองและการรับรู้ (Mini-Cog)', 'approved'),
  ('th', 'banners', 'step4Sub', 'วาดนาฬิกา ตอบคำถามจับคู่รูปทรง 4 ข้อ และจำคำศัพท์', 'approved'),
  ('th', 'banners', 'step5Title', 'รายงานผลการตรวจคัดกรองแบบบูรณาการ', 'approved'),
  ('th', 'banners', 'step6Title', 'แนะนำศูนย์ดูแลการได้ยินและคลินิกใกล้เคียง', 'approved'),
  ('th', 'banners', 'step7Title', 'การแชร์ผลตรวจและการดูแลต่อเนื่อง', 'approved'),
  ('th', 'labels', 'soundVolumeStep', 'ระดับความดังเสียง', 'approved'),
  ('th', 'labels', 'soundPerceptionResponse', 'การตอบสนองต่อเสียง', 'approved'),
  ('th', 'labels', 'earRight', 'หูขวา', 'approved'),
  ('th', 'labels', 'earLeft', 'หูซ้าย', 'approved'),
  ('th', 'labels', 'hearingCareIndex', 'ดัชนีการได้ยิน', 'approved'),
  ('th', 'labels', 'cognitiveHealthIndex', 'ดัชนีการรับรู้คิด', 'approved'),
  ('th', 'labels', 'audioWellnessLevel', 'ระดับสุขภาพเสียง', 'approved'),
  ('th', 'labels', 'monthlyLinkTitle', 'สมัครรับลิงก์ตรวจอัตโนมัติรายเดือนผ่าน Kakao, LINE, WhatsApp', 'approved'),
  ('th', 'labels', 'retestReminderTitle', 'ตั้งเวลาเตือนตรวจซ้ำ', 'approved'),
  ('th', 'labels', 'oneMonth', '1 เดือน', 'approved'),
  ('th', 'labels', 'threeMonths', '3 เดือน', 'approved'),
  ('th', 'labels', 'sixMonths', '6 เดือน', 'approved'),
  ('th', 'labels', 'underConstructionTitle', 'กำลังเตรียมระบบ', 'approved'),
  ('th', 'labels', 'underConstructionMsg', 'ระบบนัดหมายแพทย์ผู้เชี่ยวชาญแบบเรียลไทม์อยู่ระหว่างการปรับปรุง', 'approved'),
  -- HINDI
  ('hi', 'stepTitles', '0', 'जानकारी', 'approved'),
  ('hi', 'stepTitles', '1', 'श्रवण प्रश्नावली', 'approved'),
  ('hi', 'stepTitles', '2', 'ध्वनि टेस्ट', 'approved'),
  ('hi', 'stepTitles', '3', 'संज्ञानात्मक', 'approved'),
  ('hi', 'stepTitles', '4', 'परिणाम', 'approved'),
  ('hi', 'stepTitles', '5', 'केंद्र', 'approved'),
  ('hi', 'stepTitles', '6', 'साझा करें', 'approved'),
  ('hi', 'buttons', 'next', 'अगला चरण', 'approved'),
  ('hi', 'buttons', 'prev', 'पिछला चरण', 'approved'),
  ('hi', 'buttons', 'start', 'हिंदी में शुरू करें', 'approved'),
  ('hi', 'buttons', 'confirm', 'पुष्टि करें', 'approved'),
  ('hi', 'buttons', 'cancel', 'रद्द करें', 'approved'),
  ('hi', 'buttons', 'savePdf', 'PDF रिपोर्ट सहेजें / प्रिंट करें', 'approved'),
  ('hi', 'buttons', 'share', 'परिणाम साझा करें', 'approved'),
  ('hi', 'buttons', 'soundHeard', 'आवाज सुनाई दी', 'approved'),
  ('hi', 'buttons', 'soundMissed', 'सुनाई नहीं दी', 'approved'),
  ('hi', 'buttons', 'listenSound', 'ध्वनि सुनें (क्लिक करें)', 'approved'),
  ('hi', 'buttons', 'clockComplete', 'घड़ी बनाना पूर्ण (स्वतः आगे बढ़ें)', 'approved'),
  ('hi', 'buttons', 'sampleComplete', 'नमूना घड़ी', 'approved'),
  ('hi', 'buttons', 'clear', 'मिटाएं', 'approved'),
  ('hi', 'buttons', 'fillHealthy', 'सामान्य स्वस्थ उत्तर भरें', 'approved'),
  ('hi', 'buttons', 'restart', 'नया परीक्षण शुरू करें', 'approved'),
  ('hi', 'buttons', 'subscribeMonthly', 'KakaoTalk, LINE, WhatsApp के माध्यम से मासिक लिंक प्राप्त करें', 'approved'),
  ('hi', 'buttons', 'connectOblige', 'Oblige Bio Healthcare खाता जोड़ें', 'approved'),
  ('hi', 'buttons', 'findWay', 'दिशा-निर्देश', 'approved'),
  ('hi', 'buttons', 'bookAppointment', 'अपॉइंटमेंट बुक करें', 'approved'),
  ('hi', 'banners', 'step1Title', 'सहमति और बुनियादी प्रोफाइल', 'approved'),
  ('hi', 'banners', 'step1Sub', 'सटीक श्रवण और संज्ञानात्मक मूल्यांकन के लिए कृपया सहमति दें और विवरण भरें।', 'approved'),
  ('hi', 'banners', 'step2Title', 'उम्र अनुसार नैदानिक श्रवण जोखिम प्रश्नावली', 'approved'),
  ('hi', 'banners', 'step3Title', 'ध्वनि धारणा प्रतिक्रिया स्क्रीनिंग', 'approved'),
  ('hi', 'banners', 'step3Sub', 'ध्वनि स्तर 40, 50, 60, 70 पर 500, 1000, 2000, 3000, 4000, 5000 क्रम में परीक्षण करें।', 'approved'),
  ('hi', 'banners', 'step4Title', 'संज्ञानात्मक कार्य स्क्रीनिंग (मिनी-कोग और पैटर्न)', 'approved'),
  ('hi', 'banners', 'step4Sub', 'घड़ी बनाएं, 4 पैटर्न प्रश्नों के उत्तर दें, और याद रखे गए शब्दों को चुनें।', 'approved'),
  ('hi', 'banners', 'step5Title', 'एकीकृत स्क्रीनिंग रिपोर्ट (मानक 6.3)', 'approved'),
  ('hi', 'banners', 'step6Title', 'निकटतम श्रवण देखभाल केंद्रों की सिफारिश', 'approved'),
  ('hi', 'banners', 'step7Title', 'परिणाम साझाकरण और अनुवर्ती देखभाल', 'approved'),
  ('hi', 'labels', 'soundVolumeStep', 'ध्वनि तीव्रता स्तर', 'approved'),
  ('hi', 'labels', 'soundPerceptionResponse', 'ध्वनि धारणा प्रतिक्रिया', 'approved'),
  ('hi', 'labels', 'earRight', 'दायां कान', 'approved'),
  ('hi', 'labels', 'earLeft', 'बायां कान', 'approved'),
  ('hi', 'labels', 'hearingCareIndex', 'श्रवण देखभाल सूचकांक', 'approved'),
  ('hi', 'labels', 'cognitiveHealthIndex', 'संज्ञानात्मक स्वास्थ्य सूचकांक', 'approved'),
  ('hi', 'labels', 'audioWellnessLevel', 'ऑडियो वेलनेस स्तर', 'approved'),
  ('hi', 'labels', 'monthlyLinkTitle', 'Kakao, LINE, WhatsApp द्वारा मासिक स्वचालित लिंक प्राप्त करें', 'approved'),
  ('hi', 'labels', 'retestReminderTitle', 'पुनः परीक्षण अनुस्मारक अवधि चुनें', 'approved'),
  ('hi', 'labels', 'oneMonth', '1 महीना', 'approved'),
  ('hi', 'labels', 'threeMonths', '3 महीना', 'approved'),
  ('hi', 'labels', 'sixMonths', '6 महीना', 'approved'),
  ('hi', 'labels', 'underConstructionTitle', 'सेवा तैयारी में है', 'approved'),
  ('hi', 'labels', 'underConstructionMsg', 'विशेषज्ञ अपॉइंटमेंट सेवा जल्द ही उपलब्ध होगी।', 'approved'),
  -- ITALIAN
  ('it', 'stepTitles', '0', 'Profilo', 'approved'),
  ('it', 'stepTitles', '1', 'Questionario', 'approved'),
  ('it', 'stepTitles', '2', 'Test Suono', 'approved'),
  ('it', 'stepTitles', '3', 'Cognitivo', 'approved'),
  ('it', 'stepTitles', '4', 'Risultati', 'approved'),
  ('it', 'stepTitles', '5', 'Centri', 'approved'),
  ('it', 'stepTitles', '6', 'Condividi', 'approved'),
  ('it', 'buttons', 'next', 'Passo Successivo', 'approved'),
  ('it', 'buttons', 'prev', 'Passo Precedente', 'approved'),
  ('it', 'buttons', 'start', 'Inizia in Italiano', 'approved'),
  ('it', 'buttons', 'confirm', 'Conferma', 'approved'),
  ('it', 'buttons', 'cancel', 'Annulla', 'approved'),
  ('it', 'buttons', 'savePdf', 'Salva / Stampa Referto PDF', 'approved'),
  ('it', 'buttons', 'share', 'Condividi Risultati', 'approved'),
  ('it', 'buttons', 'soundHeard', 'Sento il Suono (Rilevato)', 'approved'),
  ('it', 'buttons', 'soundMissed', 'Non Sento (Non Rilevato)', 'approved'),
  ('it', 'buttons', 'listenSound', 'Riproduci Suono (Clicca)', 'approved'),
  ('it', 'buttons', 'clockComplete', 'Disegno Orologio Completato (Avanti)', 'approved'),
  ('it', 'buttons', 'sampleComplete', 'Orologio di Esempio', 'approved'),
  ('it', 'buttons', 'clear', 'Cancella', 'approved'),
  ('it', 'buttons', 'fillHealthy', 'Compila con Valori Normali', 'approved'),
  ('it', 'buttons', 'restart', 'Inizia Nuovo Test', 'approved'),
  ('it', 'buttons', 'subscribeMonthly', 'Ricevi Link Mensile via KakaoTalk, LINE, WhatsApp', 'approved'),
  ('it', 'buttons', 'connectOblige', 'Collega Account Oblige Bio Healthcare', 'approved'),
  ('it', 'buttons', 'findWay', 'Indicazioni', 'approved'),
  ('it', 'buttons', 'bookAppointment', 'Prenota Visita', 'approved'),
  ('it', 'banners', 'step1Title', 'Consenso Informato e Profilo Anagrafico', 'approved'),
  ('it', 'banners', 'step1Sub', 'Accetta il consenso e compila i dati essenziali per lo screening uditivo e cognitivo.', 'approved'),
  ('it', 'banners', 'step2Title', 'Questionario Clinico Standard sul Rischio Uditivo', 'approved'),
  ('it', 'banners', 'step3Title', 'Screening della Percezione Uditiva', 'approved'),
  ('it', 'banners', 'step3Sub', 'Test dei livelli 40, 50, 60, 70 in sequenza per 500, 1000, 2000, 3000, 4000, 5000.', 'approved'),
  ('it', 'banners', 'step4Title', 'Screening Funzionale Neurocognitivo (Mini-Cog)', 'approved'),
  ('it', 'banners', 'step4Sub', 'Completa il disegno dell’orologio, 4 puzzle di forme e la rievocazione differita.', 'approved'),
  ('it', 'banners', 'step5Title', 'Referto Clinico Integrato (Standard 6.3)', 'approved'),
  ('it', 'banners', 'step6Title', 'Centri Specializzati di Audiologia Consigliati', 'approved'),
  ('it', 'banners', 'step7Title', 'Condivisione Risultati e Monitoraggio', 'approved'),
  ('it', 'labels', 'soundVolumeStep', 'Livello del Volume di Test', 'approved'),
  ('it', 'labels', 'soundPerceptionResponse', 'Risposta di Percezione Sonora', 'approved'),
  ('it', 'labels', 'earRight', 'Orecchio Destro', 'approved'),
  ('it', 'labels', 'earLeft', 'Orecchio Sinistro', 'approved'),
  ('it', 'labels', 'hearingCareIndex', 'Indice di Cura Uditiva', 'approved'),
  ('it', 'labels', 'cognitiveHealthIndex', 'Indice di Salute Cognitiva', 'approved'),
  ('it', 'labels', 'audioWellnessLevel', 'Livello di Benessere Audio', 'approved'),
  ('it', 'labels', 'monthlyLinkTitle', 'Richiedi Link Mensile via Kakao, LINE, WhatsApp', 'approved'),
  ('it', 'labels', 'retestReminderTitle', 'Promemoria Periodico per Nuovo Test', 'approved'),
  ('it', 'labels', 'oneMonth', '1 Mese', 'approved'),
  ('it', 'labels', 'threeMonths', '3 Mesi', 'approved'),
  ('it', 'labels', 'sixMonths', '6 Mesi', 'approved'),
  ('it', 'labels', 'underConstructionTitle', 'Servizio in Preparazione', 'approved'),
  ('it', 'labels', 'underConstructionMsg', 'Il servizio di prenotazione visite specialistiche in tempo reale sarà presto attivo.', 'approved'),
  -- FRENCH
  ('fr', 'stepTitles', '0', 'Profil', 'approved'),
  ('fr', 'stepTitles', '1', 'Questionnaire', 'approved'),
  ('fr', 'stepTitles', '2', 'Test Sonore', 'approved'),
  ('fr', 'stepTitles', '3', 'Cognitif', 'approved'),
  ('fr', 'stepTitles', '4', 'Résultats', 'approved'),
  ('fr', 'stepTitles', '5', 'Centres', 'approved'),
  ('fr', 'stepTitles', '6', 'Partager', 'approved'),
  ('fr', 'buttons', 'next', 'Étape Suivante', 'approved'),
  ('fr', 'buttons', 'prev', 'Étape Précédente', 'approved'),
  ('fr', 'buttons', 'start', 'Démarrer en Français', 'approved'),
  ('fr', 'buttons', 'confirm', 'Confirmer', 'approved'),
  ('fr', 'buttons', 'cancel', 'Annuler', 'approved'),
  ('fr', 'buttons', 'savePdf', 'Enregistrer / Imprimer le Rapport PDF', 'approved'),
  ('fr', 'buttons', 'share', 'Partager les Résultats', 'approved'),
  ('fr', 'buttons', 'soundHeard', 'J’entends le son (Perçu)', 'approved'),
  ('fr', 'buttons', 'soundMissed', 'Je n’entends pas (Non perçu)', 'approved'),
  ('fr', 'buttons', 'listenSound', 'Écouter le Son (Cliquer)', 'approved'),
  ('fr', 'buttons', 'clockComplete', 'Dessin de l’Horloge Terminé (Suivant)', 'approved'),
  ('fr', 'buttons', 'sampleComplete', 'Horloge Exemple', 'approved'),
  ('fr', 'buttons', 'clear', 'Effacer', 'approved'),
  ('fr', 'buttons', 'fillHealthy', 'Remplir avec Réponses Normales', 'approved'),
  ('fr', 'buttons', 'restart', 'Commencer Nouveau Test', 'approved'),
  ('fr', 'buttons', 'subscribeMonthly', 'Recevoir le lien mensuel via KakaoTalk, LINE, WhatsApp', 'approved'),
  ('fr', 'buttons', 'connectOblige', 'Connecter Compte Oblige Bio Healthcare', 'approved'),
  ('fr', 'buttons', 'findWay', 'Itinéraire', 'approved'),
  ('fr', 'buttons', 'bookAppointment', 'Prendre Rendez-vous', 'approved'),
  ('fr', 'banners', 'step1Title', 'Consentement Éclairé & Profil Général', 'approved'),
  ('fr', 'banners', 'step1Sub', 'Veuillez accepter le consentement et renseigner votre profil pour un dépistage auditif et cognitivo-visuel.', 'approved'),
  ('fr', 'banners', 'step2Title', 'Questionnaire Clinique de Risque Auditif', 'approved'),
  ('fr', 'banners', 'step3Title', 'Test de Dépistage de Perception Sonore', 'approved'),
  ('fr', 'banners', 'step3Sub', 'Test des niveaux sonores 40, 50, 60, 70 dans l’ordre des fréquences 500, 1000, 2000, 3000, 4000, 5000.', 'approved'),
  ('fr', 'banners', 'step4Title', 'Dépistage Neurocognitif (Mini-Cog & Motifs)', 'approved'),
  ('fr', 'banners', 'step4Sub', 'Réalisez le dessin de l’horloge, 4 énigmes visuelles de motifs et le rappel de mots.', 'approved'),
  ('fr', 'banners', 'step5Title', 'Rapport Intégré de Dépistage (Norme 6.3)', 'approved'),
  ('fr', 'banners', 'step6Title', 'Centres ORL et Audioprothésistes Recommandés', 'approved'),
  ('fr', 'banners', 'step7Title', 'Partage du Bilan & Suivi Régulier', 'approved'),
  ('fr', 'labels', 'soundVolumeStep', 'Palier de Volume du Test', 'approved'),
  ('fr', 'labels', 'soundPerceptionResponse', 'Réponse de Perception Sonore', 'approved'),
  ('fr', 'labels', 'earRight', 'Oreille Droite', 'approved'),
  ('fr', 'labels', 'earLeft', 'Oreille Gauche', 'approved'),
  ('fr', 'labels', 'hearingCareIndex', 'Indice de Soin Auditif', 'approved'),
  ('fr', 'labels', 'cognitiveHealthIndex', 'Indice de Santé Cognitive', 'approved'),
  ('fr', 'labels', 'audioWellnessLevel', 'Niveau de Bien-être Audio', 'approved'),
  ('fr', 'labels', 'monthlyLinkTitle', 'Abonnement au lien mensuel Kakao, LINE, WhatsApp', 'approved'),
  ('fr', 'labels', 'retestReminderTitle', 'Délai de Rappel pour Contrôle', 'approved'),
  ('fr', 'labels', 'oneMonth', '1 Mois', 'approved'),
  ('fr', 'labels', 'threeMonths', '3 Mois', 'approved'),
  ('fr', 'labels', 'sixMonths', '6 Mois', 'approved'),
  ('fr', 'labels', 'underConstructionTitle', 'Service en Préparation', 'approved'),
  ('fr', 'labels', 'underConstructionMsg', 'Le service de prise de rendez-vous en ligne avec un spécialiste sera bientôt disponible.', 'approved');

COMMIT;