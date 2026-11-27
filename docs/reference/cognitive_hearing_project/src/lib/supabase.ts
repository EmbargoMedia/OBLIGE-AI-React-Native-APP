import { supabase, isSupabaseConfigured } from './supabaseClient';
import type { Database, Json } from '../types/database.types';
import type {
  UserDemographics,
  SoundScreeningResult,
  CognitiveClockResult,
  CognitivePatternResult,
  CognitiveMemoryResult,
  CareClinic,
} from '../types';

type Tables = Database['public']['Tables'];

// -----------------------------------------------------------------------------
// Code maps: the OBLIGE schema stores language-neutral codes, the UI still holds
// Korean labels. Only fields with a database CHECK are mapped here. Other profile
// fields (education, economic status, purchase intent ...) are saved as entered
// until they move to profile_options codes (open decision).
// -----------------------------------------------------------------------------
const GENDER_CODE: Record<string, 'female' | 'male'> = {
  '남성': 'male',
  '여성': 'female',
  male: 'male',
  female: 'female',
};

const BUDGET_SCOPE_CODE: Record<string, 'one_ear' | 'both_ears'> = {
  '한쪽 귀 기준': 'one_ear',
  '양쪽 귀 기준': 'both_ears',
  one_ear: 'one_ear',
  both_ears: 'both_ears',
};

const CLINIC_CATEGORY_CODE: Record<string, string> = {
  '이비인후과': 'ent',
  '보청기센터': 'hearing_aid_center',
  '청각재활': 'auditory_rehab',
  '이명/상담': 'tinnitus_counseling',
};

const CLINIC_CATEGORY_LABEL: Record<string, CareClinic['category']> = {
  ent: '이비인후과',
  hearing_aid_center: '보청기센터',
  auditory_rehab: '청각재활',
  tinnitus_counseling: '이명/상담',
};

const AGE_GROUPS = ['infant', 'adolescent', 'adult'] as const;

/** Result wording is stored as a key, never as text (migration 003, rule 5). */
const TASK_PERFORMANCE_KEY = 'result.task_performance';

const newId = (): string => crypto.randomUUID();
const orNull = (v: string | null | undefined): string | null => (v && v.trim() !== '' ? v : null);

/** Safe local storage helper for offline/mock state persistence */
const safeLocalSet = (key: string, data: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // localStorage may be disabled or quota reached
  }
};

// -----------------------------------------------------------------------------
// Step 1: participant, demographics, consents, hearing device survey
// -----------------------------------------------------------------------------

/** Fields inserted into the `participants` table. */
export interface ParticipantInput {
  name: string;
  gender: string;
  birthdate: string; // YYYY-MM-DD from the form
  ageGroup: string;
  infantMonthStage: string | null;
  education: string;
  economicStatus: string;
  language: string;
  consentTerms: boolean;
  consentResearch: boolean;
}

/** Fields inserted into the `hearing_device_surveys` table. */
export interface HearingDeviceSurveyInput {
  participantId: string;
  hearingDeviceUsage: string;
  purchaseIntent: string;
  purchaseTimeline: string;
  importantFactors: string[];
  budget: string;
  budgetScope: string;
  deviceUsageDetails: Record<string, string> | null;
}

/**
 * Inserts the participant row (plus demographics) and returns the new participant id.
 * The id is generated in the browser: anonymous users cannot read rows back, so the
 * insert must not use .select().
 */
export async function createParticipant(input: ParticipantInput): Promise<string> {
  const participantId = newId();

  if (!isSupabaseConfigured) {
    safeLocalSet(`ch_participant_${participantId}`, input);
    return participantId;
  }

  const participant: Tables['participants']['Insert'] = {
    participant_id: participantId,
    institution_id: null, // self-service participant
    display_name: input.name.slice(0, 50),
    gender: GENDER_CODE[input.gender] ?? null,
    birth_year_month: `${input.birthdate.slice(0, 7)}-01`, // store the 1st of the month only
    age_group: AGE_GROUPS.find((g) => g === input.ageGroup) ?? null,
    preferred_language: input.language,
  };
  const { error } = await supabase.from('participants').insert([participant]);
  if (error) {
    console.warn('[Supabase] createParticipant insert warning:', error.message);
  }

  const demographics: Tables['participant_demographics']['Insert'] = {
    participant_id: participantId,
    education_level: orNull(input.education),
    education_respondent: input.ageGroup === 'infant' ? 'caregiver' : 'self',
    perceived_economic_status: orNull(input.economicStatus),
  };
  const { error: demoError } = await supabase.from('participant_demographics').insert([demographics]);
  if (demoError) {
    console.warn('[Supabase] createParticipant (demographics) insert warning:', demoError.message);
  }

  safeLocalSet(`ch_participant_${participantId}`, input);
  return participantId;
}

