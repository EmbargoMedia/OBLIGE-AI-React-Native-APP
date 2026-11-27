// The 50 supported countries and curated Korean city labels/default IDs.
// Full country city lists come from bundled data in services/careCityService.ts.
// Geographic coverage is independent of the fictional institution previews.
export interface CareCity { value: string; label: string; englishName: string; }
export interface CareCountry { value: string; label: string; englishName: string; region: string; cities: CareCity[]; }
function country(value: string, label: string, englishName: string, region: string, cities: [string, string, string][]): CareCountry {
  return { value, label, englishName, region, cities: cities.map(([id, name, english]) => ({ value: `${value}-${id}`, label: name, englishName: english })) };
}
export const careCountries: CareCountry[] = [
  country('KR', '대한민국', 'South Korea', '아시아', [['seoul', '서울', 'Seoul'], ['busan', '부산', 'Busan'], ['incheon', '인천', 'Incheon'], ['daegu', '대구', 'Daegu'], ['daejeon', '대전', 'Daejeon'], ['gwangju', '광주', 'Gwangju'], ['suwon', '수원', 'Suwon'], ['jeju', '제주', 'Jeju']]),
  country('JP', '일본', 'Japan', '아시아', [['tokyo', '도쿄', 'Tokyo'], ['osaka', '오사카', 'Osaka'], ['fukuoka', '후쿠오카', 'Fukuoka']]),
  country('CN', '중국', 'China', '아시아', [['beijing', '베이징', 'Beijing'], ['shanghai', '상하이', 'Shanghai'], ['guangzhou', '광저우', 'Guangzhou']]),
  country('SG', '싱가포르', 'Singapore', '아시아', [['singapore', '싱가포르', 'Singapore']]),
  country('TH', '태국', 'Thailand', '아시아', [['bangkok', '방콕', 'Bangkok'], ['chiangmai', '치앙마이', 'Chiang Mai'], ['phuket', '푸껫', 'Phuket']]),
  country('VN', '베트남', 'Vietnam', '아시아', [['hanoi', '하노이', 'Hanoi'], ['hochiminh', '호찌민', 'Ho Chi Minh City'], ['danang', '다낭', 'Da Nang']]),
  country('ID', '인도네시아', 'Indonesia', '아시아', [['jakarta', '자카르타', 'Jakarta'], ['surabaya', '수라바야', 'Surabaya'], ['bandung', '반둥', 'Bandung']]),
  country('MY', '말레이시아', 'Malaysia', '아시아', [['kualalumpur', '쿠알라룸푸르', 'Kuala Lumpur'], ['georgetown', '조지타운', 'George Town'], ['johorbahru', '조호르바루', 'Johor Bahru']]),
  country('PH', '필리핀', 'Philippines', '아시아', [['manila', '마닐라', 'Manila'], ['cebu', '세부', 'Cebu'], ['davao', '다바오', 'Davao']]),
  country('IN', '인도', 'India', '아시아', [['newdelhi', '뉴델리', 'New Delhi'], ['mumbai', '뭄바이', 'Mumbai'], ['bengaluru', '벵갈루루', 'Bengaluru']]),
  country('MN', '몽골', 'Mongolia', '아시아', [['ulaanbaatar', '울란바토르', 'Ulaanbaatar'], ['erdenet', '에르데네트', 'Erdenet'], ['darkhan', '다르항', 'Darkhan']]),
  country('KZ', '카자흐스탄', 'Kazakhstan', '아시아', [['astana', '아스타나', 'Astana'], ['almaty', '알마티', 'Almaty'], ['shymkent', '쉼켄트', 'Shymkent']]),
  country('AE', '아랍에미리트', 'United Arab Emirates', '중동', [['dubai', '두바이', 'Dubai'], ['abudhabi', '아부다비', 'Abu Dhabi'], ['sharjah', '샤르자', 'Sharjah']]),
  country('SA', '사우디아라비아', 'Saudi Arabia', '중동', [['riyadh', '리야드', 'Riyadh'], ['jeddah', '제다', 'Jeddah'], ['dammam', '담맘', 'Dammam']]),
  country('TR', '튀르키예', 'Türkiye Turkey', '유럽 · 아시아', [['istanbul', '이스탄불', 'Istanbul'], ['ankara', '앙카라', 'Ankara'], ['izmir', '이즈미르', 'Izmir']]),
  country('AU', '호주', 'Australia', '오세아니아', [['sydney', '시드니', 'Sydney'], ['melbourne', '멜버른', 'Melbourne'], ['brisbane', '브리즈번', 'Brisbane']]),
  country('NZ', '뉴질랜드', 'New Zealand', '오세아니아', [['auckland', '오클랜드', 'Auckland'], ['wellington', '웰링턴', 'Wellington'], ['christchurch', '크라이스트처치', 'Christchurch']]),
  country('US', '미국', 'United States USA', '북미', [['newyork', '뉴욕', 'New York'], ['losangeles', '로스앤젤레스', 'Los Angeles'], ['chicago', '시카고', 'Chicago']]),
  country('CA', '캐나다', 'Canada', '북미', [['toronto', '토론토', 'Toronto'], ['vancouver', '밴쿠버', 'Vancouver'], ['montreal', '몬트리올', 'Montreal']]),
  country('MX', '멕시코', 'Mexico', '북미', [['mexicocity', '멕시코시티', 'Mexico City'], ['guadalajara', '과달라하라', 'Guadalajara'], ['monterrey', '몬테레이', 'Monterrey']]),
  country('BR', '브라질', 'Brazil', '남미', [['saopaulo', '상파울루', 'São Paulo'], ['riodejaneiro', '리우데자네이루', 'Rio de Janeiro'], ['brasilia', '브라질리아', 'Brasília']]),
  country('AR', '아르헨티나', 'Argentina', '남미', [['buenosaires', '부에노스아이레스', 'Buenos Aires'], ['cordoba', '코르도바', 'Córdoba'], ['rosario', '로사리오', 'Rosario']]),
  country('CL', '칠레', 'Chile', '남미', [['santiago', '산티아고', 'Santiago'], ['valparaiso', '발파라이소', 'Valparaíso'], ['concepcion', '콘셉시온', 'Concepción']]),
  country('CO', '콜롬비아', 'Colombia', '남미', [['bogota', '보고타', 'Bogotá'], ['medellin', '메데인', 'Medellín'], ['cali', '칼리', 'Cali']]),
  country('PE', '페루', 'Peru', '남미', [['lima', '리마', 'Lima'], ['arequipa', '아레키파', 'Arequipa'], ['cusco', '쿠스코', 'Cusco']]),
  country('GB', '영국', 'United Kingdom UK', '유럽', [['london', '런던', 'London'], ['manchester', '맨체스터', 'Manchester'], ['edinburgh', '에든버러', 'Edinburgh']]),
  country('FR', '프랑스', 'France', '유럽', [['paris', '파리', 'Paris'], ['lyon', '리옹', 'Lyon'], ['marseille', '마르세유', 'Marseille']]),
  country('DE', '독일', 'Germany', '유럽', [['berlin', '베를린', 'Berlin'], ['munich', '뮌헨', 'Munich'], ['hamburg', '함부르크', 'Hamburg']]),
  country('IT', '이탈리아', 'Italy', '유럽', [['rome', '로마', 'Rome'], ['milan', '밀라노', 'Milan'], ['naples', '나폴리', 'Naples']]),
  country('ES', '스페인', 'Spain', '유럽', [['madrid', '마드리드', 'Madrid'], ['barcelona', '바르셀로나', 'Barcelona'], ['valencia', '발렌시아', 'Valencia']]),
  country('PT', '포르투갈', 'Portugal', '유럽', [['lisbon', '리스본', 'Lisbon'], ['porto', '포르투', 'Porto'], ['coimbra', '코임브라', 'Coimbra']]),
  country('NL', '네덜란드', 'Netherlands', '유럽', [['amsterdam', '암스테르담', 'Amsterdam'], ['rotterdam', '로테르담', 'Rotterdam'], ['thehague', '헤이그', 'The Hague']]),
  country('BE', '벨기에', 'Belgium', '유럽', [['brussels', '브뤼셀', 'Brussels'], ['antwerp', '안트베르펜', 'Antwerp'], ['ghent', '헨트', 'Ghent']]),
  country('CH', '스위스', 'Switzerland', '유럽', [['zurich', '취리히', 'Zurich'], ['geneva', '제네바', 'Geneva'], ['bern', '베른', 'Bern']]),
  country('AT', '오스트리아', 'Austria', '유럽', [['vienna', '빈', 'Vienna'], ['salzburg', '잘츠부르크', 'Salzburg'], ['graz', '그라츠', 'Graz']]),
  country('SE', '스웨덴', 'Sweden', '유럽', [['stockholm', '스톡홀름', 'Stockholm'], ['gothenburg', '예테보리', 'Gothenburg'], ['malmo', '말뫼', 'Malmö']]),
  country('NO', '노르웨이', 'Norway', '유럽', [['oslo', '오슬로', 'Oslo'], ['bergen', '베르겐', 'Bergen'], ['trondheim', '트론헤임', 'Trondheim']]),
  country('DK', '덴마크', 'Denmark', '유럽', [['copenhagen', '코펜하겐', 'Copenhagen'], ['aarhus', '오르후스', 'Aarhus'], ['odense', '오덴세', 'Odense']]),
  country('FI', '핀란드', 'Finland', '유럽', [['helsinki', '헬싱키', 'Helsinki'], ['tampere', '탐페레', 'Tampere'], ['turku', '투르쿠', 'Turku']]),
  country('PL', '폴란드', 'Poland', '유럽', [['warsaw', '바르샤바', 'Warsaw'], ['krakow', '크라쿠프', 'Kraków'], ['gdansk', '그단스크', 'Gdańsk']]),
  country('CZ', '체코', 'Czechia Czech Republic', '유럽', [['prague', '프라하', 'Prague'], ['brno', '브르노', 'Brno'], ['ostrava', '오스트라바', 'Ostrava']]),
  country('GR', '그리스', 'Greece', '유럽', [['athens', '아테네', 'Athens'], ['thessaloniki', '테살로니키', 'Thessaloniki'], ['patras', '파트라', 'Patras']]),
  country('IE', '아일랜드', 'Ireland', '유럽', [['dublin', '더블린', 'Dublin'], ['cork', '코크', 'Cork'], ['galway', '골웨이', 'Galway']]),
  country('HU', '헝가리', 'Hungary', '유럽', [['budapest', '부다페스트', 'Budapest'], ['debrecen', '데브레첸', 'Debrecen'], ['szeged', '세게드', 'Szeged']]),
  country('ZA', '남아프리카공화국', 'South Africa', '아프리카', [['johannesburg', '요하네스버그', 'Johannesburg'], ['capetown', '케이프타운', 'Cape Town'], ['durban', '더반', 'Durban']]),
  country('EG', '이집트', 'Egypt', '아프리카', [['cairo', '카이로', 'Cairo'], ['alexandria', '알렉산드리아', 'Alexandria'], ['giza', '기자', 'Giza']]),
  country('MA', '모로코', 'Morocco', '아프리카', [['casablanca', '카사블랑카', 'Casablanca'], ['rabat', '라바트', 'Rabat'], ['marrakesh', '마라케시', 'Marrakesh']]),
  country('NG', '나이지리아', 'Nigeria', '아프리카', [['lagos', '라고스', 'Lagos'], ['abuja', '아부자', 'Abuja'], ['ibadan', '이바단', 'Ibadan']]),
  country('KE', '케냐', 'Kenya', '아프리카', [['nairobi', '나이로비', 'Nairobi'], ['mombasa', '몸바사', 'Mombasa'], ['kisumu', '키수무', 'Kisumu']]),
  country('IL', '이스라엘', 'Israel', '중동', [['telaviv', '텔아비브', 'Tel Aviv'], ['haifa', '하이파', 'Haifa'], ['beersheba', '베르셰바', 'Beersheba']]),
];
export const careCountryOptions = careCountries.map(item => ({ value: item.value, label: item.label, detail: `${item.englishName} · ${item.region}` }));
export const allCareCities = { value: 'all', label: '도시 전체', detail: '선택한 나라의 도시 데이터 전체' };
