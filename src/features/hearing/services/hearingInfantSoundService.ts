import { hearingFrequencies, infantReactionLabels, type InfantSoundResponse } from '@/features/hearing/constants/hearingTest';

export function getInfantSoundRows(responses: InfantSoundResponse[]) {
  return hearingFrequencies.map(frequency => {
    const response = responses.find(item => item.frequency === frequency && Object.prototype.hasOwnProperty.call(infantReactionLabels, item.reaction));
    return { id: String(frequency), frequency, frequencyLabel: `${frequency.toLocaleString('ko-KR')} Hz`, reaction: response?.reaction ?? null, label: response ? infantReactionLabels[response.reaction] : '미실시', completed: Boolean(response) };
  });
}
export function getInfantSoundCursor(responses: InfantSoundResponse[]): number | null {
  return getInfantSoundRows(responses).find(item => !item.completed)?.frequency ?? null;
}
