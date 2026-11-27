import type { ProfessionalRole } from '@/features/community/constants/community';
import { doctorSamplePhotos } from '@/features/consultation/constants/consultation';

export interface ExpertDirectoryField {
  label: string;
  icon: 'plus-circle' | 'headphones' | 'message-circle' | 'heart' | 'music' | 'edit-3';
  description: string;
  focus: string;
  samplePhotos: readonly string[];
}

// Editorial stock portraits only. These people are not registered practitioners;
// the shared portrait and credential UI must retain the sample disclosure.
export const expertDirectoryFields: Record<ProfessionalRole, ExpertDirectoryField> = {
  doctor: {
    label: '이비인후과의사', icon: 'plus-circle',
    description: '전문 분야와 경력을 살펴보고\n나에게 필요한 상담을 준비하세요.',
    focus: '귀 건강 · 난청 · 이명 · 어지럼증',
    samplePhotos: doctorSamplePhotos,
  },
  audiologist: {
    label: '청각사', icon: 'headphones',
    description: '듣는 일상의 고민을 함께 살펴볼\n청각 분야 전문가를 만나보세요.',
    focus: '청력 평가 · 보청기 적응 · 청능 재활',
    samplePhotos: [
      'https://images.pexels.com/photos/30468669/pexels-photo-30468669.jpeg?auto=compress&cs=tinysrgb&w=800',
      'https://images.pexels.com/photos/4098353/pexels-photo-4098353.jpeg?auto=compress&cs=tinysrgb&w=800',
    ],
  },
  speech_therapist: {
    label: '언어재활사', icon: 'message-circle',
    description: '말과 소통의 어려움을 살펴볼\n언어재활 전문가를 만나보세요.',
    focus: '언어 발달 · 발음 · 의사소통',
    samplePhotos: [
      'https://images.pexels.com/photos/26425564/pexels-photo-26425564.jpeg?auto=compress&cs=tinysrgb&w=800',
      'https://images.pexels.com/photos/7648247/pexels-photo-7648247.jpeg?auto=compress&cs=tinysrgb&w=800',
    ],
  },
  psychologist: {
    label: '상담심리사', icon: 'heart',
    description: '마음의 이야기를 편안히 나눌\n상담심리 전문가를 만나보세요.',
    focus: '정서 이해 · 스트레스 · 관계 고민',
    samplePhotos: [
      'https://images.pexels.com/photos/3958399/pexels-photo-3958399.jpeg?auto=compress&cs=tinysrgb&w=800',
      'https://images.pexels.com/photos/4101183/pexels-photo-4101183.jpeg?auto=compress&cs=tinysrgb&w=800',
    ],
  },
  music_therapist: {
    label: '음악치료사', icon: 'music',
    description: '음악을 통한 표현과 교감을 함께할\n음악치료 전문가를 만나보세요.',
    focus: '음악 활동 · 정서 표현 · 이완',
    samplePhotos: [
      'https://images.pexels.com/photos/37302643/pexels-photo-37302643.jpeg?auto=compress&cs=tinysrgb&w=800',
      'https://images.pexels.com/photos/9064329/pexels-photo-9064329.jpeg?auto=compress&cs=tinysrgb&w=800',
    ],
  },
  art_therapist: {
    label: '미술치료사', icon: 'edit-3',
    description: '색과 이미지로 마음을 살펴볼\n미술치료 전문가를 만나보세요.',
    focus: '미술 활동 · 자기 이해 · 감정 표현',
    samplePhotos: [
      'https://images.pexels.com/photos/38160252/pexels-photo-38160252.jpeg?auto=compress&cs=tinysrgb&w=800',
      'https://images.pexels.com/photos/9064679/pexels-photo-9064679.jpeg?auto=compress&cs=tinysrgb&w=800',
    ],
  },
};
