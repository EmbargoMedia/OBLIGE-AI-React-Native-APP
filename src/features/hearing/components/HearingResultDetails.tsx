import React, { memo } from 'react';
import { FlatList, Text, View } from 'react-native';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { hearingDisclaimer, type HearingResult } from '@/features/hearing/constants/hearingTest';
import { hearingRecordScoreFormula, hearingWhoNotice } from '@/features/hearing/constants/hearingExperience';
import { useHearingResult } from '@/features/hearing/hooks/useHearingResult';
import { HearingRecordMetrics } from '@/features/hearing/components/HearingRecordMetrics';
import { HearingEarResultCard } from '@/features/hearing/components/HearingEarResultCard';
import { HearingButton } from '@/features/hearing/components/HearingTestUI';
import { HearingImagePanel } from '@/features/hearing/components/HearingImagePanel';
import { HearingCalibrationReference } from '@/features/hearing/components/HearingCalibrationReference';
import { MedicalWellnessDisclaimer } from '@/shared/ui/MedicalWellnessDisclaimer';
interface HearingResultDetailsProps { result: HearingResult; onGuide: () => void; }
export const HearingResultDetails = memo(function HearingResultDetails({ result, onGuide }: HearingResultDetailsProps) {
  const view = useHearingResult(result);
  return <View style={s.stack}>
    <HearingImagePanel image="result" hero><Text style={s.kicker}>YOUR LISTENING JOURNAL · DETAILS</Text><Text accessibilityRole="header" style={s.title}>문진과 소리, 기록의 모든 내용</Text><Text style={s.caption}>{view.summary}</Text></HearingImagePanel>
    <MedicalWellnessDisclaimer/>
    <View style={s.card}><Text style={s.section}>통합 기록 점수의 계산 방식</Text><Text style={s.body}>{hearingRecordScoreFormula}</Text><Text style={s.caption}>{hearingWhoNotice}</Text></View>
    <HearingRecordMetrics metrics={view.metrics}/>
    <View style={s.card}><Text style={s.section}>문진과 소리를 함께 읽는 방법</Text><Text style={s.body}>{view.combinedNote}</Text><Text style={s.caption}>{view.interpretation}</Text><Text style={s.caption}>{hearingDisclaimer}</Text></View>
    <Text accessibilityRole="header" style={s.title}>문진 · 영역별 응답</Text>
    <FlatList data={view.domains} scrollEnabled={false} keyExtractor={item => item.id} contentContainerStyle={s.optionList} renderItem={({ item }) => <View style={s.card}><Text style={s.kicker}>{item.range} · 응답 {item.answered}/{item.total}</Text><Text style={s.section}>{item.title}</Text><Text style={s.caption}>{item.content}</Text><Text style={s.body}>{item.values}</Text></View>}/>
    <Text style={s.caption}>단순 응답 건수입니다. 긍정·부정 방향이 다른 문항, 질환 이력과 기기 경험을 건강 점수로 합산하지 않습니다.</Text>
    <Text accessibilityRole="header" style={s.title}>{view.isInfant ? '소리 관찰 · 보호자 기록' : '소리 반응 · 양쪽 귀의 기록'}</Text>
    {view.isInfant ? <><Text style={s.caption}>스피커·낮은 고정 설정·좌우 귀 구분 없음. 관찰 여부로 정상·난청을 판단하지 않습니다.</Text><FlatList data={view.infantSoundRows} scrollEnabled={false} keyExtractor={item => item.id} contentContainerStyle={s.optionList} renderItem={({ item }) => <View style={s.card}><Text style={s.kicker}>{item.frequencyLabel}</Text><Text style={s.section}>{item.label}</Text></View>}/></> : <><Text style={s.caption}>500·1,000·2,000·3,000·4,000·5,000·8,000Hz, 각 귀 7개 항목. 40·50·60·70은 기기의 재생 설정 번호이며 실제 소리 크기나 임상 청력 기준이 아닙니다. 들림 이후 재생하지 않은 단계는 ‘미실시’로 보관합니다.</Text><FlatList data={view.earSummaries} scrollEnabled={false} keyExtractor={item => item.id} contentContainerStyle={s.optionList} renderItem={({ item }) => <HearingEarResultCard summary={item}/>}/></>}
    <Text accessibilityRole="header" style={s.title}>문진 · 내가 선택한 답변</Text>
    <FlatList data={view.surveyRows} scrollEnabled={false} keyExtractor={item => item.id} contentContainerStyle={s.optionList} renderItem={({ item }) => <View style={s.card}>{item.domain ? <Text style={s.kicker}>{item.domain}</Text> : null}<Text style={s.body}>{item.title}</Text><Text style={s.section}>{item.response}</Text>{item.reverse ? <Text style={s.caption}>긍정 방향이 다른 문항 · 응답 그대로 기록</Text> : null}{item.note ? <Text style={s.caption}>{item.note}</Text> : null}</View>}/>
    {result.profile.participant === 'adult' ? <HearingCalibrationReference/> : null}
    <HearingButton secondary label="문진 출처 · 자문 · 점수 설계안" icon="info" onPress={onGuide}/>
  </View>;
});
