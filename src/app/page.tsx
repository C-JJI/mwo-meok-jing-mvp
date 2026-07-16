"use client";

import { useMemo, useState } from "react";

type Step = "location" | "weather" | "mood" | "style" | "thinking" | "recommendations" | "restaurants";
type Choice = { label: string; value: string; emoji: string };
type Menu = { name: string; emoji: string; note: string; distance: string };
type Coordinates = { latitude: number; longitude: number };
type Restaurant = { id: string; name: string; address: string; phone: string; distanceM: number; latitude: number; longitude: number; placeUrl: string };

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
  soup: [{ name: "순댓국", emoji: "🍲", note: "따뜻하고 든든하게", distance: "도보 4분" }, { name: "칼국수", emoji: "🍜", note: "부담 없이 따끈하게", distance: "도보 6분" }, { name: "쌀국수", emoji: "🍜", note: "깔끔한 국물이 필요할 때", distance: "도보 8분" }],
  rice: [{ name: "돈까스", emoji: "🍛", note: "바삭하고 든든하게", distance: "도보 3분" }, { name: "제육볶음", emoji: "🥘", note: "오늘의 스트레스를 매콤하게", distance: "도보 5분" }, { name: "비빔밥", emoji: "🍚", note: "골고루 먹고 싶을 때", distance: "도보 7분" }],
  noodle: [{ name: "라멘", emoji: "🍜", note: "진한 한 그릇", distance: "도보 5분" }, { name: "마라탕", emoji: "🌶️", note: "기분 전환이 필요할 때", distance: "도보 7분" }, { name: "파스타", emoji: "🍝", note: "조금 여유 있는 점심", distance: "도보 9분" }],
  light: [{ name: "샐러드", emoji: "🥗", note: "가볍지만 산뜻하게", distance: "도보 4분" }, { name: "샌드위치", emoji: "🥪", note: "빠르게 먹기 좋아요", distance: "도보 5분" }, { name: "포케", emoji: "🍱", note: "든든하게 가볍게", distance: "도보 8분" }],
};
function greetingForHour(hour: number) { if (hour < 11) return "오늘 점심, 밥냥이랑 같이 골라볼까냥?"; if (hour < 14) return "오늘 점심, 같이 골라보자냥!"; if (hour < 17) return "늦은 점심, 아직 고민 중이냥?"; if (hour < 21) return "오늘 저녁도 밥냥이랑 골라보자냥!"; return "야식, 가볍게 골라볼까냥?"; }
function walkingTime(distanceM: number) { return Math.max(1, Math.ceil(distanceM / 80)); }
function directionsUrl(restaurant: Restaurant, origin: Coordinates | null) {
  if (!origin) return `https://map.kakao.com/link/to/${restaurant.id}`;
  return `https://map.kakao.com/link/from/${encodeURIComponent("내 위치")},${origin.latitude},${origin.longitude}/to/${encodeURIComponent(restaurant.name)},${restaurant.latitude},${restaurant.longitude}`;
}

