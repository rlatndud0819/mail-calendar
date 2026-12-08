import { Suspense } from "react";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { auth, signIn } from "@/auth";
import { Button } from "@/components/ui/button";

// 첫 화면 = 로그인 화면. 이미 로그인했으면 메일 화면으로 보낸다.
export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-muted/40 p-6">
      <div className="flex w-full max-w-sm flex-col items-center gap-6 rounded-2xl border bg-background p-10 shadow-sm">
        <div className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">OneDesk</h1>
          <p className="text-sm text-muted-foreground">
            Gmail과 Google Calendar를 한곳에서
          </p>
        </div>
        <Suspense fallback={<div className="h-10" />}>
          <LoginButton />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginButton() {
  await io();
  const session = await auth();
  if (session?.user) redirect("/mail");

  return (
    <form
      className="w-full"
      action={async () => {
        "use server";
        await signIn("google", { redirectTo: "/mail" });
      }}
    >
      <Button type="submit" size="lg" className="h-10 w-full">
        Google로 로그인
      </Button>
    </form>
  );
}
