# paperoid 배포·D1·장애 복구 가이드

이 문서는 GitHub 소스를 인수받은 사람이나 다른 개발 에이전트가 paperoid를 검증하고 배포할 때 사용하는 운영 절차입니다.

## 1. 배포 방식 선택

| 방식 | 현재 상태 | 적합한 경우 |
| --- | --- | --- |
| 자체 Cloudflare Workers 배포 | 현재 운영 방식: `https://games.paperoid.workers.dev` (2.8절의 방식. 2026-11-23에 `games.itnadcom.workers.dev`로 시작했고 지금 주소는 `paperoid` 하위주소) | Codex/Sites 없이 GitHub 중심으로 독립 운영할 때 |
| OpenAI Sites 관리형 배포 | 이전 방식. 새 변경을 게시하지 않음 | 기존 `games.itnadcom.chatgpt.site` 주소와 Sites D1을 유지할 때 |

두 방식은 서로 다른 프로젝트입니다. D1도 따로라서 순위표와 추천 게시판 내용이 사이트마다 따로 쌓입니다. 자체 Cloudflare 배포는 기존 `chatgpt.site` 주소나 Sites D1 데이터를 자동으로 이어받지 않습니다. 새 `workers.dev` 주소 또는 소유한 사용자 도메인을 사용하고, 필요한 데이터는 명시적으로 내보내고 가져옵니다.

## 2. 자체 Cloudflare Workers에 독립 배포

### 2.1 준비 사항

- Cloudflare 계정
- Workers와 D1 생성 권한
- Node.js `>=22.13.0`
- GitHub 저장소 읽기 권한
- 자동 배포를 구성한다면 GitHub 저장소 관리자 권한

처음 한 번 로그인합니다.

```bash
npx wrangler login
```

CI에서는 브라우저 로그인 대신 `CLOUDFLARE_API_TOKEN`과 `CLOUDFLARE_ACCOUNT_ID`를 비밀값으로 사용합니다.

### 2.2 소스 복제와 검증

```bash
git clone https://github.com/itnad/games.git
cd games
npm ci
npm test
```

테스트가 실패한 상태로 배포를 진행하지 않습니다.

### 2.3 D1 생성

자체 계정에 운영 DB를 생성합니다.

```bash
npx wrangler d1 create paperoid-games-db
```

출력된 `database_id`를 기록합니다. ID는 비밀번호는 아니지만 계정별 설정값이므로 다른 프로젝트의 값을 재사용하지 않습니다.

### 2.4 Wrangler 설정 준비

저장소의 `wrangler.direct.example.jsonc`를 복사합니다.

macOS/Linux:

```bash
cp wrangler.direct.example.jsonc wrangler.direct.jsonc
```

PowerShell:

```powershell
Copy-Item wrangler.direct.example.jsonc wrangler.direct.jsonc
```

`wrangler.direct.jsonc`에서 다음 값을 바꿉니다.

- `name`: 본인 Cloudflare 계정에서 사용할 Worker 이름
- `database_name`: 앞 단계에서 생성한 D1 이름
- `database_id`: D1 생성 결과의 실제 ID
- `compatibility_date`: 업데이트하려면 별도 브랜치에서 전체 테스트 후 변경

`images.binding`은 `worker/index.ts`의 이미지 최적화 경로가 사용하는 `IMAGES`를 제공합니다. Images 사용량과 요금 정책은 Cloudflare 계정에서 별도로 확인합니다.

독립 배포를 장기 운영한다면 완성한 `wrangler.direct.jsonc`를 저장소에 커밋해 배포 설정을 코드와 함께 관리할 수 있습니다. API 토큰이나 계정 비밀번호는 이 파일에 넣지 않습니다.

현재 저장소에는 운영 중인 독립 배포의 `wrangler.direct.jsonc`가 커밋되어 있습니다(Worker 이름 `games`, D1 `paperoid-games-db`). 다른 계정에 새로 배포할 때는 이 파일의 `name`과 `database_id`를 자기 값으로 바꿉니다. `database_id`는 비밀값이 아닙니다(계정 로그인이나 API 토큰 없이는 접근할 수 없습니다).

