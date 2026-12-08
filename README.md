# OneDesk

Gmail과 Google Calendar를 한곳에서 보고 관리하는 1인용 업무 공간입니다.

## 기술 스택

- Next.js (App Router), TypeScript
- Tailwind CSS
- Auth.js (Google 로그인) — 예정
- Gmail API, Google Calendar API — 예정
- SQLite + Drizzle ORM — 예정

## 실행

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다.

## 환경 변수

프로젝트 최상단에 `.env.local`을 만들고 아래 값을 넣습니다. 이 파일은 git에 올리지 않습니다.

```
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
AUTH_SECRET=
ALLOWED_EMAILS=
```
