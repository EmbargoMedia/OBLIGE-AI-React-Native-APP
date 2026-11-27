export type WellbeingMoodId = 'focus' | 'relax' | 'sleep' | 'meditate';
export interface WellbeingTrack {
  id: string;
  title: string;
  subtitle: string;
  artist: string;
  durationSeconds: number;
  uri: string;
  artwork: WellbeingMoodId;
  moods: WellbeingMoodId[];
  description: string;
}

// Existing recordings, not AI-generated audio. Original track names are preserved.
// Chris Zabriskie, Cylinders (2014), CC BY 4.0.
// Files and lengths verified against Internet Archive's Cylinders-15736 metadata.
const archiveBase = 'https://archive.org/download/Cylinders-15736';
export const wellbeingCatalog: WellbeingTrack[] = [
  { id: 'cylinder-one', title: 'Cylinder One', subtitle: '고요한 시작', artist: 'Chris Zabriskie', durationSeconds: 176, uri: `${archiveBase}/Chris_Zabriskie_-_01_-_Cylinder_One.mp3`, artwork: 'focus', moods: ['focus', 'meditate', 'relax'], description: '미니멀한 기악곡. 차분한 작업과 명상에 어울리는 사운드트랙.' },
  { id: 'cylinder-two', title: 'Cylinder Two', subtitle: '마음의 여백', artist: 'Chris Zabriskie', durationSeconds: 228, uri: `${archiveBase}/Chris_Zabriskie_-_02_-_Cylinder_Two.mp3`, artwork: 'relax', moods: ['relax', 'focus', 'meditate'], description: 'Cylinders 앨범의 섬세한 미니멀 기악곡. 휴식과 집중을 위한 선곡 후보.' },
  { id: 'cylinder-four', title: 'Cylinder Four', subtitle: '잔잔한 흐름', artist: 'Chris Zabriskie', durationSeconds: 177, uri: `${archiveBase}/Chris_Zabriskie_-_04_-_Cylinder_Four.mp3`, artwork: 'sleep', moods: ['sleep', 'relax', 'meditate'], description: '미니멀한 기악곡. 잠들기 전 조용한 시간이나 느긋한 휴식을 위한 선곡 후보.' },
  { id: 'cylinder-five', title: 'Cylinder Five', subtitle: '느린 호흡', artist: 'Chris Zabriskie', durationSeconds: 174, uri: `${archiveBase}/Chris_Zabriskie_-_05_-_Cylinder_Five.mp3`, artwork: 'meditate', moods: ['meditate', 'sleep', 'relax'], description: 'Cylinders 앨범의 미니멀 기악곡. 차분히 머무는 명상과 휴식을 위한 선곡 후보.' },
  { id: 'cylinder-eight', title: 'Cylinder Eight', subtitle: '깊은 여유', artist: 'Chris Zabriskie', durationSeconds: 339, uri: `${archiveBase}/Chris_Zabriskie_-_08_-_Cylinder_Eight.mp3`, artwork: 'sleep', moods: ['sleep', 'meditate', 'relax'], description: '5분대의 긴 미니멀 사운드트랙. 조용히 쉬거나 잠들기 전 듣는 선곡 후보.' },
  { id: 'cylinder-nine', title: 'Cylinder Nine', subtitle: '나만의 리듬', artist: 'Chris Zabriskie', durationSeconds: 323, uri: `${archiveBase}/Chris_Zabriskie_-_09_-_Cylinder_Nine.mp3`, artwork: 'focus', moods: ['focus', 'relax', 'meditate'], description: '5분대의 미니멀 기악곡. 작업과 차분한 휴식을 위한 선곡 후보.' },
];
export const wellbeingMoodIds: WellbeingMoodId[] = ['focus', 'relax', 'sleep', 'meditate'];

