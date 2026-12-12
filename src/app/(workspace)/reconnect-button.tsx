import type { ReactNode } from "react";
import { signIn } from "@/auth";

// 로그아웃하지 않고 Google 동의 화면으로 바로 보내서, 빠진 권한을 새로 받는다.
// 끝나면 redirectTo 화면으로 돌아온다.
export function ReconnectButton({
  redirectTo,
  className,
  children,
}: {
  redirectTo: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <form
      action={async () => {
        "use server";
        await signIn("google", { redirectTo });
      }}
    >
      <button type="submit" className={className}>
        {children}
      </button>
    </form>
  );
}
