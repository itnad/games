import vinext from "vinext";
import { defineConfig, type Plugin } from "vite";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import hostingConfig from "./.openai/hosting.json";
import { sites } from "./build/sites-vite-plugin";

const SITE_CREATOR_PLACEHOLDER_DATABASE_ID =
  "00000000-0000-4000-8000-000000000000";
const LOCAL_GIT_SHA = (() => {
  try { return execFileSync("git", ["rev-parse", "--short=12", "HEAD"], { encoding: "utf8" }).trim(); }
  catch { return "development"; }
})();
const LOCAL_GIT_DIRTY_HASH = (() => {
  try {
    const status = execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" });
    if (!status.trim()) return "";
    const diff = execFileSync("git", ["diff", "--binary", "HEAD"], {
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    });
    return createHash("sha256").update(status).update(diff).digest("hex").slice(0, 8);
  } catch {
    return "dirty";
  }
})();
// 빌드한 커밋(리포트의 재현용). 작업 트리가 커밋과 다르면 "+수정"을 붙인다.
const PAPEROID_GIT_SHA = (() => {
  try {
    const dirty = execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim() ? "+수정" : "";
    return `${process.env.GITHUB_SHA?.slice(0, 12) ?? LOCAL_GIT_SHA}${dirty}`;
  } catch {
    return process.env.GITHUB_SHA?.slice(0, 12) ?? LOCAL_GIT_SHA;
  }
})();
const PAPEROID_BUILD_ID =
  process.env.OAI_SITE_VERSION ??
  process.env.CF_PAGES_COMMIT_SHA ??
  process.env.GITHUB_SHA ??
  `${LOCAL_GIT_SHA}${LOCAL_GIT_DIRTY_HASH ? `-${LOCAL_GIT_DIRTY_HASH}` : ""}`;

const { d1, r2 } = hostingConfig;

// macOS Seatbelt blocks FSEvents, so Codex previews need polling for HMR.
const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === "seatbelt";

const localBindingConfig = {
  main: "./worker/index.ts",
  compatibility_flags: ["nodejs_compat"],
  // 해루질럿 같이 하기(시험판)의 방 중계. 배포 설정(wrangler.direct.jsonc)과 같은 이름을 쓴다.
  durable_objects: { bindings: [{ name: "MUDFLAT_COOP", class_name: "MudflatCoopRoom" }] },
  migrations: [{ tag: "v1", new_sqlite_classes: ["MudflatCoopRoom"] }],
  d1_databases: d1
    ? [
        {
          binding: d1,
          database_name: "site-creator-d1",
          database_id: SITE_CREATOR_PLACEHOLDER_DATABASE_ID,
        },
      ]
    : [],
  r2_buckets: r2
    ? [
        {
          binding: r2,
          bucket_name: "site-creator-r2",
        },
      ]
    : [],
};

// 스타드래프트는 PixiJS를 브라우저에서만 동적으로 불러온다. 서버(rsc·ssr) 번들에서는 스타드래프트가 부르는 pixi.js만 빈 모듈로 바꿔 Worker 크기를 지킨다.
// (다른 게임이 pixi.js를 정적으로 가져오면 그대로 둔다. 빈 모듈에는 그 이름들이 없어 빌드가 깨진다.)
const PIXI_SERVER_STUB = "\0paperoid-pixi-server-stub";
const clientOnlyPixi: Plugin = {
  name: "paperoid-client-only-pixi",
  enforce: "pre",
  resolveId(id, importer) {
    if (this.environment?.config.consumer === "server" && /^pixi\.js(?:\/|$)/.test(id) && /[\\/]app[\\/]stardraft[\\/]/.test(importer ?? "")) return PIXI_SERVER_STUB;
    return null;
  },
  load(id) {
    return id === PIXI_SERVER_STUB ? "export {};" : null;
  },
};

export default defineConfig(async () => {
  // Keep Wrangler and Miniflare state project-local. These are non-secret tool
  // settings; application environment belongs in ignored `.env*` files.
  process.env.WRANGLER_WRITE_LOGS ??= "false";
  process.env.WRANGLER_LOG_PATH ??= ".wrangler/logs";
  process.env.MINIFLARE_REGISTRY_PATH ??= ".wrangler/registry";

  // Wrangler snapshots its log path while the Cloudflare plugin is imported.
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    define: {
      "import.meta.env.VITE_PAPEROID_BUILD_ID": JSON.stringify(PAPEROID_BUILD_ID),
      "import.meta.env.VITE_PAPEROID_GIT_SHA": JSON.stringify(PAPEROID_GIT_SHA),
    },
    server: isCodexSeatbeltSandbox
      ? { watch: { useFsEvents: false, usePolling: true } }
      : undefined,
    plugins: [
      clientOnlyPixi,
      vinext(),
      sites(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        config: localBindingConfig,
      }),
    ],
  };
});
