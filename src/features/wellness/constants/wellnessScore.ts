// A transparent product index, not a validated health, happiness or diagnostic measure.
export const happinessScoreVersion = 'oblige-response-index-v1';
export const happinessScoreWeights = { hearing: 0.5, cognition: 0.5 } as const;
export const happinessScoreNotice = '서비스 참고용 응답·활동 점수입니다. 높은 점수가 정상 청력·인지기능이나 행복·건강 수준을 뜻하지 않습니다. 표준 Mini-Cog, 난청 등급, 질환 위험도는 산정하지 않습니다.';
export const happinessScoreFormula = '행복건강점수 = 청력 응답 점수 × 50% + 인지 활동 점수 × 50%. 두 점수가 모두 있을 때만 산정하고 최종 값만 반올림합니다.';
export const hearingResponseFormula = '청력 응답 점수 = 들림 응답이 있는 귀·주파수 항목 ÷ 전체 14항목 × 100. 문진은 별도 기록하며 점수에 넣지 않습니다. 재생 단계는 임상 청력역치가 아닙니다.';
export const cognitionActivityFormula = '인지 활동 점수 = (단어 회상 / 3 + 패턴 정답 / 4 + 시각 기억 정답 / 3) ÷ 3 × 100. 패턴·시각 기억은 이 자체 활동 지수에만 사용하며 표준 Mini-Cog에 합산하지 않습니다. 검토 전 시계 그림은 점수에서 제외합니다.';
export const happinessScoreScopeNotice = '각 검사에서 가장 최근에 완료한 결과를 사용합니다. 서로 다른 날짜의 결과일 수 있으며 같은 사람이 응답한 경우에만 참고하세요. 영유아 보호자 관찰과 보호자의 인지 결과는 합치지 않습니다. 걸음·수면은 이 점수에 포함하지 않습니다.';
