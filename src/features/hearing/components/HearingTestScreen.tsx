import React, { useCallback, useEffect, useRef } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenModal } from '@/core/shell/components/AppModal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { type HearingStage, type ParticipantType } from '@/features/hearing/constants/hearingTest';
import type { HearingResultSection } from '@/features/hearing/constants/hearingExperience';
import { useHearingTestScreen } from '@/features/hearing/hooks/useHearingTestScreen';
import { KeyboardScreen } from '@/shared/layout/KeyboardScreen';
import { HearingUsageGate } from '@/features/hearing/components/HearingUsageGate';
import { HearingButton as Button } from '@/features/hearing/components/HearingTestUI';
import { HearingConsentStep } from '@/features/hearing/components/HearingConsentStep';
import { HearingProfileStep } from '@/features/hearing/components/HearingProfileStep';
import { HearingDevicesStep } from '@/features/hearing/components/HearingDevicesStep';
import { HearingSurveyStep } from '@/features/hearing/components/HearingSurveyStep';
import { HearingSoundStep } from '@/features/hearing/components/HearingSoundStep';
import { HearingResultStep } from '@/features/hearing/components/HearingResultStep';
import { HearingResultDetails } from '@/features/hearing/components/HearingResultDetails';
import { HearingDeliveryStep } from '@/features/hearing/components/HearingDeliveryStep';
import { HearingImagePanel } from '@/features/hearing/components/HearingImagePanel';
import { HearingBackground } from '@/shared/layout/HearingBackground';
interface HearingTestScreenProps { title?: string; resultParticipant?: ParticipantType; soundPage?: boolean; stagePage?: Exclude<HearingStage, 'result'>; resultSection?: HearingResultSection; }
export function HearingTestScreen({ resultParticipant, soundPage = false, stagePage = 'consent', resultSection }: HearingTestScreenProps) {
  const screen = useHearingTestScreen(resultParticipant, soundPage, stagePage, resultSection);
  const t = screen.test;
  const listRef = useRef<FlatList<HearingStage>>(null);
  useEffect(() => { listRef.current?.scrollToOffset({ offset: 0, animated: false }); }, [t.stage, t.questionIndex, t.soundStarted, t.cursor?.ear, t.cursor?.frequency, t.cursor?.level, t.infantCursor, resultSection]);
  const renderStep = useCallback(({ item }: { item: HearingStage }) => {
    if (item === 'consent') return <HearingConsentStep consents={t.consents} onToggle={t.toggleConsent} onDetails={screen.openConsentDetails}/>;
    if (item === 'profile') return <View style={s.stack}><HearingImagePanel image="profile" hero><Text style={s.kicker}>02 / 06 · ABOUT YOU</Text><Text style={s.title}>나에게 맞는 문진을 준비해요</Text><Text style={s.caption}>이 정보는 현재 테스트를 위해서만 임시 처리됩니다.</Text></HearingImagePanel><HearingProfileStep profile={t.profile} onChange={t.changeProfile}/></View>;
    if (item === 'devices') return <HearingDevicesStep devices={t.devices} onChange={t.changeDevice} onFactor={t.toggleFactor}/>;
    if (item === 'survey') return <HearingSurveyStep participant={t.profile.participant} questions={t.questions} questionIndex={t.questionIndex} answers={t.answers} onAnswer={t.answerQuestion} onGuide={screen.openGuide}/>;
    if (item === 'sound') return <View style={s.stack}><HearingSoundStep test={t}/><Button secondary label="재생 단계 · 청력 참고표" icon="info" onPress={screen.openGuide}/></View>;
    if (!t.result) return null;
    if (resultSection === 'details') return <HearingResultDetails result={t.result} onGuide={screen.openGuide}/>;
    if (resultSection === 'delivery') return <HearingDeliveryStep result={t.result} verification={screen.verification} busy={screen.busy} onPdf={() => void screen.savePdf('detailed')} onSummaryPdf={() => void screen.savePdf('summary')} onShare={platform => void screen.share(platform)}/>;
    return <HearingResultStep result={t.result} busy={screen.busy} onDetails={screen.openDetails} onDelivery={screen.openDelivery} onReset={() => screen.setResetOpen(true)}/>;
  }, [t, screen, resultSection]);
  const survey = t.stage === 'survey';
  const lastQuestion = survey && t.questionIndex === t.questions.length - 1;
  const preparation = t.stage === 'sound' && !t.soundStarted;
  const fixedNavigation = t.stage !== 'result' && (t.stage !== 'sound' || preparation);
  const setupReady = t.headphones && t.quiet && t.volumeReady;
  const error = t.error || screen.error || screen.usage.error;
  const footerError = t.stage === 'sound' ? (screen.error || screen.usage.error) : error;
  const interactionBusy = screen.busy || screen.verification.busy || screen.usage.busy;
  const nextLabel = t.stage === 'consent' ? '동의하고 시작하기' : t.stage === 'profile' ? '기본정보 확인' : t.stage === 'devices' ? '문진 시작하기' : preparation ? t.profile.participant === 'infant' ? '소리 관찰 시작' : '소리 테스트 시작' : '다음 문항';
  return <SafeAreaView edges={['left', 'right', 'bottom']} style={s.screen}>
    <HearingBackground/>
    {screen.usage.loading || !screen.usage.canEnter ? <HearingUsageGate usage={screen.usage} onMembership={screen.openMembership} onClose={screen.close}/> : <KeyboardScreen>
      <FlatList key={`${t.stage}-${resultSection ?? 'summary'}`} ref={listRef} style={s.list} data={[t.stage]} keyExtractor={item => item} renderItem={renderStep} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.content} ListFooterComponent={<View style={s.actions}>
        {footerError && !fixedNavigation ? <View style={s.row}><Feather name="alert-circle" size={20} color={theme.colors.error}/><Text accessibilityLiveRegion="polite" style={[s.error, s.flex]}>{footerError}</Text></View> : null}
        {screen.notice ? <Text accessibilityLiveRegion="polite" style={s.caption}>{screen.notice}</Text> : null}
        {t.stage !== 'result' ? <Pressable accessibilityRole="button" accessibilityLabel="임시 기록 삭제 · 초기화" disabled={interactionBusy} onPress={() => screen.setResetOpen(true)} style={({ pressed }) => [styles.textLink, pressed ? s.pressed : null]}><Text style={s.caption}>임시 기록 삭제 · 초기화</Text></Pressable> : null}
        <Text style={s.caption}>검사 중 응답은 임시로 유지됩니다. 회원은 결과 화면에서 별도 저장 동의 후 비공개 청력 기록에 보관할 수 있습니다. 인지검사·임상 진단은 이 테스트에 포함하지 않습니다.</Text>
      </View>}/>
      {fixedNavigation ? <View style={styles.fixedArea}><HearingBackground compact/><View style={styles.fixedContent}>
        {t.stage !== 'consent' ? <View style={s.between}><Pressable accessibilityRole="button" accessibilityLabel={survey && t.questionIndex > 0 ? '이전 문항' : '이전 단계'} disabled={interactionBusy} onPress={t.back} style={({ pressed }) => [styles.previous, pressed ? s.pressed : null, interactionBusy ? s.disabled : null]}><Feather name="chevron-left" size={20} color={theme.colors.hearingText}/><Text style={s.caption}>{survey && t.questionIndex > 0 ? '이전 문항' : '이전 단계'}</Text></Pressable><Text style={s.caption}>{survey ? `${t.questionIndex + 1} / ${t.questions.length}` : preparation ? setupReady ? '준비 완료' : '3가지 확인' : ''}</Text></View> : null}
        {error ? <View style={s.row}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text accessibilityLiveRegion="polite" style={[s.error, s.flex]}>{error}</Text></View> : null}
        {lastQuestion ? <Text style={s.caption}>마지막 답변 후 소리 준비 페이지로 자동 이동합니다.</Text> : <Button label={nextLabel} icon={preparation ? 'play' : 'arrow-right'} busy={screen.usage.busy} disabled={interactionBusy || (survey ? !t.currentQuestionAnswered : preparation ? !setupReady : t.stage === 'consent' ? !t.consents.purpose || !t.consents.minimum : false)} onPress={preparation ? t.startSound : () => void t.next()}/>}
      </View></View> : null}
    </KeyboardScreen>}
    <ScreenModal visible={screen.resetOpen} transparent animationType="fade" supportedOrientations={['portrait', 'landscape-left', 'landscape-right']} onRequestClose={() => screen.setResetOpen(false)}><SafeAreaView edges={['top', 'bottom']} style={s.overlay}><View style={s.sheet}><Text style={s.title}>나의 임시 기록을 삭제할까요?</Text><Text style={s.body}>동의·기본정보·문진·소리 응답을 삭제합니다. 다시 복구할 수 없으며, 직접 저장한 파일은 삭제하지 않습니다.</Text><Text style={s.caption}>{screen.usage.previewMode ? '배포 전에는 새 테스트를 바로 시작할 수 있습니다.' : '사용한 이용 횟수는 유지됩니다.'}</Text><Button label="임시 기록 삭제" destructive disabled={interactionBusy} onPress={screen.confirmReset}/><Button secondary label="기록 유지하기" onPress={() => screen.setResetOpen(false)}/></View></SafeAreaView></ScreenModal>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  fixedArea: { flexShrink: 0, overflow: 'hidden', backgroundColor: theme.colors.hearingCanvas, borderTopWidth: 1, borderTopColor: theme.colors.hearingBorder, paddingHorizontal: theme.spacing.pageInset, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.sm },
  fixedContent: { width: '100%', maxWidth: theme.layout.hearingMaxWidth, alignSelf: 'center', gap: theme.spacing.sm },
  previous: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', paddingRight: theme.spacing.md },
  textLink: { minHeight: theme.layout.controlHeight, justifyContent: 'center', alignItems: 'center' },
});
