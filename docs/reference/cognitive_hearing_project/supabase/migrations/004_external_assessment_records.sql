-- MVP: metadata and clinician-approved summaries for assessments administered
-- outside OBLIGE AI. No test items, answer sheets, or automatic scoring belong
-- in this table.

CREATE TABLE IF NOT EXISTS external_assessment_records (
  record_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES participants(participant_id) ON DELETE CASCADE,
  instrument_code text NOT NULL CHECK (instrument_code IN ('moca', 'ssq12', 'other')),
  instrument_version text NOT NULL,
  assessment_language text,
  administered_at timestamptz NOT NULL,
  examiner_name text NOT NULL,
  examiner_credential text,
  externally_administered boolean NOT NULL DEFAULT true CHECK (externally_administered),
  result_status text NOT NULL DEFAULT 'completed'
    CHECK (result_status IN ('completed', 'not_completed', 'not_available')),
  permitted_result_summary text,
  referral_decision text NOT NULL DEFAULT 'none'
    CHECK (referral_decision IN ('none', 'consider', 'recommended')),
  record_attested boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_external_assessment_records_participant_date
  ON external_assessment_records(participant_id, administered_at DESC);

ALTER TABLE external_assessment_records ENABLE ROW LEVEL SECURITY;

-- The current MVP has no staff authentication. It therefore permits creation
-- only (never read/update/delete) from the app, exactly like other encounter
-- inserts. A production clinician portal must replace this with staff-role RLS.
DROP POLICY IF EXISTS ins_external_assessment_records ON external_assessment_records;
CREATE POLICY ins_external_assessment_records ON external_assessment_records
  FOR INSERT TO anon, authenticated WITH CHECK (true);

-- Referral requests are participant initiated in this MVP. They are write-only
-- to the browser; staff review and status changes stay server-side.
DROP POLICY IF EXISTS ins_referrals ON referrals;
CREATE POLICY ins_referrals ON referrals
  FOR INSERT TO anon, authenticated
  WITH CHECK (institution_id IS NULL AND created_by IS NULL);
