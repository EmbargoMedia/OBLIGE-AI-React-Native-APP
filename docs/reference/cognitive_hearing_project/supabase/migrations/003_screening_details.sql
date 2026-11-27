-- ==============================================================================
-- OBLIGE AI Screening Platform - Migration 003: Screening Details, Edge Procedures & Dashboard View
-- Based on oblige_database_schema_updated.drawio & RESPONSIBILITIES_SHREY_LEAD.md
-- Author: Shrey (Lead / Technical Architect) - Oct 21, 2026
-- ==============================================================================

-- 1. Screening Sessions / Episodes (Central state machine & cached risk indices)
CREATE TABLE IF NOT EXISTS screening_sessions (
    session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    participant_id UUID NOT NULL REFERENCES participants(participant_id) ON DELETE CASCADE,
    institution_id UUID REFERENCES institutions(institution_id) ON DELETE SET NULL,
    session_status VARCHAR(50) DEFAULT 'IN_PROGRESS', -- 'IN_PROGRESS', 'COMPLETED', 'ABANDONED'
    hearing_care_index INT, -- 0-100
    cognitive_health_index INT, -- 0-100
    hearing_risk_level VARCHAR(20) DEFAULT 'NORMAL', -- 'NORMAL', 'CAUTION'
    cognitive_risk_level VARCHAR(20) DEFAULT 'NORMAL', -- 'NORMAL', 'CAUTION'
    overall_risk_level VARCHAR(20) DEFAULT 'NORMAL', -- 'NORMAL', 'CAUTION'
    started_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_sessions_inst ON screening_sessions (institution_id);
CREATE INDEX IF NOT EXISTS idx_sessions_part ON screening_sessions (participant_id);
CREATE INDEX IF NOT EXISTS idx_sessions_date ON screening_sessions (started_at DESC);

-- 2. Questionnaire Attempts (Step 2: Hearing Survey Attempts)
CREATE TABLE IF NOT EXISTS questionnaire_attempts (
    attempt_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES screening_sessions(session_id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES participants(participant_id) ON DELETE CASCADE,
    questionnaire_type VARCHAR(50) NOT NULL, -- 'HEARING_LOSS', 'TINNITUS', 'AUDITORY_FATIGUE'
    total_score INT NOT NULL DEFAULT 0,
    completed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_q_attempts_session ON questionnaire_attempts (session_id);

-- 3. Question Responses (Fine-grained item answers)
CREATE TABLE IF NOT EXISTS question_responses (
    response_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES questionnaire_attempts(attempt_id) ON DELETE CASCADE,
    question_id VARCHAR(50) NOT NULL,
    selected_option_index INT NOT NULL,
    score_assigned INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_q_responses_attempt ON question_responses (attempt_id);

-- 4. Sound Test Trials (Step 3: Web Audio Pure Tone Synthesizer Results)
CREATE TABLE IF NOT EXISTS sound_test_trials (
    trial_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES screening_sessions(session_id) ON DELETE CASCADE,
    frequency_hz INT NOT NULL, -- 500, 1000, 2000, 3000, 4000, 5000
    ear VARCHAR(10) NOT NULL, -- 'LEFT', 'RIGHT', 'BOTH'
    intensity_db INT NOT NULL DEFAULT 50, -- 40, 50, 60, 70
    heard BOOLEAN NOT NULL,
    reaction_time_ms INT,
    trial_timestamp TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sound_trials_session ON sound_test_trials (session_id);

-- 5. Screening Results (Step 4: Mini-Cog & Clock Drawing AI/Vector Assets)
CREATE TABLE IF NOT EXISTS screening_results (
    result_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES screening_sessions(session_id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES participants(participant_id) ON DELETE CASCADE,
    clock_svg_url TEXT,
    clock_score INT DEFAULT 0, -- 0-2 (or 0-3 based on vector parser)
    words_recalled_count INT DEFAULT 0, -- 0-3
    spatial_score INT DEFAULT 0, -- 0-4
    time_taken_seconds INT,
    evaluated_by_ai BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_results_session ON screening_results (session_id);

-- 6. Clinic Referrals (Step 6: Nearby Hospital / Audiology Center Follow-ups)
CREATE TABLE IF NOT EXISTS referrals (
    referral_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES screening_sessions(session_id) ON DELETE SET NULL,
    participant_id UUID NOT NULL REFERENCES participants(participant_id) ON DELETE CASCADE,
    care_inst_id UUID NOT NULL REFERENCES care_institutions(care_inst_id) ON DELETE CASCADE,
    referral_status VARCHAR(50) DEFAULT 'RECOMMENDED', -- 'RECOMMENDED', 'CONTACTED', 'VISITED'
    recommended_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_referrals_participant ON referrals (participant_id);

-- 7. Reminders (Step 7: Periodic Retest Schedules - 1달, 3달, 6개월)
CREATE TABLE IF NOT EXISTS reminders (
    reminder_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    participant_id UUID NOT NULL REFERENCES participants(participant_id) ON DELETE CASCADE,
    phone_number VARCHAR(50),
    reminder_interval VARCHAR(20) NOT NULL, -- '1달', '3달', '6개월'
    scheduled_date DATE NOT NULL,
    is_sent BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_reminders_date ON reminders (scheduled_date, is_sent);

-- ==============================================================================
-- 8. Row Level Security (RLS) for New Tables
-- ==============================================================================
ALTER TABLE screening_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE questionnaire_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE sound_test_trials ENABLE ROW LEVEL SECURITY;
ALTER TABLE screening_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY screening_sessions_policy ON screening_sessions
    FOR ALL USING (
        auth.role() = 'anon' OR
        institution_id IS NULL OR
        institution_id = NULLIF(current_setting('app.current_institution_id', true), '')::UUID
    );

CREATE POLICY questionnaire_attempts_policy ON questionnaire_attempts FOR ALL USING (true);
CREATE POLICY question_responses_policy ON question_responses FOR ALL USING (true);
CREATE POLICY sound_test_trials_policy ON sound_test_trials FOR ALL USING (true);
CREATE POLICY screening_results_policy ON screening_results FOR ALL USING (true);
CREATE POLICY referrals_policy ON referrals FOR ALL USING (true);
CREATE POLICY reminders_policy ON reminders FOR ALL USING (true);

-- ==============================================================================
-- 9. Stored Procedure: calculate_screening_summary (Edge Function Scoring Engine)
-- ==============================================================================
CREATE OR REPLACE FUNCTION calculate_screening_summary(p_session_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_participant_id UUID;
    v_q_score INT := 0;
    v_sound_unheard_count INT := 0;
    v_hearing_index INT := 85;
    v_cog_recall INT := 3;
    v_clock_score INT := 2;
    v_cog_index INT := 88;
    v_hearing_risk VARCHAR(20) := 'NORMAL';
    v_cog_risk VARCHAR(20) := 'NORMAL';
    v_overall_risk VARCHAR(20) := 'NORMAL';
BEGIN
    SELECT participant_id INTO v_participant_id
    FROM screening_sessions
    WHERE session_id = p_session_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Session not found: %', p_session_id;
    END IF;

    -- Aggregate questionnaire scores
    SELECT COALESCE(SUM(total_score), 0) INTO v_q_score
    FROM questionnaire_attempts
    WHERE session_id = p_session_id;

    -- Aggregate unheard sound trials
    SELECT COUNT(*) INTO v_sound_unheard_count
    FROM sound_test_trials
    WHERE session_id = p_session_id AND heard = FALSE;

    -- Calculate Hearing Care Index (100 base, deductions for unheard frequencies and survey burden)
    v_hearing_index := GREATEST(15, LEAST(100, 100 - (v_sound_unheard_count * 10) - (v_q_score * 3)));
    IF v_hearing_index < 60 OR v_sound_unheard_count >= 3 THEN
        v_hearing_risk := 'CAUTION';
    END IF;

    -- Aggregate Cognitive Task Scores
    SELECT COALESCE(words_recalled_count, 3), COALESCE(clock_score, 2)
    INTO v_cog_recall, v_clock_score
    FROM screening_results
    WHERE session_id = p_session_id
    LIMIT 1;

    -- Mini-Cog Calculation
    v_cog_index := LEAST(100, GREATEST(20, (v_cog_recall * 20) + (v_clock_score * 20)));
    IF v_cog_recall <= 1 OR v_clock_score < 2 OR v_cog_index < 60 THEN
        v_cog_risk := 'CAUTION';
    END IF;

    IF v_hearing_risk = 'CAUTION' OR v_cog_risk = 'CAUTION' THEN
        v_overall_risk := 'CAUTION';
    END IF;

    -- Update and cache into screening_sessions
    UPDATE screening_sessions
    SET hearing_care_index = v_hearing_index,
        cognitive_health_index = v_cog_index,
        hearing_risk_level = v_hearing_risk,
        cognitive_risk_level = v_cog_risk,
        overall_risk_level = v_overall_risk,
        session_status = 'COMPLETED',
        completed_at = CURRENT_TIMESTAMP
    WHERE session_id = p_session_id;

    RETURN jsonb_build_object(
        'session_id', p_session_id,
        'hearing_care_index', v_hearing_index,
        'cognitive_health_index', v_cog_index,
        'hearing_risk_level', v_hearing_risk,
        'cognitive_risk_level', v_cog_risk,
        'overall_risk_level', v_overall_risk,
        'completed_at', CURRENT_TIMESTAMP
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 10. Analytical View: institution_dashboard_summary (Dedicated for Neel Oct 22)
-- ==============================================================================
CREATE OR REPLACE VIEW institution_dashboard_summary AS
SELECT 
    i.institution_id,
    i.name AS institution_name,
    COUNT(s.session_id) AS total_screenings,
    COUNT(CASE WHEN s.hearing_risk_level = 'CAUTION' THEN 1 END) AS hearing_risk_count,
    COUNT(CASE WHEN s.cognitive_risk_level = 'CAUTION' THEN 1 END) AS cognitive_risk_count,
    COUNT(CASE WHEN s.overall_risk_level = 'CAUTION' THEN 1 END) AS overall_caution_count,
    COUNT(CASE WHEN s.overall_risk_level = 'NORMAL' THEN 1 END) AS overall_normal_count,
    COUNT(r.referral_id) AS total_referrals,
    MAX(s.completed_at) AS last_screening_at
FROM institutions i
LEFT JOIN screening_sessions s ON i.institution_id = s.institution_id AND s.session_status = 'COMPLETED'
LEFT JOIN referrals r ON s.session_id = r.session_id
GROUP BY i.institution_id, i.name;
