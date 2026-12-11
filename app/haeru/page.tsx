import type { Metadata } from "next";
import { metadata as rootMetadata } from "../layout";
import Home from "../page";
import { HaeruTitleSync } from "./haeru-title-sync";

// 해루질럿 공식 링크(/haeru) 전용 공유 썸네일. 이 경로에서만 메타데이터를 바꾸고, 다른 게임(/[gameId])과
// paperoid 메인(/)은 app/layout.tsx의 기본값을 그대로 쓴다. 크롤러는 JavaScript를 실행하지 않으므로
// 서버가 보내는 HTML의 <head>에 바로 들어가도록 정적 metadata로 둔다. 이미지·주소는 공식 주소의 절대 URL로
// 적어 둔다(layout의 metadataBase와 같은 호스트. 운영 주소가 바뀌면 두 곳을 함께 고친다).
const HAERU_SHARE_URL = "https://games.paperoid.workers.dev/haeru";
const HAERU_SHARE_IMAGE = "https://games.paperoid.workers.dev/og-haeru.png";
const HAERU_SHARE_TITLE = "해루질럿 – 갯벌에서 펼쳐지는 유쾌한 모험!";
const HAERU_SHARE_DESCRIPTION = "귀여운 해산물 채집 모험을 즐기며 갯벌의 생태와 바다의 위험성을 알아가는 AI 개발 게임.";
const HAERU_SHARE_IMAGE_ALT = "해루질럿 – 갯벌에서 펼쳐지는 유쾌한 모험! AI 생태 어드벤처";

export const metadata: Metadata = {
  title: HAERU_SHARE_TITLE,
  description: HAERU_SHARE_DESCRIPTION,
  alternates: { canonical: HAERU_SHARE_URL },
  openGraph: {
    type: "website",
    url: HAERU_SHARE_URL,
    siteName: "paperoid",
    locale: "ko_KR",
    title: HAERU_SHARE_TITLE,
    description: HAERU_SHARE_DESCRIPTION,
    images: [{ url: HAERU_SHARE_IMAGE, secureUrl: HAERU_SHARE_IMAGE, type: "image/png", width: 1200, height: 630, alt: HAERU_SHARE_IMAGE_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: HAERU_SHARE_TITLE,
    description: HAERU_SHARE_DESCRIPTION,
    images: [{ url: HAERU_SHARE_IMAGE, alt: HAERU_SHARE_IMAGE_ALT }],
  },
};

const DEFAULT_TITLE = typeof rootMetadata.title === "string" ? rootMetadata.title : "";

export default function HaeruPage() {
  // 화면은 /[gameId]와 같은 Home이다. 열 게임을 넘겨 서버가 보내는 첫 화면부터 해루질럿이 되게 한다
  // (넘기지 않으면 스크립트를 다 받을 때까지 paperoid 메인 목록이 먼저 보인다).
  return <>
    <HaeruTitleSync haeruTitle={HAERU_SHARE_TITLE} defaultTitle={DEFAULT_TITLE} />
    <Home requestedGameId="haeru" />
  </>;
}
