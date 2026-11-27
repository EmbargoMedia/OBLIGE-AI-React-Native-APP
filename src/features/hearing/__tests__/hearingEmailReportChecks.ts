import assert from 'node:assert';
import { getSupabaseClient } from '@/core/supabase/supabaseClient';
import * as supabaseClientMod from '@/core/supabase/supabaseClient';
import {
  hearingFrequencies,
  hearingLevels,
  type Ear,
  type HearingResult,
} from '@/features/hearing/constants/hearingTest';
import {
  createHearingDevices,
  createHearingProfile,
  getHearingQuestionOptions,
  getHearingQuestions,
} from '@/features/hearing/services/hearingTestService';
import {
  buildHearingEmailPayload,
  canSendHearingReportEmail,
  createHearingEmailIdempotencyKey,
  sendHearingReportEmail,
} from '@/features/hearing/services/hearingEmailService';

function buildAdultFixture(email = 'member@example.com'): HearingResult {
  const ears: Ear[] = ['right', 'left'];
  return {
    completedAt: '2026-11-20T08:30:00Z',
    profile: {
      ...createHearingProfile(email),
      participant: 'adult',
      name: 'Private<script>User</script>',
      sex: '여성',
      year: '1985',
      month: '05',
      day: '14',
    },
    consents: { purpose: true, minimum: true, research: false },
    devices: createHearingDevices(),
    answers: Object.fromEntries(
      getHearingQuestions('adult').map((q) => [q.id, getHearingQuestionOptions('adult', q)[0]]),
    ),
    tones: ears.flatMap((ear) =>
      hearingFrequencies.map((frequency) => ({ ear, frequency, level: hearingLevels[0], heard: true })),
    ),
  };
}

export async function runHearingEmailReportChecks(): Promise<boolean> {
  const adult = buildAdultFixture('member@example.com');

  // 1. Separate consent & verified own-email UI eligibility checks
  assert(
    !canSendHearingReportEmail({
      signedIn: false,
      verified: true,
      matchesAccount: true,
      emailConsent: true,
      busy: false,
      alreadySent: false,
      cooldown: 0,
    }),
  );
  assert(
    !canSendHearingReportEmail({
      signedIn: true,
      verified: false,
      matchesAccount: true,
      emailConsent: true,
      busy: false,
      alreadySent: false,
      cooldown: 0,
    }),
  );
  assert(
    !canSendHearingReportEmail({
      signedIn: true,
      verified: true,
      matchesAccount: false,
      emailConsent: true,
      busy: false,
      alreadySent: false,
      cooldown: 0,
    }),
  );
  assert(
    !canSendHearingReportEmail({
      signedIn: true,
      verified: true,
      matchesAccount: true,
      emailConsent: false,
      busy: false,
      alreadySent: false,
      cooldown: 0,
    }),
  );
  assert(
    !canSendHearingReportEmail({
      signedIn: true,
      verified: true,
      matchesAccount: true,
      emailConsent: true,
      busy: false,
      alreadySent: true,
      cooldown: 0,
    }),
  );
  assert(
    canSendHearingReportEmail({
      signedIn: true,
      verified: true,
      matchesAccount: true,
      emailConsent: true,
      busy: false,
      alreadySent: false,
      cooldown: 0,
    }),
  );

  // 2. Payload builder blocks missing consent & excludes PII from summary
  const summaryKey = createHearingEmailIdempotencyKey(adult, 'summary');
  const detailedKey = createHearingEmailIdempotencyKey(adult, 'detailed');
  assert(summaryKey !== detailedKey);
  assert.strictEqual(summaryKey, createHearingEmailIdempotencyKey(adult, 'summary'));

  assert.throws(() => buildHearingEmailPayload(adult, 'summary', false, summaryKey));
  const summaryPayload = buildHearingEmailPayload(adult, 'summary', true, summaryKey, 'member@example.com');
  assert.strictEqual(summaryPayload.details, undefined);
  assert(!JSON.stringify(summaryPayload).includes('Private<script>User</script>'));
  assert(!JSON.stringify(summaryPayload).includes('1985-05-14'));

  const detailedPayload = buildHearingEmailPayload(adult, 'detailed', true, detailedKey, 'member@example.com');
  assert(detailedPayload.details && detailedPayload.details.toneRows.length === 7);

  // 3. Client service enforces authenticated confirmed own email before Edge Function call
  const origGetClient = supabaseClientMod.getSupabaseClient;
  let mockUser: { id: string; email?: string; email_confirmed_at?: string | null } | null = null;
  let invokeCalls = 0;
  let lastInvokeBody: unknown = null;

  (supabaseClientMod as { getSupabaseClient: typeof getSupabaseClient }).getSupabaseClient = (() => ({
    auth: {
      getUser: async () => ({ data: { user: mockUser }, error: null }),
      getSession: async () => ({ data: { session: { access_token: 'jwt-test-token' } }, error: null }),
    },
    functions: {
      invoke: async (_fn: string, opts: { body: unknown }) => {
        invokeCalls += 1;
        lastInvokeBody = opts.body;
        return {
          data: { sent: true, recipient: mockUser?.email, variant: (opts.body as { variant: string }).variant, id: 'email_123' },
          error: null,
        };
      },
    },
  })) as unknown as typeof getSupabaseClient;

  try {
    // Unauthenticated / wrong user
    mockUser = { id: 'other-user', email: 'member@example.com', email_confirmed_at: '2026-11-20T00:00:00Z' };
    await assert.rejects(() => sendHearingReportEmail('user-1', adult, 'summary', true, summaryKey));

    // Unconfirmed email
    mockUser = { id: 'user-1', email: 'member@example.com', email_confirmed_at: null };
    await assert.rejects(() => sendHearingReportEmail('user-1', adult, 'summary', true, summaryKey));

    // Different email than profile email
    mockUser = { id: 'user-1', email: 'different@example.com', email_confirmed_at: '2026-11-20T00:00:00Z' };
    await assert.rejects(() => sendHearingReportEmail('user-1', adult, 'summary', true, summaryKey));

    assert.strictEqual(invokeCalls, 0);

    // Matching verified owner + explicit consent succeeds
    mockUser = { id: 'user-1', email: 'member@example.com', email_confirmed_at: '2026-11-20T00:00:00Z' };
    const receipt = await sendHearingReportEmail('user-1', adult, 'summary', true, summaryKey);
    assert.strictEqual(invokeCalls, 1);
    assert.strictEqual(receipt.sent, true);
    assert.strictEqual(receipt.recipient, 'member@example.com');
    assert.strictEqual((lastInvokeBody as { requestedEmail: string }).requestedEmail, 'member@example.com');
  } finally {
    (supabaseClientMod as { getSupabaseClient: typeof getSupabaseClient }).getSupabaseClient = origGetClient;
  }

  return true;
}
