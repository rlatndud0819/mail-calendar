"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { SenderAvatar } from "@/components/sender-avatar";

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
        "relative flex gap-3 border-l-[3px] px-4 py-3 text-sm transition-colors",
        active
          ? "border-l-primary bg-accent"
          : "border-l-transparent hover:bg-muted",
      )}
    >
      <SenderAvatar name={props.sender} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <span
            className={cn(
              "truncate",
              props.unread
                ? "font-semibold text-foreground"
                : "text-foreground/75",
            )}
          >
            {props.sender}
          </span>
          <span
            className={cn(
              "shrink-0 text-xs",
              props.unread
                ? "font-semibold text-primary"
                : "text-muted-foreground",
            )}
          >
            {props.date}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {/* 읽지 않은 메일: 파란 점 */}
          {props.unread && (
            <span className="size-2 shrink-0 rounded-full bg-primary" />
          )}
          <p
            className={cn(
              "truncate",
              props.unread ? "font-semibold" : "text-foreground/75",
            )}
          >
            {props.subject}
          </p>
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {props.snippet}
        </p>
      </div>
    </Link>
  );
}
