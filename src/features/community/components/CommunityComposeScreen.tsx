import React, { memo } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { communityKinds, communityTopics, communityRegions, questionTargets, communityAuthorGroups, communityPostLimits, type PostOptions } from '@/features/community/constants/community';
import { useCommunityCompose } from '@/features/community/hooks/useCommunityCompose';
import { KeyboardScreen } from '@/shared/layout/KeyboardScreen';
import { CommunityPicker } from '@/features/community/components/CommunityPicker';
import { Button, Field, IconButton, InfoState, SegmentedTabs } from '@/shared/ui/Controls';

interface CommunityComposeScreenProps { heading?: string; }
export const CommunityComposeScreen = memo(function CommunityComposeScreen({ heading = '나의 이야기를 나눠요' }: CommunityComposeScreenProps) {
  const compose = useCommunityCompose();
  const disabled = compose.busy || compose.picking;
  return <LinearGradient colors={[theme.colors.heroStart, theme.colors.heroMid, theme.colors.heroEnd]} style={sharedStyles.screen}>
    <SafeAreaView edges={['left', 'right', 'bottom']} style={sharedStyles.screen}><KeyboardScreen>
      <ScrollView style={sharedStyles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.intro}><Text style={styles.eyebrow}>LISTENING HEART · WRITE YOUR STORY</Text><Text accessibilityRole="header" style={sharedStyles.title}>{heading}</Text><Text style={sharedStyles.subtle}>질문과 경험으로 연결되는, 전 세계의 마음</Text><View style={styles.signatureLine}/></View>
        <View style={styles.block}>
          <View style={styles.sectionHeading}><Feather name="edit-3" size={18} color={theme.colors.scoreAccent}/><Text style={styles.sectionTitle}>어떤 이야기를 나눌까요?</Text></View>
          <SegmentedTabs value={compose.options.post_kind} options={communityKinds.filter(item => item.value !== 'all')} onChange={value => { if (!disabled) compose.changeKind(value); }}/>
          <CommunityPicker fullWidth label="전체 주제에서 선택" icon="tag" value={compose.options.topic} options={communityTopics.filter(item => item.value !== 'all')} disabled={disabled} onChange={value => compose.changeOptions({ topic: value as PostOptions['topic'] })}/>
          {compose.options.post_kind === 'question' ? <CommunityPicker fullWidth label="질문 대상" icon="type" value={compose.options.target_role} options={[{ value: 'everyone', label: '모두에게' }, ...questionTargets]} disabled={disabled} onChange={value => compose.changeOptions({ target_role: value as PostOptions['target_role'] })}/> : null}
          <Field label="제목 · 필수" placeholder="나누고 싶은 질문이나 이야기" value={compose.title} onChangeText={compose.setTitle} maxLength={communityPostLimits.title} editable={!disabled}/>
          <Field label="본문 내용 · 필수" placeholder="경험과 궁금한 점을 편하게 적어 주세요." value={compose.body} onChangeText={compose.setBody} multiline scrollEnabled maxLength={communityPostLimits.body} editable={!disabled} style={styles.bodyInput}/>
          <Text style={styles.counter}>{compose.body.length.toLocaleString('ko-KR')} / 10,000자</Text>
        </View>
        <View style={styles.block}>
          <View style={styles.sectionHeading}><Feather name="image" size={18} color={theme.colors.scoreAccent}/><Text style={styles.sectionTitle}>사진과 해시태그</Text><Text style={sharedStyles.subtle}>선택</Text></View>
          {compose.imageUri ? <View style={styles.photoWrap}><Image source={{ uri: compose.imageUri }} style={styles.photo} transition={200} contentFit="contain" accessibilityLabel="첨부할 이미지 1장"/><View style={styles.photoToolbar}><Text style={sharedStyles.subtle}>첨부 이미지 · 1 / 1</Text><View style={sharedStyles.row}><IconButton icon="refresh-cw" label="이미지 변경" disabled={disabled} onPress={() => void compose.pickImage()}/><IconButton icon="trash-2" label="첨부 이미지 삭제" disabled={disabled} onPress={compose.removeImage}/></View></View></View> : <Pressable accessibilityRole="button" accessibilityLabel="사진 보관함에서 이미지 1장 선택" disabled={disabled} onPress={() => void compose.pickImage()} style={({ pressed }) => [styles.imagePicker, pressed ? sharedStyles.pressed : null, disabled ? styles.disabled : null]}><Feather name="image" size={28} color={theme.colors.scoreAccent}/><Text style={styles.imagePickerTitle}>{compose.picking ? '이미지 선택 중' : '이미지 1장 추가'}</Text><Text style={sharedStyles.subtle}>사진은 등록할 때 업로드됩니다 · 최대 5MB</Text></Pressable>}
          <Field label="해시태그" placeholder="#청력건강 #마음챙김 #나의이야기" value={compose.hashtagInput} onChangeText={compose.setHashtagInput} maxLength={communityPostLimits.hashtagInput} editable={!disabled} autoCapitalize="none" autoCorrect={false}/>
          <Text style={sharedStyles.subtle}>공백 또는 쉼표로 구분 · 최대 10개 · 각각 30자</Text>
          {compose.hashtags.length ? <View style={styles.tagRail}><FlatList horizontal data={compose.hashtags} keyExtractor={item => item} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tags} renderItem={({ item }) => <View style={styles.tag}><Text style={styles.tagText}>#{item}</Text></View>}/></View> : null}
          {compose.hashtagError ? <View style={styles.errorRow}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text style={[sharedStyles.error, sharedStyles.flexText]}>{compose.hashtagError}</Text></View> : null}
        </View>
        <View style={styles.block}>
          <View style={styles.sectionHeading}><Feather name="globe" size={18} color={theme.colors.scoreAccent}/><Text style={styles.sectionTitle}>어디에 이야기를 전할까요?</Text></View>
          <View style={styles.audience}><Feather name="map-pin" size={18} color={theme.colors.scoreAccent}/><View style={sharedStyles.flexText}><Text style={styles.audienceName}>{compose.countryName}</Text><Text style={sharedStyles.subtle}>{compose.options.country_code === 'WORLD' ? '국가 제한 없이 함께 나누는 이야기' : '선택한 국가로 분류되는 공개 이야기'}</Text></View></View>
          {compose.catalogError ? <InfoState error title={compose.catalogError} onRetry={compose.retryCatalog}/> : null}
          <View style={sharedStyles.row}><CommunityPicker label="지역 · 대륙" value={compose.region} options={communityRegions} disabled={disabled || compose.catalogLoading || Boolean(compose.catalogError)} onChange={compose.changeRegion}/><CommunityPicker label="나라" value={compose.options.country_code} options={compose.countries} disabled={disabled || compose.catalogLoading || Boolean(compose.catalogError)} onChange={compose.changeCountry}/></View>
          {compose.catalogLoading ? <Text style={sharedStyles.subtle}>전 세계 지역·국가 목록을 불러오는 중</Text> : null}
          <Field label="도시 · 지역명 (선택)" placeholder="예: 서울, 도쿄, 뉴욕" value={compose.options.location_name ?? ''} onChangeText={value => compose.changeOptions({ location_name: value })} maxLength={communityPostLimits.location} editable={!disabled}/>
          <CommunityPicker fullWidth label="작성 언어" icon="type" value={compose.options.language_code} options={compose.languages} disabled={disabled || compose.catalogLoading || Boolean(compose.catalogError)} onChange={value => compose.changeOptions({ language_code: value })}/>
          <CommunityPicker fullWidth label="참여 구분" icon="type" value={compose.options.author_group} options={communityAuthorGroups} disabled={disabled} onChange={value => compose.changeOptions({ author_group: value as PostOptions['author_group'] })}/>
          <Text style={sharedStyles.subtle}>참여 구분은 본인 선택이며 자격 인증과 별개입니다.</Text>
        </View>
        <View style={styles.actions}>
          <View style={styles.notice}><Feather name="eye" size={18} color={theme.colors.scoreAccent}/><Text style={[sharedStyles.subtle, sharedStyles.flexText]}>게시글과 사진은 누구나 볼 수 있습니다. 진료기록, 연락처, 정확한 주소 등 개인정보를 올리지 마세요.</Text></View>
          {compose.options.post_kind === 'question' ? <Text style={sharedStyles.subtle}>공개 커뮤니티 질문이며 전문가의 참여와 답변은 보장되지 않습니다.</Text> : null}
          {!compose.connected && !compose.authLoading ? <Text style={sharedStyles.subtle}>작성 화면은 이용할 수 있으며, 등록하려면 기존 계정 연결이 필요합니다.</Text> : null}
          {compose.error ? <View style={styles.errorRow}><Feather name="alert-circle" size={20} color={theme.colors.error}/><Text accessibilityLiveRegion="polite" style={[sharedStyles.error, sharedStyles.flexText]}>{compose.error}</Text></View> : null}
          {compose.status ? <Text accessibilityLiveRegion="polite" style={styles.status}>{compose.status}</Text> : null}
          <Button label={compose.options.post_kind === 'question' ? '질문 등록하기' : '이야기 등록하기'} icon="send" busy={compose.busy} disabled={compose.picking || compose.authLoading || compose.catalogLoading || Boolean(compose.catalogError) || Boolean(compose.hashtagError)} onPress={() => void compose.submit()}/>
        </View>
      </ScrollView>
    </KeyboardScreen></SafeAreaView>
  </LinearGradient>;
});
const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: theme.layout.postContentMaxWidth, alignSelf: 'center', padding: theme.spacing.md, paddingBottom: theme.spacing.xl, gap: theme.spacing.lg },
  intro: { gap: theme.spacing.sm, paddingVertical: theme.spacing.sm },
  eyebrow: { color: theme.colors.scoreAccent, fontSize: theme.type.small, letterSpacing: 1, includeFontPadding: false },
  signatureLine: { height: 1, width: theme.spacing.heroInset, backgroundColor: theme.colors.scoreAccent, marginTop: theme.spacing.sm },
  block: { padding: theme.spacing.md, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder, backgroundColor: theme.colors.scoreSurface, gap: theme.spacing.md },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, minWidth: 0 },
  sectionTitle: { color: theme.colors.scoreAccent, fontSize: theme.type.body, fontWeight: '600', includeFontPadding: false, flex: 1 },
  bodyInput: { height: theme.layout.postBodyHeight, minHeight: theme.layout.postBodyHeight },
  counter: { color: theme.colors.subtle, fontSize: theme.type.small, textAlign: 'right', includeFontPadding: false },
  imagePicker: { minHeight: theme.layout.expertPortraitHeight, padding: theme.spacing.md, justifyContent: 'center', alignItems: 'center', gap: theme.spacing.sm, borderRadius: theme.radii.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: theme.colors.scoreAccent, backgroundColor: theme.colors.input },
  imagePickerTitle: { color: theme.colors.text, fontWeight: '600', fontSize: theme.type.body, includeFontPadding: false },
  photoWrap: { borderWidth: 1, borderColor: theme.colors.scoreBorder, borderRadius: theme.radii.sm, overflow: 'hidden', backgroundColor: theme.colors.input },
  photo: { width: '100%', aspectRatio: theme.layout.postImageAspect },
  photoToolbar: { paddingHorizontal: theme.spacing.cardInset, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.xs },
  tagRail: { minHeight: theme.layout.controlHeight, justifyContent: 'center' },
  tags: { alignItems: 'center', gap: theme.spacing.sm },
  tag: { paddingHorizontal: theme.spacing.cardInset, paddingVertical: theme.spacing.sm, backgroundColor: theme.colors.surfaceRaised, borderWidth: 1, borderColor: theme.colors.scoreBorder, borderRadius: theme.radii.pill },
  tagText: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, includeFontPadding: false },
  audience: { flexDirection: 'row', gap: theme.spacing.cardInset, alignItems: 'center', backgroundColor: theme.colors.input, padding: theme.spacing.cardInset, borderRadius: theme.radii.sm },
  audienceName: { color: theme.colors.text, fontSize: theme.type.section, fontWeight: '600', includeFontPadding: false },
  actions: { gap: theme.spacing.md },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  errorRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  status: { color: theme.colors.scoreAccent, fontSize: theme.type.body, includeFontPadding: false },
  disabled: { opacity: 0.5 },
});