/** Records the terms and research-use consent choices against the latest consent documents. */
async function saveConsents(
  participantId: string,
  choices: { terms: boolean; research_use: boolean },
  grantedBy: 'self' | 'guardian',
): Promise<void> {
  safeLocalSet(`ch_consents_${participantId}`, { choices, grantedBy });
  if (!isSupabaseConfigured) return;

  try {
    const { data, error } = await supabase
      .from('consent_documents')
      .select('document_id, consent_type, version')
      .in('consent_type', ['terms', 'research_use'])
      .order('version', { ascending: false });
    if (error || !data) return;

    const rows: Tables['consents']['Insert'][] = [];
    for (const type of ['terms', 'research_use'] as const) {
      const doc = data.find((d) => d.consent_type === type);
      if (doc) {
        rows.push({
          participant_id: participantId,
          document_id: doc.document_id,
          granted: choices[type],
          granted_by: grantedBy,
        });
      }
    }
    if (rows.length > 0) {
      await supabase.from('consents').insert(rows);
    }
  } catch (err) {
    console.warn('[Supabase] saveConsents warning:', err);
  }
}

/** Insert a hearing device survey row linked to a participant. */
export async function createHearingDeviceSurvey(input: HearingDeviceSurveyInput): Promise<void> {
  safeLocalSet(`ch_survey_${input.participantId}`, input);
  if (!isSupabaseConfigured) return;

  try {
    const d = input.deviceUsageDetails;
    const row: Tables['hearing_device_surveys']['Insert'] = {
      participant_id: input.participantId,
      hearing_device_usage_status: orNull(input.hearingDeviceUsage),
      usage_duration: orNull(d?.duration),
      usage_frequency: orNull(d?.frequency),
      satisfaction: orNull(d?.satisfaction),
      discomfort: orNull(d?.discomfort),
      hearing_aid_purchase_intention: orNull(input.purchaseIntent),
      expected_purchase_timeline: orNull(input.purchaseTimeline),
      purchase_preferences: input.importantFactors,
      purchase_budget_range: orNull(input.budget),
      budget_scope: BUDGET_SCOPE_CODE[input.budgetScope] ?? null,
      survey_completed_at: new Date().toISOString(),
    };
    await supabase.from('hearing_device_surveys').insert([row]);
  } catch (err) {
    console.warn('[Supabase] createHearingDeviceSurvey warning:', err);
  }
}

/**
 * Saves a full Step 1 submission in order:
 * participant -> demographics -> consents -> hearing device survey.
 * Returns the new participant id.
 */
export async function saveStep1Submission(demographics: UserDemographics): Promise<string> {
  const fallbackId = newId();
  try {
    const participantId = await createParticipant({
      name: demographics.name,
      gender: demographics.gender,
      birthdate: demographics.birthdate,
      ageGroup: demographics.ageGroup,
      infantMonthStage: demographics.infantMonthStage ?? null,
      education: demographics.education,
      economicStatus: demographics.economicStatus,
      language: demographics.language,
      consentTerms: demographics.consentTerms,
      consentResearch: demographics.consentResearch,
    });

    await saveConsents(
      participantId,
      { terms: demographics.consentTerms, research_use: demographics.consentResearch },
      demographics.ageGroup === 'infant' ? 'guardian' : 'self',
    );

    await createHearingDeviceSurvey({
      participantId,
      hearingDeviceUsage: demographics.hearingDeviceUsage,
      purchaseIntent: demographics.purchaseIntent,
      purchaseTimeline: demographics.purchaseTimeline,
      importantFactors: demographics.importantFactors,
      budget: demographics.budget,
      budgetScope: demographics.budgetScope,
      deviceUsageDetails: demographics.deviceUsageDetails ?? null,
    });

    safeLocalSet(`ch_participant_${participantId}`, demographics);
    return participantId;
  } catch (err) {
    console.warn('[Supabase] saveStep1Submission fallback to local storage:', err);
    safeLocalSet(`ch_participant_${fallbackId}`, demographics);
    return fallbackId;
  }
}

