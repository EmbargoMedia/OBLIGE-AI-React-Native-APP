import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useMembershipAccess } from '@/core/auth/hooks/useMembershipAccess';
import { useHappinessScore } from '@/features/wellness/hooks/useHappinessScore';
import { careRoutes } from '@/features/care/constants/careLounge';
import { getHomeMedia, getHomePhotos, getPreviewMessage, HealthCategory, HomeVideo, ServiceCategory } from '@/features/home/services/homeService';
import { extractProviderProfile } from '@/core/auth/services/providerProfileService';
export function useHome() {
  const { profile, user } = useAuth();
  const { requireMember, canAccessUi } = useMembershipAccess();
  const router = useRouter();
  const happiness = useHappinessScore();
  const openBanner = useCallback((banner: string) => router.push({ pathname: '/(tabs)/article', params: { banner } }), [router]);
  const dbName = profile?.username?.trim();
  const providerName = user ? extractProviderProfile(user).name : null;
  const profileName = (dbName && dbName !== '오블리주 회원') ? dbName : (providerName || dbName);
  const greetingName = !profileName || /^jaimy$/i.test(profileName) ? '제이미' : profileName;
  const [category, setCategory] = useState<ServiceCategory>('hospital');
  const [health, setHealth] = useState<HealthCategory | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<HomeVideo | null>(null);
  const [notice, setNotice] = useState('');
  const [width, setWidth] = useState(375);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const update = () => setWidth(Math.max(320, Dimensions.get('window').width || 375));
    update();
    const subscription = Dimensions.addEventListener('change', update);
    return () => { subscription.remove(); if (timer.current) clearTimeout(timer.current); };
  }, []);
  const preview = useCallback((label: string) => {
    if (timer.current) clearTimeout(timer.current);
    setNotice(getPreviewMessage(label));
    timer.current = setTimeout(() => setNotice(''), 2400);
  }, []);
  const selectHealth = useCallback((value: HealthCategory, label: string) => {
    setHealth(value);
    if (value === 'hearing') router.push('/hearing-test');
    else if (value === 'cognition') router.push('/cognition-test');
    else preview(label);
  }, [preview, router]);
  const photos = useMemo(() => getHomePhotos(), []);
  const media = useMemo(() => getHomeMedia(), []);
  const healthScore = happiness.score.value;
  useEffect(() => { setSelectedVideo(null); }, [user?.id]);
  const openVideo = useCallback((video: HomeVideo) => requireMember(() => setSelectedVideo(video), '영상 콘텐츠'), [requireMember]);
  const selectCategory = useCallback((value: ServiceCategory) => { setCategory(value); setNotice(''); router.navigate(careRoutes[value]); }, [router]);
  const openScore = useCallback(() => requireMember(() => router.push('/wellness-dashboard'), '나의행복건강점수'), [requireMember, router]);
  const healthSummary = healthScore === null ? happiness.statusText : `청력 ${Math.round(happiness.score.hearing!)} · 인지 ${Math.round(happiness.score.cognition!)}\n청력 50% + 인지 50% · 비진단 참고 지수`;
  const closeVideo = useCallback(() => setSelectedVideo(null), []);
  return { greetingName, category, setCategory: selectCategory, health, selectHealth, notice, preview, openBanner, photos, media, healthScore, healthSummary, openScore, selectedVideo: canAccessUi ? selectedVideo : null, openVideo, closeVideo, wide: width >= 600 };
}
