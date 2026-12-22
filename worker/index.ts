/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import { setD1Binding } from "../db";
import { normalizeMudflatCoopRoomCode } from "../app/mudflat-coop.js";

// Durable Object 클래스는 Worker 진입 파일에서 내보내야 Cloudflare가 찾는다.
export { MudflatCoopRoom } from "./mudflat-coop-room";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  // 해루질럿 같이 하기(시험판)의 방 중계. 방 코드 하나가 방 하나다.
  MUDFLAT_COOP?: {
    idFromName(name: string): unknown;
    get(id: unknown): { fetch(request: Request): Promise<Response> };
  };
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (env.DB) setD1Binding(env.DB);

    // 해루질럿 같이 하기: 방 코드로 방 중계에 웹소켓을 넘긴다. 다른 사이트에서 이 중계를 빌려 쓰지 못하게 출처를 확인한다.
    if (url.pathname === "/api/haeru-coop/ws") {
      const room = normalizeMudflatCoopRoomCode(url.searchParams.get("room"));
      if (!room || !env.MUDFLAT_COOP) return new Response("not found", { status: 404 });
      if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") return new Response("expected websocket", { status: 426 });
      const origin = request.headers.get("origin");
      if (origin && URL.parse(origin)?.host !== url.host) return new Response("forbidden", { status: 403 });
      return env.MUDFLAT_COOP.get(env.MUDFLAT_COOP.idFromName(room)).fetch(request);
    }

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    }

    return handler.fetch(request, env, ctx);
  },
};

export default worker;
