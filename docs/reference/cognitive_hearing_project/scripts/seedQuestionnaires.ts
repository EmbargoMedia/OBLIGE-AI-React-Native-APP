import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { INFANT_QUESTIONNAIRE_MAP, ADOLESCENT_QUESTIONNAIRE } from '../src/data/questionnaires';

// ---------------------------------------------------------------------------
// Load and validate required environment variables.
// These must be set in .env (gitignored) — never hardcode credentials here.
// ---------------------------------------------------------------------------
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    '\n❌  Missing required environment variables for seed script.\n' +
    '    Ensure the following are set in your .env file:\n' +
    '      VITE_SUPABASE_URL\n' +
    '      SUPABASE_SERVICE_ROLE_KEY\n' +
    '    See .env for reference.\n'
  );
  process.exit(1);
}

// Use the service_role key (bypasses RLS) — only valid for this server-side script.
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);


interface StageSeed {
  questionnaire_id: string;
  target_age_group: 'infant' | 'adolescent';
  min_age_months: number | null;
  max_age_months: number | null;
  respondent: string;
  stageKey: string;
  title: string;
  source_reference: string;
  source_url?: string;
  questions: Array<{
    id: number;
    text: string;
    subdomain?: string;
    dependsOn?: {
      questionId: number;
      expectedAnswer: string;
    };
  }>;
}

const STAGES_TO_SEED: StageSeed[] = [
  // Adolescent
  {
    questionnaire_id: 'adolescent',
    target_age_group: 'adolescent',
    min_age_months: null,
    max_age_months: null,
    respondent: ADOLESCENT_QUESTIONNAIRE.respondent,
    stageKey: 'adolescent',
    title: ADOLESCENT_QUESTIONNAIRE.title,
    source_reference: ADOLESCENT_QUESTIONNAIRE.citation || '',
    source_url: ADOLESCENT_QUESTIONNAIRE.citationUrl,
    questions: ADOLESCENT_QUESTIONNAIRE.questions,
  },
  // Infants
  ...Object.entries(INFANT_QUESTIONNAIRE_MAP).map(([key, stage]) => {
    const parts = key.split('-').map(Number);
    return {
      questionnaire_id: `infant_${key.replace('-', '_')}`,
      target_age_group: 'infant' as const,
      min_age_months: parts[0],
      max_age_months: parts[1],
      respondent: stage.respondent,
      stageKey: key,
      title: stage.title,
      source_reference: stage.citation || '',
      source_url: stage.citationUrl,
      questions: stage.questions,
    };
  }),
];

async function seed() {
  console.log('Seeding questionnaires...');

  for (const stage of STAGES_TO_SEED) {
    console.log(`\nProcessing ${stage.questionnaire_id} (${stage.target_age_group})...`);

    // 1. Insert questionnaire
    const { error: qError } = await supabase.from('questionnaires').upsert(
      {
        questionnaire_id: stage.questionnaire_id,
        target_age_group: stage.target_age_group,
        min_age_months: stage.min_age_months,
        max_age_months: stage.max_age_months,
        respondent: stage.respondent,
      },
      { onConflict: 'questionnaire_id' }
    );

    if (qError) {
      console.error(`Error inserting questionnaire ${stage.questionnaire_id}:`, qError);
      process.exit(1);
    }

    // 2. Insert questionnaire_version
    const title_i18n = { en: stage.title };

    // Check if active version already exists
    const { data: existingVersions, error: evError } = await supabase
      .from('questionnaire_versions')
      .select('qv_id, version')
      .eq('questionnaire_id', stage.questionnaire_id)
      .eq('version', '1.0');

    if (evError) {
      console.error('Error checking existing versions:', evError);
      process.exit(1);
    }

    let qvId = existingVersions?.[0]?.qv_id;

    if (!qvId) {
      const { data: newVersion, error: vError } = await supabase
        .from('questionnaire_versions')
        .insert({
          questionnaire_id: stage.questionnaire_id,
          version: '1.0',
          title_i18n,
          source_reference: stage.source_reference,
          source_url: stage.source_url || null,
          item_count: stage.questions.length,
          permission_status: 'verified',
          is_active: true,
        })
        .select('qv_id')
        .single();

      if (vError) {
        console.error(`Error inserting version for ${stage.questionnaire_id}:`, vError);
        process.exit(1);
      }
      qvId = newVersion.qv_id;
    }

    console.log(`  qv_id: ${qvId}`);

    // 3. Insert questions
    for (const q of stage.questions) {
      const text_i18n = { en: q.text };
      let domain = q.subdomain || null;
      if (!domain) {
        if (stage.target_age_group === 'adolescent') {
          if (q.id <= 10) domain = '일상 대화';
          else if (q.id <= 12) domain = '학교 수업 환경';
          else domain = '소음 상황';
        } else {
          domain = '영유아 청각 선별';
        }
      }

      const { error: questError } = await supabase.from('questions').upsert(
        {
          qv_id: qvId,
          item_number: q.id,
          domain,
          text_i18n,
          is_required: true,
          depends_on_item: q.dependsOn?.questionId ?? null,
          depends_on_value: q.dependsOn?.expectedAnswer ?? null,
        },
        { onConflict: 'qv_id,item_number' }
      );

      if (questError) {
        console.error(`Error inserting question ${q.id} for ${stage.questionnaire_id}:`, questError);
        process.exit(1);
      }
    }
    console.log(`  Seeded ${stage.questions.length} questions for ${stage.questionnaire_id}`);
  }

  console.log('\nAll questionnaires seeded successfully!');
}

seed().catch((err) => {
  console.error('Seed script failed:', err);
  process.exit(1);
});
