"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "cn";

// 사이드바 메뉴 한 줄. 지금 보고 있는 메뉴면 배경을 칠한다.
// (현재 주소를 알아야 해서 브라우저에서 실행되는 클라이언트 컴포넌트)
export function NavLink({
  href,
  icon,
  children,
  disabled,
}: {
  href?: string;
  icon: ReactNode;
  children: ReactNode;
  disabled?: boolean;
}) {
  const pathname = usePathname();
  const className =
    "flex h-9 items-center gap-3 rounded-lg px-3 text-sm [&_svg]:size-4 [&_svg]:shrink-0";

  if (disabled || !href) {
    return (
      <span
        className={cn(className, "cursor-default text-muted-foreground/60")}
      >
        {icon}
        {children}
        <span className="ml-auto text-[10px]">준비 중</span>
      </span>
    );
  }

  // /mail 아래 어디에 있든 "받은편지함"이 선택된 것으로 본다
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      className={cn(
        className,
        active
          ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60",
      )}
    >
      {icon}
      {children}
    </Link>
  );
}