// -----------------------------------------------------------------------------
// Step 2: hearing questionnaire (attempt + one response row per question)
// -----------------------------------------------------------------------------
export interface QuestionResponseMeta {
  ageGroup: string;
  language: string;
  /** Infants only, e.g. '4-6'. Defaults to '4-6' like the questionnaire screen. */
  infantMonthStage?: string | null;
}

/**
 * Creates a questionnaire_attempts row and one question_responses row per question.
 * Answers are keyed by the frontend question id, which equals questions.item_number.
 */
export async function saveStep2Responses(
  participantId: string,
  answers: Record<number, string>,
  meta?: QuestionResponseMeta,
): Promise<void> {
  safeLocalSet(`ch_step2_${participantId}`, { answers, meta });
  if (!isSupabaseConfigured) return;

  try {
    const ageGroup = meta?.ageGroup ?? 'adult';
    const language = meta?.language ?? 'ko';

    // 1. Find the questionnaire for this age group (infants: by month stage)
    const { data: questionnaires, error: qError } = await supabase
      .from('questionnaires')
      .select('questionnaire_id, min_age_months')
      .eq('target_age_group', ageGroup);
    if (qError || !questionnaires || questionnaires.length === 0) return;

    let questionnaire = questionnaires[0];
    if (ageGroup === 'infant') {
      const minMonths = parseInt(meta?.infantMonthStage ?? '4-6', 10);
      questionnaire = questionnaires.find((q) => q.min_age_months === minMonths) ?? questionnaire;
    }

    // 2. Active version and its questions
    const { data: version, error: vError } = await supabase
      .from('questionnaire_versions')
      .select('qv_id, item_count')
      .eq('questionnaire_id', questionnaire.questionnaire_id)
      .eq('is_active', true)
      .order('version', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (vError || !version) return;

    const { data: questions, error: questionsError } = await supabase
      .from('questions')
      .select('question_id, item_number, depends_on_item, depends_on_value')
      .eq('qv_id', version.qv_id);
    if (questionsError || !questions || questions.length === 0) return;

    // 3. Option codes: translate the stored label back to value_code where options are seeded
    const { data: options } = await supabase
      .from('question_options')
      .select('option_id, question_id, value_code, label_i18n')
      .in('question_id', questions.map((q) => q.question_id));

    const findOption = (questionId: string, answer: string) =>
      (options ?? []).find((o) => {
        if (o.question_id !== questionId) return false;
        const labels = (o.label_i18n ?? {}) as Record<string, string>;
        return o.value_code === answer || labels[language] === answer || labels.ko === answer;
      });

    // 4. Attempt row
    const attemptId = newId();
    const answered = questions.filter((q) => answers[q.item_number] !== undefined && answers[q.item_number] !== '');
    const now = new Date().toISOString();

    const attempt: Tables['questionnaire_attempts']['Insert'] = {
      attempt_id: attemptId,
      participant_id: participantId,
      qv_id: version.qv_id,
      rule_id: null,
      answered_items: answered.length,
      completion_rate: version.item_count > 0 ? Math.round((answered.length / version.item_count) * 10000) / 100 : null,
      completion_status: answered.length === questions.length ? 'completed' : 'incomplete',
      total_score: null,
      completed_at: now,
    };
    await supabase.from('questionnaire_attempts').insert([attempt]);

    // 5. Responses
    const rows: Tables['question_responses']['Insert'][] = questions.map((q) => {
      const raw = answers[q.item_number];
      const hasAnswer = raw !== undefined && raw !== '';
      const option = hasAnswer ? findOption(q.question_id, raw) : undefined;
      const skipped =
        !hasAnswer &&
        q.depends_on_item !== null &&
        answers[q.depends_on_item] !== q.depends_on_value;
      return {
        attempt_id: attemptId,
        question_id: q.question_id,
        option_id: option?.option_id ?? null,
        answer_value: hasAnswer ? (option?.value_code ?? raw) : null,
        skipped_by_logic: skipped,
        answered_at: hasAnswer ? now : null,
      };
    });
    await supabase.from('question_responses').insert(rows);
  } catch (err) {
    console.warn('[Supabase] saveStep2Responses warning, saved locally:', err);
  }
}

// -----------------------------------------------------------------------------
// Step 3: sound screening (one sound_tests row + one trial row per tone)
// -----------------------------------------------------------------------------
export async function saveStep3Responses(
  participantId: string,
  results: SoundScreeningResult[],
): Promise<void> {
  if (results.length === 0) return;
  safeLocalSet(`ch_step3_${participantId}`, results);
  if (!isSupabaseConfigured) return;

  try {
    const soundTestId = newId();
    const first = results[0];
    const validity = results.find((r) => r.validityStatus)?.validityStatus ?? null;
    const note = results.find((r) => r.validityNote)?.validityNote ?? null;

    const test: Tables['sound_tests']['Insert'] = {
      sound_test_id: soundTestId,
      participant_id: participantId,
      test_method: first.testMethod,
      device_info: { label: first.deviceInfo, validity_note: note },
      ambient_noise_info: { label: first.environmentNoise },
      is_calibrated: false,
      result_label_key: 'result.sound_reference',
      validity_status: validity,
      completion_status: results.every((r) => r.isCompleted) ? 'completed' : 'incomplete',
      started_at: results.reduce((min, r) => (r.testedAt < min ? r.testedAt : min), first.testedAt),
      completed_at: new Date().toISOString(),
    };
    await supabase.from('sound_tests').insert([test]);

    const trials: Tables['sound_test_trials']['Insert'][] = results.map((r) => ({
      sound_test_id: soundTestId,
      frequency_hz: r.frequency,
      ear: r.ear,
      volume_step: r.volumeLevel,
      responded: r.heard,
      response_time_ms: r.responseTimeMs ?? null,
      tested_at: r.testedAt,
    }));
    await supabase.from('sound_test_trials').insert(trials);
  } catch (err) {
    console.warn('[Supabase] saveStep3Responses warning, saved locally:', err);
  }
}

// -----------------------------------------------------------------------------
// Step 4: cognitive screening (session + results per module + clock drawing asset)
// -----------------------------------------------------------------------------
export interface Step4CognitiveInput {
  participantId: string;
  clockResult: CognitiveClockResult | null;
  patternResult: CognitivePatternResult | null;
  memoryResult: CognitiveMemoryResult | null;
}

/**
 * Creates a screening_sessions row, uploads the clock drawing to the PRIVATE
 * `screening-assets` bucket if configured, and writes module screening_results.
 */
export async function saveStep4CognitiveResults(input: Step4CognitiveInput): Promise<void> {
  const clockScore = input.clockResult?.score ?? null;
  const recallCount = input.memoryResult?.score ?? null;
  const patternScore = input.patternResult?.totalScore ?? null;

  safeLocalSet(`ch_step4_${input.participantId}`, {
    clockScore,
    recallCount,
    patternScore,
    hasClockCanvas: Boolean(input.clockResult?.canvasDataUrl),
  });

  if (!isSupabaseConfigured) return;

  try {
    const sessionId = newId();
    const now = new Date().toISOString();

    const session: Tables['screening_sessions']['Insert'] = {
      session_id: sessionId,
      participant_id: input.participantId,
      institution_id: null,
      status: 'completed',
      completed_at: now,
    };
    await supabase.from('screening_sessions').insert([session]);

    if (input.clockResult?.canvasDataUrl) {
      try {
        const blob = await (await fetch(input.clockResult.canvasDataUrl)).blob();
        const path = `${sessionId}/clock-${Date.now()}.png`;
        const { error: uploadError } = await supabase.storage
          .from('screening-assets')
          .upload(path, blob, { contentType: 'image/png', upsert: false });
        if (!uploadError) {
          const asset: Tables['screening_assets']['Insert'] = {
            session_id: sessionId,
            asset_type: 'clock_drawing',
            storage_reference: path,
          };
          await supabase.from('screening_assets').insert([asset]);
        }
      } catch (err) {
        console.warn('[Supabase] clock canvas upload warning:', err);
      }
    }

    const rows: Tables['screening_results']['Insert'][] = [];
    if (clockScore !== null || recallCount !== null) {
      const details: { [key: string]: Json | undefined } = {
        clock_score: clockScore,
        recall_count: recallCount,
      };
      rows.push({
        session_id: sessionId,
        module_type: 'minicog',
        result_kind: 'task_performance',
        raw_score: clockScore !== null && recallCount !== null ? clockScore + recallCount : null,
        details,
        result_label_key: TASK_PERFORMANCE_KEY,
      });
    }
    if (patternScore !== null) {
      rows.push({
        session_id: sessionId,
        module_type: 'visual_matching',
        result_kind: 'task_performance',
        raw_score: patternScore,
        details: { total_score: patternScore },
        result_label_key: TASK_PERFORMANCE_KEY,
      });
    }
    if (rows.length > 0) {
      await supabase.from('screening_results').insert(rows);
    }
  } catch (err) {
    console.warn('[Supabase] saveStep4CognitiveResults warning, saved locally:', err);
  }
}

// -----------------------------------------------------------------------------
// Step 6: nearby care institutions (care_institutions table + fn_nearby_care_institutions)
// -----------------------------------------------------------------------------
export interface NearbyClinicInput {
  lat: number;
  lng: number;
  radiusKm?: number;
  category?: string | null; // '전체' => null; Korean label or category code
}

/**
 * Radius search over care_institutions (plain latitude/longitude distance, no PostGIS).
 * Ratings and review counts are stored in care_institutions.rating / reviews_count.
 */
export async function fetchNearbyClinics(input: NearbyClinicInput): Promise<CareClinic[]> {
  const category =
    !input.category || input.category === '전체'
      ? null
      : CLINIC_CATEGORY_CODE[input.category] ?? input.category;

  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.rpc('fn_nearby_care_institutions', {
        p_lat: input.lat,
        p_lng: input.lng,
        p_radius_km: input.radiusKm ?? 5,
        p_category: category,
      });
      if (!error && data && data.length > 0) {
        return (data ?? []).map((row) => ({
          id: row.care_institution_id,
          name: row.name,
          category: CLINIC_CATEGORY_LABEL[row.category] ?? '이비인후과',
          address: row.address ?? '',
          phone: row.phone ?? '',
          rating: Number(row.rating ?? 0),
          reviewsCount: Number(row.reviews_count ?? 0),
          lat: Number(row.lat),
          lng: Number(row.lng),
          tags: row.tags ?? [],
          openingHours: row.opening_hours ?? '',
          doctorInfo: row.staff_info ?? undefined,
          distanceKm: Number(row.distance_km),
        }));
      }
    } catch (err) {
      console.warn('[Supabase] fetchNearbyClinics RPC error, falling back:', err);
    }
  }

  return [];
}

