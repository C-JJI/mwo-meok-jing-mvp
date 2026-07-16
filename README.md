# 뭐먹징?!

오늘의 기분과 가까운 곳을 함께 고려해, 밥냥이가 메뉴를 추천해 주는 대화형 식사 추천 서비스입니다.

## 현재 MVP 기능

- 시간대별 첫 인사
- 위치 사용 또는 발표용 기본 위치(서울 강남구 역삼로 160) 선택
- 날씨, 기분, 음식 스타일을 묻는 대화형 흐름
- 메뉴 3개 추천과 메뉴 선택 뒤 식당 카드 노출
- 카카오맵 길찾기 링크

## 실행

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`을 엽니다.

## 환경 변수

실제 주변 식당 검색을 연결할 때 `.env.example`을 복사해 `.env.local`을 만들고 Kakao REST API 키를 설정합니다. `.env.local`은 GitHub에 올리지 않습니다.

## 문서

상세 기획은 [docs/planning.md](docs/planning.md)에서 확인할 수 있습니다.
