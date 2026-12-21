"use client";

import { useEffect, useState } from "react";

type HealthState = "checking" | "database" | "other";

// 화면을 그리다 오류가 났을 때 기본 오류 화면 대신 보여 주는 안내 화면.
// 전역 스타일을 불러오지 못한 상황에서도 읽히도록 인라인 스타일만 쓴다.
// 어떤 DB를 쓰는지, 어떻게 처리하는지는 화면에 적지 않는다(운영 문서에만 둔다).
async function checkHealth(): Promise<HealthState> {
  try {
    const response = await fetch("/api/health", { cache: "no-store" });
    const body = (await response.json().catch(() => null)) as { ok?: unknown; db?: unknown } | null;
    return body?.ok !== true && body?.db === false ? "database" : "other";
  } catch {
    return "other";
  }
}

export function ServiceErrorNotice({ onRetry }: { onRetry: () => void }) {
  const [health, setHealth] = useState<HealthState>("checking");

  useEffect(() => {
    let active = true;
    void checkHealth().then((state) => { if (active) setHealth(state); });
    return () => { active = false; };
  }, []);

  const title = health === "database" ? "DB 연결을 확인해 주세요" : health === "checking" ? "상태를 확인하고 있습니다" : "화면을 불러오지 못했습니다";
  const message = health === "database"
    ? "잠시 뒤 다시 시도해 주시고, 계속되면 관리자에게 알려 주세요"
    : health === "checking" ? "잠시만 기다려 주세요" : "잠시 뒤 다시 시도해 주세요";

  return (
    <main
      data-service-error={health}
      style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: "24px", background: "#f4f1e8", color: "#2b2a26", fontFamily: "system-ui, -apple-system, 'Segoe UI', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif" }}
    >
      <section
        role="alert"
        aria-live="polite"
        style={{ width: "100%", maxWidth: "420px", padding: "28px 24px", borderRadius: "16px", background: "#fffdf7", border: "1px solid #d9d2c0", textAlign: "center", wordBreak: "keep-all", boxShadow: "0 8px 24px rgba(43, 42, 38, 0.08)" }}
      >
        <p style={{ margin: 0, fontSize: "14px", fontWeight: 700, letterSpacing: "0.04em", color: "#7a6f57" }}>paperoid</p>
        <h1 style={{ margin: "12px 0 8px", fontSize: "22px", lineHeight: 1.35 }}>{title}</h1>
        <p style={{ margin: 0, fontSize: "16px", lineHeight: 1.6, color: "#5a564c" }}>{message}</p>
        <button
          type="button"
          onClick={onRetry}
          style={{ marginTop: "20px", minHeight: "48px", padding: "0 24px", borderRadius: "12px", border: "none", background: "#2b2a26", color: "#fffdf7", fontSize: "16px", fontWeight: 700, cursor: "pointer" }}
        >
          다시 시도
        </button>
      </section>
    </main>
  );
}
