import Link from "next/link";
import { CalendarDays, House, Stamp, LogOut, Mail, PenSquare } from "lucide-react";
import { signOut } from "@/auth";
import { getAccountsOf } from "@/lib/accounts";
import { countPending } from "@/lib/event-requests";
import { requireUserEmail } from "@/lib/session";
import { NavLink } from "./nav-link";

// 왼쪽 아이콘 레일
// 위에서부터: 로고 → 새 메일 쓰기 → 메뉴(홈·메일·일정·결재) → 맨 아래 로그아웃
export async function Sidebar() {
  const email = await requireUserEmail();
  const [account] = getAccountsOf(email);
  const pendingCount = countPending(email);

  return (
    <>
      <Link
        href="/home"
        aria-label="OneDesk 홈"
        className="mb-4 flex size-10 items-center justify-center text-lg font-bold text-sidebar-primary"
      >
        O
      </Link>

      {account && (
        <Link
          href={`/mail/compose?account=${account.id}`}
          title="새 메일 쓰기"
          aria-label="새 메일 쓰기"
          className="mb-3 flex size-11 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground transition-opacity hover:opacity-85 [&_svg]:size-5"
        >
          <PenSquare />
        </Link>
      )}

      <nav className="flex flex-col items-center gap-1">
        <NavLink href="/home" icon={<House />}>
          홈
        </NavLink>
        <NavLink href="/mail" icon={<Mail />}>
          메일
        </NavLink>
        <NavLink href="/calendar" icon={<CalendarDays />}>
          일정
        </NavLink>
        <NavLink href="/approvals" icon={<Stamp />} badge={pendingCount}>
          결재
        </NavLink>
      </nav>

      <form
        className="mt-auto"
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/" });
        }}
      >
        <button
          type="submit"
          aria-label="로그아웃"
          title="로그아웃"
          className="flex size-10 items-center justify-center rounded-lg text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground [&_svg]:size-[18px]"
        >
          <LogOut />
        </button>
      </form>
    </>
  );
}