파일 이름을 `wrangler.jsonc`로 두지 않는 이유: 저장소 루트의 기본 Wrangler 설정은 Vite의 Cloudflare 플러그인과 Sites 빌드가 자동으로 읽습니다. 독립 배포 설정은 `--config`로 명시할 때만 쓰이도록 다른 이름을 씁니다.

### 2.5 최초 D1 마이그레이션

먼저 적용될 SQL을 확인합니다.

```bash
git diff -- drizzle/
```

그다음 운영 D1에 적용합니다.

```bash
npx wrangler d1 migrations apply paperoid-games-db --remote --config wrangler.direct.jsonc
```

목록을 확인하려면 다음을 사용합니다.

```bash
npx wrangler d1 migrations list paperoid-games-db --remote --config wrangler.direct.jsonc
```

### 2.6 빌드와 수동 배포

```bash
npm run build
npx wrangler deploy --config wrangler.direct.jsonc
```

빌드 후 Vinext/Cloudflare 플러그인이 `dist/server`, `dist/client`, `.wrangler/deploy/config.json`을 생성합니다. 이 폴더들은 빌드 산출물이므로 Git에 커밋하지 않습니다.

배포 후 다음을 확인합니다.

1. `/` 메인 목록
2. `/haeru` 게임 진입
3. `/haeru-dev` 내부 QA 도구
4. `/api/version`
5. 게임 추천 게시판 조회와 등록(`/api/game-suggestions`)
6. 오늘의 순위표 세 가지가 500이 아닌 빈 순위표로 응답하는지(`/api/haeru-daily`, `/api/baksal-daily`, `/api/stardraft-daily?participantId=<아무 UUID>`). 500이면 마이그레이션이 적용되지 않은 것입니다
7. 휴대폰 터치 이동, 일시정지, 이어하기

### 2.7 GitHub Actions 자동 배포

수동 배포가 한 번 성공한 뒤 자동화를 추가합니다. 완성된 `wrangler.direct.jsonc`를 커밋하고 GitHub 저장소 Settings → Secrets and variables → Actions에 다음 비밀값을 등록합니다.

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

예시 워크플로:

```yaml
name: Deploy Cloudflare Worker

on:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22.13.0
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npx wrangler d1 migrations apply paperoid-games-db --remote --config wrangler.direct.jsonc
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
      - run: npx wrangler deploy --config wrangler.direct.jsonc
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
```

보호 브랜치를 사용한다면 Pull Request 테스트가 통과한 변경만 `main`에 병합하도록 설정합니다. 운영 DB 마이그레이션과 애플리케이션 배포는 같은 커밋에서 실행해야 합니다.

GitHub Actions 배포와 2.8절의 Cloudflare 빌드는 둘 중 하나만 씁니다. 둘 다 켜면 푸시마다 두 번 배포됩니다. 지금은 2.8절의 방식을 쓰고 있어 이 워크플로는 추가하지 않았습니다.

### 2.8 Cloudflare가 저장소를 직접 빌드(Workers Builds, 현재 방식)

Cloudflare 대시보드에서 GitHub 저장소를 연결하면 `main`에 푸시될 때마다 Cloudflare가 직접 빌드하고 배포합니다. PC에 Node.js를 설치하거나 API 토큰을 GitHub에 등록할 필요가 없습니다. 2026-11-23에 이 방식으로 첫 배포를 했습니다.

순서:

1. 대시보드 **Storage & databases → D1**에서 데이터베이스를 만들고 Database ID를 `wrangler.direct.jsonc`에 넣어 커밋합니다(2.3·2.4절).
2. **Compute → Workers & Pages → Create application → Connect GitHub**에서 저장소를 고릅니다.
3. 프로젝트 이름을 정합니다. 이 이름이 Worker 이름이자 주소(`<이름>.<하위주소>.workers.dev`)가 됩니다. `wrangler.direct.jsonc`의 `name`과 같게 둡니다.
4. 같은 화면 아래 **Advanced settings**에서 다음을 넣습니다.

