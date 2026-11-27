import { communityPostLimits, communityTopics, communityKinds, communityAuthorGroups, professionalRoles, type PostOptions } from '@/features/community/constants/community';

export function normalizeCommunityHashtags(input: string): string[] {
  const tags = input.split(/[\s#,，]+/u).map(tag => tag.trim().toLowerCase()).filter(Boolean);
  return Array.from(new Set(tags));
}
export function validateCommunityHashtags(tags: string[]): void {
  if (tags.length > communityPostLimits.hashtags) throw new Error('해시태그는 최대 10개까지 입력할 수 있습니다.');
  if (tags.some(tag => Array.from(tag).length > communityPostLimits.hashtagLength || /[\s#,]/u.test(tag))) throw new Error('해시태그는 각각 30자 이내로, 공백 없이 입력해 주세요.');
}
export function validateCommunityPost(title: string, body: string, options: PostOptions): void {
  if (!title.trim()) throw new Error('제목을 입력해 주세요.');
  if (!body.trim()) throw new Error('본문 내용을 입력해 주세요.');
  if (Array.from(title.trim()).length > communityPostLimits.title) throw new Error('제목은 120자 이내로 입력해 주세요.');
  if (Array.from(body.trim()).length > communityPostLimits.body) throw new Error('본문은 10,000자 이내로 입력해 주세요.');
  if (!communityTopics.some(item => item.value !== 'all' && item.value === options.topic)) throw new Error('게시할 주제를 선택해 주세요.');
  if (!communityKinds.some(item => item.value !== 'all' && item.value === options.post_kind)) throw new Error('글 유형을 선택해 주세요.');
  if (options.target_role !== 'everyone' && !professionalRoles.includes(options.target_role)) throw new Error('질문 대상을 확인해 주세요.');
  if (!communityAuthorGroups.some(item => item.value === options.author_group)) throw new Error('참여 구분을 선택해 주세요.');
  if (!options.country_code || !options.language_code) throw new Error('국가와 작성 언어를 선택해 주세요.');
  if (Array.from(options.location_name ?? '').length > communityPostLimits.location) throw new Error('지역명은 100자 이내로 입력해 주세요.');
  validateCommunityHashtags(options.hashtags ?? []);
}
