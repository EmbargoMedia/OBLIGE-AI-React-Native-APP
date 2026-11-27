export type CarePage = 'hospital' | 'center' | 'support';
export type CareRegion = 'all' | 'seoul' | 'gyeonggi' | 'busan';
export type CareFocus = 'all' | 'test' | 'tinnitus' | 'hearingAid' | 'voiceAmplifier' | 'vertigo' | 'earFullness' | 'hyperacusis' | 'speechRehabilitation' | 'sleepRehabilitation' | 'cognitiveCounseling';
export type BenefitCategory = 'all' | 'hearing' | 'living' | 'rehabilitation';

// UI-only directory: these are not real institutions, addresses, distances, or verified services.
export interface CareFacilityPhoto { id: string; label: string; uri: string; }
export interface CarePlace {
  id: string; kind: 'hospital' | 'center'; title: string; region?: Exclude<CareRegion, 'all'>;
  countryCode?: string; cityCode?: string;
  area: string; subtitle: string; tags: string[]; focus: CareFocus[]; description: string;
  previewDistanceMeters?: number; previewDistanceLabel?: string; photos?: CareFacilityPhoto[];
}
export interface WelfareBenefit {
  id: string; title: string; category: Exclude<BenefitCategory, 'all'>; categoryLabel: string;
  summary: string; audience: string; support: string; application: string;
  preparation: string; caution: string; sourceName: string; sourceUrl: string;
}
export const careRoutes = {
  hospital: '/(tabs)/hearing-hospitals', center: '/(tabs)/hearing-centers', support: '/(tabs)/welfare-support',
} as const;
export const carePages: { value: CarePage; label: string }[] = [
  { value: 'hospital', label: '청력병원' }, { value: 'center', label: '청력센터' }, { value: 'support', label: '복지지원' },
];
export const careRegions: { value: CareRegion; label: string }[] = [
  { value: 'all', label: '전국' }, { value: 'seoul', label: '서울' }, { value: 'gyeonggi', label: '경기' }, { value: 'busan', label: '부산' },
];
export const careFocusOptions: { value: CareFocus; label: string }[] = [
  { value: 'all', label: '전체' }, { value: 'test', label: '청력검사' }, { value: 'tinnitus', label: '이명 상담' }, { value: 'hearingAid', label: '보청기' },
  { value: 'voiceAmplifier', label: '음성증폭기' }, { value: 'vertigo', label: '어지럼증' },
  { value: 'earFullness', label: '귀먹먹함' }, { value: 'hyperacusis', label: '소리과민증' },
  { value: 'speechRehabilitation', label: '언어재활' }, { value: 'sleepRehabilitation', label: '수면재활' },
  { value: 'cognitiveCounseling', label: '인지상담' },
];
export const benefitCategories: { value: BenefitCategory; label: string }[] = [
  { value: 'all', label: '전체 혜택' }, { value: 'hearing', label: '청력 · 보청기' }, { value: 'living', label: '생활 · 요금' }, { value: 'rehabilitation', label: '돌봄 · 재활' },
];
export const carePageCopy = {
  hospital: { title: '내게 맞는 청력병원', eyebrow: 'GLOBAL HEARING CARE · 50 COUNTRIES', caption: '나라와 도시, 원하는 거리로\n내게 맞는 청력 진료를 둘러보세요.', tip: '갑자기 청력이 떨어지거나 심한 어지럼이 있으면 검색을 기다리지 말고 신속히 의료기관을 방문하세요.' },
  center: { title: '내게 맞는 청력센터', eyebrow: 'PERSONAL HEARING CENTER · 50 COUNTRIES', caption: '나라와 도시, 원하는 거리로\n보청기 상담과 적합 관리를 둘러보세요.', tip: '청력센터는 병원과 다릅니다. 질환 진단·치료가 필요하면 이비인후과를 먼저 방문하고, 보청기 상담 시 자격·등록 여부를 확인하세요.' },
  support: { title: '나를 위한 복지지원', eyebrow: 'BETTER TOGETHER · BENEFIT LOUNGE', caption: '청력과 일상에 도움이 되는 혜택,\n지원 대상부터 신청 방법까지.', tip: '지원 여부와 금액은 개인 조건·지역·해당 연도 기준에 따라 달라집니다. 신청 전 담당 기관의 최신 안내를 확인하세요.' },
};
export const carePlaceExamples: CarePlace[] = [
  { id: 'hospital-seoul-a', kind: 'hospital', title: '이비인후과 · 청력 진료 예시 A', region: 'seoul', area: '서울 · 강남 지역 예시', subtitle: '청력과 귀 건강을 위한 진료', tags: ['청력검사', '이명 상담', '보청기 처방'], focus: ['test', 'tinnitus', 'hearingAid'], description: '청력검사·이명 상담·보청기 처방 정보를 배치하는 병원 상세 화면의 예시입니다. 실제 진료 내용과 담당 의료진은 아직 연결되지 않았습니다.' },
  { id: 'hospital-seoul-b', kind: 'hospital', title: '귀 건강 클리닉 예시 B', region: 'seoul', area: '서울 · 마포 지역 예시', subtitle: '귀 불편감과 이명 상담', tags: ['청력검사', '이명 상담'], focus: ['test', 'tinnitus'], description: '검사 종류와 방문 전 준비사항을 살펴보는 클리닉 화면 예시입니다. 실제 의료기관을 의미하지 않습니다.' },
  { id: 'hospital-gyeonggi', kind: 'hospital', title: '청력검사 진료실 예시 C', region: 'gyeonggi', area: '경기 · 수원 지역 예시', subtitle: '청력검사와 보청기 처방 상담', tags: ['청력검사', '보청기 처방'], focus: ['test', 'hearingAid'], description: '지역별 청력 진료 정보를 보여주는 구성 예시입니다. 진료 가능 여부·비용·처방 조건은 실제 연동 후 확인해야 합니다.' },
  { id: 'hospital-busan', kind: 'hospital', title: '이비인후과 상담 예시 D', region: 'busan', area: '부산 · 해운대 지역 예시', subtitle: '청력과 이명 진료 안내', tags: ['청력검사', '이명 상담'], focus: ['test', 'tinnitus'], description: '부산 지역 검색 화면을 확인하기 위한 예시 카드입니다. 표시된 기관이나 주소로 방문하지 마세요.' },
  { id: 'center-seoul-a', kind: 'center', title: '보청기 상담센터 예시 A', region: 'seoul', area: '서울 · 강남 지역 예시', subtitle: '보청기 상담 · 개인별 적합 관리', tags: ['보청기 상담', '적합 관리', '청력 확인'], focus: ['test', 'hearingAid'], description: '제품 상담·적합 관리·사후 관리 정보를 배치하는 센터 화면 예시입니다. 실제 센터나 전문 자격·공단 등록을 확인한 정보가 아닙니다.' },
  { id: 'center-seoul-b', kind: 'center', title: '청력 케어센터 예시 B', region: 'seoul', area: '서울 · 종로 지역 예시', subtitle: '일상의 소리를 위한 상담', tags: ['보청기 상담', '사후 관리'], focus: ['hearingAid'], description: '보청기 상담과 사후 관리 정보를 비교하는 예시입니다. 제품 가격·보증·운영시간은 아직 제공하지 않습니다.' },
  { id: 'center-gyeonggi', kind: 'center', title: '보청기 적합센터 예시 C', region: 'gyeonggi', area: '경기 · 성남 지역 예시', subtitle: '보청기 선택과 적합 관리', tags: ['보청기 상담', '청력 확인', '적합 관리'], focus: ['test', 'hearingAid'], description: '경기 지역 목록 구성을 위한 가상 센터입니다. 병원의 진단·치료를 대체하지 않습니다.' },
  { id: 'center-busan', kind: 'center', title: '청력 상담라운지 예시 D', region: 'busan', area: '부산 · 부산진 지역 예시', subtitle: '보청기 이용과 관리 안내', tags: ['보청기 상담', '사후 관리'], focus: ['hearingAid'], description: '부산 지역 센터 목록의 화면 예시입니다. 실제 방문·예약·전화 연결은 제공하지 않습니다.' },
];
const welfareGuideUrl = 'https://www.bokjiro.go.kr/ssis-tbu/cms/pc/common/download/2026%20%EB%82%98%EC%97%90%EA%B2%8C%20%ED%9E%98%EC%9D%B4%20%EB%90%98%EB%8A%94%20%EB%B3%B5%EC%A7%80%EC%84%9C%EB%B9%84%EC%8A%A4_%EB%B6%84%EA%B6%8C(%EC%9E%A5%EC%95%A0%EC%9D%B8).pdf';
const guideSource = { sourceName: '복지로 · 2026 장애인 복지서비스 안내서', sourceUrl: welfareGuideUrl };
export const welfareBenefits: WelfareBenefit[] = [
  { id: 'hearing-aid', title: '보청기 건강보험 급여', category: 'hearing', categoryLabel: '청력 · 보청기', summary: '청각장애 등록자의 보청기 구입과 적합 관리에 대한 급여 안내', audience: '청각장애 등록자 중 이비인후과 전문의가 보청기 사용이 도움이 된다고 판단하고 급여 인정 기준을 충족한 사람', support: '인정 기준에 따른 보청기 구입 및 적합 관리 급여. 지급액과 본인부담은 보험 자격·제품·급여 기준에 따라 달라집니다.', application: '이비인후과 처방 → 공단 등록 업소에서 구입 → 착용 1개월 이후 검수 → 국민건강보험공단에 급여 청구', preparation: '보조기기 처방전·검수확인서, 구입 증빙, 구매 표준계약서 등. 공단의 필수 서류 목록을 확인하세요.', caution: '처방 전 구입하지 마세요. 양측 지원에는 별도 조건이 있으며, 의료급여 대상자는 지자체 절차를 확인해야 합니다.', sourceName: '국민건강보험공단 · 보청기 지급기준', sourceUrl: 'https://www.nhis.or.kr/nhis/policy/wbhada11900m01.do' },
  { id: 'pension', title: '장애인연금', category: 'living', categoryLabel: '생활 · 요금', summary: '중증장애인의 생활 안정을 위한 소득 지원', audience: '장애 정도·연령·소득인정액 등 장애인연금의 수급 기준을 충족한 사람', support: '기초급여와 부가급여 등 해당 기준에 따른 지원. 모든 등록장애인에게 동일하게 지급되는 제도는 아닙니다.', application: '주소지 읍·면·동 행정복지센터에서 상담하거나 복지로의 신청 안내를 확인하세요.', preparation: '신분증, 지급 계좌, 소득·재산 관련 서류 등 담당 기관의 안내에 따라 준비하세요.', caution: '장애 정도와 가구 조건에 따라 대상·금액이 다르며, 이 화면에서는 자격을 판정하지 않습니다.', ...guideSource },
  { id: 'allowance', title: '장애수당', category: 'living', categoryLabel: '생활 · 요금', summary: '소득 기준 등을 충족하는 장애인을 위한 생활 지원', audience: '장애 정도·연령·기초생활수급 또는 차상위 요건 등 장애수당의 지급 기준을 충족한 사람', support: '수급 자격과 생활 형태 등에 따른 수당. 장애인연금과는 지원 대상 및 기준이 다릅니다.', application: '주소지 읍·면·동 행정복지센터에서 대상 여부와 신청 방법을 상담하세요.', preparation: '신분증, 계좌 정보 및 소득·재산 확인 서류 등 필요 서류를 담당 기관에 문의하세요.', caution: '장애 등록만으로 자동 지급되지 않으며, 신청 후 수급 요건 확인이 필요합니다.', ...guideSource },
  { id: 'telecom', title: '통신요금 등 생활요금 감면', category: 'living', categoryLabel: '생활 · 요금', summary: '등록장애인을 위한 요금감면 제도 살펴보기', audience: '등록장애인 등 개별 요금감면 제도의 적용 기준을 충족한 사람', support: '통신 등 서비스별 감면 제도. 명의·요금제·중복 감면 여부에 따라 혜택이 달라집니다.', application: '이용 중인 통신사나 서비스 제공 기관에 감면 적용 여부를 문의하세요.', preparation: '본인 확인과 장애 등록 확인을 위한 자료. 대리 신청 시 추가 서류가 필요할 수 있습니다.', caution: '감면율과 적용 범위는 사업자·서비스별로 다르므로 가입 또는 변경 전 공식 안내를 확인하세요.', ...guideSource },
  { id: 'sign-language', title: '수어통역센터 이용', category: 'rehabilitation', categoryLabel: '돌봄 · 재활', summary: '일상 속 의사소통을 돕는 수어통역 지원', audience: '수어통역 등 의사소통 지원이 필요한 청각·언어장애인 등 센터의 이용 기준에 해당하는 사람', support: '상담 및 의사소통 지원. 가능한 통역 방식과 지원 범위는 지역 센터에 확인하세요.', application: '거주 지역 수어통역센터에 이용 방법과 예약 가능 여부를 문의하세요.', preparation: '통역이 필요한 날짜·장소·내용을 정리하고 센터에 사전 문의하세요.', caution: '지역·운영시간·인력에 따라 지원 가능 여부가 달라지며, 이 앱에서는 통역을 예약하지 않습니다.', ...guideSource },
  { id: 'child-rehabilitation', title: '장애아동 발달재활서비스', category: 'rehabilitation', categoryLabel: '돌봄 · 재활', summary: '청능·언어 등 장애아동의 발달재활을 돕는 이용권', audience: '청각·언어 등 해당 장애아동으로 연령·소득 등 서비스 기준을 충족한 가구. 어린 아동의 장애 등록 예외는 별도 확인이 필요합니다.', support: '지정 제공기관에서 이용하는 발달재활서비스 바우처. 지원액·본인부담과 이용 가능 서비스는 자격에 따라 다릅니다.', application: '아동 주소지 읍·면·동 행정복지센터에 신청 절차를 문의하세요.', preparation: '장애 등록 또는 서비스 의뢰 관련 자료, 소득 확인 자료 등 담당 기관이 요청하는 서류를 준비하세요.', caution: '나이·소득·장애 유형·제공기관 기준을 확인해야 하며 모든 아동에게 자동 지원되지 않습니다.', ...guideSource },
];