| 항목 | 값 |
| --- | --- |
| Build command | `npm run build` |
| Deploy command | `npx wrangler d1 migrations apply paperoid-games-db --remote --config wrangler.direct.jsonc && npx wrangler deploy --config wrangler.direct.jsonc` |
| Enable Preview builds | 끔(작업 브랜치 푸시마다 빌드가 돌지 않게) |
| Path | `/` |
| API token | Create new token(자동 생성. D1 마이그레이션까지 이 토큰으로 됐습니다) |
| 변수 | 없음 |

5. **Deploy**를 누르면 빌드가 시작됩니다. 끝나면 로그 끝에 주소가 나옵니다.

주의:

- Deploy command를 기본값(`npx wrangler deploy`)으로 두면 `wrangler.direct.jsonc`를 읽지 않아 D1이 연결되지 않습니다.
- 이 방식은 배포 전에 `npm test`를 돌리지 않습니다. 테스트는 GitHub Actions의 회귀 워크플로(`.github/workflows/stark-rift.yml`)가 따로 돌리지만 배포를 막지는 않습니다. `main`에 올리기 전에 테스트를 통과시키는 규칙을 지킵니다.
- 프로젝트를 만드는 화면에서 `WorkerResource.getWorkerResult: response missing default_environment.script` 오류가 한 번 났습니다. 처음부터 다시 진행하니 넘어갔습니다.
- 로그의 `preview_urls` 경고는 판마다 미리보기 주소가 생긴다는 안내입니다. 끄려면 설정 파일에 `"preview_urls": false`를 넣습니다.
- 빌드 기록과 다시 배포: Workers & Pages → `games` → Deployments. 설정 변경: Settings → Build.

### 2.9 같이 하기 방 중계(Durable Object)

해루질럿 같이 하기(시험판)는 방 코드로 사람들을 이어 주는 중계가 필요합니다. Cloudflare Durable Object 하나(`MudflatCoopRoom`)가 방 하나를 맡습니다.

- 설정 위치: `wrangler.direct.jsonc`의 `durable_objects`(바인딩 이름 `MUDFLAT_COOP`)와 `migrations`(태그 `v1`, `new_sqlite_classes`). 로컬 개발용 값은 `vite.config.ts`의 `localBindingConfig`에 같은 이름으로 있습니다.
- 대시보드에서 따로 만들 것은 없습니다. `main`에 푸시하면 배포 명령(`wrangler deploy`)이 클래스를 등록합니다.
- 무료 요금제에서는 SQLite 기반 클래스만 쓸 수 있어 `new_sqlite_classes`로 등록했습니다. 이미 적용된 `migrations` 항목은 고치지 말고, 클래스를 바꾸거나 지울 때는 새 태그를 추가합니다.
- 방 중계는 아무것도 저장하지 않습니다. 사람들이 모두 나가면 방은 사라지므로 백업·복구 대상이 아닙니다.
- 배포가 이 설정 때문에 실패하면 화면의 버전(`/api/version`)이 새 커밋으로 바뀌지 않습니다. Workers & Pages → `games` → Deployments의 빌드 로그에서 원인을 확인합니다.
- 연결 확인: 브라우저 두 개에서 `/haeru`의 `같이 하기`로 방을 만들고 들어가 서로 목록에 보이는지 봅니다.

### 2.10 해루질럿 공식 링크 공유 썸네일 확인

해루질럿 공식 링크 `https://games.paperoid.workers.dev/haeru`는 전용 경로(`app/haeru/page.tsx`)가 링크 공유용 메타태그를 서버 HTML에 넣습니다. 썸네일은 `public/og-haeru.png`(1200×630)이고, 메타태그의 이미지·주소는 이 호스트의 절대 URL로 고정돼 있습니다. 메인과 다른 게임의 기본 썸네일(`/og.png`)은 `app/layout.tsx`의 `metadataBase`가 같은 호스트로 풀어 줍니다. 운영 주소가 바뀌면 `app/layout.tsx`의 `metadataBase`, `app/haeru/page.tsx`의 `HAERU_SHARE_URL`·`HAERU_SHARE_IMAGE`, 회귀 테스트, README를 함께 고칩니다.

배포 뒤에는 크롤러처럼 JavaScript 없이 확인합니다.

```bash
curl -s -A "facebookexternalhit/1.1" https://games.paperoid.workers.dev/haeru | grep -oE '<title>[^<]*</title>|<meta (property|name)="(og|twitter):[^>]*>'
```