export type WellbeingFeelingId = 'calm' | 'happy' | 'tired' | 'anxious' | 'stressed' | 'low';
export interface WellbeingFeeling {
  id: WellbeingFeelingId;
  title: string;
  caption: string;
  mood: WellbeingMoodId;
}
export const wellbeingFeelings: WellbeingFeeling[] = [
  { id: 'calm', title: '편안해요', caption: '지금의 고요함에 머물고 싶어요', mood: 'meditate' },
  { id: 'happy', title: '행복해요', caption: '좋은 기분을 이어가고 싶어요', mood: 'focus' },
  { id: 'tired', title: '지쳤어요', caption: '천천히 쉬어가고 싶어요', mood: 'sleep' },
  { id: 'anxious', title: '불안해요', caption: '마음의 긴장을 내려놓고 싶어요', mood: 'relax' },
  { id: 'stressed', title: '답답해요', caption: '스트레스에서 잠시 벗어나고 싶어요', mood: 'relax' },
  { id: 'low', title: '가라앉아요', caption: '나를 위한 여유가 필요해요', mood: 'relax' },
];
export type WellbeingCollectionId = 'meditation' | 'yoga' | 'pilates' | 'focus' | 'stillness' | 'spa';
export interface WellbeingCollection {
  id: WellbeingCollectionId;
  title: string;
  english: string;
  caption: string;
  description: string;
  mood: WellbeingMoodId;
  trackIds: string[];
}
// These are listening contexts for the existing licensed instrumental catalog,
// not exercise lessons, newly generated audio, or tinnitus treatment programs.
export const wellbeingCollections: WellbeingCollection[] = [
  { id: 'meditation', title: '명상', english: 'MEDITATION', caption: '고요함에 머무는 시간', description: '느린 호흡과 함께 듣는 미니멀 기악곡', mood: 'meditate', trackIds: ['cylinder-one', 'cylinder-five', 'cylinder-eight', 'cylinder-nine'] },
  { id: 'yoga', title: '요가', english: 'YOGA RETREAT', caption: '호흡을 따라 흐르는 쉼', description: '요가하는 시간의 배경으로 고른 기악곡', mood: 'meditate', trackIds: ['cylinder-two', 'cylinder-four', 'cylinder-five'] },
  { id: 'pilates', title: '필라테스', english: 'MINDFUL MOVEMENT', caption: '나의 리듬을 찾는 시간', description: '움직임에 집중하는 시간의 미니멀 기악곡', mood: 'focus', trackIds: ['cylinder-one', 'cylinder-two', 'cylinder-nine'] },
  { id: 'focus', title: '집중', english: 'DEEP FOCUS', caption: '생각에 여백을 더하다', description: '조용한 작업과 독서에 곁들이는 기악곡', mood: 'focus', trackIds: ['cylinder-nine', 'cylinder-one', 'cylinder-two'] },
  { id: 'stillness', title: '이명 휴식', english: 'QUIET MOMENTS', caption: '소리와 함께 잠시 쉬기', description: '작은 음량으로 편안하게 듣는 일반 기악곡이며, 이명 치료용 음원은 아닙니다.', mood: 'relax', trackIds: ['cylinder-four', 'cylinder-five', 'cylinder-eight'] },
  { id: 'spa', title: '럭셔리 스파', english: 'LUXURY SPA', caption: '온전히 나를 위한 여유', description: '리조트에서 쉬는 기분으로 듣는 기악곡', mood: 'relax', trackIds: ['cylinder-two', 'cylinder-four', 'cylinder-five', 'cylinder-eight'] },
];
export function getWellbeingCollectionTracks(collectionId: WellbeingCollectionId): WellbeingTrack[] {
  const collection = wellbeingCollections.find(item => item.id === collectionId);
  return (collection?.trackIds ?? []).flatMap(id => {
    const track = wellbeingCatalog.find(item => item.id === id);
    return track ? [track] : [];
  });
}
export function getWellbeingCandidates(mood: WellbeingMoodId, collectionId?: WellbeingCollectionId | null): WellbeingTrack[] {
  return collectionId ? getWellbeingCollectionTracks(collectionId) : wellbeingCatalog.filter(track => track.moods.includes(mood));
}
