import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles as s } from '@/shared/theme/styles';

interface WithdrawalStepProps { number: string; title: string; description: string; last?: boolean; }
const WithdrawalStep = memo(function WithdrawalStep({ number, title, description, last = false }: WithdrawalStepProps) {
  return <View style={styles.step}>
    <View style={styles.track}><View style={styles.number}><Text style={styles.numberText}>{number}</Text></View>{!last ? <View style={styles.line}/> : null}</View>
    <View style={[styles.stepContent, last ? styles.lastStep : null]}><Text style={s.sectionTitle}>{title}</Text><Text style={s.body}>{description}</Text></View>
  </View>;
});

interface AccountWithdrawalGuideProps {}
// Public policy information only. Viewing this guide never starts server deletion.
export const AccountWithdrawalGuide = memo(function AccountWithdrawalGuide(_props: AccountWithdrawalGuideProps) {
  return <View style={styles.guide}>
    <View style={[s.card, styles.warning]}><View style={s.row}><Feather name="alert-triangle" size={24} color={theme.colors.error}/><Text accessibilityRole="header" style={s.sectionTitle}>탈퇴 전 데이터 삭제 안내</Text></View>
      <Text style={s.body}>회원 탈퇴는 로그아웃이 아닌 서버 계정의 영구 삭제입니다. 삭제한 계정과 데이터는 복구할 수 없습니다.</Text>
      <Text style={s.subtle}>이 안내는 로그인 없이 볼 수 있습니다. 안내를 열거나 로그인하는 것만으로 데이터가 삭제되지는 않습니다.</Text>
    </View>
    <View style={s.card}><Text accessibilityRole="header" style={s.sectionTitle}>삭제되는 데이터</Text><Text style={s.body}>프로필 · 게시물 · 댓글 · 업로드한 사진 · 쪽지 · 알림 · 좋아요 · 저장 · 개인 건강 기록 · 계정 설정</Text><Text style={s.subtle}>내 게시물에 연결된 다른 회원의 댓글도 함께 삭제됩니다.</Text>
      <View style={s.divider}/><Text style={s.sectionTitle}>보관되는 정보와 제외 대상</Text><Text style={s.body}>탈퇴 관리용 이메일만 기존 보유 정책에 따라 1년 보관한 후 자동 삭제합니다.</Text><Text style={s.body}>기기 내 서재·책갈피·즐겨찾기·임시 검사 입력은 별도 선택으로 삭제합니다. 선택하지 않으면 유지됩니다.</Text><Text style={s.subtle}>공개 성경 다운로드, 최초 이용 동의 선택, 앱 밖으로 내보낸 PDF·공유 사본, Apple Health·Health Connect 원본은 삭제 대상이 아닙니다.</Text>
      <View style={s.divider}/><Text style={s.sectionTitle}>앱 탈퇴 제한</Text><Text style={s.body}>결제·지갑 이력, 활성 상담권 또는 전문가 등록이 있으면 앱에서 탈퇴할 수 없으며 운영자 검토가 필요합니다.</Text>
    </View>
    <View style={s.card}><View style={s.row}><Feather name="shield" size={24} color={theme.colors.scoreAccent}/><Text accessibilityRole="header" style={s.sectionTitle}>회원 탈퇴 절차 · 8단계</Text></View>
      <Text style={s.subtle}>실제 삭제 요청은 로그인과 본인 재인증, 최종 확인 이후에만 가능합니다.</Text>
      <View style={styles.steps}>
        <WithdrawalStep number="01" title="회원 탈퇴 시작" description="회원 탈퇴 화면에서 안내를 확인합니다. 실제 탈퇴를 진행하려면 기존 계정에 로그인해야 합니다."/>
        <WithdrawalStep number="02" title="데이터 삭제 범위 확인" description="삭제·보유 정책을 확인하고, 기기 내 개인 기록도 삭제할지 선택합니다."/>
        <WithdrawalStep number="03" title="본인 재인증" description="현재 비밀번호 또는 계정 이메일로 받은 숫자 인증코드를 서버에서 확인합니다."/>
        <WithdrawalStep number="04" title="탈퇴 최종 확인" description="삭제 안내 확인란을 선택하고 ‘회원 탈퇴’를 입력합니다. 이 단계까지는 삭제되지 않습니다."/>
        <WithdrawalStep number="05" title="서버 계정 삭제 요청" description="‘계정 영구 삭제 요청’을 누르면 서버가 인증과 탈퇴 가능 여부를 다시 확인합니다."/>
        <WithdrawalStep number="06" title="개인정보·사진 처리" description="서버에서 업로드한 사진과 Supabase 인증 계정을 삭제하고 연결된 프로필·게시물·댓글 등도 처리합니다."/>
        <WithdrawalStep number="07" title="인증 세션 종료" description="서버 삭제 성공을 확인한 뒤 앱의 로그인 세션과 계정 데이터 표시를 정리합니다."/>
        <WithdrawalStep number="08" title="탈퇴 완료 화면" description="실제 서버 삭제가 확인된 경우에만 완료 화면을 표시합니다. 이후 방문자로 계속 이용할 수 있습니다." last/>
      </View>
    </View>
  </View>;
});

const styles = StyleSheet.create({
  guide: { gap: theme.spacing.md },
  warning: { borderColor: theme.colors.error, backgroundColor: theme.colors.dangerSurface },
  steps: { paddingTop: theme.spacing.sm },
  step: { flexDirection: 'row', gap: theme.spacing.cardInset, minWidth: 0 },
  track: { width: theme.layout.controlHeight, alignItems: 'center' },
  number: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, borderRadius: theme.radii.pill, borderWidth: 1, borderColor: theme.colors.scoreAccent, backgroundColor: theme.colors.expertBadge, alignItems: 'center', justifyContent: 'center' },
  numberText: { color: theme.colors.scoreAccent, fontSize: theme.type.body, fontWeight: '600', includeFontPadding: false },
  line: { flex: 1, width: 1, minHeight: theme.spacing.sm, backgroundColor: theme.colors.scoreBorder, marginVertical: theme.spacing.xs },
  stepContent: { flex: 1, minWidth: 0, gap: theme.spacing.xs, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.lg },
  lastStep: { paddingBottom: theme.spacing.sm },
});
