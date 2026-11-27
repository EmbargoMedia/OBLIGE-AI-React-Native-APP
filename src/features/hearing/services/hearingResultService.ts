import * as Clipboard from 'expo-clipboard';
import { shareReportText } from '@/features/communication/services/communicationService';
import { hearingDisclaimer, infantSoundNotice, participantOptions, type HearingResult, type HearingSharePlatform } from '@/features/hearing/constants/hearingTest';
import { adultSource, adultSourceUrl } from '@/features/hearing/constants/hearingAdult';
import { hearingAdvisoryNotice, hearingAdvisoryScopeNotice } from '@/features/hearing/constants/hearingAdvisory';
import { hearingScoreDesignRows, hearingScoreDesignNotice, hearingScoreValidationNotice, hearingScorePendingLabel, hearingScorePendingDetail } from '@/features/hearing/constants/hearingScoreDesign';
import { theme } from '@/shared/theme/theme';
import { hearingMetricNotice, hearingCalibrationNotice, hearingCalibrationFrequencyNotice, hearingCognitionNotice, hearingClinicalStatusNotice } from '@/features/hearing/constants/hearingMetrics';
import { getHearingQuestions, getParticipantAge } from '@/features/hearing/services/hearingTestService';
import { evaluateHearingRecord } from '@/features/hearing/services/hearingEvaluationService';
import { getHearingInsights } from '@/features/hearing/services/hearingInsightService';
import { hearingRecordScoreNotice, hearingRecordScoreFormula, hearingWhoNotice, hearingWhoSource } from '@/features/hearing/constants/hearingExperience';
import { buildHearingClinicalReferenceHtml } from '@/features/hearing/services/hearingClinicalReferenceService';
import { hearingClinicalPendingNotice } from '@/features/hearing/constants/hearingClinicalReference';
export function buildHearingShareText(result: HearingResult): string {
  // Omit name, email, DOB, individual survey answers, domain distributions and purchase intentions.
  const evaluation = evaluateHearingRecord(result);
  const toneLines = evaluation.isInfant ? ['영유아 · 보호자 소리 관찰 기록', ...evaluation.infantSoundRows.map(row => `${row.frequencyLabel}: ${row.label}`), infantSoundNotice] : ['양쪽 귀 소리 인지 반응 기록', ...evaluation.rows.map(row => `${row.frequency}: 오른쪽 ${row.right} / 왼쪽 ${row.left}`)];
  const recordMetrics = [evaluation.metrics.combined, evaluation.metrics.survey, evaluation.metrics.sound, ...(evaluation.metrics.heard ? [evaluation.metrics.heard] : []), ...evaluation.metrics.ears];
  const insight = getHearingInsights(result);
  return ['OBLIGE · 청력테스트 통합 응답 기록', `문진 + 소리 통합 기록 점수: ${insight.recordScore === null ? '미산정' : `${insight.recordScore}/100점`} · 완료 정도만 집계`, hearingRecordScoreNotice, ...recordMetrics.map(item => `${item.label}: ${item.percentage === null ? '미산정' : `${item.percentage}%`} (${item.count}/${item.total}개)`), hearingMetricNotice, ...toneLines, hearingClinicalStatusNotice, hearingScorePendingLabel, hearingScoreDesignNotice, hearingScoreValidationNotice, '기기 출력 검증 대기 · 표준 교정 미적용 · 귀별 청취 기준 미산정', hearingCognitionNotice, '문진과 소리 반응을 합산한 임상 점수·진단을 제공하지 않습니다.', hearingDisclaimer].join('\n');
}
export async function shareHearingResult(result: HearingResult, platform: HearingSharePlatform): Promise<string> {
  const text = buildHearingShareText(result);
  if (platform === 'copy') { await Clipboard.setStringAsync(text); return '이름·이메일·생년월일을 제외한 결과를 복사했습니다.'; }
  return shareReportText({ title: 'OBLIGE · 청력테스트 통합 응답 기록', text }, platform);
}
function escapeHtml(text: string): string { return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
export function buildHearingReportHtml(result: HearingResult): string {
  const evaluation = evaluateHearingRecord(result);
  const age = getParticipantAge(result.profile, new Date(result.completedAt));
  const rows = (items: [string, string][]) => items.map(([label, value]) => `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`).join('');
  const questions = getHearingQuestions(result.profile.participant);
  const domainRows = evaluation.domains.map(domain => `<tr><th>${escapeHtml(domain.title)}<br>${domain.range}</th><td>${escapeHtml(domain.content)}<br>응답 ${domain.answered}/${domain.total}<br>${escapeHtml(domain.values)}</td></tr>`).join('');
  const infantTable = `<table><tr><th>주파수</th><th>보호자 실제 관찰</th></tr>${evaluation.infantSoundRows.map(row => `<tr><th>${escapeHtml(row.frequencyLabel)}</th><td>${escapeHtml(row.label)}</td></tr>`).join('')}</table>`;
  const toneRows = evaluation.rows.map(row => `<tr><th>${row.frequency}</th><td>${escapeHtml(row.right)}</td><td>${escapeHtml(row.left)}</td></tr>`).join('');
  const stageTables = evaluation.earSummaries.map(ear => `<h3>${escapeHtml(ear.label)} · 재생 단계별 실제 응답</h3><p>응답 상태는 기록 분류입니다. 임상 스크리닝 등급이 아닙니다.</p><table><tr><th>주파수</th><th>응답 상태</th><th>40단계</th><th>50단계</th><th>60단계</th><th>70단계</th></tr>${ear.records.map(record => `<tr><th>${escapeHtml(record.frequencyLabel)}</th><td>${escapeHtml(record.responseStatus)}</td>${record.stages.map(stage => `<td>${escapeHtml(stage.label)}</td>`).join('')}</tr>`).join('')}</table>`).join('');
  const recordMetrics = [evaluation.metrics.combined, evaluation.metrics.survey, evaluation.metrics.sound, ...(evaluation.metrics.heard ? [evaluation.metrics.heard] : []), ...evaluation.metrics.ears];
  const metricRows = rows(recordMetrics.map(item => [item.label, `${item.percentage === null ? '미산정' : `${item.percentage}%`} (${item.count}/${item.total}개) — ${item.detail}`]));
  const metricReasons = evaluation.metrics.reasons.map(reason => `<p>${escapeHtml(reason)}</p>`).join('');
  const insight = getHearingInsights(result);
  const insightHtml = insight.insights.map(item => `<h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.detail).replace(/\n/g, '<br>')}</p>`).join('');
  const scoreDesignRows = hearingScoreDesignRows.map(band => `<tr><th>${escapeHtml(band.range)}</th><td>${escapeHtml(band.status)}</td><td>${escapeHtml(band.result)}</td></tr>`).join('');
  const clinicalReference = result.profile.participant === 'adult' ? buildHearingClinicalReferenceHtml() : '';
  const scoreDesign = `<h2>청력 점수 구간 · 제품 UX 설계안</h2><p>${escapeHtml(hearingScorePendingLabel)}<br>${escapeHtml(hearingScorePendingDetail)}</p><p>${escapeHtml(hearingScoreDesignNotice)}</p><p>현재 개인 결과가 아닌 향후 점수 표시 기준안입니다.</p><table><tr><th>청력 점수</th><th>스크리닝 상태</th><th>결과 표시</th></tr>${scoreDesignRows}</table><p>${escapeHtml(hearingScoreValidationNotice)}</p>`;
  const sourceNote = result.profile.participant === 'adult' ? `${adultSource} 논문: ${adultSourceUrl}` : evaluation.isInfant ? '출처(사용자 제공): 이지영 외(2016), 「유아 건강검진을 위한 청력 설문지 개발」. 원문 대조 전의 5문항입니다.' : '출처(사용자 제공): Sekhar, D. L., Zalewski, T. R., King, T. S., & Paul, I. M. (2014). 원문·번역·채점 기준 검증 전입니다.';
  const surveyRows = rows(questions.map((question, index) => [`${index + 1}. ${question.text}${question.reverse ? ' (긍정 방향 반대 · 역채점 미산정)' : ''}${question.note ? ` — ${question.note}` : ''}`, result.answers[question.id] || '미응답']));
  const participantRows: [string, string][] = [['이름', result.profile.name], ['유형', participantOptions.find(item => item.value === result.profile.participant)?.label || ''], ['나이', age ? `만 ${age.years}세 · 생후 ${age.months}개월` : ''], ['성별', result.profile.sex], ['생년월일', `${result.profile.year}-${result.profile.month}-${result.profile.day}`], ['이메일', result.profile.email], ['최종 학력', result.profile.education], ['경제 수준', result.profile.economy]];
  if (result.profile.guardianName) participantRows.push(['보호자', result.profile.guardianName]);
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>OBLIGE · 상세 청력 기록 PDF</title><style>@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}body{font-family:Arial,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;font-size:13px;line-height:1.65;margin:0;padding:16px;background:${theme.colors.white};color:${theme.colors.ink};-webkit-print-color-adjust:exact;print-color-adjust:exact}h1{font-size:24px;margin-top:0;color:${theme.colors.reportHeading}}h2{font-size:17px;margin-top:24px;color:${theme.colors.reportHeading};break-after:avoid;page-break-after:avoid}h3{font-size:15px;break-after:avoid;page-break-after:avoid}table{width:100%;border-collapse:collapse;margin:10px 0}thead{display:table-header-group}td,th{border:1px solid ${theme.colors.reportRule};padding:7px;text-align:left;word-break:break-word}th{background:${theme.colors.card}}tr,.notice{break-inside:avoid;page-break-inside:avoid}.notice{border:1px solid ${theme.colors.reportRule};padding:14px}footer{margin-top:28px;font-size:11.5px;border-top:1px solid ${theme.colors.reportRule};padding-top:10px}@media print{body{padding:0}}</style></head><body>
  <h1>OBLIGE · ${evaluation.isInfant ? '영유아 문진·소리 관찰 통합 결과' : '문진·소리 반응 통합 결과'}</h1><p>참고용 PDF · 의료기관 발급 공식 결과가 아닙니다.</p><p>${escapeHtml(new Date(result.completedAt).toLocaleString('ko-KR'))}</p>
  <div class="notice">${escapeHtml(hearingDisclaimer)}<br>${escapeHtml(evaluation.followUp)}</div>
  <h2>통합 요약</h2><p>${escapeHtml(evaluation.summary)}<br>${escapeHtml(evaluation.combinedNote)}<br>${escapeHtml(evaluation.interpretation)}</p>
  <h2>문진 + 소리 통합 기록 점수</h2><p><strong>${insight.recordScore === null ? '미산정' : `${insight.recordScore} / 100점`}</strong></p><p>${escapeHtml(hearingRecordScoreNotice)}</p><p>${escapeHtml(hearingRecordScoreFormula)}</p>
  <h2>문진·소리 응답 요약 (비진단)</h2><p>${evaluation.isInfant ? `보호자 관찰 ${evaluation.metrics.observed}개 · 미관찰 ${evaluation.metrics.notObserved}개 · 판단 어려움 ${evaluation.metrics.uncertain}개` : `소리 들림 응답 비율 ${evaluation.metrics.heard?.percentage === null || evaluation.metrics.heard?.percentage === undefined ? '미산정' : `${evaluation.metrics.heard.percentage}%`} (${evaluation.metrics.heard?.count ?? 0}/${evaluation.metrics.sound.count}개 완료 항목) · 듣기·대화 불편 문진 ${evaluation.metrics.difficultyCount}/${evaluation.metrics.difficultyQuestionTotal}개 응답`}</p>
  ${evaluation.isInfant ? '' : `<p>${escapeHtml(hearingClinicalPendingNotice)}</p>`}
  <h2>나의 기록 인사이트</h2>${insightHtml}
  <h2>WHO 참고 기준과 앱의 범위</h2><p>${escapeHtml(hearingWhoNotice)}</p><p>${escapeHtml(hearingWhoSource)}</p>
  <h2>비진단 기록 지표 · 통합 기록 완료율</h2><p>${escapeHtml(hearingMetricNotice)}</p><table>${metricRows}</table>
  <h2>응답 기반 확인 안내</h2><p>${escapeHtml(evaluation.metrics.status)}</p>${metricReasons}<p>${escapeHtml(hearingClinicalStatusNotice)}</p><p>${escapeHtml(evaluation.followUp)}</p>
  <h2>기기 출력 검증 · 인지 검사 상태</h2><p>${escapeHtml(hearingCalibrationNotice)}</p><p>${escapeHtml(hearingCalibrationFrequencyNotice)}</p><p>${escapeHtml(hearingCognitionNotice)}</p>
  <h2>참여자 정보</h2><table>${rows(participantRows)}</table>
  <h2>동의 기록</h2><p>필수 목적·최소정보: 동의 / 비식별 연구 활용: ${result.consents.research ? '동의' : '미동의'}<br>검사 중에는 임시 처리하며 자동 저장하지 않습니다. 회원은 결과 화면에서 별도 건강 기록 저장 동의와 저장 버튼으로 문진·소리 응답을 비공개 계정 기록에 보관할 수 있습니다. 이 PDF만으로 저장 동의를 확인한 것으로 처리하지 않습니다. 연구 이용·정기 알림 발송은 수행하지 않습니다.</p>
  <h2>청각 보조기기 이용 및 구매 의향</h2><table>${rows([['사용 현황', result.devices.usage], ['구매 의향', result.devices.intention], ['구매 시기', result.devices.timing], ['고려 요소', result.devices.factors.join(', ') + (result.devices.other ? ` · ${result.devices.other}` : '')], ['구매 대상', result.devices.target], ['예산', result.devices.budget]])}</table>
  <h2>문진 평가 내용 · 응답 분포</h2><p>단순 응답 건수이며 건강 상태의 점수·위험 등급이 아닙니다. 긍정 방향이 다른 문항, 보청기 경험과 질환 이력은 합산하지 않습니다.</p><table>${domainRows}</table>
  <h2>연령별 문진 · 개별 응답</h2><p>${evaluation.responseCount}/${evaluation.questionCount}문항 응답 · 임상 점수 미산정</p><table>${surveyRows}</table>
  <h2>문진 출처 및 자문</h2><p>${escapeHtml(sourceNote)}</p><p>${escapeHtml(hearingAdvisoryNotice)}</p><p>${escapeHtml(hearingAdvisoryScopeNotice)}</p>
  ${scoreDesign}
  ${clinicalReference}
  <h2>${evaluation.isInfant ? '영유아 · 보호자 소리 관찰' : '소리 반응 · 양쪽 귀 주파수별 응답 상태'}</h2>${evaluation.isInfant ? `<p>보호자 문진 ${evaluation.responseCount}/${evaluation.questionCount}문항 + 소리 관찰 ${evaluation.completedTones}/${evaluation.soundTotal}개 항목</p><p>스피커를 통한 낮은 고정 재생 설정에서 보호자가 실제로 관찰한 기록입니다. 좌우 귀를 구분하거나 재생 강도를 높이지 않습니다.</p><p>${escapeHtml(infantSoundNotice)}</p>${infantTable}` : evaluation.hasSound ? `<p>다양한 주파수와 재생 단계에서 청각 자극을 인지했는지 기록합니다. 주파수 500 / 1,000 / 2,000 / 3,000 / 4,000 / 5,000 / 8,000Hz · 재생 단계 40 / 50 / 60 / 70 · 전체 ${evaluation.completedTones}/14개 항목 완료</p><p>40단계에서 오른쪽 귀의 주파수들, 다음 왼쪽 귀를 확인합니다. 매 반응 후 다음 귀·음역대로 자동 이동하고, 이번 단계에서 들리지 않은 항목만 다음 라운드(50·60·70)에서 확인합니다. 남은 항목이 하나면 같은 음역대의 다음 단계가 나옵니다. 다음 소리는 재생 버튼을 직접 눌러야 나옵니다. 최초 들림 응답의 재생 설정 번호이며 실제 소리 크기나 임상 청력 기준이 아닙니다.</p><p>${evaluation.earSummaries.map(ear => `${ear.label}: ${ear.completed}/7개 완료 · 들림 응답 ${ear.heard}개 · 4단계 모두 들리지 않음 ${ear.notHeard}개`).join('<br>')}</p><table><tr><th>주파수</th><th>오른쪽 귀</th><th>왼쪽 귀</th></tr>${toneRows}</table><p>아래 표는 각 재생 단계에서 선택한 실제 응답입니다. 들림 응답 이후 재생하지 않은 단계는 ‘미실시’로 표시하며 ‘들을 수 없어요’로 간주하지 않습니다.</p>${stageTables}` : '<p>완료된 소리 반응 기록이 없습니다.</p>'}
  <footer>이 파일에는 개인정보가 포함되어 있습니다. 안전하게 보관하고 불필요한 공개를 피하세요. 앱을 종료하거나 기록을 초기화하면 앱 내 임시 응답은 삭제됩니다.</footer></body></html>`;
}