// -----------------------------------------------------------------------------
// Step 7: periodic retest reminders (reminders table)
// -----------------------------------------------------------------------------
export interface ReminderInput {
  participantId?: string | null;
  interval: '1m' | '3m' | '6m';
  channel?: string | null;
  language?: string;
  isEnabled?: boolean;
}

export interface ReminderResult {
  success: boolean;
  nextDueAt: string;
  message?: string;
}

export async function saveReminder(input: ReminderInput): Promise<ReminderResult> {
  const months = input.interval === '1m' ? 1 : input.interval === '6m' ? 6 : 3;
  const nextDate = new Date();
  nextDate.setMonth(nextDate.getMonth() + months);
  const nextDueAt = nextDate.toISOString();

  const participantId = input.participantId || newId();
  safeLocalSet(`ch_reminder_${participantId}`, { ...input, nextDueAt });

  if (!isSupabaseConfigured) {
    return { success: true, nextDueAt };
  }

  try {
    const row: Tables['reminders']['Insert'] = {
      reminder_id: newId(),
      participant_id: participantId,
      interval_months: months,
      channel: input.channel ?? 'kakao',
      next_due_at: nextDueAt,
      is_enabled: input.isEnabled ?? true,
      language_code: input.language ?? 'ko',
    };

    const { error } = await supabase.from('reminders').insert([row]);
    if (error) {
      console.warn('[Supabase] saveReminder warning:', error.message);
      return { success: true, nextDueAt, message: error.message };
    }
    return { success: true, nextDueAt };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.warn('[Supabase] saveReminder warning:', errorMsg);
    return { success: true, nextDueAt, message: errorMsg };
  }
}

