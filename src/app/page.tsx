"use client";

import { type FormEvent, useMemo, useRef, useState } from "react";

type Step = "location" | "weather" | "mood" | "style" | "thinking" | "recommendations" | "restaurants";
type Choice = { label: string; value: string; emoji: string };
type Coordinates = { latitude: number; longitude: number };
type Menu = { name: string; emoji: string; note: string; category: string };
type Restaurant = { id: string; name: string; address: string; phone: string; distanceM: number; latitude: number; longitude: number; placeUrl: string };
type RestaurantResponse = { restaurants: Restaurant[]; center: { latitude: string; longitude: string } };
type LocationResponse = { latitude: number; longitude: number; label: string };

const weatherChoices: Choice[] = [
  { label: "맑음", value: "sunny", emoji: "☀️" }, { label: "흐림", value: "cloudy", emoji: "☁️" },
  { label: "비", value: "rainy", emoji: "🌧️" }, { label: "눈", value: "snowy", emoji: "❄️" },
];
const moodChoices: Choice[] = [
  { label: "기분 좋아요", value: "good", emoji: "😊" }, { label: "피곤해요", value: "tired", emoji: "😮‍💨" },
  { label: "스트레스", value: "stressed", emoji: "😤" }, { label: "아무거나", value: "anything", emoji: "🤷" },
];
const styleChoices: Choice[] = [
  { label: "국물", value: "soup", emoji: "🍲" }, { label: "밥", value: "rice", emoji: "🍚" },
  { label: "면", value: "noodle", emoji: "🍜" }, { label: "가벼운 식사", value: "light", emoji: "🥗" },
];

const menuSets: Record<string, Menu[]> = {
  soup: [
    { name: "순댓국", emoji: "🍲", note: "따뜻하고 든든하게", category: "soup" },
    { name: "칼국수", emoji: "🍜", note: "부담 없이 따끈하게", category: "soup" },
    { name: "쌀국수", emoji: "🍜", note: "깔끔한 국물이 필요할 때", category: "soup" },
  ],
  rice: [
    { name: "돈까스", emoji: "🍛", note: "바삭하고 든든하게", category: "rice" },
    { name: "제육볶음", emoji: "🥘", note: "오늘의 스트레스를 매콤하게", category: "rice" },
    { name: "비빔밥", emoji: "🍚", note: "골고루 먹고 싶을 때", category: "rice" },
  ],
  noodle: [
    { name: "라멘", emoji: "🍜", note: "진한 한 그릇", category: "noodle" },
    { name: "마라탕", emoji: "🌶️", note: "기분 전환이 필요할 때", category: "noodle" },
    { name: "파스타", emoji: "🍝", note: "조금 여유 있는 한 끼", category: "noodle" },
  ],
  light: [
    { name: "샐러드", emoji: "🥗", note: "가볍지만 산뜻하게", category: "light" },
    { name: "샌드위치", emoji: "🥪", note: "빠르게 먹기 좋아요", category: "light" },
    { name: "포케", emoji: "🍱", note: "든든하게 가볍게", category: "light" },
  ],
};

const allMenus = Object.values(menuSets).flat();
const weatherPreferences: Record<string, string[]> = { rainy: ["soup", "noodle"], snowy: ["soup", "noodle"], sunny: ["light"], cloudy: ["rice", "noodle"] };
const moodPreferences: Record<string, string[]> = { tired: ["soup", "rice"], stressed: ["rice", "noodle"], good: ["light", "rice"], anything: [] };

function greetingForHour(hour: number) {
  if (hour < 11) return "오늘 점심, 밥냥이랑 같이 골라볼까냥?";
  if (hour < 14) return "오늘 점심, 같이 골라보자냥!";
  if (hour < 17) return "늦은 점심, 아직 고민 중이냥?";
  if (hour < 21) return "오늘 저녁도 밥냥이랑 골라보자냥!";
  return "야식, 가볍게 골라볼까냥?";
}

