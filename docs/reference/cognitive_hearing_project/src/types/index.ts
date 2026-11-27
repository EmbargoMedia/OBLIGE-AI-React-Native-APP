export type Language = 'ko' | 'en' | 'ja' | 'zh' | 'th' | 'hi' | 'it' | 'fr';

export type AgeGroup = 'infant' | 'adolescent' | 'adult';

export type InfantMonthStage = 
  | '4-6'
  | '9-12'
  | '18-24'
  | '30-36'
  | '42-48'
  | '54-60'
  | '66-71';

export interface UserDemographics {
  language: Language;
  name: string;
  gender: '남성' | '여성';
  birthdate: string;
  ageGroup: AgeGroup;
  infantMonthStage: InfantMonthStage;
  education: string;
  economicStatus: string;
  hearingDeviceUsage: string;
  deviceUsageDetails?: {
    duration?: string;
    frequency?: string;
    satisfaction?: string;
    discomfort?: string;
  };
  purchaseIntent: string;
  purchaseTimeline: string;
  importantFactors: string[];
  budget: string;
  budgetScope: '양쪽 귀 기준' | '한쪽 귀 기준';
  consentTerms: boolean;
  consentResearch: boolean;
  email?: string;
  emailVerified?: boolean;
}

export interface QuestionItem {
  id: number;
  text: string;
  subdomain?: string;
  note?: string;
  dependsOn?: {
    questionId: number;
    expectedAnswer: string;
  };
  options?: string[];
}

export interface QuestionnaireStage {
  stageKey: string;
  title: string;
  targetAge: string;
  respondent: string;
  citation: string;
  citationUrl?: string;
  description: string;
  questions: QuestionItem[];
}

export type Frequency = 500 | 1000 | 2000 | 3000 | 4000 | 5000 | 8000;
export type EarSide = 'left' | 'right';

export interface SoundScreeningResult {
  frequency: Frequency; // 500, 1000, 2000, 3000, 4000, 5000
  ear: EarSide; // left, right
  volumeLevel: number; // 40, 50, 60, 70
  heard: boolean;
  responseTimeMs?: number;
  testedAt: string;
  deviceInfo: string;
  testMethod: string;
  environmentNoise: string;
  isCompleted: boolean;
  validityStatus: string; // '선별용 유효 (신뢰성 양호)' 등
  validityNote?: string;
}

export interface CognitiveClockResult {
  hasAllNumbers: boolean;
  isClockwise: boolean;
  isPositionsAccurate: boolean; // 12, 3, 6, 9
  isHandsCorrect: boolean; // 11 and 2
  canvasDataUrl: string;
  score: 0 | 2;
  reviewedManually?: boolean;
  autoEvaluated?: boolean;
  evaluationDetails?: {
    occupiedSectorsCount: number;
    cardinalCount: number;
    has11Hand: boolean;
    has2Hand: boolean;
    totalInkPixels: number;
  };
}

export interface CognitivePatternResult {
  selectedOption: number;
  isCorrect: boolean;
  responseTimeMs: number;
  roundAnswers?: number[];
  roundScores?: boolean[];
  totalScore?: number; // 0 to 4
}

export interface CognitiveMemoryResult {
  wordsPresented: string[];
  immediateRecalled: string[];
  delayedRecalled: string[];
  score: number; // 0 to 3
}

export interface CareClinic {
  id: string;
  name: string;
  category: '이비인후과' | '보청기센터' | '청각재활' | '이명/상담' | '청각연구소';
  address: string;
  distanceKm: number;
  rating: number;
  reviewsCount: number;
  phone: string;
  tags: string[];
  lat: number;
  lng: number;
  openingHours: string;
  doctorInfo?: string;
  placeId?: string;
  googleMapsUrl?: string;
  websiteUrl?: string;
  isOpenNow?: boolean;
  source?: 'google' | 'partner' | 'seed' | 'osm';
}
