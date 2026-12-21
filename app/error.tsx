"use client";

import { ServiceErrorNotice } from "./service-error-notice";

// 페이지를 그리다 난 오류를 받아 기본 오류 화면 대신 서비스 안내 화면을 보여 준다.
export default function RouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ServiceErrorNotice onRetry={reset} />;
}
