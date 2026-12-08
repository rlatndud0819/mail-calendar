import Link from "next/link";
import { CalendarDays, Inbox, LogOut, PenSquare, Send } from "lucide-react";
import { signOut } from "@/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import { getAccountsOf } from "@/lib/accounts";
import { requireUserEmail } from "@/lib/session";
import { NavLink } from "./nav-link";

// 왼쪽 사이드바: 로고, 새 메일 쓰기, 메뉴, 아래쪽에 계정 정보
export async function Sidebar() {
  const email = await requireUserEmail();
  const [account] = getAccountsOf(email);

  return (
    <>
      <div className="flex h-14 shrink-0 items-center px-4">
        <span className="text-lg font-semibold tracking-tight">OneDesk</span>
      </div>

      <div className="px-3 pb-3">
        {account && (
          <Link
            href={`/mail/compose?account=${account.id}`}
            className={buttonVariants({
              size: "lg",
              className: "h-10 w-full justify-start gap-2",
            })}
          >
            <PenSquare />새 메일 쓰기
          </Link>
        )}
      </div>

      <nav className="flex flex-col gap-0.5 px-3">
        <NavLink href="/mail" icon={<Inbox />}>
          받은편지함
        </NavLink>
        <NavLink icon={<Send />} disabled>
          보낸편지함
        </NavLink>
        <NavLink href="/calendar" icon={<CalendarDays />}>
          캘린더
        </NavLink>
      </nav>

      <div className="mt-auto flex items-center gap-2 border-t p-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium">{email}</p>
          {account && !account.scope?.includes("/auth/gmail.send") && (
            <p className="text-xs text-destructive">
              보내기 권한 없음 · 다시 로그인
            </p>
          )}
        </div>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
        >
          <Button
            type="submit"
            variant="ghost"
            size="icon-sm"
            aria-label="로그아웃"
            title="로그아웃"
          >
            <LogOut />
          </Button>
        </form>
      </div>
    </>
  );
}