function walkingTime(distanceM: number) { return Math.max(1, Math.ceil(distanceM / 80)); }
function directionsUrl(restaurant: Restaurant, origin: Coordinates | null) {
  if (!origin) return `https://map.kakao.com/link/to/${restaurant.id}`;
  return `https://map.kakao.com/link/from/${encodeURIComponent("내 위치")},${origin.latitude},${origin.longitude}/to/${encodeURIComponent(restaurant.name)},${restaurant.latitude},${restaurant.longitude}`;
}
function CatAvatar({ small = false }: { small?: boolean }) {
  return <span className={`cat-avatar ${small ? "cat-avatar--small" : ""}`} aria-hidden="true"><span className="cat-ear cat-ear--left" /><span className="cat-ear cat-ear--right" /><span className="cat-eye cat-eye--left" /><span className="cat-eye cat-eye--right" /><span className="cat-mouth">ᴗ</span></span>;
}
function ChatBubble({ children }: { children: React.ReactNode }) { return <div className="chat-row"><CatAvatar /><div className="chat-bubble">{children}</div></div>; }
function UserBubble({ children }: { children: React.ReactNode }) { return <div className="user-bubble">{children}</div>; }
function ChoiceGrid({ choices, onChoose }: { choices: Choice[]; onChoose: (choice: Choice) => void }) { return <div className="choice-grid">{choices.map((choice) => <button key={choice.value} onClick={() => onChoose(choice)}><span>{choice.emoji}</span>{choice.label}</button>)}</div>; }

