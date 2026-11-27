import React, { memo } from 'react';
import { FlatList, Text, View } from 'react-native';
import { hearingPurposes } from '@/features/hearing/constants/hearingTest';
import { hearingUsagePolicy } from '@/features/hearing/constants/hearingUsage';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { hearingEmailSetupNotice } from '@/features/hearing/constants/hearingExperience';
interface HearingConsentDocumentProps {}
export const HearingConsentDocument = memo(function HearingConsentDocument(_props: HearingConsentDocumentProps) {
  return <View style={s.stack}><View style={s.hero}><Text style={s.kicker}>YOUR PRIVACY · FULL DOCUMENT</Text><Text accessibilityRole="header" style={s.title}>개인정보 수집 및 이용 동의</Text><Text style={s.body}>본 서비스는 개인정보 보호법을 준수하여 투명하게 운영됩니다. 수집된 정보는 다음 목적에 따라 안전하게 이용됩니다.</Text></View>
    <View style={s.card}><Text style={s.section}>서비스가 지향하는 이용 목적</Text><FlatList data={hearingPurposes} scrollEnabled={false} keyExtractor={item => item} contentContainerStyle={s.optionList} renderItem={({ item }) => <Text style={s.body}>• {item}</Text>}/><Text style={s.caption}>이용자는 개인정보 수집 및 이용에 동의하지 않을 권리가 있습니다. 필수 항목에 동의하지 않을 경우 청력 및 인지 선별검사 서비스 이용이 제한될 수 있습니다.</Text></View>
    <View style={s.card}><Text style={s.section}>이번 단계의 개인정보 처리</Text><Text style={s.body}>이름·성별·생년월일·이메일·학력·경제 수준·보호자 정보(해당 시)·기기 이용 및 구매 의향·설문·소리 응답을 입력받아 이번 이용 중에만 임시 처리합니다.</Text><Text style={s.caption}>검사 중 입력 정보와 응답은 임시로 처리하며 자동 저장하지 않습니다. 앱 종료, 로그아웃 또는 임시 기록 초기화 시 삭제됩니다. 회원은 결과 화면에서 건강 기록 저장에 별도로 동의하고 저장 버튼을 눌러 문진·소리 응답을 본인 계정의 비공개 Supabase 기록에 보관할 수 있습니다. 이 서버 기록에는 이름·생년월일·이메일·구매 의향을 포함하지 않습니다. 저장 기록은 앱 종료 후에도 유지되며 청력 기록 화면에서 직접 삭제할 수 있습니다. 저장 동의 철회는 기존 기록을 자동 삭제하지 않습니다. 이메일 인증에는 기존 Supabase 회원 인증 서비스를 사용합니다.</Text><Text style={s.caption}>이용 횟수 안내: {hearingUsagePolicy.calendarNotice} 별도로 저장한 건강 기록은 임시 검사 응답과 구분합니다.</Text><Text style={s.caption}>위 목적은 요청하신 서비스 범위입니다. 현재 인구통계·상관관계 분석, 연구·통계 활용, 맞춤 정보 발송, 정기 재검사 알림, 처리 위탁 또는 제3자 결과 제공은 수행하지 않습니다. 인지테스트는 이 페이지에 포함하지 않습니다.</Text><Text style={s.caption}>개인을 식별할 수 없도록 비식별 처리된 데이터는 연구 분석 및 통계 목적으로만 활용해야 합니다. 실제 서비스 적용 시 수집 항목, 보유 기간, 파기 방법, 처리 위탁 및 제3자 제공 여부 등을 별도 고지해야 합니다. 선택 동의 여부와 관계없이 현재 연구 데이터를 수집하지 않습니다.</Text></View>
    <View style={s.card}><Text style={s.section}>결과의 보관과 외부 공유</Text><Text style={s.body}>PDF에는 이름·생년월일·이메일과 개별 응답이 포함됩니다. 저장한 파일은 본인이 안전하게 보관하세요. 앱 종료와 별개로 사용자가 저장·공유한 파일은 자동 삭제되지 않습니다.</Text><Text style={s.caption}>외부 앱 공유에는 별도 동의가 필요합니다. 공유 텍스트는 식별 정보를 제외하지만 건강 관련 기록입니다. 상대방과 공개 범위를 확인해 주세요.</Text><Text style={s.caption}>{hearingEmailSetupNotice}</Text></View>
  </View>;
});
