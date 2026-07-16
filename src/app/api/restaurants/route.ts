import { type NextRequest, NextResponse } from "next/server";

const DEFAULT_ADDRESS = "서울 강남구 역삼로 160";
const KAKAO_LOCAL_URL = "https://dapi.kakao.com/v2/local";
const MENU_ALIASES: Record<string, string[]> = {
  "순댓국": ["순대", "국밥"],
  "칼국수": ["칼국수"],
  "쌀국수": ["쌀국수"],
  "돈까스": ["돈까스", "카츠"],
  "제육볶음": ["제육"],
  "비빔밥": ["비빔밥"],
  "라멘": ["라멘", "멘야"],
  "마라탕": ["마라"],
  "파스타": ["파스타", "스파게티"],
  "샐러드": ["샐러드", "포케"],
  "샌드위치": ["샌드"],
  "포케": ["포케"],
};

type KakaoAddressResult = {
  documents: Array<{ x: string; y: string }>;
};

type KakaoPlace = {
  id: string;
  place_name: string;
  category_name: string;
  address_name: string;
  road_address_name: string;
  phone: string;
  x: string;
  y: string;
  distance: string;
  place_url: string;
};

type KakaoKeywordResult = {
  documents: KakaoPlace[];
};

async function kakaoFetch<T>(path: string, params: URLSearchParams, key: string) {
  const response = await fetch(`${KAKAO_LOCAL_URL}${path}?${params}`, {
    headers: { Authorization: `KakaoAK ${key}` },
    cache: "no-store",
  });

  if (!response.ok) throw new Error(`Kakao Local API request failed (${response.status})`);
  return response.json() as Promise<T>;
}

async function defaultCoordinates(key: string) {
  const result = await kakaoFetch<KakaoAddressResult>(
    "/search/address.json",
    new URLSearchParams({ query: DEFAULT_ADDRESS }),
    key,
  );
  const address = result.documents[0];
  if (!address) throw new Error("The default address could not be resolved.");
  return { longitude: address.x, latitude: address.y };
}

export async function GET(request: NextRequest) {
  const key = process.env.KAKAO_REST_API_KEY;
  const menu = request.nextUrl.searchParams.get("menu")?.trim();
  const requestedLongitude = request.nextUrl.searchParams.get("longitude");
  const requestedLatitude = request.nextUrl.searchParams.get("latitude");

  if (!key) {
    return NextResponse.json({ error: "Kakao REST API key is not configured." }, { status: 500 });
  }
  if (!menu) {
    return NextResponse.json({ error: "A menu is required." }, { status: 400 });
  }

  try {
    const center = requestedLongitude && requestedLatitude
      ? { longitude: requestedLongitude, latitude: requestedLatitude }
      : await defaultCoordinates(key);

    const result = await kakaoFetch<KakaoKeywordResult>(
      "/search/keyword.json",
      new URLSearchParams({
        query: menu,
        x: center.longitude,
        y: center.latitude,
        radius: "1500",
        sort: "distance",
        category_group_code: "FD6",
        size: "15",
      }),
      key,
    );
    const aliases = MENU_ALIASES[menu] ?? [menu];
    const matchingPlaces = result.documents.filter((place) => aliases.some((alias) => place.place_name.includes(alias))).slice(0, 3);

    return NextResponse.json({
      center,
      restaurants: matchingPlaces.map((place) => ({
        id: place.id,
        name: place.place_name,
        address: place.road_address_name || place.address_name,
        phone: place.phone,
        distanceM: Number(place.distance),
        latitude: Number(place.y),
        longitude: Number(place.x),
        placeUrl: place.place_url,
      })),
    });
  } catch (error) {
    console.error("Restaurant search failed", error);
    return NextResponse.json({ error: "Nearby restaurant search failed." }, { status: 502 });
  }
}
