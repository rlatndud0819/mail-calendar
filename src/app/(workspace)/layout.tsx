import { Suspense } from "react";
import { Sidebar } from "./sidebar";

// (workspace)는 "라우트 그룹": 괄호 폴더는 주소에 나타나지 않는다.
// /mail 과 /calendar 가 이 레이아웃(왼쪽 사이드바)을 함께 쓰도록 묶는 용도.
//
// ┌──────────┬────────────────────────────┐
// │ 사이드바  │ {children}                  │
// │          │ (/mail: 목록+본문, /calendar) │
// └──────────┴────────────────────────────┘
export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <aside className="flex w-56 shrink-0 flex-col border-r bg-sidebar">
        <Suspense fallback={null}>
          <Sidebar />
        </Suspense>
      </aside>
      <div className="flex min-w-0 flex-1">{children}</div>
    </div>
  );
}
