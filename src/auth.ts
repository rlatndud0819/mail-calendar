import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { connectedAccounts, users } from "@/db/schema";

// .env.local의 ALLOWED_EMAILS를 쉼표로 나눠 목록으로 만든다.
// 예: "a@gmail.com, b@gmail.com" → ["a@gmail.com", "b@gmail.com"]
const allowedEmails = (process.env.ALLOWED_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

// 로그인할 때 Google에 요청할 권한.
// 메일은 읽기 + 보내기 + 수정(읽음 표시), 캘린더는 읽기 + 일정 등록(결재 승인 때).
export const GOOGLE_SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/gmail.modify",
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/calendar.events",
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  // AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET 환경변수는 Auth.js가 자동으로 읽는다.
  providers: [
    Google({
      authorization: {
        params: {
          scope: GOOGLE_SCOPES.join(" "),
          // offline: 내가 접속해 있지 않아도 쓸 수 있는 refresh token을 달라는 뜻
          access_type: "offline",
          // consent: 매번 동의 화면을 띄워서 refresh token을 확실히 받는다
          prompt: "consent",
        },
      },
    }),
  ],
  callbacks: {
    // Google 로그인이 끝난 직후 호출된다. false를 돌려주면 로그인이 거부된다.
    async signIn({ account, profile }) {
      const email = profile?.email?.toLowerCase();
      const allowed =
        !!email &&
        profile?.email_verified === true &&
        allowedEmails.includes(email);
      if (!allowed || !account) return false;

      // 1) 사용자 저장: 처음이면 새로 만들고, 있으면 이름만 갱신한다.
      const user = await db
        .insert(users)
        .values({ email, name: profile?.name ?? null })
        .onConflictDoUpdate({
          target: users.email,
          set: { name: profile?.name ?? null },
        })
        .returning()
        .get();

      // 2) Gmail 계정과 토큰 저장 (같은 Google 계정이면 덮어쓴다).
      await db
        .insert(connectedAccounts)
        .values({
          userId: user.id,
          googleSub: account.providerAccountId,
          email,
          accessToken: account.access_token ?? null,
          refreshToken: account.refresh_token ?? null,
          accessTokenExpiresAt: account.expires_at
            ? new Date(account.expires_at * 1000) // Google은 '초' 단위로 준다
            : null,
          scope: account.scope ?? null,
        })
        .onConflictDoUpdate({
          target: connectedAccounts.googleSub,
          set: {
            userId: user.id,
            email,
            accessToken: account.access_token ?? null,
            // refresh token이 이번에 안 왔으면 기존 값을 그대로 둔다.
            refreshToken: sql`coalesce(excluded.refresh_token, ${connectedAccounts.refreshToken})`,
            accessTokenExpiresAt: account.expires_at
              ? new Date(account.expires_at * 1000)
              : null,
            scope: account.scope ?? null,
          },
        });

      return true;
    },
  },
});
