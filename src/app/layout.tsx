import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// airy rounded body
const air = localFont({
  src: "../../public/fonts/cafe24-ssurround-air.woff2",
  variable: "--font-air",
  display: "swap",
});

// strong rounded UI
const ss = localFont({
  src: "../../public/fonts/cafe24-ssurround.woff2",
  variable: "--font-ss",
  display: "swap",
});

// display headline
const display = localFont({
  src: "../../public/fonts/cafe24-one-pretty-night.woff2",
  variable: "--font-onenight",
  display: "swap",
});

// brand wordmark
const script = localFont({
  src: "../../public/fonts/cafe24-shining-star.woff2",
  variable: "--font-shining",
  display: "swap",
});

export const metadata: Metadata = {
  title: "몽골 여행 준비물 · 공동 체크리스트",
  description:
    "몽골 여행 준비물을 함께 챙기는 공동 체크리스트. 개인 준비물과 공유 준비물, 사람별 담당까지 한 곳에서.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      className={`${air.variable} ${ss.variable} ${display.variable} ${script.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
