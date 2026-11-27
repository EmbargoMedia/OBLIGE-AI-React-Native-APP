import { hearingFrequencies, hearingLevels, infantQuestions, teenQuestions, type HearingProfile, type HearingDevices, type ToneResponse, type Ear } from '@/features/hearing/constants/hearingTest';
import { adultQuestions } from '@/features/hearing/constants/hearingAdult';
export function createHearingProfile(email = ''): HearingProfile { return { participant: '', name: '', sex: '', year: '', month: '', day: '', email, education: '', economy: '', guardianName: '', guardianConfirmed: false }; }
export function createHearingDevices(): HearingDevices { return { usage: '', intention: '', timing: '', factors: [], other: '', target: '', budget: '' }; }
export function getParticipantAge(profile: HearingProfile, now = new Date()): { years: number; months: number } | null {
  if (!/^\d{4}$/.test(profile.year) || !/^\d{1,2}$/.test(profile.month) || !/^\d{1,2}$/.test(profile.day)) return null;
  const year = Number(profile.year); const month = Number(profile.month); const day = Number(profile.day);
  const birth = new Date(year, month - 1, day);
  if (year < 1900 || birth.getFullYear() !== year || birth.getMonth() !== month - 1 || birth.getDate() !== day || birth > now) return null;
  const months = (now.getFullYear() - year) * 12 + now.getMonth() - (month - 1) - (now.getDate() < day ? 1 : 0);
  return { months, years: Math.floor(months / 12) };
}
export function validateHearingProfile(profile: HearingProfile): string {
  if (!profile.participant || !profile.name.trim() || !profile.sex || !profile.education || !profile.economy) return '참여자 유형, 이름, 성별, 학력과 경제 수준을 입력해 주세요.';
  const age = getParticipantAge(profile);
  if (!age) return '올바른 생년월일을 입력해 주세요. 미래 날짜는 사용할 수 없습니다.';
  if (profile.participant === 'infant' && (age.months < 4 || age.months > 71)) return '영유아 설문은 생후 4~71개월 대상입니다. 현재 지원하지 않는 연령은 전문기관에 문의해 주세요.';
  if (profile.participant === 'teen' && (age.years < 13 || age.years > 18)) return '청소년 설문은 만 13~18세 대상입니다. 만 6~12세용 설문은 아직 제공되지 않습니다.';
  if (profile.participant === 'adult' && age.years < 19) return '성인·고령자 유형은 만 19세 이상 대상입니다.';
  if ((profile.participant === 'infant' || age.years < 14) && (!profile.guardianName.trim() || !profile.guardianConfirmed)) return '영유아와 만 14세 미만 참여자는 보호자 이름과 법정대리인 동의 확인이 필요합니다.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim())) return '올바른 이메일 주소를 입력해 주세요.';
  return '';
}
export function getHearingQuestions(participant: HearingProfile['participant']) { return participant === 'infant' ? infantQuestions : participant === 'teen' ? teenQuestions : participant === 'adult' ? adultQuestions : []; }
export function getHearingQuestionOptions(participant: HearingProfile['participant'], question: ReturnType<typeof getHearingQuestions>[number]): readonly string[] {
  return question.options ?? (participant === 'infant' ? ['예', '아니오', '잘 모르겠습니다.'] : ['아니오', '가끔 그렇다', '예']);
}
export function hasHearingAnswer(participant: HearingProfile['participant'], question: ReturnType<typeof getHearingQuestions>[number], answers: Record<string, string>): boolean {
  return getHearingQuestionOptions(participant, question).includes(answers[question.id]);
}
export function getToneCursor(tones: ToneResponse[]): { ear: Ear; frequency: number; level: number; completed: number } | null {
  const ears: Ear[] = ['right', 'left'];
  const items = ears.flatMap(ear => hearingFrequencies.map(frequency => {
    const records = tones.filter(item => item.ear === ear && item.frequency === frequency && hearingLevels.includes(item.level));
    const heard = records.some(item => item.heard);
    const finished = heard || hearingLevels.every(level => records.some(item => item.level === level));
    return { ear, frequency, records, heard, finished };
  }));
  const completed = items.filter(item => item.finished).length;
  // Sweep all frequencies at one stage before revisiting unhearing items.
  // A response advances the cursor; audio always requires a fresh user press.
  for (const level of hearingLevels) {
    const pending = items.find(item => !item.finished && !item.records.some(record => record.level === level));
    if (pending) return { ear: pending.ear, frequency: pending.frequency, level, completed };
  }
  return null;
}
export function getToneRecordLabel(tones: ToneResponse[], ear: Ear, frequency: number): string {
  const records = tones.filter(item => item.ear === ear && item.frequency === frequency);
  const firstHeardLevel = hearingLevels.find(level => records.some(item => item.level === level && item.heard));
  const allNotHeard = hearingLevels.every(level => records.some(item => item.level === level && !item.heard));
  return firstHeardLevel !== undefined ? `${firstHeardLevel}단계에서 들려요 응답` : allNotHeard ? '4단계 모두 들리지 않음 응답' : records.some(item => hearingLevels.includes(item.level)) ? '일부 응답 · 미완료' : '미실시';
}
