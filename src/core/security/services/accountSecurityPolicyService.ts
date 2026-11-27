// Pure policy helpers: no network, tokens, storage or React.
export function getEmailVerificationState(user: { email_confirmed_at?: string | null; email?: string | null } | null): 'none' | 'verified' | 'unverified' {
  return !user?.email ? 'none' : user.email_confirmed_at ? 'verified' : 'unverified';
}
export function isConfirmedAccountDeletion(value: unknown, expectedUserId: string): boolean {
  if (!value || typeof value !== 'object' || !expectedUserId) return false;
  const response = value as { deleted?: unknown; userId?: unknown };
  return response.deleted === true && response.userId === expectedUserId;
}

export type ProviderRevocationStatus =
  | 'revoked'
  | 'already_revoked'
  | 'no_token'
  | 'not_configured'
  | 'failed';

export interface RevocationSummary {
  apple?: ProviderRevocationStatus;
  google?: ProviderRevocationStatus;
}

export function getWithdrawalRevocationWarnings(
  revocation: RevocationSummary | undefined,
  linked: { appleLinked?: boolean; googleLinked?: boolean } = {},
): string[] {
  const warnings: string[] = [];
  const checkProvider = (
    label: string,
    isLinked: boolean | undefined,
    status: ProviderRevocationStatus | undefined,
    fallbackSettingsHint: string,
  ) => {
    if (!isLinked && !status) return;
    if (status === 'revoked' || status === 'already_revoked') return;
    if (status === 'not_configured') {
      warnings.push(`${label} 서버 연결 해제 설정이 완료되지 않았습니다. ${fallbackSettingsHint}`);
    } else if (status === 'no_token') {
      warnings.push(`${label} 연결 토큰이 확인되지 않아 자동 해제를 완료하지 못했습니다. ${fallbackSettingsHint}`);
    } else {
      warnings.push(`${label} 연결 자동 해제 요청을 완료하지 못했습니다. ${fallbackSettingsHint}`);
    }
  };

  checkProvider(
    'Apple',
    linked.appleLinked,
    revocation?.apple,
    'iPhone 설정 > Apple ID > 암호 및 보안 > Apple ID를 사용하는 앱에서 직접 연결을 해제할 수 있습니다.',
  );
  checkProvider(
    'Google',
    linked.googleLinked,
    revocation?.google,
    'Google 계정 > 데이터 및 개인 정보 보호 > 서드파티 앱 및 서비스에서 직접 연결을 해제할 수 있습니다.',
  );
  return warnings;
}
