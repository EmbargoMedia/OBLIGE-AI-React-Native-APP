import type { HearingQuestion } from '@/features/hearing/constants/hearingTest';

export const adultResponseOptions = ['그렇지 않다', '가끔 그렇다', '항상 그렇다'] as const;
export const adultSource = '참고 문헌: 구호림·김진숙(2000), 「한국 노인성 난청의 청각장애지수(KHHIE)에 관한 검사-재검사 신뢰도」, 5(1), 133–154. 원 논문은 25문항이며 아래 41문항과 동일한 표준 도구가 아닙니다.';
export const adultSourceUrl = 'https://www.e-csd.org/upload/10041317.pdf';
export const adultValidationNotice = '사용자 제공 41문항 확장 문진입니다. 원문 대조·확장 문항의 타당도·채점 및 역채점 기준이 검증되지 않아 KHHIE 점수, 위험 등급 또는 정상 판정을 산정하지 않습니다.';
export { hearingAdvisoryNotice as adultAdvisoryNotice } from '@/features/hearing/constants/hearingAdvisory';
export const adultDomainDetails = [
  { id: 'social', title: '사회적·정서적 영향', start: 1, end: 6, content: '전화 통화, 대인관계, 사회활동과 정서적 경험' },
  { id: 'daily', title: '청력 상실의 영향', start: 7, end: 13, content: '여러 사람과의 대화, 작은 말소리, 방송과 공공장소의 의사소통' },
  { id: 'coping', title: '청력 상실에 대한 대처 및 인식', start: 14, end: 18, content: '대화 불안, 도움에 대한 인식, 자신감과 청력 문제 공개' },
  { id: 'communication', title: '타인의 이해와 소통', start: 19, end: 23, content: '가족·주변인과의 의사소통과 이해 경험' },
  { id: 'devices', title: '보청기에 대한 인식과 경험', start: 24, end: 30, content: '보청기 사용 경험, 외모·타인의 반응과 만족도' },
  { id: 'ears', title: '귀 사이의 청력 차이', start: 31, end: 34, content: '본인이 느끼는 좌우 귀의 차이와 청력 문제' },
  { id: 'history', title: '소리 주파수 및 귀 질환 이력', start: 35, end: 39, content: '높은·낮은 소리 청취와 귀 질환에 관한 본인 진술' },
  { id: 'need', title: '보청기 필요성 인식', start: 40, end: 41, content: '일상 대화와 보청기의 도움에 대한 인식' },
];
const adultQuestionTexts = [
  '청력상실로 인해 전화통화가 불편하신가요?',
  '청력 상실로 인해 낯선 사람을 만나거나 집에 방문객이 오는 것을 싫어합니까?',
  '친척, 친구, 이웃을 만나는 것을 피합니까?',
  '사교 모임에 참여하는 것이 어렵나요?',
  '청력 상실로 인해 성격이 더 나빠졌다고 느끼시나요?',
  '병원이나 관공서에서 상담할 때 말하는 내용을 이해하기 어렵나요?',
  '모임이나 파티에서 여러 사람과 대화하는 것이 어렵나요?',
  '청력 상실로 인해 짜증이 나거나 어리석은 느낌이 드나요?',
  '다른 사람이 속삭이거나 작은 소리로 말할 때 듣기가 어렵습니까?',
  'TV를 보거나 라디오를 들을 때 내용을 이해하기 어렵나요?',
  '식당에서 대화하기가 어렵나요?',
  '강당이나 예배실 등 넓은 장소에서 강의나 설교를 따라가기가 힘드신가요?',
  '넓은 공간에서 일대일 대화를 할 때 잘 들리지 않나요?',
  '여러 사람과 대화할 때, 잘못 들어서 엉뚱한 말을 할까봐 두려우신가요?',
  '청력이 상실된 경우에도 다른 사람의 도움이 필요하지 않다고 느끼십니까?',
  '다른 사람의 말을 잘 듣지 못해서 자기 이야기만 하게 됩니까?',
  '청력이 손상되어도 자신있고 당당하게 살고 있나요?',
  '당신은 청력 상실이 있다는 사실을 다른 사람에게 알리는 것을 싫어합니까?',
  '청력 상실로 인해 가족이 화를 내거나 말다툼을 한 적이 있습니까?',
  '가족, 친척, 주변 사람들과 대화할 때 긴장감을 느끼시나요?',
  'TV나 라디오를 너무 크게 듣는다고 주변 사람들과 말다툼을 하신 적이 있나요?',
  '가족이나 친척이 귀하의 말을 듣고 이해하는 데 어려움이 있습니까?',
  '당신의 가족이나 친척들은 당신의 청력 상실을 잘 이해하고 있습니까?',
  '보청기 착용 후 물 내리는 소리, 접시 부딪히는 소리 등 주변 소리가 너무 크게 들리는 것이 불편하신가요?',
  '보청기를 착용하면 나이가 더 들어 보인다고 생각하시나요?',
  '보청기를 착용하고 있는 모습을 다른 사람들이 볼까봐 두렵습니까?',
  '청력 상실로 인해 보청기를 착용해야 한다고 생각하시나요?',
  '다른 사람들이 당신이 보청기를 착용했다는 이야기를 할 때 신경이 쓰이시나요?',
  '보청기를 착용하면 다른 사람들이 당신을 무시하거나 무시한다고 느끼십니까?',
  '보청기 착용에 불만이 있으신가요?',
  '왼쪽과 오른쪽 중 어느 귀가 더 잘 들리나요?',
  '오른쪽 귀에 청력 문제가 있다고 느끼십니까?',
  '왼쪽 귀에 청력 문제가 있다고 느끼십니까?',
  '양쪽 귀의 청력 상실 정도가 비슷하다고 생각하시나요?',
  '높은 음의 소리를 듣는 데 어려움이 있습니까? (예: 여성이나 어린이의 목소리)',
  '중저음의 소리를 듣는 데 어려움이 있습니까? (예: 남자 목소리, 저음 악기)',
  '귀 감염(중이염) 진단을 받은 적이 있습니까?',
  '고막에 구멍이 뚫린 적이 있나요?',
  '귀에서 액체나 분비물이 나온 적이 있습니까?',
  '청력 상실로 인해 일상 대화가 어려워진다고 느끼십니까?',
  '보청기가 귀하의 청력 문제를 해결하는 데 도움이 될 것이라고 생각하십니까?',
];
export const adultQuestions: HearingQuestion[] = adultQuestionTexts.map((text, index) => {
  const number = index + 1;
  const domain = adultDomainDetails.find(item => number >= item.start && number <= item.end)?.title;
  const deviceExperience = number === 24 || number === 30;
  return {
    id: `adult-${number}`, text, domain,
    options: number === 31 ? ['양쪽 비슷함', '오른쪽이 더 잘 들림', '왼쪽이 더 잘 들림', '잘 모르겠음'] : deviceExperience ? [...adultResponseOptions, '해당 없음 · 보청기 착용 경험 없음'] : adultResponseOptions,
    note: deviceExperience ? '보청기를 착용한 경험이 없다면 해당 없음을 선택하세요.' : [15, 17, 23, 34, 41].includes(number) ? '응답의 의미가 다른 문항과 다를 수 있습니다. 선택한 응답을 그대로 기록하며 점수로 변환하지 않습니다.' : undefined,
  };
});
