// Pre-release only: set false before deployment to restore the existing usage limits.
export const hearingPreReleaseAccess: boolean = true;

export const hearingUsagePolicy = {
  storageKey: 'oblige.hearing-usage.v1',
  guestMonthlyLimit: 3,
  timeZone: 'Asia/Seoul',
  notice: hearingPreReleaseAccess ? '앱 배포 전에는 회원가입·로그인 없이 누구나 청력테스트를 이용할 수 있습니다.' : '주 1회 이용 · 한 달에 4회째부터 회원가입이 필요한 멤버 서비스입니다.',
  calendarNotice: hearingPreReleaseAccess ? '주간·월간 횟수 제한 없이 반복 이용할 수 있습니다.' : '한국 시간 기준 월요일~일요일에 1회, 매월 1일에 월 이용 횟수가 갱신됩니다. 회원도 주 1회 이용합니다.',
  storageNotice: hearingPreReleaseAccess ? '배포 전에는 이용 횟수를 집계·저장하지 않습니다. 검사 입력은 임시 처리하며, 회원의 별도 저장 동의와 결과 저장 버튼을 누른 경우에만 비공개 문진·소리 기록을 보관합니다.' : '이용 시작 시 1회로 집계합니다. 시작 일시만 이 기기에 저장하며, 설문·개인정보는 저장하지 않습니다. 기기 변경·앱 데이터 삭제 시 횟수가 초기화됩니다.',
} as const;
