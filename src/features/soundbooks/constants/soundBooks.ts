import type { WellbeingCollectionId } from '@/features/sound/services/wellbeingService';
import { readingBookSamples } from '@/features/soundbooks/constants/readingBookSamples';
import { bibleReadingBook } from '@/features/soundbooks/constants/bibleReading';

export type SoundBookCategory = 'all' | 'economyFinance' | 'humanitiesPhilosophy' | 'society' | 'politics' | 'religion' | 'bible' | 'artDesign' | 'cultureHistory' | 'science' | 'health' | 'education' | 'future' | 'psychology' | 'travel' | 'relationships' | 'family';
export type SoundBookPalette = 'violet' | 'midnight' | 'olive';
export type SoundBookFormat = 'all' | 'ebook' | 'musicReading' | 'bible';
export const soundBookFormats: { value: SoundBookFormat; label: string }[] = [
  { value: 'all', label: '모든 책' },
  { value: 'ebook', label: '일반 도서' },
  { value: 'musicReading', label: '음악과 읽기' },
  { value: 'bible', label: '성경 읽기' },
];
export interface SoundBookPage { title: string; paragraphs: string[]; prompt: string; }
export interface SoundBook { id: string; title: string; english: string; subtitle: string; category: Exclude<SoundBookCategory, 'all'>; categoryLabel: string; palette: SoundBookPalette; collectionId: WellbeingCollectionId; minutes: number; pages: SoundBookPage[]; format?: Exclude<SoundBookFormat, 'all'>; isSample?: boolean; author?: string; coverUrl?: string; }
export interface SoundBookBookmark { pageIndex: number; createdAt: string; }
export interface SavedSoundBook { bookId: string; savedAt: string; pageIndex: number; bookmarks?: SoundBookBookmark[]; }
export type SoundBookLibraryView = 'books' | 'bookmarks';
export const soundBookLibraryViews: { value: SoundBookLibraryView; label: string }[] = [{ value: 'books', label: '저장한 책' }, { value: 'bookmarks', label: '책갈피' }];
export const soundBookStorageKey = 'oblige.soundbooks.library.v1';
export const soundBookCollectionTitle = '오디오북 컬렉션';
export const soundBookCollectionKicker = 'AUDIOBOOK COLLECTION';
export const soundBookCategories: { value: SoundBookCategory; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'economyFinance', label: '경제·금융' },
  { value: 'humanitiesPhilosophy', label: '인문·철학' },
  { value: 'society', label: '사회' },
  { value: 'politics', label: '정치' },
  { value: 'religion', label: '종교' },
  { value: 'bible', label: '성경 읽기' },
  { value: 'artDesign', label: '예술·디자인' },
  { value: 'cultureHistory', label: '문화·역사' },
  { value: 'science', label: '과학' },
  { value: 'health', label: '건강' },
  { value: 'education', label: '교육' },
  { value: 'future', label: '미래' },
  { value: 'psychology', label: '심리' },
  { value: 'travel', label: '여행' },
  { value: 'relationships', label: '관계' },
  { value: 'family', label: '가족' },
];
export const soundBookAuthor = 'OBLIGE EDITORIAL';
export const soundBooks: SoundBook[] = [
  { id: 'quiet-hour', title: '고요를 듣는 시간', english: 'THE QUIET HOUR', subtitle: '잠시 멈추고 나에게 머무는 네 장의 이야기', category: 'humanitiesPhilosophy', categoryLabel: '인문·철학', palette: 'violet', collectionId: 'meditation', minutes: 5, pages: [
    { title: '01. 작은 틈을 만들기', paragraphs: ['하루는 많은 소리로 채워집니다. 문이 열리는 소리, 누군가 부르는 이름, 아직 끝내지 못한 일의 생각. 그 사이에 아주 작은 틈을 하나 남겨 보세요.', '지금 모든 일을 멈출 필요는 없습니다. 다음 일을 시작하기 전 잠깐 앉아, 발이 바닥에 닿아 있다는 사실만 알아차려도 좋습니다.', '이 책에는 반드시 따라야 할 속도가 없습니다. 한 문장을 읽고 창밖을 보아도, 오늘은 첫 장에서 멈추어도 괜찮습니다.'], prompt: '지금 나에게 필요한 것은 무엇인가요?' },
    { title: '02. 소리를 고르지 않아도', paragraphs: ['멀리서 들리는 소리와 가까이 있는 소리가 서로 다른 거리를 만듭니다. 좋고 나쁨을 나누기보다, 지금 이 공간의 일부로 두어 보세요.', '음악을 곁들인다면 편안한 작은 음량을 선택하세요. 귀가 불편하거나 쉬고 싶다면 음악을 끄고 글만 읽어도 됩니다.', '고요는 아무 소리도 없는 상태일 필요가 없습니다. 잠깐 평가를 내려놓는 것만으로도 나만의 조용한 자리가 생길 수 있습니다.'], prompt: '나를 편안하게 하는 공간을 떠올려 보세요.' },
    { title: '03. 오늘의 마음에게', paragraphs: ['어떤 날에는 쉬는 일도 어렵습니다. 생각이 계속 이어진다면 생각을 억지로 비우려 하지 않아도 됩니다.', '오늘의 마음을 날씨처럼 짧게 불러 보세요. 흐림, 맑음, 바람, 아직 모르겠음. 이름을 붙인 뒤 설명을 더하지 않아도 좋습니다.', '읽기를 마친 다음에는 물 한 모금이나 어깨를 가볍게 움직이는 작은 행동으로 돌아오세요. 마음이 즉시 달라져야 한다는 약속은 필요 없습니다.'], prompt: '오늘의 마음을 한 단어로 말한다면?' },
    { title: '04. 다시 일상으로', paragraphs: ['고요한 시간은 일상을 떠나는 일이 아니라 일상 안에 짧은 의자를 놓는 일과 닮았습니다.', '이제 책을 덮고 다음 일을 선택하세요. 아직 쉬고 싶다면 더 쉬어도 좋고, 해야 할 일이 있다면 한 가지부터 시작해도 좋습니다.', '다시 읽을 때에는 오늘과 다른 문장이 눈에 들어올 수 있습니다. 같은 책에서도 각자의 하루는 새로운 페이지를 만듭니다.'], prompt: '오늘 나에게 남기고 싶은 한 문장은?' },
  ] },
  { id: 'night-comma', title: '밤의 작은 쉼표', english: 'A COMMA AT NIGHT', subtitle: '잠들기 전, 하루를 조용히 내려놓는 읽기', category: 'health', categoryLabel: '건강', palette: 'midnight', collectionId: 'stillness', minutes: 5, pages: [
    { title: '01. 하루가 끝나는 자리', paragraphs: ['저녁은 끝낸 일과 남은 일을 함께 데려옵니다. 모든 일을 해결한 다음에야 하루를 마칠 수 있는 것은 아닙니다.', '지금 당장 처리할 필요가 없는 일 하나를 내일의 자리로 옮겨 보세요. 종이에 적거나 마음속으로 표시하는 것으로 충분합니다.', '이 글은 잠을 재촉하지 않습니다. 읽기가 부담스럽다면 책을 덮고 편안한 자세를 고르는 것으로 오늘의 읽기를 마쳐도 좋습니다.'], prompt: '내일까지 기다려도 되는 일은 무엇인가요?' },
    { title: '02. 빛과 소리를 낮추기', paragraphs: ['자신에게 편안한 조명과 화면 밝기를 선택하세요. 글을 읽기 어려울 정도로 어둡게 만들 필요는 없습니다.', '음악을 듣는다면 작게 틀고, 무드에딧의 종료 타이머를 사용할 수 있습니다. 조용한 환경이 더 좋다면 소리 없이 읽으세요.', '오늘의 환경을 어제와 똑같이 만들 필요는 없습니다. 피곤함, 주변 상황, 함께 있는 사람에 따라 작은 선택은 달라질 수 있습니다.'], prompt: '지금 가장 편안한 밝기와 음량은?' },
    { title: '03. 끝내지 않은 문장', paragraphs: ['마음에는 아직 끝내지 않은 문장이 남을 때가 있습니다. 어떤 문장은 밤 동안 계속 답을 찾으려 합니다.', '답을 지금 정하지 않아도 됩니다. 오늘 할 수 있는 만큼 했다는 말이 맞지 않는 날에는, 오늘이 끝났다는 사실만 남겨 두세요.', '잠이 오지 않는다고 자신을 탓하지 마세요. 수면의 어려움이 지속되거나 생활에 영향을 준다면 의료진에게 상담하는 것이 좋습니다.'], prompt: '오늘 밤 내려놓고 싶은 생각 하나는?' },
    { title: '04. 책을 덮는 시간', paragraphs: ['마지막 장은 더 읽으라는 초대가 아니라 그만 읽어도 된다는 자리입니다.', '책을 덮고 화면을 내려놓을지, 조금 더 조용히 앉아 있을지 선택하세요. 지금의 몸과 환경에 맞는 선택이면 충분합니다.', '내일은 오늘과 다른 하루입니다. 오늘의 끝에 필요한 것은 완벽한 마무리보다 작은 쉼표일지도 모릅니다.'], prompt: '오늘의 읽기를 여기에서 마쳐도 좋습니다.' },
  ] },
  { id: 'space-to-focus', title: '집중의 여백', english: 'SPACE TO FOCUS', subtitle: '한 가지 일에 머무르기 위한 작은 정리', category: 'education', categoryLabel: '교육', palette: 'olive', collectionId: 'focus', minutes: 4, pages: [
    { title: '01. 한 가지를 정하기', paragraphs: ['해야 할 일이 많을수록 첫 번째 일을 고르는 데 시간이 걸립니다. 오늘의 모든 일을 완성하려 하기보다 지금 시작할 한 가지를 정해 보세요.', '너무 크다면 더 작은 행동으로 나눌 수 있습니다. 자료 열기, 첫 문장 쓰기, 필요한 도구 꺼내기처럼 시작이 보이는 크기가 좋습니다.', '무엇을 할지 정했다면 무엇을 지금 하지 않을지도 함께 정해 보세요. 잠시 미루는 것은 잊어버리는 것과 다릅니다.'], prompt: '지금 시작할 가장 작은 행동은?' },
    { title: '02. 책상 위의 자리', paragraphs: ['책상 전체를 정리하지 않아도 됩니다. 지금 사용할 물건이 놓일 자리 하나만 확보해 보세요.', '알림을 잠깐 줄이거나 필요 없는 창 하나를 닫는 선택도 할 수 있습니다. 이 앱은 기기의 알림이나 화면을 자동 차단하지 않습니다.', '집중에 맞는 음악을 곁들여도 좋습니다. 음악이 생각을 방해한다면 끄는 것이 더 좋은 선택일 수 있습니다.'], prompt: '지금 치워 두어도 되는 물건이나 창은?' },
    { title: '03. 돌아오는 연습', paragraphs: ['집중은 한 번도 흐트러지지 않는 상태가 아닐 수 있습니다. 다른 생각을 하다가 다시 돌아오는 일도 작업의 일부입니다.', '방금 무엇을 하고 있었는지 한 문장으로 확인해 보세요. 스스로를 평가하기보다 다음 행동을 찾는 데 도움이 됩니다.', '잠깐 쉬어야 한다면 쉬는 시간을 고를 수 있습니다. 피로를 무시한 채 계속하는 것만이 성실함은 아닙니다.'], prompt: '다음 행동을 한 문장으로 적는다면?' },
    { title: '04. 남겨 두는 표시', paragraphs: ['작업을 끝내거나 멈출 때에는 다음에 시작할 위치를 표시해 두세요. 짧은 메모 하나가 다시 시작하는 부담을 줄일 수 있습니다.', '완성한 양이 적더라도 실제로 한 일을 살펴보세요. 시작한 것, 확인한 것, 질문을 정리한 것도 오늘의 작업입니다.', '이 책은 집중력을 평가하지 않습니다. 각자의 속도에 맞는 작업 자리를 만들어 보는 짧은 읽기입니다.'], prompt: '다음에 이어 할 일을 한 줄로 남겨 보세요.' },
  ] },
  { id: 'sound-walk', title: '소리와 산책', english: 'A WALK WITH SOUND', subtitle: '익숙한 길에서 발견하는 작은 풍경', category: 'travel', categoryLabel: '여행', palette: 'midnight', collectionId: 'yoga', minutes: 4, pages: [
    { title: '01. 익숙한 길', paragraphs: ['매일 지나는 길에서도 조금 다른 빛과 풍경을 만날 수 있습니다. 멀리 떠나지 않아도 짧은 산책이 시작됩니다.', '몸의 상태와 이동 환경에 맞는 길을 고르세요. 걷기 어렵다면 창가에서 바깥을 바라보는 방식으로 읽기를 이어가도 좋습니다.', '이 글은 걷는 동안 화면을 보라는 안내가 아닙니다. 안전한 곳에 멈추어 읽고, 이동할 때에는 주변을 살피세요.'], prompt: '오늘 다시 바라보고 싶은 익숙한 장소는?' },
    { title: '02. 주변을 듣기', paragraphs: ['길에서는 주변을 알아차리는 것이 먼저입니다. 차량, 안내 방송, 다른 사람의 이동을 살필 수 있는 상태를 유지하세요.', '음악이 안전을 방해할 수 있는 곳에서는 재생을 멈추세요. 음악 없이 걷는 시간도 이 책과 함께하는 방법입니다.', '소리가 잘 들리지 않는다면 억지로 찾으려 하지 않아도 됩니다. 빛, 색, 바람처럼 다른 감각으로 풍경을 만나세요.'], prompt: '지금 눈에 들어오는 색 하나를 골라 보세요.' },
    { title: '03. 빠르지 않아도', paragraphs: ['누군가의 걸음 수나 속도와 비교할 필요는 없습니다. 오늘의 몸에 맞는 이동은 어제와 다를 수 있습니다.', '잠깐 멈추어 앉을 곳을 찾거나 바로 돌아오는 선택도 가능합니다. 짧은 외출이 실패한 산책은 아닙니다.', '통증이나 불편함이 있다면 무리하지 마세요. 개인의 활동 계획은 필요에 따라 의료진의 안내를 따르는 것이 좋습니다.'], prompt: '오늘 내 몸에 편안한 속도는?' },
    { title: '04. 돌아온 풍경', paragraphs: ['같은 문으로 돌아와도 밖에서 본 작은 장면 하나가 남습니다.', '잎의 모양, 빛이 비친 벽, 지나가는 사람의 표정처럼 기억에 남은 장면을 하나만 떠올려 보세요.', '다음 산책의 목표를 바로 정하지 않아도 됩니다. 오늘 만난 풍경을 잠시 간직하는 것으로 충분합니다.'], prompt: '오늘의 산책에서 남은 장면 하나는?' },
  ] },
  { id: 'letter-to-self', title: '나에게 보내는 편지', english: 'A LETTER TO MYSELF', subtitle: '부드러운 말로 오늘의 나를 만나는 시간', category: 'psychology', categoryLabel: '심리', palette: 'olive', collectionId: 'spa', minutes: 5, pages: [
    { title: '01. 받는 사람, 나', paragraphs: ['누군가에게는 쉽게 건네는 다정한 말을 자신에게는 아끼는 날이 있습니다. 오늘은 받는 사람의 자리에 자신의 이름을 놓아 보세요.', '대단한 문장으로 시작할 필요는 없습니다. 오늘 있었던 일을 사실 그대로 한 줄 적는 것으로 편지가 시작될 수 있습니다.', '종이가 없다면 마음속으로 말해도 좋습니다. 이 책은 답을 입력하거나 개인 이야기를 서버로 보내도록 요구하지 않습니다.'], prompt: '오늘의 나에게 먼저 건네고 싶은 말은?' },
    { title: '02. 사실과 평가 사이', paragraphs: ['잘하지 못했다는 평가 대신 실제로 무슨 일이 있었는지 떠올려 보세요. 늦게 시작했다, 한 번 쉬었다, 도움을 구했다처럼 구체적인 말입니다.', '사실을 살펴본다고 불편한 마음이 바로 사라지는 것은 아닙니다. 마음과 사실을 나란히 두는 것만으로도 충분합니다.', '오늘 자신에게 필요한 말이 떠오르지 않는다면, 아직 모르겠다고 적어도 좋습니다.'], prompt: '평가 없이 오늘 있었던 일 하나를 말한다면?' },
    { title: '03. 작은 부탁', paragraphs: ['편지에는 다음 날의 자신에게 부탁을 남길 수도 있습니다. 너무 많은 약속보다 실행할 수 있는 작은 부탁 하나가 좋습니다.', '물 마시기, 쉬는 시간 만들기, 필요한 도움을 묻기처럼 생활 안의 행동을 골라 보세요.', '지키지 못했다고 편지가 무효가 되는 것은 아닙니다. 다음 날의 상황을 보고 다시 바꿀 수 있습니다.'], prompt: '내일의 나에게 남길 작은 부탁은?' },
    { title: '04. 마지막 인사', paragraphs: ['편지 끝에 완벽한 결론이 필요하지는 않습니다. 지금의 자신을 잠깐 만나 보았다는 사실이 남습니다.', '불편한 마음이 오래 지속되거나 일상에 영향을 준다면 혼자 해결하려 하지 말고 믿을 수 있는 사람이나 전문가에게 도움을 요청하세요.', '오늘의 마지막 인사는 짧아도 좋습니다. 여기까지 읽은 나에게, 잠깐 시간을 내어 주어 고맙다고 말해 보세요.'], prompt: '나에게 보내는 마지막 인사 한 줄은?' },
  ] },
  { id: 'end-of-day', title: '하루의 끝에서', english: 'AT THE END OF A DAY', subtitle: '기억하고 싶은 장면을 조용히 모아 보는 밤', category: 'humanitiesPhilosophy', categoryLabel: '인문·철학', palette: 'violet', collectionId: 'stillness', minutes: 4, pages: [
    { title: '01. 세 가지 장면', paragraphs: ['오늘의 하루를 모두 정리하려 하지 않아도 됩니다. 떠오르는 장면 세 가지를 천천히 살펴보세요.', '좋은 장면만 고를 필요도 없습니다. 평범한 식사, 잠깐의 기다림, 누군가와 나눈 말이 오늘을 이루었습니다.', '아무것도 생각나지 않으면 지금 앉아 있는 자리에서 시작해도 좋습니다.'], prompt: '오늘 먼저 떠오르는 장면은?' },
    { title: '02. 기억의 자리', paragraphs: ['모든 장면을 자세히 기억할 필요는 없습니다. 떠오르는 만큼만 두어 보세요.', '이 읽기는 기억력 검사가 아닙니다. 맞고 틀린 답, 기억한 개수에 따른 점수도 없습니다.', '생각하기가 피곤하다면 책을 덮어도 됩니다. 오늘은 쉼을 선택하는 것이 나에게 더 잘 맞을 수 있습니다.'], prompt: '잠깐 간직하고 싶은 장면 하나는?' },
    { title: '03. 남겨 두어도 되는 것', paragraphs: ['하루에는 정리되지 않은 감정과 대화가 남기도 합니다. 오늘 밤 모두 해결하려고 애쓰지 않아도 됩니다.', '다음에 이야기해야 할 일이 있다면 짧게 표시하고 잠시 옆에 두세요. 당장 해결이 필요한 안전 문제는 도움을 요청하는 것이 먼저입니다.', '밤의 읽기는 하루를 채점하는 시간이 아니라 잠시 곁에서 바라보는 시간입니다.'], prompt: '오늘 밤 잠시 옆에 두고 싶은 일은?' },
    { title: '04. 내일의 첫 장', paragraphs: ['내일의 첫 장을 지금 다 쓰지 않아도 됩니다. 하루는 계획대로만 흘러가지 않기 때문입니다.', '필요한 준비가 있다면 작은 한 가지를 고르고, 나머지는 다음 시간에 맡겨 보세요.', '책을 덮는 순간에도 하루의 의미가 완성되어야 하는 것은 아닙니다. 오늘은 여기까지라는 말로 끝내도 좋습니다.'], prompt: '오늘은 여기까지. 편안한 방식으로 책을 덮으세요.' },
  ] },
  ...readingBookSamples,
  bibleReadingBook,
];
