# UJR

UJR 밴드의 합주 일정 사이트입니다: https://ujr-jet.vercel.app

- 멤버는 프로필을 고르고, 합주할 수 있는 날(19:00–21:00)을 달력에서 누릅니다.
- 모두 되는 날 중 합주실에 빈 방이 있는 날이 "합주 가능한 날"에 나옵니다.
- 밴드장은 합주 가능한 날을 누르거나 달력에서 날을 길게 눌러 방을 고르고, 네이버에서 예약한 뒤 확정하고, 단톡방에 공유합니다.

## 구성

- Next.js App Router. 화면은 `app/ui.tsx` 한 파일이고, 모양과 움직임은 `app/globals.css`에 있습니다.
- 데이터는 Supabase에 있습니다. 테이블은 `members`, `availability`, `slots`, `rehearsals`, `meta`입니다. 서버(`app/api/*`)만 서비스 키로 접근합니다.
- 합주실과 방 목록은 `lib/rooms.ts`에 있습니다. 방마다 네이버 예약 번호와 지도 위치가 들어 있습니다.
- 빈 방 현황은 `/api/poll`이 네이버 예약에서 읽어 옵니다(`lib/naver.ts`). Supabase의 pg_cron 작업 `ujr-poll`이 30분마다 부르고, 화면의 새로고침 버튼도 부릅니다. 1분 안에 다시 부르면 건너뜁니다.
- 단톡방에 공유하는 지도 링크는 `/kakao/<합주실>`, `/naver/<합주실>`입니다. 사람이 누르면 지도로 넘어가고, 카카오톡 미리보기는 만들어지지 않습니다(`lib/maplink.ts`).

## 개발

```bash
npm install
npm run dev
```

`.env.local`에 `SUPABASE_URL`과 `SUPABASE_SERVICE_ROLE_KEY`가 있어야 합니다. 이 키는 실제 데이터에 접근하니 커밋하지 마세요. GitHub에 푸시하면 Vercel이 서울 리전으로 배포합니다.