export default function Home() {
  const [step, setStep] = useState<Step>("location");
  const [weather, setWeather] = useState<Choice | null>(null);
  const [mood, setMood] = useState<Choice | null>(null);
  const [style, setStyle] = useState<Choice | null>(null);
  const [selectedMenu, setSelectedMenu] = useState<Menu | null>(null);
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [locationLabel, setLocationLabel] = useState("");
  const [locationInput, setLocationInput] = useState("");
  const [locationError, setLocationError] = useState("");
  const [isLocationInputOpen, setIsLocationInputOpen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [restaurantResults, setRestaurantResults] = useState<Record<string, Restaurant[]>>({});
  const [isSearching, setIsSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [noRestaurantResults, setNoRestaurantResults] = useState(false);
  const [isPickCardOpen, setIsPickCardOpen] = useState(false);
  const searchPromiseRef = useRef<Promise<void> | null>(null);
  const searchSessionRef = useRef(0);
  const locationSessionRef = useRef(0);
  const greeting = useMemo(() => greetingForHour(new Date().getHours()), []);

  const rankedRecommendations = useMemo(() => {
    if (!weather || !mood || !style) return [];
    return allMenus
      .map((menu) => {
        const places = restaurantResults[menu.name] ?? [];
        if (!places.length) return null;
        const closest = places[0];
        let score = Math.min(places.length, 3) * 2;
        score += closest.distanceM <= 300 ? 5 : closest.distanceM <= 800 ? 3 : closest.distanceM <= 1500 ? 1 : 0;
        if (weatherPreferences[weather.value]?.includes(menu.category)) score += 3;
        if (moodPreferences[mood.value]?.includes(menu.category)) score += 3;
        if (menu.category === style.value) score += 4;
        return { menu, closest, placeCount: places.length, score };
      })
      .filter((item): item is { menu: Menu; closest: Restaurant; placeCount: number; score: number } => item !== null)
      .sort((a, b) => b.score - a.score || a.closest.distanceM - b.closest.distanceM)
      .slice(0, 3);
  }, [mood, restaurantResults, style, weather]);

  const selectedRestaurants = selectedMenu ? restaurantResults[selectedMenu.name] ?? [] : [];
  const pickRestaurant = selectedRestaurants[0];

  const searchRestaurants = (origin: Coordinates) => {
    const sessionId = ++searchSessionRef.current;
    setIsSearching(true);
    setSearchFailed(false);
    setNoRestaurantResults(false);
    const params = `&latitude=${origin.latitude}&longitude=${origin.longitude}`;
    const work = Promise.allSettled(allMenus.map(async (menu) => {
      const response = await fetch(`/api/restaurants?menu=${encodeURIComponent(menu.name)}${params}`);
      if (!response.ok) throw new Error("Restaurant lookup failed");
      const data = await response.json() as RestaurantResponse;
      return { menuName: menu.name, ...data };
    })).then((settled) => {
      const successful = settled.filter((item): item is PromiseFulfilledResult<{ menuName: string } & RestaurantResponse> => item.status === "fulfilled").map((item) => item.value);
      if (sessionId !== searchSessionRef.current) return;
      if (!successful.length) { setSearchFailed(true); return; }
      const results = Object.fromEntries(successful.map(({ menuName, restaurants }) => [menuName, restaurants]));
      setRestaurantResults(results);
      if (!successful.some(({ restaurants }) => restaurants.length > 0)) setNoRestaurantResults(true);
    }).catch(() => { if (sessionId === searchSessionRef.current) setSearchFailed(true); }).finally(() => { if (sessionId === searchSessionRef.current) setIsSearching(false); });
    searchPromiseRef.current = work;
    return work;
  };

  const chooseTypedLocation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = locationInput.trim();
    if (!query) { setLocationError("동네나 역 이름을 적어 달라냥!"); return; }
    const locationSession = ++locationSessionRef.current;
    setLocationError("");
    setLocationLabel("동네를 찾는 중이냥...");
    try {
      const response = await fetch(`/api/location?query=${encodeURIComponent(query)}`);
      if (!response.ok) throw new Error("Location lookup failed");
      const location = await response.json() as LocationResponse;
      if (locationSession !== locationSessionRef.current) return;
      const origin = { latitude: location.latitude, longitude: location.longitude };
      setCoordinates(origin);
      setLocationLabel(location.label);
      setIsLocationInputOpen(false);
      setStep("weather");
      void searchRestaurants(origin);
    } catch {
      if (locationSession !== locationSessionRef.current) return;
      setLocationError("그 동네를 못 찾았어냥. ‘강남역’처럼 다시 적어 볼래냥?");
      setLocationLabel("");
    }
  };

  const useCurrentLocation = () => {
    const locationSession = ++locationSessionRef.current;
    setLocationError("");
    setIsLocating(true);
    setLocationLabel("현재 위치 확인 중...");
    if (!navigator.geolocation) { setIsLocating(false); setLocationLabel(""); setLocationError("이 기기에서는 현재 위치를 못 읽어와냥. 동네를 직접 입력해 줘!"); return; }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (locationSession !== locationSessionRef.current) return;
        const origin = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        setCoordinates(origin);
        setLocationLabel("현재 위치 주변");
        setIsLocating(false);
        setStep("weather");
        void searchRestaurants(origin);
      },
      () => { if (locationSession === locationSessionRef.current) { setIsLocating(false); setLocationLabel(""); setLocationError("위치를 못 받아왔어냥. 동네를 직접 입력해 줘!"); } },
      { enableHighAccuracy: false, timeout: 7000 },
    );
  };

  const chooseStyle = async (choice: Choice) => {
    setStyle(choice);
    setStep("thinking");
    const lookup = searchPromiseRef.current ?? (coordinates ? searchRestaurants(coordinates) : Promise.resolve());
    const recommendationSession = searchSessionRef.current;
    await Promise.all([lookup, new Promise((resolve) => window.setTimeout(resolve, 900))]);
    if (recommendationSession === searchSessionRef.current) setStep("recommendations");
  };

  const restart = () => {
    setStep("location"); setWeather(null); setMood(null); setStyle(null); setSelectedMenu(null);
    searchSessionRef.current += 1;
    locationSessionRef.current += 1;
    setCoordinates(null); setLocationLabel(""); setLocationInput(""); setLocationError(""); setIsLocationInputOpen(false); setIsLocating(false); setRestaurantResults({}); setSearchFailed(false); setNoRestaurantResults(false); setIsPickCardOpen(false); searchPromiseRef.current = null;
  };

  return <main className="app-shell"><section className="phone-frame" aria-label="뭐먹징 메뉴 추천 대화">
    <header className="app-header"><div className="brand"><CatAvatar small /><div><p className="brand-name">뭐먹징<span>?!</span></p><p className="brand-subtitle">밥냥이랑 같이 고르는 한 끼</p></div></div><button className="restart-button" onClick={restart} aria-label="처음부터 다시 시작">↻</button></header>
    <div className="chat-scroll"><div className="date-label">오늘의 한 끼 고민</div>
      <ChatBubble><p className="greeting">{greeting}</p><p className="soft-copy">밥냥이랑 같이 고민해 보자냥 🍚</p></ChatBubble>
      {step !== "location" && <><UserBubble>가까운 곳 기준으로 찾아줘!</UserBubble><ChatBubble><p>좋다냥! 너무 멀면 곤란하니까, 갈 만한 곳 먼저 찾아볼까냥!?</p><p className="location-chip">📍 {locationLabel}</p></ChatBubble><ChatBubble><p>지금 날씨는 어떠냥?</p></ChatBubble></>}
      {step === "location" && <div className="choice-block location-actions"><button className="primary-choice" onClick={useCurrentLocation} disabled={isLocating}>{isLocating ? "위치 확인 중이냥..." : "📍 내 위치 사용하기"}</button><button className="secondary-choice" onClick={() => setIsLocationInputOpen((isOpen) => !isOpen)} disabled={isLocating}>✏️ 동네 직접 입력하기</button>{locationError && !isLocationInputOpen && <p className="location-error">{locationError}</p>}{isLocationInputOpen && <form className="location-form" onSubmit={chooseTypedLocation}><label htmlFor="location-input">어디 근처에서 찾을까냥?</label><div><input id="location-input" autoFocus value={locationInput} onChange={(event) => setLocationInput(event.target.value)} placeholder="예: 강남역, 성수역, 서울 마포구" /><button type="submit">찾기</button></div>{locationError && <p className="location-error">{locationError}</p>}</form>}</div>}
      {step === "weather" && <ChoiceGrid choices={weatherChoices} onChoose={(choice) => { setWeather(choice); setStep("mood"); }} />}
      {weather && <><UserBubble>{weather.emoji} {weather.label}</UserBubble><ChatBubble><p>{weather.label === "비" ? "비 오는 날이냥! 멀리 가면 피곤하니까 가까운 곳으로 찾아볼게냥." : "좋다냥, 오늘 날씨도 참고할게냥!"}</p><p>지금 기분이나 컨디션은 어떠냥?!</p></ChatBubble></>}
      {step === "mood" && <ChoiceGrid choices={moodChoices} onChoose={(choice) => { setMood(choice); setStep("style"); }} />}
      {mood && <><UserBubble>{mood.emoji} {mood.label}</UserBubble><ChatBubble><p>알겠다냥! 마지막으로 뭐가 당기냥?!</p></ChatBubble></>}
      {step === "style" && <ChoiceGrid choices={styleChoices} onChoose={chooseStyle} />}
      {style && <UserBubble>{style.emoji} {style.label}</UserBubble>}
      {step === "thinking" && <ChatBubble><div className="thinking"><span className="thinking-dots"><i /><i /><i /></span><p>{isSearching ? "근처 식당도 같이 찾아보는 중이냥..." : "오늘 상황을 열심히 생각하는 중이냥..."}</p></div></ChatBubble>}
      {step === "recommendations" && <>{rankedRecommendations.length ? <><ChatBubble><p>{weather?.label === "비" ? "비 오는 날" : "오늘 같은 날"} {mood?.label === "피곤해요" ? "기운도 채우고" : "기분 좋게 먹을 수 있는"} 메뉴를 골라봤냥!</p><p className="emphasis">가까운 식당이 있는 메뉴들이냥!</p></ChatBubble><div className="recommendation-stack">{rankedRecommendations.map(({ menu, closest, placeCount }, index) => <button className={`menu-card ${index === 0 ? "menu-card--top" : ""}`} key={menu.name} onClick={() => { setSelectedMenu(menu); setStep("restaurants"); }}><span className="menu-rank">{index === 0 ? "밥냥이의 픽" : `${index + 1}순위`}</span><span className="menu-emoji">{menu.emoji}</span><span className="menu-content"><strong>{menu.name}</strong><small>{menu.note}</small></span><span className="menu-distance">{closest.distanceM}m · {placeCount}곳<b>›</b></span></button>)}</div></> : <ChatBubble><p>{searchFailed ? "식당을 찾지 못했냥. 처음부터 다시 해 볼까냥?" : noRestaurantResults ? "앗, 이 근처에서는 딱 맞는 식당을 못 찾았냥. 동네를 바꿔서 다시 볼까냥?" : "가까운 메뉴를 더 찾아보고 있냥..."}</p>{(searchFailed || noRestaurantResults) && <button className="retry-button" onClick={restart}>동네 다시 고르기</button>}</ChatBubble>}</>}
      {step === "restaurants" && selectedMenu && <><UserBubble>{selectedMenu.emoji} {selectedMenu.name} 먹을래!</UserBubble><ChatBubble><p><strong>{selectedMenu.name}</strong>, 좋은 선택이냥! 가까운 곳으로 안내해 줄게냥 🐾</p></ChatBubble>{selectedRestaurants.length ? <><div className="restaurant-list">{selectedRestaurants.map((restaurant, index) => <article className="restaurant-card" key={restaurant.id}><span className="restaurant-number">0{index + 1}</span><div><h2>{restaurant.name}</h2><p>{restaurant.address}</p><small>📍 {restaurant.distanceM}m · 도보 약 {walkingTime(restaurant.distanceM)}분</small></div><a href={directionsUrl(restaurant, coordinates)} target="_blank" rel="noreferrer">길찾기</a></article>)}</div><button className="pick-card-button" onClick={() => setIsPickCardOpen(true)}>🐾 밥냥이의 오늘 픽 보기</button></> : <p className="demo-note">가까운 식당을 못 찾았냥. 처음부터 다시 해 볼까냥?</p>}</>}
    </div>
  </section>{isPickCardOpen && selectedMenu && <div className="pick-card-overlay" role="presentation" onClick={() => setIsPickCardOpen(false)}><section className="pick-card" role="dialog" aria-modal="true" aria-label="밥냥이의 오늘 픽" onClick={(event) => event.stopPropagation()}><button className="pick-card-close" onClick={() => setIsPickCardOpen(false)} aria-label="카드 닫기">×</button><div className="tarot-sparkles" aria-hidden="true">✦ · ✧ · ✦</div><p className="tarot-title">THE DAILY BAP</p><div className="tarot-portrait" aria-hidden="true"><span className="tarot-moon">☾</span><span className="tarot-star tarot-star--one">✦</span><span className="tarot-star tarot-star--two">✧</span><CatAvatar /></div><p className="pick-card-kicker">밥냥이의 오늘 픽 🐾</p><h2>오늘은 {selectedMenu.name}<br />먹는 날!</h2><div className="pick-card-menu"><span>{selectedMenu.emoji}</span><strong>{selectedMenu.name}</strong></div><p className="pick-card-context">{weather?.emoji} {weather?.label} · {mood?.emoji} {mood?.label}</p>{pickRestaurant && <p className="pick-card-place">📍 {pickRestaurant.name}<br /><small>{pickRestaurant.distanceM}m · 도보 약 {walkingTime(pickRestaurant.distanceM)}분</small></p>}<p className="pick-card-message">맛있게 먹고 와라냥! 🍚</p><p className="tarot-footer">✧ GOOD LUNCH ✧</p></section></div>}</main>;
}
