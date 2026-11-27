export type CommunityTopic = 'hearing' | 'dizziness' | 'tinnitus' | 'cognition' | 'hearing_aids' | 'sound_therapy' | 'mindfulness' | 'depression' | 'stress' | 'other';
export type PostKind = 'discussion' | 'question' | 'experience' | 'information';
export type ProfessionalRole = 'doctor' | 'audiologist' | 'speech_therapist' | 'psychologist' | 'music_therapist' | 'art_therapist';
export type TargetRole = 'everyone' | ProfessionalRole;
export const professionalRoles: ProfessionalRole[] = ['doctor', 'audiologist', 'speech_therapist', 'psychologist', 'music_therapist', 'art_therapist'];
export type AuthorGroup = 'general' | 'patient' | 'doctor' | 'audiologist' | 'art_therapist' | 'music_therapist' | 'speech_therapist';
export const communityAuthorGroups: { value: AuthorGroup; label: string }[] = [
  { value: 'general', label: '일반인' },
  { value: 'patient', label: '환자 · 경험자' },
  { value: 'doctor', label: '이비인후과의사' },
  { value: 'audiologist', label: '청각사' },
  { value: 'art_therapist', label: '미술치료사' },
  { value: 'music_therapist', label: '음악치료사' },
  { value: 'speech_therapist', label: '언어재활사' },
];
export function authorGroupLabel(group?: string): string { return communityAuthorGroups.find(item => item.value === group)?.label ?? '일반인'; }
export interface PostOptions { country_code: string; language_code: string; topic: CommunityTopic; post_kind: PostKind; target_role: TargetRole; author_group: AuthorGroup; image_path?: string | null; hashtags?: string[]; location_name?: string; }
export type CommunityRegion = 'global' | 'asia' | 'europe' | 'north_america' | 'south_america' | 'africa' | 'oceania' | 'antarctica';
export const communityRegions: { value: CommunityRegion; label: string }[] = [
  { value: 'global', label: '전 세계' }, { value: 'asia', label: '아시아' },
  { value: 'europe', label: '유럽' }, { value: 'north_america', label: '북아메리카' },
  { value: 'south_america', label: '남아메리카' }, { value: 'africa', label: '아프리카' },
  { value: 'oceania', label: '오세아니아' }, { value: 'antarctica', label: '남극' },
];
export const communityPostLimits = { title: 120, body: 10000, hashtags: 10, hashtagLength: 30, hashtagInput: 400, location: 100, imageBytes: 5 * 1024 * 1024, imageWidth: 1600 };
export interface CommunityFilters { country?: string; topic?: string; kind?: string; role?: string; }
export const communityTopics: { value: CommunityTopic | 'all'; label: string }[] = [
  { value: 'all', label: '전체 주제' }, { value: 'hearing', label: '난청' }, { value: 'dizziness', label: '어지럼증' }, { value: 'tinnitus', label: '이명' }, { value: 'cognition', label: '인지능력' }, { value: 'hearing_aids', label: '보청기 후기' }, { value: 'sound_therapy', label: '사운드테라피' }, { value: 'mindfulness', label: '마음챙김' }, { value: 'depression', label: '우울감 완화' }, { value: 'stress', label: '스트레스 관리' }, { value: 'other', label: '자유 이야기' },
];
export const communityKinds: { value: PostKind | 'all'; label: string }[] = [{ value: 'all', label: '전체' }, { value: 'question', label: '질문' }, { value: 'experience', label: '경험 · 후기' }, { value: 'information', label: '정보' }, { value: 'discussion', label: '자유 이야기' }];
export const questionTargets: { value: ProfessionalRole; label: string }[] = [
  { value: 'doctor', label: '이비인후과의사' }, { value: 'audiologist', label: '청각사' },
  { value: 'speech_therapist', label: '언어재활사' }, { value: 'psychologist', label: '상담심리사' },
  { value: 'music_therapist', label: '음악치료사' }, { value: 'art_therapist', label: '미술치료사' },
];
export const communityRoles = [{ value: 'all', label: '모두' }, ...questionTargets, { value: 'patient', label: '환자 · 경험자' }, { value: 'general', label: '일반인' }];
export function topicLabel(topic?: string): string { return communityTopics.find(item => item.value === topic)?.label ?? '자유 이야기'; }
export function kindLabel(kind?: string): string { return communityKinds.find(item => item.value === kind)?.label ?? '이야기'; }
export function targetLabel(target?: string): string { const label = questionTargets.find(item => item.value === target)?.label; return label ? `${label}에게` : '모두에게'; }
