import { Suspense } from "react";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";

// (workspace)는 "라우트 그룹": 괄호 폴더는 주소에 나타나지 않는다.
// /home, /mail, /calendar 가 이 레이아웃(왼쪽 아이콘 레일 + 위쪽 상단바)을 함께 쓴다.
//
// ┌────┬──────────────────────────────┐
// │    │ 상단바 (위치 · 검색 · 내 계정)    │
// │ 레 ├──────────────────────────────┤
// │ 일 │ {children}                    │
// │    │ (/home 대시보드, /mail, /calendar)│
// └────┴──────────────────────────────┘
export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <aside className="flex w-[72px] shrink-0 flex-col items-center border-r bg-sidebar py-3 text-sidebar-foreground">
        <Suspense fallback={null}>
          <Sidebar />
        </Suspense>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-4 border-b bg-background px-5">
          <Suspense fallback={null}>
            <TopBar />
          </Suspense>
        </header>
        <div className="flex min-h-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
