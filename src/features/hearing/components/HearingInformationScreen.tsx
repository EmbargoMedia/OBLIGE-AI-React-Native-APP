import React from 'react';
import { FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { hearingRecordScoreFormula, hearingRecordScoreNotice, hearingWhoNotice, hearingWhoSource } from '@/features/hearing/constants/hearingExperience';
import { hearingDisclaimer, infantSoundNotice } from '@/features/hearing/constants/hearingTest';
import { adultSource, adultValidationNotice } from '@/features/hearing/constants/hearingAdult';
import { hearingAdvisoryNotice, hearingAdvisoryScopeNotice } from '@/features/hearing/constants/hearingAdvisory';
import { useHearingInformation } from '@/features/hearing/hooks/useHearingInformation';
import { HearingConsentDocument } from '@/features/hearing/components/HearingConsentDocument';
import { HearingSoundInstructions } from '@/features/hearing/components/HearingSoundInstructions';
import { HearingScoreDesign } from '@/features/hearing/components/HearingScoreDesign';
import { HearingButton } from '@/features/hearing/components/HearingTestUI';
import { HearingImagePanel } from '@/features/hearing/components/HearingImagePanel';
import { HearingBackground } from '@/shared/layout/HearingBackground';
interface HearingInformationScreenProps { document?: boolean; }
export function HearingInformationScreen({ document = false }: HearingInformationScreenProps) {
  const info = useHearingInformation();
  return <SafeAreaView edges={['left', 'right', 'bottom']} style={s.screen}><HearingBackground/><FlatList style={s.list} data={[document ? 'document' : 'guide']} keyExtractor={item => item} showsVerticalScrollIndicator={false} contentContainerStyle={s.content} renderItem={() => document ? <HearingConsentDocument/> : <View style={s.stack}>
    <HearingImagePanel image="welcome" hero><Text style={s.kicker}>THE LISTENING GUIDE</Text><Text accessibilityRole="header" style={s.title}>기록을 이해하는 작은 안내서</Text><Text style={s.caption}>{hearingDisclaimer}</Text></HearingImagePanel>
    <View style={s.card}><Text style={s.section}>통합 기록 점수와 WHO 기준</Text><Text style={s.body}>{hearingRecordScoreNotice}</Text><Text style={s.caption}>{hearingRecordScoreFormula}</Text><Text style={s.caption}>{hearingWhoNotice}</Text><Text style={s.caption}>{hearingWhoSource}</Text><HearingButton secondary label="WHO 원문 보기" icon="external-link" onPress={() => void info.openWho()}/>{info.error ? <Text style={s.error}>{info.error}</Text> : null}</View>
    <View style={s.card}><Text style={s.title}>문진 출처 및 자문</Text><Text style={s.body}>{adultSource}</Text><Text style={s.caption}>{adultValidationNotice}</Text><Text style={s.caption}>영유아 출처(사용자 제공): 이지영 외(2016), 「유아 건강검진을 위한 청력 설문지 개발」. 원문 번호 누락·불일치 검증 전의 5문항입니다. 큰 소리를 들려주며 아이의 반응을 확인하지 마세요.</Text><Text style={s.caption}>청소년 출처(사용자 제공): Sekhar, D. L., Zalewski, T. R., King, T. S., & Paul, I. M. (2014). 원문·번역·역채점 기준 검증 전이며 위험 등급이나 정상 판정을 제공하지 않습니다.</Text><Text style={s.body}>{hearingAdvisoryNotice}</Text><Text style={s.caption}>{hearingAdvisoryScopeNotice}</Text></View>
    {info.participant === 'infant' ? <View style={s.card}><Text style={s.title}>보호자 소리 관찰 안내</Text><Text style={s.body}>{infantSoundNotice}</Text><Text style={s.caption}>7개 주파수의 약 1초 소리를 스피커로 낮은 고정 설정에서 재생합니다. 좌우 귀 구분·단계 상승을 하지 않으며, 아이가 놀라거나 불편하면 즉시 중단하세요. 반응이 없어도 음량을 높이거나 반복하여 강요하지 않습니다.</Text></View> : <HearingSoundInstructions questionCount={info.questionCount || 41}/>}
    <View style={s.hero}><Text style={s.title}>향후 점수 표시 설계안</Text><Text style={s.caption}>다음 표는 제품 설계 참고 자료이며 나의 기록 점수에 적용하지 않습니다.</Text></View><HearingScoreDesign/>
  </View>} ListFooterComponent={<HearingButton secondary label={document ? '동의 화면으로 돌아가기' : '이전 화면으로 돌아가기'} icon="arrow-left" onPress={info.close}/>}/></SafeAreaView>;
}
