import { Suspense } from "react";
import { auth, signIn, signOut } from "@/auth";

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

  return (
    <>
      <p className="opacity-70">{session.user.email} 으로 로그인됨</p>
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