```bash
curl -sI https://games.paperoid.workers.dev/og-haeru.png
```

첫 명령에 `og:title`·`og:description`·`og:image`·`twitter:card`(`summary_large_image`)·`twitter:image`가 보이고, 둘째 명령이 `200`과 `content-type: image/png`를 돌려주면 됩니다. 메신저·SNS는 미리보기를 오래 캐시하므로, 이미 공유한 적이 있는 주소는 각 서비스의 캐시 초기화 도구(카카오 공유 디버거, Facebook Sharing Debugger 등)로 다시 긁어야 새 썸네일이 보입니다.

## 3. 기존 OpenAI Sites에 저장하고 게시

이 절차는 기존 주소를 유지하는 방법이며 Sites 프로젝트에 대한 소유자 또는 편집자 권한과 Sites 도구가 필요합니다. 일반 GitHub 권한만으로는 `chatgpt.site`에 게시할 수 없습니다.

현재 연결 정보:

- 프로젝트 ID: `.openai/hosting.json`의 `project_id`
- D1 바인딩: `DB`
- Sites 주소(이전 주소): `https://games.itnadcom.chatgpt.site`
- 공개 범위: 기존 설정을 조회하고 그대로 유지

Sites 기능을 지원하는 에이전트의 표준 절차:

1. `.openai/hosting.json`을 읽고 기존 `project_id`를 재사용합니다.
2. `get_site`로 프로젝트 상태, 공개 범위, 현재 버전을 확인합니다.
3. `create_source_repository_write_credential`로 짧은 수명의 쓰기 자격정보를 발급합니다.
4. Sites의 `site-workflow.mjs`로 해당 프로젝트 소스를 엽니다. 자격정보는 표준 입력으로만 전달하고 출력·파일·Git 설정에 저장하지 않습니다.
5. 변경 후 `npm test`를 통과시킵니다.
6. 변경을 커밋하고 Sites가 지정한 소스 브랜치에 푸시합니다.
7. 동일한 커밋 SHA로 Sites 빌드 아카이브를 만듭니다.
8. 공개 사이트라면 `save_site_version`으로 버전을 저장하고 `deploy_site_version`으로 그 버전을 게시합니다.
9. 상태가 `pending`, `building`, `publishing`이면 `get_deployment_status`로 종료 상태까지 확인합니다.
10. 성공 URL과 저장된 버전 번호를 기록합니다.

주의 사항:

- GitHub `origin/main` 푸시와 Sites 내부 소스 푸시는 별개일 수 있습니다. 두 저장소의 커밋 SHA를 확인합니다.
- 빌드 아카이브는 반드시 저장하려는 커밋에서 생성해야 합니다.
- 배포 실패 응답에 이미 저장된 `version_id`가 있다면 새 버전을 다시 만들지 말고 해당 버전을 재배포합니다.
- 공개 범위는 배포를 위해 변경하지 않습니다.
- Sites 쓰기 토큰은 절대 문서, 셸 인자, 환경 파일, Git remote URL에 남기지 않습니다.

사람이 Sites 도구 없이 작업하는 경우 GitHub까지는 개발·검증·푸시할 수 있지만 기존 Sites 게시 단계는 권한 있는 에이전트나 Sites 편집자가 이어서 수행해야 합니다.

## 4. D1 마이그레이션

### 4.1 소스 위치

- 스키마: `db/schema.ts`
- Drizzle 설정: `drizzle.config.ts`
- 마이그레이션: `drizzle/*.sql`
- Worker 연결: `db/index.ts`, `worker/index.ts`
- API 사용처: `app/api/game-suggestions/route.ts`, `app/api/haeru-daily/route.ts`, `app/api/haeru-expedition/route.ts`, `app/api/baksal-daily/route.ts`, `app/api/stardraft-daily/route.ts`

