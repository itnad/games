import { sql } from "drizzle-orm";
import { getDb } from "../../../db";

// 상태 확인 주소. DB를 한 번 조회해 사이트와 DB가 모두 살아 있는지 알려 준다.
// 응답에는 성공 여부만 담는다. 접속 주소·오류 내용·DB 종류는 밖으로 내보내지 않는다(원인은 서버 로그에서 확인).
const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
};

export async function GET() {
  try {
    await getDb().run(sql`select 1`);
    return Response.json({ ok: true }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error("[health] database check failed", error);
    return Response.json({ ok: false, db: false }, { status: 503, headers: NO_STORE_HEADERS });
  }
}
