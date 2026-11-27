import React, { memo } from 'react';
import { Text, View } from 'react-native';
import type { HearingResult } from '@/features/hearing/constants/hearingTest';
import { useHearingRecordSave } from '@/features/hearing/hooks/useHearingRecordSave';
import { wellnessStyles as s } from '@/shared/theme/wellnessStyles';
import { wellnessStorageNotice } from '@/features/wellness/constants/wellness';
import { preReleaseUiAccess } from '@/core/config/config';
import { Button } from '@/shared/ui/Controls';
import { WellnessConsentChoice } from '@/features/wellness/components/WellnessConsentChoice';
interface HearingRecordSaveCardProps { result: HearingResult; }
export const HearingRecordSaveCard = memo(function HearingRecordSaveCard({ result }: HearingRecordSaveCardProps) {
  const view = useHearingRecordSave(result);
  return <View style={s.card}><Text style={s.kicker}>PRIVATE HEALTH JOURNAL</Text><Text style={s.section}>청력 기록에 보관하기</Text>
    {!view.connected && !view.previewMode ? <><Text style={s.body}>현재 결과는 임시 기록입니다. 로그인하면 임시 응답이 초기화되므로 먼저 결과 공유·복사로 보관하세요. {preReleaseUiAccess ? '배포 전 PDF 저장은 로그인 없이 이용할 수 있습니다.' : 'PDF는 인증된 회원 이메일로 이용합니다.'} 로그인 후 완료한 새 검사는 계정에 저장할 수 있습니다.</Text><Button secondary label="회원가입 · 로그인" onPress={() => view.openMembership('건강 기록 저장')}/></> : view.saved ? <><Text accessibilityLiveRegion="polite" style={s.success}>비공개 청력 기록에 저장했습니다.</Text><Button secondary label="나의 청력 기록 보기" onPress={view.openHistory}/></> : <><Text style={s.body}>{view.connected ? wellnessStorageNotice : '방문자 · 저장 UI 둘러보기. 실제 계정 보관에는 로그인과 별도 저장 동의가 필요합니다. 체크하거나 저장을 눌러도 방문자의 결과는 서버에 저장되지 않습니다. 먼저 결과 보관·공유에서 PDF나 결과 복사로 보관하세요. 로그인하면 임시 응답은 초기화됩니다.'}</Text>{result.profile.participant === 'infant' ? <Text style={s.body}>영유아 기록은 법정대리인이 본인 계정에 저장 여부를 결정해 주세요.</Text> : null}
      {!view.permitted ? <WellnessConsentChoice value={view.agreed} onChange={view.setAgreed} disabled={view.busy || view.loading}/> : <Text style={s.body}>건강 기록 저장 동의가 설정되어 있습니다. 이번 기록은 아래 저장 버튼을 누를 때만 보관됩니다.</Text>}
      <Button secondary label={view.connected ? '이 검사 기록 저장' : '계정에 검사 기록 저장 · 로그인 필요'} icon="bookmark" busy={view.busy} disabled={view.connected ? !view.ready || (!view.permitted && !view.agreed) : !view.previewMode || !view.agreed} onPress={() => void view.save()}/>
    </>}
    {view.error ? <><Text accessibilityRole="alert" style={s.error}>{view.error}</Text><Button secondary label="연결 다시 확인" onPress={() => void view.reload()}/></> : null}
  </View>;
});
