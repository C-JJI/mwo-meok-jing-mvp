import { type NextRequest, NextResponse } from "next/server";

const KAKAO_LOCAL_URL = "https://dapi.kakao.com/v2/local";

type AddressResult = {
  documents: Array<{ x: string; y: string; address_name: string }>;
};

type KeywordResult = {
  documents: Array<{ x: string; y: string; place_name: string; road_address_name: string; address_name: string }>;
};

async function kakaoFetch<T>(path: string, params: URLSearchParams, key: string) {
  const response = await fetch(`${KAKAO_LOCAL_URL}${path}?${params}`, {
    headers: { Authorization: `KakaoAK ${key}` },
    cache: "no-store",
  });

  if (!response.ok) throw new Error(`Kakao Local API request failed (${response.status})`);
  return response.json() as Promise<T>;
}

export async function GET(request: NextRequest) {
  const key = process.env.KAKAO_REST_API_KEY;
  const query = request.nextUrl.searchParams.get("query")?.trim();

  if (!key) return NextResponse.json({ error: "Kakao REST API key is not configured." }, { status: 500 });
  if (!query || query.length > 100) return NextResponse.json({ error: "A valid location query is required." }, { status: 400 });

  try {
    const addressResult = await kakaoFetch<AddressResult>("/search/address.json", new URLSearchParams({ query }), key);
    const address = addressResult.documents[0];
    if (address) {
      return NextResponse.json({ latitude: Number(address.y), longitude: Number(address.x), label: address.address_name });
    }

    const keywordResult = await kakaoFetch<KeywordResult>("/search/keyword.json", new URLSearchParams({ query, size: "1" }), key);
    const place = keywordResult.documents[0];
    if (!place) return NextResponse.json({ error: "Location not found." }, { status: 404 });

    return NextResponse.json({
      latitude: Number(place.y),
      longitude: Number(place.x),
      label: place.place_name || place.road_address_name || place.address_name,
    });
  } catch (error) {
    console.error("Location search failed", error);
    return NextResponse.json({ error: "Location search failed." }, { status: 502 });
  }
}
