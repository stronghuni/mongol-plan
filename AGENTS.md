<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# 몽골 여행 체크리스트 — project context

6명 고정 그룹용 공유 트립 플래너. 링크 하나로 다같이 편집하는 단일 페이지 탭 앱
(공유 준비물 · 사람별 정리 · 지출 정산 · 여행 일정).

## Commands
- `npm run dev` — 개발 서버(Turbopack). 3000 점유 시 3001로.
- `npm run build` — 프로덕션 빌드(타입체크+lint 포함).
- `vercel --prod` — 배포. 프로젝트 `megahuni/mongolia`, Upstash Redis 이미 연결됨.

## Architecture
- `src/app/page.tsx` → `<AppShell>` 렌더(초기 state를 서버에서 fetch).
- `src/components/AppShell.tsx` — 클라이언트 앱 전체(탭 + 모든 뷰/하위 컴포넌트).
- `src/lib/types.ts` — `ListState` + `Op` 유니온. 모든 변경은 op 단위.
- `src/lib/apply.ts` — 순수 `applyOp(state, op)` 리듀서. 클라이언트(낙관적)와 서버가 공유.
  **서버 전용(redis) import 금지 — 순수 유지.**
- `src/lib/store.ts` — 서버 상태: env(`KV_REST_API_URL`/`UPSTASH_REDIS_REST_URL`) 있으면
  Upstash Redis, 없으면 in-memory. `getState`/`mutate`/`seed`/`normalize`.
- `src/lib/colors.ts` — `MEMBER_COLORS`(멤버 시그니처 색).
- `src/app/api/list/route.ts` — GET state, POST op 하나.
- `src/app/api/rates/route.ts` — 실시간 환율(open.er-api.com), 30분 캐시. 지출 원화 환산용.

데이터 흐름: 클라이언트 낙관적 applyOp → POST `/api/list` → 서버 applyOp+저장 →
정본 state 반환. 4초 폴링으로 남의 편집 반영.

## Gotchas
- **Turbopack CSS 캐시**: `globals.css` 수정 후 스타일 반영 안 되면 `rm -rf .next` + dev 재시작.
- `apply.ts`는 절대 `store.ts`(redis) import 금지 — 클라이언트 번들에 redis 딸려감.
- dev in-memory state는 `globalThis`에 남아 HMR에도 유지 — 시드 리셋하려면 dev 재시작.
- `ListState`/`Item`/`Expense`/`ItineraryDay`에 필드 추가 시 `store.normalize()` +
  `applyOp` 상단 가드 루프에도 기본값 추가. 안 그러면 기존 Redis 문서에서 crash.
- next/font/local `variable` 이름을 시맨틱 CSS 변수명과 겹치게 짓지 말 것(순환 `var()`로 폰트 깨짐).
- 멤버는 시드 6명 고정 — 추가/삭제 UI 없음.
