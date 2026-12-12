"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "cn";

// 레일의 메뉴 한 칸: 아이콘 아래에 작은 글자.
// 지금 보고 있는 메뉴면 배경을 진하게 한다.
// (현재 주소를 알아야 해서 브라우저에서 실행되는 클라이언트 컴포넌트)
export function NavLink({
  href,
  icon,
  badge = 0,
  children,
}: {
  href: string;
  icon: ReactNode;
  badge?: number; // 처리할 일이 몇 개인지 (0이면 안 보임)
  children: ReactNode;
}) {
  const pathname = usePathname();
  // /mail 아래 어디에 있든 "메일"이 선택된 것으로 본다
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex w-14 flex-col items-center gap-1 rounded-lg py-2 text-[11px] [&_svg]:size-5",
        active
          ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
          : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
      )}
    >
      {icon}
      {badge > 0 && (
        <span
          aria-label={`대기 ${badge}건`}
          className="absolute top-1 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white"
        >
          {badge > 99 ? "99+" : badge}
        </span>
      )}
      {children}
    </Link>
  );
}
