import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { careLoungeStyles as s } from '@/features/care/constants/careLoungeStyles';
import type { CarePlace } from '@/features/care/constants/careLounge';
interface CareExampleMapProps { places: CarePlace[]; regionLabel: string; radiusLabel?: string; onSelect: (place: CarePlace) => void; }
const positions = [{ x: 12, y: 33 }, { x: 70, y: 38 }, { x: 25, y: 66 }, { x: 66, y: 69 }, { x: 48, y: 24 }];
export const CareExampleMap = memo(function CareExampleMap({ places, regionLabel, radiusLabel = '1km', onSelect }: CareExampleMapProps) {
  return <View style={styles.outer}><View style={s.between}><Text style={s.heading}>{regionLabel} · 반경 {radiusLabel} 예시</Text><Text style={s.kicker}>NOT A REAL MAP</Text></View>
    <View style={styles.map}>
      <View accessible={false} style={styles.roadVertical}/><View accessible={false} style={styles.roadHorizontal}/><View accessible={false} style={styles.roadDiagonal}/>
      <View accessible={false} pointerEvents="none" style={styles.rings}><View style={styles.outerRing}><View style={styles.innerRing}/></View></View>
      <View style={styles.mapLabel}><Feather name="map" size={16} color={theme.colors.scoreAccent}/><Text style={s.subtle}>실제 지형·좌표가 아닌 반경 배치 예시</Text></View>
      <View pointerEvents="none" style={styles.origin}><Feather name="crosshair" size={24} color={theme.colors.white}/><Text style={styles.originLabel}>가상 기준점</Text></View>
      {places.slice(0, 5).map((place, index) => <Pressable key={place.id} accessibilityRole="button" accessibilityLabel={`${index + 1}번 가상 기관 시설 사진 보기`} onPress={() => onSelect(place)} style={({ pressed }) => [styles.pin, { left: `${positions[index].x}%`, top: `${positions[index].y}%` }, pressed ? s.pressed : null]}><Feather name="map-pin" size={18} color={theme.colors.scoreAccent}/><Text style={styles.pinLabel}>{index + 1}</Text></Pressable>)}
      {places.length === 0 ? <Text style={styles.empty}>조건에 맞는 예시 기관이 없습니다</Text> : null}
    </View><Text style={s.subtle}>거리 선택에 따라 핀과 목록이 함께 바뀝니다. 핀을 누르면 기관 예시와 시설 사진을 볼 수 있습니다. 실제 위치·길찾기는 제공하지 않습니다.</Text>
  </View>;
});
const styles = StyleSheet.create({
  outer: { gap: theme.spacing.cardInset }, map: { height: theme.layout.expertVideoStageHeight, borderRadius: theme.radii.md, overflow: 'hidden', borderWidth: 1, borderColor: theme.colors.expertBorder, backgroundColor: theme.colors.panelStart },
  roadVertical: { position: 'absolute', left: '42%', top: 0, bottom: 0, width: theme.spacing.md, backgroundColor: theme.colors.expertBadge, borderLeftWidth: 1, borderRightWidth: 1, borderColor: theme.colors.border },
  roadHorizontal: { position: 'absolute', top: '46%', left: 0, right: 0, height: theme.spacing.md, backgroundColor: theme.colors.expertBadge, borderTopWidth: 1, borderBottomWidth: 1, borderColor: theme.colors.border },
  roadDiagonal: { position: 'absolute', width: '150%', left: '-20%', top: '70%', height: theme.spacing.sm, backgroundColor: theme.colors.expertBadge, transform: [{ rotate: '-30deg' }] },
  rings: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  outerRing: { width: '80%', maxWidth: theme.layout.soundRingMaxSize, aspectRatio: 1, borderWidth: 1, borderColor: theme.colors.hearingBorder, borderRadius: theme.radii.pill * theme.spacing.xs, alignItems: 'center', justifyContent: 'center' },
  innerRing: { width: '60%', aspectRatio: 1, borderWidth: 1, borderColor: theme.colors.hearingBorder, borderRadius: theme.radii.pill * theme.spacing.xs },
  origin: { position: 'absolute', top: '47%', left: '50%', width: theme.layout.controlHeight, alignItems: 'center', transform: [{ translateX: -theme.layout.controlHeight / 2 }], gap: theme.spacing.xs },
  originLabel: { color: theme.colors.white, fontSize: theme.type.small, backgroundColor: theme.colors.mediaShade, padding: theme.spacing.xs, width: theme.layout.expertPortraitWidth, textAlign: 'center', includeFontPadding: false },
  mapLabel: { position: 'absolute', top: theme.spacing.cardInset, left: theme.spacing.cardInset, right: theme.spacing.cardInset, gap: theme.spacing.sm, flexDirection: 'row', alignItems: 'center' },
  pin: { position: 'absolute', width: theme.layout.controlHeight, height: theme.layout.controlHeight, borderRadius: theme.radii.pill, borderWidth: 1, borderColor: theme.colors.scoreAccent, backgroundColor: theme.colors.hearingSelected, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: theme.spacing.xs },
  pinLabel: { color: theme.colors.white, fontSize: theme.type.body, fontWeight: '600', includeFontPadding: false },
  empty: { position: 'absolute', bottom: theme.spacing.cardInset, left: theme.spacing.md, right: theme.spacing.md, textAlign: 'center', color: theme.colors.subtle, fontSize: theme.type.body },
});