function CatAvatar({ small = false }: { small?: boolean }) { return <span className={`cat-avatar ${small ? "cat-avatar--small" : ""}`} aria-hidden="true"><span className="cat-ear cat-ear--left" /><span className="cat-ear cat-ear--right" /><span className="cat-eye cat-eye--left" /><span className="cat-eye cat-eye--right" /><span className="cat-mouth">ᴗ</span></span>; }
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
  const [restaurantResults, setRestaurantResults] = useState<Record<string, Restaurant[]>>({});
  const [searchFailed, setSearchFailed] = useState(false);
  const [locationLabel, setLocationLabel] = useState("서울 강남구 역삼로 160");
  const greeting = useMemo(() => greetingForHour(new Date().getHours()), []);
  const recommendations = style ? menuSets[style.value] : [];
  const recommendedRestaurants = selectedMenu ? restaurantResults[selectedMenu.name] ?? [] : [];
  const handleLocation = () => { if (navigator.geolocation) navigator.geolocation.getCurrentPosition((position) => { setCoordinates({ latitude: position.coords.latitude, longitude: position.coords.longitude }); setLocationLabel("현재 위치 주변"); }, () => setLocationLabel("서울 강남구 역삼로 160"), { enableHighAccuracy: false, timeout: 5000 }); setStep("weather"); };
  const loadRestaurants = async (menus: Menu[]) => {
    setSearchFailed(false);
    const params = coordinates ? `&latitude=${coordinates.latitude}&longitude=${coordinates.longitude}` : "";
    const responses = await Promise.all(menus.map(async (menu) => {
      const response = await fetch(`/api/restaurants?menu=${encodeURIComponent(menu.name)}${params}`);
      if (!response.ok) throw new Error("Restaurant lookup failed");
      const data = await response.json() as { restaurants: Restaurant[]; center: { latitude: string; longitude: string } };
      setCoordinates({ latitude: Number(data.center.latitude), longitude: Number(data.center.longitude) });
      return [menu.name, data.restaurants] as const;
    }));
    setRestaurantResults(Object.fromEntries(responses));
  };
  const chooseStyle = (choice: Choice) => { setStyle(choice); setStep("thinking"); const menus = menuSets[choice.value]; Promise.all([loadRestaurants(menus), new Promise((resolve) => window.setTimeout(resolve, 1400))]).catch(() => setSearchFailed(true)).finally(() => setStep("recommendations")); };
  const restart = () => { setStep("location"); setWeather(null); setMood(null); setStyle(null); setSelectedMenu(null); setRestaurantResults({}); setSearchFailed(false); };

  return <main className="app-shell"><section className="phone-frame" aria-label="뭐먹징 메뉴 추천 대화">
    <header className="app-header"><div className="brand"><CatAvatar small /><div><p className="brand-name">뭐먹징<span>?!</span></p><p className="brand-subtitle">밥냥이랑 같이 고르는 한 끼</p></div></div><button className="restart-button" onClick={restart} aria-label="처음부터 다시 시작">↻</button></header>
    <div className="chat-scroll"><div className="date-label">오늘의 한 끼 고민</div>
      <ChatBubble><p className="greeting">{greeting}</p><p className="soft-copy">밥냥이랑 같이 고민해 보자냥 🍚</p></ChatBubble>
      {step !== "location" && <><UserBubble>가까운 곳 기준으로 찾아줘!</UserBubble><ChatBubble><p>좋다냥! 너무 멀면 곤란하니까, 갈 만한 곳 먼저 찾아볼까냥!?</p><p className="location-chip">📍 {locationLabel}</p></ChatBubble><ChatBubble><p>지금 날씨는 어떠냥?</p></ChatBubble></>}
      {step === "location" && <div className="choice-block location-actions"><button className="primary-choice" onClick={handleLocation}>📍 내 위치 사용하기</button><button className="secondary-choice" onClick={() => setStep("weather")}>역삼로 160으로 볼래요</button></div>}
      {step === "weather" && <ChoiceGrid choices={weatherChoices} onChoose={(choice) => { setWeather(choice); setStep("mood"); }} />}
      {weather && <><UserBubble>{weather.emoji} {weather.label}</UserBubble><ChatBubble><p>{weather.label === "비" ? "비 오는 날이냥! 멀리 가면 피곤하니까 가까운 곳으로 찾아볼게냥." : "좋다냥, 오늘 날씨도 참고할게냥!"}</p><p>지금 기분이나 컨디션은 어떠냥?!</p></ChatBubble></>}
      {step === "mood" && <ChoiceGrid choices={moodChoices} onChoose={(choice) => { setMood(choice); setStep("style"); }} />}
      {mood && <><UserBubble>{mood.emoji} {mood.label}</UserBubble><ChatBubble><p>알겠다냥! 마지막으로 뭐가 당기냥?!</p></ChatBubble></>}
      {step === "style" && <ChoiceGrid choices={styleChoices} onChoose={chooseStyle} />}
      {style && <UserBubble>{style.emoji} {style.label}</UserBubble>}
      {step === "thinking" && <ChatBubble><div className="thinking"><span className="thinking-dots"><i /><i /><i /></span><p>오늘 상황이랑 가까운 곳을 열심히 찾아보는 중이냥...</p></div></ChatBubble>}
      {step === "recommendations" && style && <><ChatBubble><p>{weather?.label === "비" ? "비 오는 날" : "오늘 같은 날"} {mood?.label === "피곤해요" ? "기운도 채우고" : "기분 좋게 먹을 수 있는"} 메뉴를 밥냥이가 골라봤냥!</p><p className="emphasis">가까운 곳에서 먹을 수 있는 메뉴들이냥!</p></ChatBubble><div className="recommendation-stack">{recommendations.map((menu, index) => <button className={`menu-card ${index === 0 ? "menu-card--top" : ""}`} key={menu.name} onClick={() => { setSelectedMenu(menu); setStep("restaurants"); }}><span className="menu-rank">{index === 0 ? "밥냥이의 픽" : `${index + 1}순위`}</span><span className="menu-emoji">{menu.emoji}</span><span className="menu-content"><strong>{menu.name}</strong><small>{menu.note}</small></span><span className="menu-distance">{menu.distance}<b>›</b></span></button>)}</div></>}
      {step === "restaurants" && selectedMenu && <><UserBubble>{selectedMenu.emoji} {selectedMenu.name} 먹을래!</UserBubble><ChatBubble><p><strong>{selectedMenu.name}</strong>, 좋은 선택이냥! 가까운 곳으로 안내해 줄게냥 🐾</p></ChatBubble>{recommendedRestaurants.length > 0 ? <div className="restaurant-list">{recommendedRestaurants.map((restaurant, index) => <article className="restaurant-card" key={restaurant.id}><span className="restaurant-number">0{index + 1}</span><div><h2>{restaurant.name}</h2><p>{restaurant.address}</p><small>📍 {restaurant.distanceM}m · 도보 약 {walkingTime(restaurant.distanceM)}분</small></div><a href={directionsUrl(restaurant, coordinates)} target="_blank" rel="noreferrer">길찾기</a></article>)}</div> : <p className="demo-note">{searchFailed ? "식당을 불러오지 못했냥. 잠깐 뒤에 다시 해 볼까냥?" : "가까운 식당을 찾고 있냥..."}</p>}</>}
    </div>
  </section></main>;
}