현재 D1의 테이블은 다섯 개입니다: 게임 추천 게시판(`game_suggestions`), 오늘의 순위표 셋(`mudflat_daily_results` 해루질럿, `baksal_daily_results` 박살, `stardraft_daily_results` 스타드래프트), 해루질럿 일반 원정 순위(`mudflat_expedition_results`). 게임의 진행 데이터(이어하기·전적)는 브라우저 `localStorage`에 있으므로 D1 장애가 게임 플레이 저장을 직접 지우지는 않습니다. D1이 없거나 테이블이 없으면 순위표와 게시판만 500으로 실패합니다.

### 4.2 변경 절차

1. `db/schema.ts`를 수정합니다.
2. 마이그레이션을 생성합니다.

```bash
npm run db:generate
```

3. 새 SQL을 직접 검토합니다.
4. 기존 마이그레이션 파일은 수정하지 않고 새 파일을 추가합니다.
5. `npm test`를 실행합니다.
6. 운영 DB를 백업합니다.
7. 선택한 배포 방식에 맞춰 마이그레이션을 적용합니다.

직접 Cloudflare 배포의 백업 예시:

```bash
npx wrangler d1 export paperoid-games-db --remote --output backups/paperoid-games-YYYYMMDD.sql --config wrangler.direct.jsonc
```

직접 Cloudflare 적용:

```bash
npx wrangler d1 migrations apply paperoid-games-db --remote --config wrangler.direct.jsonc
```

Sites 배포에서는 추적된 `drizzle/` 마이그레이션을 빌드 아카이브에 포함하고 Sites 버전 배포 절차를 사용합니다. 운영 DB에 직접 SQL을 실행한 뒤 같은 변경을 마이그레이션 파일에서 누락하지 않도록 주의합니다.

### 4.3 마이그레이션 원칙

- 운영에 적용된 SQL 파일을 나중에 고쳐 쓰지 않습니다.
- 열 삭제나 이름 변경은 데이터 복사·검증·전환 순서로 나눕니다.
- 파괴적인 변경 전에는 반드시 원격 백업을 만듭니다.
- 애플리케이션이 구·신 스키마 모두를 잠시 처리할 수 있도록 호환 배포를 우선합니다.
- DB 변경 커밋과 그 DB를 요구하는 애플리케이션 커밋을 따로 잃어버리지 않습니다.

## 5. 장애 발생 시 복구

### 5.1 배포 직후 화면이 비거나 로딩이 끝나지 않음

1. 배포한 커밋 SHA와 GitHub `main` SHA가 같은지 확인합니다.
2. 로컬의 깨끗한 복제본에서 `npm ci && npm test`를 실행합니다.
3. 브라우저 개발자 도구의 Console과 Network에서 첫 오류와 404 파일을 확인합니다.
4. `/api/version` 응답과 배포 로그를 확인합니다.
5. 문제가 확인되면 정상 커밋을 다시 배포하거나 문제 커밋을 `git revert`합니다.

기록을 보존하기 위해 공유 브랜치에서 `git reset --hard`나 강제 푸시로 운영 이력을 지우지 않습니다.

### 5.2 코드 롤백

권장 방식:

```bash
git revert <문제-커밋-SHA>
npm test
git push origin main
```

- Sites: 이전에 저장된 정상 버전을 다시 게시하거나 revert 커밋을 새 버전으로 게시합니다.
- 자체 Cloudflare: Cloudflare 대시보드에서 정상 Worker 버전으로 롤백하거나 revert 커밋을 다시 배포합니다.

롤백 후에도 DB 스키마가 새 버전인 경우가 있으므로 애플리케이션이 현재 DB와 호환되는지 먼저 확인합니다.

### 5.3 D1 장애 또는 잘못된 마이그레이션

1. 추가 쓰기 요청을 중단하거나 해당 API를 임시 비활성화합니다.
2. 적용된 마이그레이션 목록을 확인합니다.
3. 백업 SQL과 현재 DB를 비교합니다.
4. 데이터 보존용 보정 마이그레이션을 새로 작성하는 방식을 우선합니다.
5. 전체 복원이 필요하면 새 D1을 만든 뒤 백업을 가져오고 바인딩을 새 DB로 전환합니다.

기존 DB 위에 백업을 무조건 덮어쓰지 않습니다. 먼저 별도 DB에서 복원 결과와 행 수를 검증합니다.

### 5.4 추천 게시판만 실패함