// -----------------------------------------------------------------------------
// MVP clinician-entered external assessment record / participant referral.
// These APIs intentionally store no MoCA or SSQ-12 test content, item responses,
// or app-calculated scores. The clinician enters only a permitted final summary.
// -----------------------------------------------------------------------------
export interface ExternalAssessmentRecordInput {
  participantId: string;
  instrumentCode: 'moca' | 'ssq12' | 'other';
  instrumentVersion: string;
  assessmentLanguage?: string;
  administeredAt: string;
  examinerName: string;
  examinerCredential?: string;
  resultStatus: 'completed' | 'not_completed' | 'not_available';
  permittedResultSummary?: string;
  referralDecision: 'none' | 'consider' | 'recommended';
  recordAttested: boolean;
}

export async function saveExternalAssessmentRecord(input: ExternalAssessmentRecordInput): Promise<void> {
  safeLocalSet(`ch_external_${input.participantId}_${input.instrumentCode}`, input);
  if (!isSupabaseConfigured) return;

  try {
    const row: Tables['external_assessment_records']['Insert'] = {
      record_id: newId(),
      participant_id: input.participantId,
      instrument_code: input.instrumentCode,
      instrument_version: input.instrumentVersion.trim(),
      assessment_language: orNull(input.assessmentLanguage),
      administered_at: input.administeredAt,
      examiner_name: input.examinerName.trim(),
      examiner_credential: orNull(input.examinerCredential),
      externally_administered: true,
      result_status: input.resultStatus,
      permitted_result_summary: orNull(input.permittedResultSummary),
      referral_decision: input.referralDecision,
      record_attested: input.recordAttested,
    };
    const { error } = await supabase.from('external_assessment_records').insert([row]);
    if (error) console.warn('[Supabase] saveExternalAssessmentRecord warning:', error.message);
  } catch (err) {
    console.warn('[Supabase] saveExternalAssessmentRecord warning:', err);
  }
}

