import { hearingFrequencies, hearingLevels, type Ear, type ToneResponse } from '@/features/hearing/constants/hearingTest';
import { getToneRecordLabel } from '@/features/hearing/services/hearingTestService';

export interface HearingToneStageRecord {
  id: string;
  level: number;
  status: 'heard' | 'notHeard' | 'notTested';
  label: string;
}
export interface HearingToneItemRecord {
  id: string;
  frequency: number;
  frequencyLabel: string;
  completed: boolean;
  heard: boolean;
  notHeard: boolean;
  resultLabel: string;
  firstHeardLevel: number | null;
  responseStatus: string;
  stages: HearingToneStageRecord[];
}
export interface HearingEarSummary {
  id: Ear;
  label: string;
  heard: number;
  notHeard: number;
  completed: number;
  total: number;
  records: HearingToneItemRecord[];
}

export function getHearingEarSummaries(tones: ToneResponse[]): HearingEarSummary[] {
  const ears: Ear[] = ['right', 'left'];
  return ears.map(ear => {
    const records = hearingFrequencies.map(frequency => {
      const stages: HearingToneStageRecord[] = hearingLevels.map(level => {
        const response = tones.find(tone => tone.ear === ear && tone.frequency === frequency && tone.level === level);
        const status = response ? response.heard ? 'heard' : 'notHeard' : 'notTested';
        return { id: `${ear}-${frequency}-${level}`, level, status, label: status === 'heard' ? '들려요' : status === 'notHeard' ? '들을 수 없어요' : '미실시' };
      });
      const heard = stages.some(stage => stage.status === 'heard');
      const notHeard = stages.every(stage => stage.status === 'notHeard');
      const firstHeardLevel = stages.find(stage => stage.status === 'heard')?.level ?? null;
      const responseStatus = firstHeardLevel === hearingLevels[0] ? '40단계 들림 응답' : firstHeardLevel !== null ? '추가 재생 단계에서 들림 응답' : notHeard ? '4단계 모두 미들림 응답' : stages.some(stage => stage.status !== 'notTested') ? '일부 응답 · 미완료' : '미실시';
      return { id: `${ear}-${frequency}`, frequency, frequencyLabel: `${frequency.toLocaleString('ko-KR')} Hz`, completed: heard || notHeard, heard, notHeard, resultLabel: getToneRecordLabel(tones, ear, frequency), firstHeardLevel, responseStatus, stages };
    });
    return {
      id: ear, label: ear === 'right' ? '오른쪽 귀' : '왼쪽 귀',
      heard: records.filter(record => record.heard).length,
      notHeard: records.filter(record => record.notHeard).length,
      completed: records.filter(record => record.completed).length,
      total: hearingFrequencies.length, records,
    };
  });
}
