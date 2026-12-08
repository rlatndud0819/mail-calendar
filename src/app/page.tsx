import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { auth, signIn, signOut } from "@/auth";
import { getAccountsOf } from "@/lib/accounts";
import { InboxList } from "./inbox-list";

// 페이지 뼈대(제목)는 미리 만들어 두고,
// 로그인 상태처럼 요청마다 달라지는 부분은 <Suspense> 안에서 따로 그린다.
type SearchParams = Promise<{ sent?: string }>;

export default function Home({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 bg-background p-8 text-foreground">
      <h1 className="text-3xl font-semibold tracking-tight">OneDesk</h1>
      <Suspense>
        <SentNotice searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<p className="opacity-50">확인 중…</p>}>
        <AuthStatus />
      </Suspense>
    </main>
  );
}

// 서버에서 로그인 세션(쿠키)을 읽고, 상태에 맞는 화면을 보여준다.
async function AuthStatus() {
  // "여기부터는 요청마다 새로 계산하는 부분"이라고 Next.js에 알려준다.
  // (Auth.js의 암호화 난수, SQLite 조회가 미리 만들어 두는 HTML에 섞이지 않게)
  await io();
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

  // 내가 연결한 Gmail 계정들 (토큰 포함 — 서버에서만 쓰고 화면에는 출력하지 않는다)
  const accounts = getAccountsOf(session.user.email ?? "");

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm opacity-70">{session.user.email} 으로 로그인됨</p>
        <form
          action={async () => {
            "use server";
            await signOut();
          }}
        >
          <button className="rounded-full border border-current/20 px-4 py-1.5 text-sm hover:bg-current/10">
            로그아웃
          </button>
        </form>
      </div>

      {accounts.map((account) => (
        <section key={account.id} className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-semibold">받은편지함</h2>
              <Link
                href={`/compose?account=${account.id}`}
                className="rounded-full bg-foreground px-3 py-1 text-xs text-background hover:opacity-80"
              >
                새 메일 쓰기
              </Link>
            </div>
            <span className="text-xs opacity-60">
              {account.email} · 읽기{" "}
              {hasScope(account.scope, "gmail.readonly") ? "✅" : "❌"}
              {" · "}보내기{" "}
              {hasScope(account.scope, "gmail.send") ? "✅" : "❌"}
              {" · "}장기 토큰 {account.refreshToken ? "✅" : "❌"}
            </span>
          </div>
          {/* 메일 목록은 Gmail 응답을 기다려야 하니 따로 로딩 표시 */}
          <Suspense
            fallback={<p className="text-sm opacity-50">메일 불러오는 중…</p>}
          >
            <InboxList account={account} />
          </Suspense>
        </section>
      ))}
    </>
  );
}

// 메일을 보낸 뒤 /?sent=1 로 돌아오면 안내 문구를 띄운다
async function SentNotice({ searchParams }: { searchParams: SearchParams }) {
  const { sent } = await searchParams;
  if (sent !== "1") return null;
  return (
    <p className="rounded-lg bg-green-500/15 px-4 py-2 text-sm text-green-600 dark:text-green-400">
      메일을 보냈어요.
    </p>
  );
}

// 저장된 scope 문자열(공백 구분)에 특정 권한이 들어 있는지 확인한다.
function hasScope(scope: string | null, name: string) {
  return (scope ?? "").split(" ").some((s) => s.endsWith(`/auth/${name}`));
}
