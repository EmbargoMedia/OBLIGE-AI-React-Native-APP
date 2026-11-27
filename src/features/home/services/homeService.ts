import type { ImageSource } from 'expo-image';

export type ServiceCategory = 'hospital' | 'center' | 'support';
export type HealthCategory = 'hearing' | 'dizziness' | 'tinnitus' | 'cognition';
export interface HomePhoto { uri: string; description: string; source?: ImageSource; }
export interface HomeBanner { id: string; eyebrow: string; title: string; caption: string; photo: HomePhoto; }
export interface HomeVideo { id: string; title: string; caption: string; uri: string; poster: string; credit: string; }
// Editorial stock photographs; service photos do not represent a specific institution.
const healthPhotos: Record<HealthCategory, HomePhoto> = {
  hearing: { uri: 'https://images.pexels.com/photos/5206951/pexels-photo-5206951.jpeg?auto=compress&cs=tinysrgb&w=1600', description: '이경으로 귀 상태를 살펴보는 귀검사 사진' },
  dizziness: { uri: 'https://images.pexels.com/photos/20860617/pexels-photo-20860617.jpeg?auto=compress&cs=tinysrgb&w=1600', description: '전문가와 함께 움직임과 균형을 살피는 참고 사진' },
  tinnitus: { uri: 'https://images.unsplash.com/photo-1749127004184-9ea59e94c129?auto=format&fit=crop&w=1600&q=90', description: '사람이나 손 없이 고요하게 일렁이는 물결' },
  cognition: { uri: 'https://images.unsplash.com/photo-1736349294560-4b9c2f4f2ff9?auto=format&fit=crop&w=1600&q=90', description: '집중과 사고를 상징하는 우드 체스' },
};
const servicePhotos: Record<ServiceCategory, HomePhoto> = {
  hospital: { uri: 'https://images.pexels.com/photos/11660582/pexels-photo-11660582.jpeg?auto=compress&cs=tinysrgb&w=1600', description: '현대적인 의료 공간의 참고 사진' },
  center: { uri: 'https://images.unsplash.com/photo-1762625570087-6d98fca29531?auto=format&fit=crop&w=1600&q=90', description: '편안한 상담 공간의 참고 사진' },
  support: { uri: 'https://images.unsplash.com/photo-1478476868527-002ae3f3e159?auto=format&fit=crop&w=1600&q=90', description: '따뜻하게 손을 잡고 돌보는 모습' },
};
const hearingCardPhoto: HomePhoto = {
  ...healthPhotos.hearing,
  // source: require('@/assets/hearing-test.jpg'),
  description: '사용자가 제공한 의료진 사진',
};
export function getHomePhotos() { return { healthPhotos: { ...healthPhotos, hearing: hearingCardPhoto }, servicePhotos }; }
// Sample advertising and stock video content approved for the home preview.
// These are not paid advertisements, medical services, or treatment programs.
const banners: HomeBanner[] = [
  { id: 'sound', eyebrow: 'HEARING & LIFE', title: '일상의 소리를,\n더 선명하게', caption: '나를 위한 청력 건강', photo: healthPhotos.hearing },
  { id: 'calm', eyebrow: 'A MOMENT OF CALM', title: '고요함을\n만나는 시간', caption: '바쁜 일상 속 작은 쉼', photo: healthPhotos.tinnitus },
  { id: 'mind', eyebrow: 'MIND & BALANCE', title: '매일 조금씩,\n나를 돌보는 습관', caption: '청력과 인지 건강을 함께', photo: healthPhotos.cognition },
  { id: 'care', eyebrow: 'PERSONAL HEARING CARE', title: '나에게 맞는\n청력 케어', caption: '편안한 상담의 시작', photo: servicePhotos.center },
  { id: 'together', eyebrow: 'BETTER, TOGETHER', title: '함께하는\n따뜻한 지원', caption: '더 가까운 청력 건강', photo: servicePhotos.support },
];
const videos: HomeVideo[] = [
  { id: 'ocean', title: '고요한 바다', caption: '일상에 잠깐의 여유를', uri: 'https://assets.mixkit.co/videos/preview/mixkit-sea-waves-in-a-little-bay-1954-large.mp4', poster: 'https://assets.mixkit.co/videos/1954/1954-thumb-720-0.jpg', credit: 'Mixkit · Sea waves in a little bay' },
  { id: 'forest', title: '숲에서의 쉼', caption: '자연을 바라보는 시간', uri: 'https://assets.mixkit.co/videos/preview/mixkit-forest-aerial-view-121-large.mp4', poster: 'https://assets.mixkit.co/videos/121/121-thumb-720-0.jpg', credit: 'Mixkit · Forest aerial view' },
  { id: 'waterfall', title: '물결의 리듬', caption: '초록빛 자연 속 작은 쉼', uri: 'https://assets.mixkit.co/videos/preview/mixkit-waterfall-close-up-539-large.mp4', poster: 'https://assets.mixkit.co/videos/539/539-thumb-720-0.jpg', credit: 'Mixkit · Waterfall close up' },
  { id: 'sunset', title: '노을이 머무는 곳', caption: '하루를 차분하게 마무리', uri: 'https://assets.mixkit.co/videos/preview/mixkit-sunset-from-a-peaceful-beach-44496-large.mp4', poster: 'https://assets.mixkit.co/videos/44496/44496-thumb-720-0.jpg', credit: 'Mixkit · Sunset from a peaceful beach' },
];
export function getHomeMedia() { return { banners, videos }; }
// A bounded circular rail repeats the approved sample library without accumulating items.
export function getLoopingVideos(items: HomeVideo[]): HomeVideo[] {
  if (items.length < 2) return items;
  return [...items.slice(-2), ...items, ...items.slice(0, 2)];
}
export function getPreviewMessage(label: string): string { return `${label} · 현재는 홈 화면 미리보기입니다.`; }
