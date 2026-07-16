# 뭐먹징?! MVP 기획

## 서비스 한 줄 소개

사용자의 시간대, 날씨, 기분을 대화로 듣고 주변 식당 가능 여부를 고려해 메뉴와 식당을 추천하는 대화형 식사 추천 서비스입니다.

## MVP 흐름

1. 위치 사용 또는 기본 위치(서울 강남구 역삼로 160) 선택
2. 날씨, 기분, 음식 스타일 선택
3. 사용자가 답하는 동안 주변 메뉴 후보를 조용히 조회
4. 상황과 거리를 고려한 메뉴 3개 추천
5. 메뉴 선택 뒤 가까운 식당과 길찾기 제공

## MVP 추천 점수

`상황 적합도 + 거리 점수 + 주변 식당 수 점수`

## 데이터 구조 (초기)

```text
Menu(id, name, category)
Restaurant(placeId, name, address, latitude, longitude)
RestaurantMenu(restaurantId, menuId, distanceM)
```

로그인과 추천 이력 저장은 MVP 범위에서 제외합니다.
