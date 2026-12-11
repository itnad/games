"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * /haeru로 바로 들어오면 탭 제목이 해루질럿 제목이다. 앱 안에서 메인이나 다른 게임으로 옮기면(주소만 바뀌고
 * 새로 불러오지 않음) 제목이 남으므로, 경로가 /haeru가 아닐 때는 paperoid 기본 제목으로 되돌린다.
 */
export function HaeruTitleSync({ haeruTitle, defaultTitle }: { haeruTitle: string; defaultTitle: string }) {
  const pathname = usePathname();
  useEffect(() => {
    const onHaeru = pathname === "/haeru" || pathname === "/haeru/";
    const title = onHaeru ? haeruTitle : defaultTitle;
    if (title && document.title !== title) document.title = title;
  }, [pathname, haeruTitle, defaultTitle]);
  return null;
}