게임은 정상인데 추천 게시판만 오류라면 다음을 확인합니다.

- Worker에 `DB` 바인딩이 존재하는지
- `game_suggestions` 테이블이 생성됐는지
- `drizzle/` 마이그레이션이 운영 DB에 적용됐는지
- 관리자 완료 처리라면 `oai-authenticated-user-email` 헤더 또는 대체 인증이 있는지

외부 Cloudflare 배포에서는 OpenAI Sites 인증 헤더가 자동으로 제공되지 않으므로 관리자 인증을 별도로 구현하기 전까지 관리자 PATCH 기능이 403이 되는 것이 정상입니다.

### 5.5 해루질럿 이어하기 또는 로컬 데이터 이상

1. `/haeru-dev`에서 저장 데이터를 먼저 내보냅니다.
2. `Campaign.version`과 활성 원정 `version`을 확인합니다.
3. `app/mudflat-run-save.js`의 검증에서 거부된 필드가 있는지 확인합니다.
4. 복구가 불가능하면 `/haeru-dev`에서 해루질럿 로컬 데이터만 초기화합니다.

브라우저 전체 저장소를 무작정 삭제하면 다른 게임 기록까지 사라질 수 있으므로 해루질럿 키만 제거합니다.

### 5.6 모바일에서 이전 버전이 계속 보임

1. `/api/version`과 화면에 표시된 빌드 ID를 비교합니다.
2. 진행 중 게임을 안전하게 종료하거나 메인으로 나가 업데이트를 반영합니다.
3. 새 시크릿 탭에서 같은 문제가 재현되는지 확인합니다.
4. Network에서 HTML과 JS 자산의 응답 코드와 파일명을 확인합니다.

캐시 삭제는 마지막 수단으로 사용하고, 먼저 실제 배포가 성공했는지 확인합니다.

### 5.7 DB 정지 방지와 상태 확인 정책

**전제**: 현재 운영 DB는 Cloudflare D1이고, D1은 사용이 없다고 일시 정지되지 않습니다. 그래서 아래 장치는 지금은 **DB 연결 장애를 일찍 알아채는 감시** 역할을 합니다. 나중에 일정 기간 접속이 없으면 정지되는 DB 서비스(무료 요금제의 관리형 Postgres 등)로 옮기면, 같은 장치가 주기적인 조회로 정지를 막는 역할까지 합니다. 그 경우 호출 간격은 해당 서비스의 정지 기준보다 충분히 짧아야 합니다(주 2회면 "7일 무접속" 기준을 넘지 않습니다).

**장치**

| 장치 | 위치 | 하는 일 |
| --- | --- | --- |
| 상태 확인 주소 | `app/api/health/route.ts` (`/api/health`) | DB를 한 번 조회(`select 1`)합니다. 성공하면 `200 {"ok":true}`, DB 연결에 실패하면 `503 {"ok":false,"db":false}`만 돌려줍니다. |
| 예약 확인 | `.github/workflows/health-check.yml` | 월·목 09:17(KST)에 저장소 변수 `SITE_URL`의 `/api/health`를 호출합니다. `ok`가 아니면 30초 간격으로 세 번까지 다시 시도하고, 그래도 실패하거나 `SITE_URL`이 없으면 워크플로우가 실패로 끝나 GitHub 알림 메일이 갑니다. Actions 화면에서 수동 실행도 됩니다. |
| 오류 안내 화면 | `app/error.tsx`, `app/global-error.tsx`, `app/service-error-notice.tsx` | 화면을 그리다 서버 오류가 나면 기본 오류 화면 대신 서비스 안내 화면을 보여 주고, 그 화면에서 `/api/health`를 다시 확인합니다. DB 문제면 "DB 연결을 확인해 주세요"와 "잠시 뒤 다시 시도해 주시고, 계속되면 관리자에게 알려 주세요"만 보여 줍니다. |

**지킬 것**

