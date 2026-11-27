import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useCommunity } from '@/features/community/hooks/useCommunity';
import { useListening } from '@/features/community/hooks/useListening';
import { communityTopics, communityKinds, professionalRoles, type CommunityRegion, type PostKind, type PostOptions, type TargetRole } from '@/features/community/constants/community';
import { normalizeCommunityHashtags, validateCommunityHashtags, validateCommunityPost } from '@/features/community/services/communityComposeService';
import { uploadCommunityPostImage, removeCommunityPostImage } from '@/features/community/services/communityPostMediaService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';

export function useCommunityCompose() {
  const router = useRouter();
  const params = useLocalSearchParams<{ topic?: string; kind?: string; target?: string }>();
  const { user, loading: authLoading, localDataVersion } = useAuth();
  const { addPost } = useCommunity();
  const listening = useListening();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [hashtagInput, setHashtagInput] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [region, setRegion] = useState<CommunityRegion>('global');
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [options, setOptions] = useState<PostOptions>(() => ({
    country_code: 'WORLD', language_code: 'ko', author_group: 'general', location_name: '',
    topic: (communityTopics.find(item => item.value !== 'all' && item.value === params.topic)?.value ?? 'other') as PostOptions['topic'],
    post_kind: (communityKinds.find(item => item.value !== 'all' && item.value === params.kind)?.value ?? 'discussion') as PostKind,
    target_role: professionalRoles.includes(params.target as typeof professionalRoles[number]) ? params.target as TargetRole : 'everyone',
  }));
  const lock = useRef(false);
  const published = useRef(false);
  const active = useRef(true);
  const currentUserId = useRef(user?.id); currentUserId.current = user?.id;
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const checkpoint = { title, body, hashtagInput, imageUri, region, options };
  const checkpointRef = useRef(checkpoint); checkpointRef.current = checkpoint;
  const visitorDraft = useRef<typeof checkpoint | null>(null);
  const previousId = useRef(user?.id); const cleanupVersion = useRef(localDataVersion);
  useEffect(() => {
    const cleanup = cleanupVersion.current !== localDataVersion; cleanupVersion.current = localDataVersion;
    if (cleanup) visitorDraft.current = null;
    else if (!previousId.current && user?.id) visitorDraft.current = checkpointRef.current;
    if (previousId.current !== user?.id || cleanup) {
      const saved = !cleanup && !user?.id ? visitorDraft.current : null;
      setTitle(saved?.title ?? ''); setBody(saved?.body ?? ''); setHashtagInput(saved?.hashtagInput ?? ''); setImageUri(saved?.imageUri ?? null);
      setError(''); setStatus(''); published.current = false;
      if (saved) { setRegion(saved.region); setOptions(saved.options); }
    }
    previousId.current = user?.id;
  }, [user?.id, localDataVersion]);
  const hashtags = useMemo(() => normalizeCommunityHashtags(hashtagInput), [hashtagInput]);
  const hashtagError = useMemo(() => { try { validateCommunityHashtags(hashtags); return ''; } catch (reason) { return getErrorMessage(reason); } }, [hashtags]);
  const countries = useMemo(() => listening.countries.filter(country => region === 'global' || country.region_code === region).map(country => ({ value: country.code, label: country.name, detail: country.code === 'WORLD' ? '모든 국가의 이용자에게 공개' : country.code })), [listening.countries, region]);
  const languages = useMemo(() => listening.languages.map(language => ({ value: language.code, label: language.native_name, detail: language.name })), [listening.languages]);
  const countryName = listening.countries.find(country => country.code === options.country_code)?.name ?? (options.country_code === 'WORLD' ? '전 세계' : '국가 선택');
  const changeOptions = useCallback((next: Partial<PostOptions>) => { if (!lock.current) { setOptions(previous => ({ ...previous, ...next })); setError(''); } }, []);
  const changeRegion = useCallback((value: string) => {
    if (lock.current) return;
    const next = value as CommunityRegion;
    setRegion(next); setError('');
    setOptions(previous => ({ ...previous, country_code: next === 'global' ? 'WORLD' : listening.countries.some(country => country.code === previous.country_code && country.region_code === next) ? previous.country_code : '' }));
  }, [listening.countries]);
  const changeCountry = useCallback((value: string) => {
    if (lock.current) return;
    const selected = listening.countries.find(country => country.code === value);
    if (!selected) return;
    setRegion(selected.region_code); setOptions(previous => ({ ...previous, country_code: value })); setError('');
  }, [listening.countries]);
  const changeKind = useCallback((value: string) => changeOptions({ post_kind: value as PostKind, target_role: value === 'question' ? options.target_role : 'everyone' }), [changeOptions, options.target_role]);
  const pickImage = useCallback(async () => {
    if (lock.current || published.current) return;
    lock.current = true; setPicking(true); setError('');
    const pickingUserId = currentUserId.current;
    try {
      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) throw new Error('이미지 1장을 첨부하려면 사진 접근 권한을 허용해 주세요.');
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: false, selectionLimit: 1, allowsEditing: false, quality: 1 });
      if (!result.canceled && result.assets[0] && active.current && currentUserId.current === pickingUserId) setImageUri(result.assets[0].uri);
    } catch (reason) { if (active.current) setError(getErrorMessage(reason)); }
    finally { lock.current = false; if (active.current) setPicking(false); }
  }, []);
  const removeImage = useCallback(() => { if (!lock.current) setImageUri(null); }, []);
  const submit = useCallback(async () => {
    if (lock.current || published.current) return;
    lock.current = true; setBusy(true); setError('');
    let path: string | null = null;
    let saved = false;
    const userId = currentUserId.current;
    try {
      if (!userId) throw new Error('글 등록은 기존 계정이 연결된 경우에만 가능합니다. 작성한 내용은 이 화면에서 유지됩니다.');
      if (listening.loading || listening.error) throw new Error('지역·국가 목록을 먼저 불러와 주세요.');
      if (!listening.countries.some(country => country.code === options.country_code)) throw new Error('게시할 국가를 선택해 주세요.');
      if (!listening.languages.some(language => language.code === options.language_code)) throw new Error('작성 언어를 선택해 주세요.');
      const fields: PostOptions = { ...options, hashtags, location_name: options.location_name?.trim() ?? '' };
      validateCommunityPost(title, body, fields);
      if (imageUri) { setStatus('이미지 1장 업로드 중'); path = await uploadCommunityPostImage(userId, imageUri); }
      if (currentUserId.current !== userId || !active.current) throw new Error('계정 또는 화면 상태가 변경되었습니다. 다시 등록해 주세요.');
      setStatus('게시글 등록 중');
      const post = await addPost(title, body, { ...fields, image_path: path });
      saved = true;
      if (active.current && currentUserId.current === userId) { published.current = true; router.dismissTo({ pathname: '/(tabs)/community', params: { postId: post.id } }); }
    } catch (reason) {
      if (path && !saved && userId) {
        try { await removeCommunityPostImage(path, userId); }
        catch { console.warn('등록 실패 후 임시 커뮤니티 이미지 정리가 완료되지 않았습니다.'); }
      }
      if (active.current) setError(getErrorMessage(reason));
    } finally { lock.current = false; if (active.current) { setBusy(false); setStatus(''); } }
  }, [listening.loading, listening.error, listening.countries, listening.languages, options, hashtags, imageUri, title, body, addPost, router]);
  return { title, setTitle, body, setBody, hashtagInput, setHashtagInput, hashtags, hashtagError, imageUri, pickImage, removeImage, region, changeRegion, countryName, countries, languages, options, changeOptions, changeCountry, changeKind, busy, picking, status, error, submit, authLoading, connected: Boolean(user), catalogLoading: listening.loading, catalogError: listening.error, retryCatalog: listening.retry };
}
