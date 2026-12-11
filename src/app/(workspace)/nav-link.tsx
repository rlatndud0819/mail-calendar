"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "cn";

// 레일의 메뉴 한 칸: 아이콘 아래에 작은 글자.
// 지금 보고 있는 메뉴면 인디고로 칠한다.
// (현재 주소를 알아야 해서 브라우저에서 실행되는 클라이언트 컴포넌트)
export function NavLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: ReactNode;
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
        "flex w-14 flex-col items-center gap-1 rounded-xl py-2 text-[11px] [&_svg]:size-5",
        active
          ? "bg-sidebar-primary font-semibold text-sidebar-primary-foreground"
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
      )}
    >
      {icon}
      {children}
    </Link>
  );
}
