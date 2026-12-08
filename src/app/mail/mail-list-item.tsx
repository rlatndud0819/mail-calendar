"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";

// 메일 목록의 한 줄. 지금 열려 있는 메일이면 강조한다.
export function MailListItem(props: {
  href: string;
  sender: string;
  subject: string;
  snippet: string;
  date: string;
  unread: boolean;
}) {
  const active = usePathname() === props.href;

  return (
    <Link
      href={props.href}
      className={cn(
        "relative flex flex-col gap-0.5 px-4 py-3 text-sm transition-colors",
        active ? "bg-accent" : "hover:bg-muted/60",
      )}
    >
      {/* 읽지 않은 메일: 왼쪽 파란 점 */}
      {props.unread && (
        <span className="absolute top-[18px] left-1.5 size-1.5 rounded-full bg-blue-500" />
      )}
      <div className="flex items-baseline justify-between gap-2">
        <span
          className={cn(
            "truncate",
            props.unread ? "font-semibold" : "text-foreground/80",
          )}
        >
          {props.sender}
        </span>
        <span className="shrink-0 text-xs text-muted-foreground">
          {props.date}
        </span>
      </div>
      <p className={cn("truncate", props.unread && "font-semibold")}>
        {props.subject}
      </p>
      <p className="truncate text-xs text-muted-foreground">{props.snippet}</p>
    </Link>
  );
}
