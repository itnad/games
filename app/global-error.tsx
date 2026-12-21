"use client";

import { ServiceErrorNotice } from "./service-error-notice";

// 최상위 레이아웃에서 난 오류는 레이아웃 없이 그려지므로 html/body를 직접 둔다.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ko">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>paperoid</title>
      </head>
      <body style={{ margin: 0 }}>
        <ServiceErrorNotice onRetry={reset} />
      </body>
    </html>
  );
}
