-- =============================================================================
-- OBLIGE AI Private Wellness & Screening Persistence (Section 4.7)
-- Strict owner-only Row Level Security + explicit health storage consent gate
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.wellness_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  step_goal INTEGER NOT NULL DEFAULT 8000 CHECK (step_goal BETWEEN 100 AND 100000),
  bedtime_goal TEXT NOT NULL DEFAULT '23:00',
  wake_time_goal TEXT NOT NULL DEFAULT '07:00',
  health_storage_consent BOOLEAN NOT NULL DEFAULT FALSE,
  consent_version TEXT,
  consented_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.wellness_daily_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  record_date DATE NOT NULL,
  steps INTEGER CHECK (steps IS NULL OR (steps >= 0 AND steps <= 100000)),
  sleep_minutes INTEGER CHECK (sleep_minutes IS NULL OR (sleep_minutes >= 0 AND sleep_minutes <= 1440)),
  step_source TEXT NOT NULL DEFAULT 'manual',
  sleep_source TEXT NOT NULL DEFAULT 'manual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, record_date)
);

CREATE TABLE IF NOT EXISTS public.wellness_screening_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_record_key UUID NOT NULL,
  screening_kind TEXT NOT NULL CHECK (screening_kind IN ('hearing', 'cognition')),
  completed_at TIMESTAMPTZ NOT NULL,
  protocol_version TEXT NOT NULL,
  record_source TEXT NOT NULL DEFAULT 'user_recorded',
  completed_count INTEGER NOT NULL CHECK (completed_count >= 0),
  expected_count INTEGER NOT NULL CHECK (expected_count > 0),
  heard_count INTEGER CHECK (heard_count IS NULL OR heard_count >= 0),
  sound_completed_count INTEGER CHECK (sound_completed_count IS NULL OR sound_completed_count >= 0),
  difficulty_count INTEGER CHECK (difficulty_count IS NULL OR difficulty_count >= 0),
  difficulty_question_count INTEGER CHECK (difficulty_question_count IS NULL OR difficulty_question_count >= 0),
  recall_count INTEGER CHECK (recall_count IS NULL OR recall_count BETWEEN 0 AND 3),
  pattern_correct_count INTEGER CHECK (pattern_correct_count IS NULL OR pattern_correct_count BETWEEN 0 AND 4),
  pattern_question_count INTEGER CHECK (pattern_question_count IS NULL OR pattern_question_count > 0),
  clock_review_status TEXT NOT NULL DEFAULT 'not_reviewed',
  record_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, client_record_key)
);

CREATE INDEX IF NOT EXISTS idx_wellness_daily_user_date
  ON public.wellness_daily_records (user_id, record_date DESC);

CREATE INDEX IF NOT EXISTS idx_wellness_screening_user_kind_date
  ON public.wellness_screening_records (user_id, screening_kind, completed_at DESC);

ALTER TABLE public.wellness_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wellness_preferences FORCE ROW LEVEL SECURITY;

ALTER TABLE public.wellness_daily_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wellness_daily_records FORCE ROW LEVEL SECURITY;

ALTER TABLE public.wellness_screening_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wellness_screening_records FORCE ROW LEVEL SECURITY;

-- Guests (anon) never read or write personal wellness or screening records.
REVOKE ALL ON TABLE public.wellness_preferences FROM anon;
REVOKE ALL ON TABLE public.wellness_daily_records FROM anon;
REVOKE ALL ON TABLE public.wellness_screening_records FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.wellness_preferences TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.wellness_daily_records TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.wellness_screening_records TO authenticated;

-- wellness_preferences: owner-only
DROP POLICY IF EXISTS wellness_preferences_owner_select ON public.wellness_preferences;
CREATE POLICY wellness_preferences_owner_select ON public.wellness_preferences
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS wellness_preferences_owner_insert ON public.wellness_preferences;
CREATE POLICY wellness_preferences_owner_insert ON public.wellness_preferences
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS wellness_preferences_owner_update ON public.wellness_preferences;
CREATE POLICY wellness_preferences_owner_update ON public.wellness_preferences
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS wellness_preferences_owner_delete ON public.wellness_preferences;
CREATE POLICY wellness_preferences_owner_delete ON public.wellness_preferences
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- wellness_daily_records: owner-only
DROP POLICY IF EXISTS wellness_daily_owner_all ON public.wellness_daily_records;
CREATE POLICY wellness_daily_owner_all ON public.wellness_daily_records
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- wellness_screening_records: owner-only + explicit storage consent check on insert
DROP POLICY IF EXISTS wellness_screening_owner_select ON public.wellness_screening_records;
CREATE POLICY wellness_screening_owner_select ON public.wellness_screening_records
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS wellness_screening_owner_insert ON public.wellness_screening_records;
CREATE POLICY wellness_screening_owner_insert ON public.wellness_screening_records
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM public.wellness_preferences wp
      WHERE wp.user_id = auth.uid()
        AND wp.health_storage_consent = TRUE
    )
  );

DROP POLICY IF EXISTS wellness_screening_owner_delete ON public.wellness_screening_records;
CREATE POLICY wellness_screening_owner_delete ON public.wellness_screening_records
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
