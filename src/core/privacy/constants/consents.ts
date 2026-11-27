export const consentDocumentVersion = '2026-11-17-v1';
export interface ConsentChoices { privacy_collection: boolean; third_party_provision: boolean; marketing_collection: boolean; advertising_email: boolean; }
export type ConsentKey = keyof ConsentChoices;
export const emptyConsentChoices: ConsentChoices = { privacy_collection: false, third_party_provision: false, marketing_collection: false, advertising_email: false };
export const consentItems: { key: ConsentKey; label: string; required: boolean; detail: string }[] = [
  { key: 'privacy_collection', label: '개인정보 수집 및 이용 동의', required: true, detail: '제1조~제3조에 따른 개인정보 수집 목적, 항목 및 보유·이용 기간에 동의합니다.' },
  { key: 'third_party_provision', label: '개인정보 제3자 제공 동의', required: true, detail: '제4조에 명시된 ㈜나이스평가정보 및 의료기관에 대한 개인정보 제공 내용에 동의합니다.' },
  { key: 'marketing_collection', label: '마케팅 목적의 개인정보 수집 및 이용 동의', required: false, detail: '제1조 제3항의 마케팅·판촉 목적과 제2조 및 제3조의 수집 항목·보유 기간에 동의합니다. 동의하지 않아도 기본 서비스 이용이 가능합니다.' },
  { key: 'advertising_email', label: '광고 정보 수신 동의', required: false, detail: '제1조 제3항 제1호에 따른 회사의 홍보 또는 광고 관련 이메일 수신에 동의합니다. 동의하지 않아도 기본 서비스 이용이 가능합니다.' },
];
// Supplied by the app owner; do not invent international-transfer recipients or terms.
export const privacyDocument = `[개인정보 수집 및 이용동의]

제1조 (수집목적)
’회사’는 수집한 개인정보를 다음의 목적을 위해 활용합니다.
① ‘이용약관’의 동의 및 그 내용의 충실한 이행
② 각종 불만 처리 등 고객관리 사항
③ 마케팅 및 판촉
1. 회사의 홍보 또는 광고 관련 이메일 발송
2. 이벤트 및 프로모션의 진행과 상품 또는 사은품 증정
3. 각종 행사, 특별 프로그램, 판촉선물 등의 배송, 신상품 등에 대한 공지사항 전달

제2조 (수집항목)
① 필수항목 : ‘회사’는 전조의 목적을 위하여 필수항목인 개인정보를 수집하며 법령 근거 없이 제3자에게 제공하지 않습니다.
-이메일주소

② 선택사항 : 선택 항목은 필요한 최소한의 정보 외의 개인정보 수집에는 동의하지 아니할 수 있습니다. 그러나 제공에 동의하지 않을 경우 사용목적에 명시한 서비스가 제한됩니다.
이메일 주소, 난청인의 개인정보 및 ‘이용약관’의 계약해지와 관련된 구체적 사유

③ ‘엠바고미디어’가 인터넷 홈페이지를 제공하는 경우 해당 인터넷 홈페이지 이용 과정에서 다음과 같은 정보가 생성되어 수집될 수 있습니다.- 해당 시스템 이용 기록, 접속 로그, 쿠키, 접속 IP 정보, 이용 정지 기록 등

제3조 (보유 및 이용기간)
원칙적으로, 개인정보 수집 및 이용목적이 달성된 후에는 해당 정보를 지체 없이 파기합니다. 다만, 다음의 정보에 대해서는 아래의 이유로 명시한 기간 동안 보존합니다.
① 내부 방침에 의한 정보보유 사유
1. 보유 정보 : 제2조제1항 및 제2항의 내용
2. 보유 이유 : 계약해지 사유를 조사하여 회원의 불만사항 개선과 운영시스템 정비 등 스마트히어링에이전트 앱 운영을 위한 정책수립
3. 보유 기간 : 계약해지 등으로 인한 동의 철회 이후 계약의 이행 및 관계법령상 보유기간인 통상 1년간
② 기타 관계법령에 의한 정보보유 사유
‘회사’는 기타 관계법령에 의거하여 계약해지 등으로 인한 동의 철회 이후 일정기간 동안 소정의 개인정보를 보유할 수 있습니다.

제4조 (개인정보 제3자 제공 동의)
‘회사’는 ‘이용약관’의 성실한 이행을 위하여 아래와 같이 귀하의 개인정보를 제공하고 있습니다.
① 본 동의서 제2조 제1항, 제2항
1. 제공 대상 : ㈜나이스평가정보(휴대폰 본인인증 업체), 의료기관
2. 제공 정보의 이용목적 : 본 동의서 제1조의 내용과 동일
3. 제공 정보의 보유 및 이용 기간 : 본 동의서 제3조의 내용과 동일

본인은 위 동의 내용을 이해하였으며 직접 한 줄씩 읽고 이해하였음을 확인하며, 이에 동의합니다.`;
export function hasRequiredConsents(choices: ConsentChoices): boolean { return choices.privacy_collection && choices.third_party_provision; }
