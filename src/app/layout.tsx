import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "뭐먹징?! | 밥냥이랑 같이 고르는 한 끼",
  description: "오늘의 기분과 가까운 곳을 함께 고려하는 대화형 메뉴 추천 서비스",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}
