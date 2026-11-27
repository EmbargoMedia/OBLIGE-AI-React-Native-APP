import React from 'react';
import { ScrollView, Text } from 'react-native';
import { wellnessStyles as s } from '@/shared/theme/wellnessStyles';
import { deviceHealthReadNotice } from '@/features/wellness/constants/deviceHealth';
import { WellnessScreen } from '@/core/shell/components/WellnessScreen';
import { WellnessJournalPanel } from '@/features/wellness/components/WellnessJournalPanel';
interface DeviceHealthPrivacyScreenProps {}
export function DeviceHealthPrivacyScreen(_props: DeviceHealthPrivacyScreenProps) {
  return <WellnessScreen><ScrollView style={s.list} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
    <WellnessJournalPanel><Text style={s.kicker}>YOUR HEALTH / YOUR CONTROL</Text><Text accessibilityRole="header" style={s.title}>기기 건강 정보 이용 안내</Text><Text style={s.body}>{deviceHealthReadNotice}</Text></WellnessJournalPanel>
    <WellnessJournalPanel><Text style={s.section}>읽는 항목과 목적</Text><Text style={s.body}>Apple HealthKit의 걸음 수·수면 분석, 또는 Android Health Connect에 공유된 삼성 헬스의 걸음 수·수면 세션을 읽어 활동·수면 카드와 최근 7일 통계를 표시합니다. 삼성 헬스 원본 앱에서 Health Connect 공유를 켜야 합니다. 다른 건강 정보·위치·신원 정보는 요청하지 않습니다.</Text><Text style={s.body}>이 앱은 건강 앱에 쓰기·수정·삭제하지 않습니다. 앱의 직접 입력 기능과 기존 Supabase 수동 생활 기록은 가져온 기기 기록에 섞거나 덮어쓰지 않습니다.</Text></WellnessJournalPanel>
    <WellnessJournalPanel><Text style={s.section}>보관 · 전송 · 권한</Text><Text style={s.body}>연결 버튼에서 기기 운영체제의 읽기 권한을 직접 선택합니다. 앱 실행 중 메모리에만 표시하고 디스크나 Supabase에 저장하지 않으며, AI·광고·연구·이메일·외부 분석 서비스에 전송하지 않습니다. 로그인은 필요하지 않습니다. 앱 종료, 연결 해제 또는 계정 변경 시 가져온 표시 기록을 비웁니다. 재실행 후 연결 버튼을 다시 눌러 주세요.</Text><Text style={s.body}>연결 해제는 이 앱의 읽기와 표시를 중단합니다. 운영체제 권한을 철회하려면 Apple 건강 → 프로필 → 앱 및 서비스 또는 Health Connect → 앱 권한에서 이 앱의 걸음 수·수면 읽기를 끄세요. 원본 건강 기록은 건강 앱에서 직접 관리합니다.</Text><Text style={s.body}>처음 연결한 뒤에는 앱이 화면에 활성화되어 있는 동안 1분마다, 또는 앱으로 돌아올 때 다시 읽습니다. 백그라운드 읽기·이메일 알림·휴대폰 화면 차단은 하지 않습니다.</Text></WellnessJournalPanel>
    <WellnessJournalPanel><Text style={s.section}>표시 방식과 제한</Text><Text style={s.body}>걸음 수는 기기 건강 플랫폼의 날짜별 집계로 가져옵니다. 건강 앱의 기록에는 기기 측정과 원본 앱에서 입력한 기록이 함께 있을 수 있어 임상 측정값으로 보장하지 않습니다. 오늘 걸음 수는 아직 누적 중이므로 평균에서 제외합니다. 미수신 값은 0과 구분하며 통계에서 제외합니다.</Text><Text style={s.body}>수면은 종료한 현지 날짜에 배치하고 날짜별 가장 긴 수면 구간을 사용합니다. Apple 건강의 침대에 있던 시간과 깨어 있던 단계는 수면시간에서 제외합니다. 겹치는 수면 단계와 여러 출처를 합산하지 않습니다. 삼성 헬스의 단계 정보가 없을 때는 실제 수면시간 대신 수면 세션 길이로 명확히 표시합니다. 표시한 시작·종료 시각은 해당 기록의 시각이며 목표나 예약 알람이 아닙니다.</Text><Text style={s.body}>Apple은 읽기 거부 여부를 앱에 공개하지 않으므로 데이터가 없는 경우와 권한 거부를 구별할 수 없습니다. 수면은 워치나 건강 앱에 실제 기록이 있어야 표시됩니다. 브라우저·Expo Go·건강 모듈이 없는 기존 설치 앱에서는 접근할 수 없습니다. 의료 진단·건강 점수·복합 위험 예측에 사용하지 않습니다.</Text></WellnessJournalPanel>
  </ScrollView></WellnessScreen>;
}
