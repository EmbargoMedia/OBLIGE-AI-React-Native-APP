import { supabase } from './supabaseClient';

/** Typed database service aligned with `src/types/database.types.ts`. */
export interface CreateSessionParams {
  displayName: string;
  ageGroup: 'infant' | 'adolescent' | 'adult';
  gender: '남성' | '여성' | '선택안함';
  birthdate?: string;
  preferredLanguage?: string;
  institutionId?: string;
}

export interface QuestionnaireResponseRecord {
  questionId: string;
  optionId?: string;
  answerValue?: string;
  skippedByLogic?: boolean;
}

export interface SoundTrialRecord {
  frequencyHz: number;
  ear: 'left' | 'right';
  volumeStep: number;
  responded: boolean;
  responseTimeMs?: number;
}

export interface CognitiveResultParams {
  sessionId: string;
  clockStorageReference?: string;
  wordsRecalledCount: number;
  taskVersion?: string;
}

export interface ReminderParams {
  participantId: string;
  reminderIntervalMonths: 1 | 3 | 6;
  languageCode?: string;
  channel?: string;
}

const toDbGender = (gender: CreateSessionParams['gender']): 'female' | 'male' | null => {
  if (gender === '여성') return 'female';
  if (gender === '남성') return 'male';
  return null;
};

/**
 * This legacy service is not used by the current UI, but remains type-safe for
 * future integrations. It does not calculate cross-instrument health scores.
 */
export const screeningService = {
  async createParticipantAndSession(params: CreateSessionParams) {
    const { data: participant, error: participantError } = await supabase
      .from('participants')
      .insert({
        display_name: params.displayName || null,
        age_group: params.ageGroup,
        gender: toDbGender(params.gender),
        birth_year_month: params.birthdate ? `${params.birthdate.slice(0, 7)}-01` : null,
        preferred_language: params.preferredLanguage || 'en',
        institution_id: params.institutionId || null,
      })
      .select('participant_id')
      .single();

    if (participantError || !participant) return null;

    const { data: session, error: sessionError } = await supabase
      .from('screening_sessions')
      .insert({
        participant_id: participant.participant_id,
        institution_id: params.institutionId || null,
        status: 'in_progress',
        language_code: params.preferredLanguage || 'en',
      })
      .select('session_id')
      .single();

    if (sessionError || !session) return null;
    return { participantId: participant.participant_id, sessionId: session.session_id };
  },

  async saveQuestionnaireResponses(input: {
    participantId: string;
    questionnaireVersionId: string;
    languageCode?: string;
    responses: QuestionnaireResponseRecord[];
  }) {
    const answered = input.responses.filter((response) => !response.skippedByLogic && (response.optionId || response.answerValue)).length;
    const { data: attempt, error: attemptError } = await supabase
      .from('questionnaire_attempts')
      .insert({
        participant_id: input.participantId,
        qv_id: input.questionnaireVersionId,
        language_code: input.languageCode || 'en',
        answered_items: answered,
        completion_status: 'incomplete',
      })
      .select('attempt_id')
      .single();

    if (attemptError || !attempt) return false;
    const { error } = await supabase.from('question_responses').insert(input.responses.map((response) => ({
      attempt_id: attempt.attempt_id,
      question_id: response.questionId,
      option_id: response.optionId || null,
      answer_value: response.answerValue || null,
      skipped_by_logic: Boolean(response.skippedByLogic),
      answered_at: response.skippedByLogic ? null : new Date().toISOString(),
    })));
    return !error;
  },

  async saveSoundTrials(input: {
    participantId: string;
    trials: SoundTrialRecord[];
    testMethod?: string;
    deviceInfo?: Record<string, string>;
    validityStatus?: string;
    languageCode?: string;
  }) {
    const { data: soundTest, error: soundTestError } = await supabase
      .from('sound_tests')
      .insert({
        participant_id: input.participantId,
        test_method: input.testMethod || 'browser_reference_sound_response',
        device_info: input.deviceInfo || {},
        is_calibrated: false,
        result_label_key: 'reference_sound_perception_result',
        validity_status: input.validityStatus || 'uncalibrated',
        completion_status: 'incomplete',
        language_code: input.languageCode || 'en',
      })
      .select('sound_test_id')
      .single();
    if (soundTestError || !soundTest) return false;

    const { error } = await supabase.from('sound_test_trials').insert(input.trials.map((trial) => ({
      sound_test_id: soundTest.sound_test_id,
      frequency_hz: trial.frequencyHz,
      ear: trial.ear,
      volume_step: trial.volumeStep,
      responded: trial.responded,
      response_time_ms: trial.responseTimeMs ?? null,
    })));
    return !error;
  },

  async saveCognitiveResults(params: CognitiveResultParams) {
    // The raw score remains null until an authorised, instrument-specific
    // review process applies a documented scoring rule.
    const { error } = await supabase.from('screening_results').insert({
      session_id: params.sessionId,
      module_type: 'minicog',
      result_kind: 'standard_instrument',
      raw_score: null,
      details: {
        clock_storage_reference: params.clockStorageReference || null,
        words_recalled_count: params.wordsRecalledCount,
        task_version: params.taskVersion || 'unreviewed',
      },
      result_label_key: 'review_pending',
      review_status: 'not_reviewed',
    });
    return !error;
  },

  /** No summary RPC is invoked: separate instruments are never combined. */
  async calculateScreeningSummary(_sessionId: string) {
    return null;
  },

  async saveReminder(params: ReminderParams) {
    const nextDue = new Date();
    nextDue.setMonth(nextDue.getMonth() + params.reminderIntervalMonths);
    const { error } = await supabase.from('reminders').insert({
      participant_id: params.participantId,
      interval_months: params.reminderIntervalMonths,
      channel: params.channel || 'in_app',
      next_due_at: nextDue.toISOString(),
      is_enabled: true,
      language_code: params.languageCode || 'en',
    });
    return { success: !error, message: error ? error.message : 'Reminder saved.' };
  },

  async getNearbyCareInstitutions(lat: number, lng: number, radiusKm: number = 15) {
    const { data, error } = await supabase.rpc('fn_nearby_care_institutions', {
      p_lat: lat,
      p_lng: lng,
      p_radius_km: radiusKm,
      p_category: null,
    });
    return error ? null : data;
  },

  /** Dashboard view was removed from the current schema. */
  async getInstitutionDashboardSummary(_institutionId?: string) {
    return null;
  },
};
