"use client";

import { usePathname } from "next/navigation";

// 상단바 왼쪽 "OneDesk › 메일" 표시. 주소를 보고 지금 위치를 정한다.
const SECTIONS: [prefix: string, label: string][] = [
  ["/mail/compose", "새 메일"],
  ["/mail/unread", "안 읽은 메일"],
  ["/mail/spam", "스팸메일"],
  ["/mail", "메일"],
  ["/calendar", "일정"],
  ["/approvals/new", "일정 기안"],
  ["/approvals", "결재"],
  ["/home", "홈"],
];

export function Breadcrumb() {
  const pathname = usePathname();
  const label = SECTIONS.find(([prefix]) => pathname.startsWith(prefix))?.[1];

  return (
    <p className="flex shrink-0 items-center gap-1.5 text-sm">
      <span className="text-muted-foreground">OneDesk</span>
      {label && (
        <>
          <span className="text-muted-foreground/60">›</span>
          <span className="font-semibold">{label}</span>
        </>
      )}
    </p>
  );
}
