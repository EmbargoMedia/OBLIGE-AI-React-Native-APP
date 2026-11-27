import { questionTargets } from '@/features/community/constants/community';
import { expertDirectoryFields } from '@/features/consultation/constants/expertDirectory';
import { formatConsultationPrice } from '@/features/consultation/constants/consultation';
import { getConsultationRate, getExpertPhotoUrl, type ConsultationExpert, type ConsultationCategory } from '@/features/consultation/services/expertConsultationService';

export interface ExpertProfilePresentation {
  categoryName: string; fieldFocus: string; photoUrl: string | null; verified: boolean;
  credentialLabel: string; qualificationSummary: string; experienceLabel: string;
  specialties: string[]; chatRate: number | null; videoRate: number | null;
  chatPrice: string; videoPrice: string; ratingLabel: string; reviewLabel: string;
  available: boolean; statusLabel: string; introduction: string;
  careerDetails: string; qualifications: string;
}
function cleanText(text: string): string { return (text ?? '').trim().replace(/\s+/g, ' '); }
export function getExpertProfilePresentation(expert: ConsultationExpert, category?: ConsultationCategory): ExpertProfilePresentation {
  const categoryName = questionTargets.find(item => item.value === expert.category_code)?.label ?? category?.name ?? '전문 상담';
  const verified = !expert.is_test && Boolean(expert.verified_at && expert.member_id);
  const chatRate = getConsultationRate(expert, category, 'chat');
  const videoRate = getConsultationRate(expert, category, 'video');
  const validRating = expert.rating !== null && Number.isFinite(Number(expert.rating)) && Number(expert.rating) >= 0 && Number(expert.rating) <= 5 && (expert.is_test || expert.rating_count > 0);
  const available = !expert.is_test && expert.availability === 'available';
  const qualifications = expert.qualifications?.trim() || '등록된 자격 정보가 없습니다.';
  return {
    categoryName, fieldFocus: expertDirectoryFields[expert.category_code]?.focus ?? '', photoUrl: getExpertPhotoUrl(expert), verified,
    credentialLabel: expert.is_test ? '샘플 · 자격 미인증' : verified ? '자격 검증 완료' : '자격 확인 전',
    qualificationSummary: expert.qualifications?.trim() ? `${expert.is_test ? '예시 · ' : ''}${cleanText(expert.qualifications)}` : '자격 정보 미등록',
    experienceLabel: `${expert.is_test ? '경력 예시' : '경력'} ${Math.max(0, expert.experience_years)}년`,
    specialties: Array.from(new Set((expert.specialty ?? '').split(/[·,，|/\n]+/u).map(value => value.trim()).filter(Boolean))).slice(0, 6),
    chatRate, videoRate,
    chatPrice: chatRate === null ? '요금 확인 필요' : formatConsultationPrice(chatRate),
    videoPrice: videoRate === null ? '요금 확인 필요' : formatConsultationPrice(videoRate),
    ratingLabel: validRating ? `${expert.is_test ? '예시 ' : '평점 '}${Number(expert.rating).toFixed(1)}` : '평가 없음',
    reviewLabel: expert.is_test ? '실제 후기 없음' : `등록 후기 ${Math.max(0, expert.rating_count)}개`,
    available,
    statusLabel: expert.is_test ? '상담 미리보기' : available ? '상담 가능' : expert.availability === 'busy' ? '상담 중' : '현재 상담 불가',
    introduction: expert.introduction?.trim() || (expert.is_test ? '상담 화면과 이용 흐름을 살펴보기 위한 샘플 프로필입니다.' : '상담 소개가 아직 등록되지 않았습니다.'),
    careerDetails: expert.career_details?.trim() || '등록된 경력 정보가 없습니다.',
    qualifications,
  };
}
