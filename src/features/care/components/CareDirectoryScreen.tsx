import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { careLoungeStyles as s } from '@/features/care/constants/careLoungeStyles';
import { careFocusOptions, carePageCopy, type CarePlace } from '@/features/care/constants/careLounge';
import { useCareDirectory } from '@/features/care/hooks/useCareDirectory';
import { KeyboardScreen } from '@/shared/layout/KeyboardScreen';
import { Button, Field, InfoState, SegmentedTabs } from '@/shared/ui/Controls';
import { CareLoungeHeader } from '@/features/care/components/CareLoungeHeader';
import { CarePlaceCard } from '@/features/care/components/CarePlaceCard';
import { CarePlaceDetail } from '@/features/care/components/CarePlaceDetail';
import { CareExampleMap } from '@/features/care/components/CareExampleMap';
import { CommunityPicker } from '@/features/community/components/CommunityPicker';
import { CareFavoritesStatus } from '@/features/care/components/CareFavoritesStatus';
interface CareDirectoryScreenProps { kind: CarePlace['kind']; }
export function CareDirectoryScreen({ kind }: CareDirectoryScreenProps) {
  const directory = useCareDirectory(kind);
  const renderPlace = useCallback(({ item }: { item: CarePlace }) => <CarePlaceCard place={item} onPress={() => directory.selectPlace(item)}/>, [directory.selectPlace]);
  return <SafeAreaView edges={['left', 'right']} style={sharedStyles.screen}><KeyboardScreen>
    <FlatList style={sharedStyles.scroll} data={directory.places} keyExtractor={item => item.id} renderItem={renderPlace} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      ListHeaderComponent={<View style={s.header}>
        <CareLoungeHeader page={kind}/>
        <CareFavoritesStatus/>
        <View style={s.panel}>
          <View style={s.between}><Text style={s.kicker}>01 / COUNTRY & CITY</Text><Text style={s.small}>50개국 · 전체 도시 목록</Text></View>
          <View style={styles.globalChoices}><Text style={s.heading}>어느 나라, 어느 도시에서 찾으세요?</Text><CommunityPicker fullWidth label="나라 선택 · 세계 50개국" value={directory.country} options={directory.countryOptions} onChange={directory.changeCountry}/><CommunityPicker key={directory.country} fullWidth label={`도시 선택 · 등록 도시 ${directory.cityOptions.length.toLocaleString()}곳`} value={directory.city} options={directory.cityOptions} onChange={directory.changeCity}/><Text style={s.subtle}>주요 도시만이 아닌, 도시 자료에 등록된 전체 목록입니다. 영문 도시명·주·지역명으로도 검색할 수 있습니다.</Text></View>
          <View style={s.divider}/>
          <View style={s.between}><Text style={s.kicker}>02 / NEARBY CURATION</Text><Pressable accessibilityRole="button" accessibilityLabel="현재 위치 기능 예시 안내, 실제 위치를 수집하지 않습니다" onPress={directory.requestLocationPreview} style={({ pressed }) => [styles.locationButton, pressed ? s.pressed : null]}><Feather name="crosshair" size={18} color={theme.colors.scoreAccent}/><Text style={s.small}>현재 위치 · 예시</Text></Pressable></View>
          <Text style={s.heading}>얼마나 가까운 곳을 찾으세요?</Text>
          <Text style={s.subtle}>{directory.cityLabel}의 가상 기준점 · 가까운 거리순 예시</Text>
          <SegmentedTabs value={directory.radius} onChange={directory.changeRadius} options={directory.radiusOptions}/>
          {directory.locationNotice ? <Text accessibilityLiveRegion="polite" style={s.subtle}>{directory.locationNotice}</Text> : null}
          <Field label="진료·상담 항목 검색 · 화면 예시" placeholder="예: 음성증폭기, 어지럼증, 언어재활" value={directory.query} onChangeText={directory.changeQuery} returnKeyType="search" onSubmitEditing={directory.search} maxLength={80}/>
          <Button label={`반경 ${directory.radiusLabel} 예시 기관 찾기`} icon="search" onPress={directory.search}/>
        </View>
        <View style={styles.sectionHeading}><Text style={s.kicker}>03 / FIND YOUR CARE</Text><Text style={s.subtle}>진료·상담 카테고리 · 옆으로 밀어 선택하세요</Text><SegmentedTabs value={directory.focus} onChange={directory.setFocus} options={careFocusOptions}/></View>
        <View style={s.between}><View style={styles.resultsLabel}><Text accessibilityLiveRegion="polite" style={s.heading}>{directory.cityLabel} · 반경 {directory.radiusLabel}</Text><Text style={s.subtle}>{directory.focusLabel} · 가까운 거리순 · 예시 {directory.places.length}곳 · 기관별 사진 최대 5장</Text></View><View style={styles.viewSwitch}><Pressable accessibilityRole="button" accessibilityState={{ selected: directory.view === 'list' }} accessibilityLabel="기관 사진 목록 보기" onPress={() => directory.setView('list')} style={({ pressed }) => [styles.viewButton, directory.view === 'list' ? styles.activeView : null, pressed ? s.pressed : null]}><Feather name="list" size={18} color={theme.colors.scoreAccent}/><Text style={s.subtle}>목록</Text></Pressable><Pressable accessibilityRole="button" accessibilityState={{ selected: directory.view === 'map' }} accessibilityLabel="가상 반경 지도 예시 보기" onPress={() => directory.setView('map')} style={({ pressed }) => [styles.viewButton, directory.view === 'map' ? styles.activeView : null, pressed ? s.pressed : null]}><Feather name="map" size={18} color={theme.colors.scoreAccent}/><Text style={s.subtle}>지도</Text></Pressable></View></View>
        {directory.searchedQuery ? <Text style={s.subtle}>검색어: {directory.searchedQuery}</Text> : null}
        {directory.view === 'map' ? <CareExampleMap places={directory.places} regionLabel={directory.regionLabel} radiusLabel={directory.radiusLabel} onSelect={directory.selectPlace}/> : null}
      </View>}
      ListEmptyComponent={<InfoState title="조건에 맞는 예시 기관이 없습니다" description="반경을 넓히거나 진료·상담 항목과 검색어를 바꿔보세요. 이 결과는 실제 주변 기관의 유무를 뜻하지 않습니다."/>}
      ListFooterComponent={<View style={styles.footer}>{directory.places.length === 0 ? <Button secondary label="검색 조건 초기화" onPress={directory.reset}/> : null}<View style={s.panel}><View style={s.row}><Feather name="shield" size={20} color={theme.colors.scoreAccent}/><Text style={s.heading}>방문 전 알아두세요</Text></View><Text style={s.body}>{carePageCopy[kind].tip}</Text></View></View>}/>
    {directory.selectedPlace ? <CarePlaceDetail key={directory.selectedPlace.id} place={directory.selectedPlace} onClose={directory.closePlace}/> : null}
  </KeyboardScreen></SafeAreaView>;
}
const styles = StyleSheet.create({
  globalChoices: { gap: theme.spacing.cardInset }, sectionHeading: { gap: theme.spacing.cardInset },
  resultsLabel: { flexShrink: 1, gap: theme.spacing.xs },
  locationButton: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingHorizontal: theme.spacing.cardInset, borderRadius: theme.radii.pill, borderWidth: 1, borderColor: theme.colors.scoreBorder, backgroundColor: theme.colors.expertBadge },
  viewSwitch: { flexDirection: 'row', borderWidth: 1, borderColor: theme.colors.scoreBorder, borderRadius: theme.radii.sm, overflow: 'hidden' },
  viewButton: { minHeight: theme.layout.controlHeight, paddingHorizontal: theme.spacing.cardInset, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, backgroundColor: theme.colors.scoreSurface }, activeView: { backgroundColor: theme.colors.expertBadge },
  footer: { marginTop: theme.spacing.sm, gap: theme.spacing.md },
});
