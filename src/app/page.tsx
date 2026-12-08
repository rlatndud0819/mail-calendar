import { Suspense } from "react";
import { eq, sql } from "drizzle-orm";
import { auth, signIn, signOut } from "@/auth";
import { db } from "@/db";
import { connectedAccounts, users } from "@/db/schema";

// 페이지 뼈대(제목)는 미리 만들어 두고,
// 로그인 상태처럼 요청마다 달라지는 부분은 <Suspense> 안에서 따로 그린다.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-background p-8 text-foreground">
      <h1 className="text-3xl font-semibold tracking-tight">OneDesk</h1>
      <Suspense fallback={<p className="opacity-50">확인 중…</p>}>
        <AuthStatus />
      </Suspense>
    </main>
  );
}

// 서버에서 로그인 세션(쿠키)을 읽고, 상태에 맞는 버튼을 보여준다.
async function AuthStatus() {
  const session = await auth();

  if (!session?.user) {
    return (
      <form
        action={async () => {
          "use server";
          await signIn("google");
        }}
      >
        <button className="rounded-full bg-foreground px-5 py-2 text-background hover:opacity-80">
          Google로 로그인
        </button>
      </form>
    );
  }

  // DB에서 내가 연결한 Gmail 계정 목록을 가져온다 (토큰 값은 화면에 쓰지 않는다).
  const accounts = await db
    .select({
      email: connectedAccounts.email,
      scope: connectedAccounts.scope,
      hasRefreshToken: sql<number>`${connectedAccounts.refreshToken} is not null`,
    })
    .from(connectedAccounts)
    .innerJoin(users, eq(users.id, connectedAccounts.userId))
    .where(eq(users.email, session.user.email ?? ""));

  return (
    <>
      <p className="opacity-70">{session.user.email} 으로 로그인됨</p>
      <ul className="w-full max-w-md space-y-2 text-sm">
        {accounts.map((a) => (
          <li key={a.email} className="rounded-lg border border-current/20 p-3">
            <p className="font-medium">{a.email}</p>
            <p className="opacity-70">
              메일 읽기 {hasScope(a.scope, "gmail.readonly") ? "✅" : "❌"} · 캘린더 읽기{" "}
              {hasScope(a.scope, "calendar.readonly") ? "✅" : "❌"} · 장기 토큰{" "}
              {a.hasRefreshToken ? "✅" : "❌"}
            </p>
          </li>
        ))}
      </ul>
      <form
        action={async () => {
          "use server";
          await signOut();
        }}
      >
        <button className="rounded-full border border-current/20 px-5 py-2 hover:bg-current/10">
          로그아웃
        </button>
      </form>
    </>
  );
}

// 저장된 scope 문자열(공백 구분)에 특정 권한이 들어 있는지 확인한다.
function hasScope(scope: string | null, name: string) {
  return (scope ?? "").split(" ").some((s) => s.endsWith(`/auth/${name}`));
}