- `/api/health` 응답과 오류 안내 화면에는 접속 주소, 오류 내용, DB 종류, 처리 방법을 넣지 않습니다. 원인은 서버 로그(`[health] database check failed`)와 이 문서에서 확인합니다.
- `/api/health`는 반드시 DB를 실제로 조회해야 합니다. 조회를 빼거나 응답을 캐시하면 감시와 정지 방지 둘 다 무의미해집니다(`Cache-Control: no-store` 유지).
- `SITE_URL`은 저장소 **변수**(Variables)에 운영 주소(`https://games.paperoid.workers.dev`)로 둡니다. 비밀값이 아니므로 Secrets에 넣지 않습니다. 운영 주소가 바뀌면 이 변수도 함께 바꿉니다.
- 예약 주기(주 2회)를 줄이지 않습니다. 정지 기준이 있는 DB로 옮긴 뒤에는 특히 그렇습니다.
- 공개 저장소는 60일 동안 저장소 활동이 없으면 GitHub가 예약 워크플로우를 자동으로 끕니다. GitHub가 보내는 안내 메일을 받으면 Actions 화면에서 `Site health check`를 다시 켭니다(`Enable workflow`).
- 예약 실행의 실패 메일은 그 워크플로우를 마지막으로 켠 사람(또는 예약 시각을 마지막으로 고친 사람)에게 갑니다. 메일을 받을 사람이 Actions 화면에서 워크플로우를 한 번 껐다 켜 두면 확실합니다. GitHub 알림 설정(Settings → Notifications → Actions)에서 메일 수신이 켜져 있어야 합니다.
- 워크플로우를 고치면 Actions 화면에서 수동 실행(`Run workflow`)으로 성공을 확인합니다.

**정지됐거나 연결이 안 될 때 복구 순서**

1. 브라우저에서 `SITE_URL/api/health`를 엽니다. `{"ok":true}`면 일시적인 문제였으므로 Actions에서 워크플로우를 다시 실행해 성공을 확인하고 끝냅니다.
2. 응답이 아예 없거나 404면 DB가 아니라 사이트 배포 문제입니다. 5.1절과 5.2절을 따릅니다.
3. `503 {"ok":false,"db":false}`면 DB 문제입니다. DB 서비스의 관리 화면에서 상태를 확인합니다.
   - Cloudflare D1: 대시보드 → Storage & Databases → D1에서 `paperoid-games-db`가 있는지, Worker 설정의 바인딩 `DB`가 그 DB를 가리키는지 확인합니다. 최근 배포에서 바인딩이 빠졌다면 정상 버전으로 롤백합니다(5.2절).
   - 정지 기준이 있는 DB로 옮긴 뒤라면: 그 서비스의 관리 화면에서 프로젝트를 다시 켭니다(Resume/Restore). 켜지는 데 몇 분 걸릴 수 있습니다.
4. `SITE_URL/api/health`가 `{"ok":true}`로 돌아왔는지 확인합니다.
5. 순위표와 추천 게시판이 열리는지 확인합니다. 데이터가 비었거나 이상하면 5.3절(백업 비교·복원)을 따릅니다.
6. Actions에서 `Site health check`를 수동 실행해 성공으로 끝나는지 확인합니다.
7. 정지가 원인이었다면 왜 예약 확인이 막지 못했는지 확인합니다: 워크플로우가 꺼져 있었는지, `SITE_URL`이 옛 주소였는지, 실패 메일을 놓쳤는지.

## 6. 릴리스 체크리스트

- [ ] 작업 시작 전 원격 최신 변경을 받았다.
- [ ] 관련 코드와 저장 데이터 호환성을 검토했다.
- [ ] 새 규칙에 대응하는 테스트를 추가했다.
- [ ] `npm test`가 통과했다.
- [ ] D1 변경이 있다면 백업과 새 마이그레이션을 준비했다.
- [ ] 비밀값이 `git diff --cached`에 없는지 확인했다.
- [ ] 커밋 SHA를 기록하고 원격에 푸시했다.
- [ ] 바로 그 SHA에서 빌드와 배포를 수행했다.
- [ ] 배포 상태가 성공으로 끝났는지 확인했다.
- [ ] `/`, `/haeru`, `/api/version`, `/api/health`, 추천 게시판을 확인했다.
- [ ] 모바일 터치·일시정지·이어하기를 확인했다.
- [ ] 버전 번호, 배포 URL, 필요 시 D1 마이그레이션 번호를 릴리스 기록에 남겼다.