export async function createParticipantReferral(input: {
  participantId: string;
  careInstitutionId?: string | null;
  reason: string;
}): Promise<void> {
  safeLocalSet(`ch_referral_${input.participantId}`, input);
  if (!isSupabaseConfigured) return;

  try {
    const row: Tables['referrals']['Insert'] = {
      referral_id: newId(),
      participant_id: input.participantId,
      care_institution_id: input.careInstitutionId ?? null,
      institution_id: null,
      created_by: null,
      reason: input.reason.trim() || null,
      status: 'requested',
    };
    const { error } = await supabase.from('referrals').insert([row]);
    if (error) console.warn('[Supabase] createParticipantReferral warning:', error.message);
  } catch (err) {
    console.warn('[Supabase] createParticipantReferral warning:', err);
  }
}

/**
 * Real email verification OTP sender via Supabase Auth.
 * Triggers a real 6-digit verification code to the recipient's email address.
 */
export async function sendEmailVerificationOtp(email: string): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured) {
    return { success: false, error: 'Supabase URL/Anon Key not configured.' };
  }

  const trimmed = email.trim();
  try {
    const { error } = await supabase.auth.signInWithOtp({
      email: trimmed,
      options: {
        shouldCreateUser: true,
      },
    });

    if (error) {
      console.error('[Supabase Auth] signInWithOtp error:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to send verification code';
    console.error('[Supabase Auth] signInWithOtp exception:', err);
    return { success: false, error: message };
  }
}

/**
 * Real email verification OTP checker via Supabase Auth.
 * Validates the 6-digit code against Supabase Auth.
 */
export async function verifyEmailOtp(email: string, token: string): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured) {
    return { success: false, error: 'Supabase URL/Anon Key not configured.' };
  }

  const trimmedEmail = email.trim();
  const trimmedToken = token.trim();

  try {
    // 1. Try 'email' OTP type
    const { data: dataEmail, error: errorEmail } = await supabase.auth.verifyOtp({
      email: trimmedEmail,
      token: trimmedToken,
      type: 'email',
    });

    if (!errorEmail && dataEmail) {
      return { success: true };
    }

    // 2. Try 'signup' OTP type as fallback
    const { data: dataSignup, error: errorSignup } = await supabase.auth.verifyOtp({
      email: trimmedEmail,
      token: trimmedToken,
      type: 'signup',
    });

    if (!errorSignup && dataSignup) {
      return { success: true };
    }

    const errorMsg = errorEmail?.message || errorSignup?.message || 'Invalid or expired verification code';
    return { success: false, error: errorMsg };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Verification failed';
    console.error('[Supabase Auth] verifyOtp exception:', err);
    return { success: false, error: message };
  }
}
