import { Suspense } from "react";
import { Sidebar } from "./sidebar";
import { InboxList } from "./inbox-list";

// /mail 아래 모든 페이지가 공유하는 3단 화면 틀.
// 레이아웃은 페이지를 옮겨 다녀도 다시 그려지지 않는다.
// → 메일을 눌러 오른쪽 본문만 바뀌고, 사이드바와 목록은 그대로 유지된다.
//
// ┌──────────┬──────────────┬─────────────────┐
// │ 사이드바  │  메일 목록    │  {children}     │
// │          │              │  (본문/작성 화면) │
// └──────────┴──────────────┴─────────────────┘
export default function MailLayout({ children }: LayoutProps<"/mail">) {
  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <aside className="flex w-56 shrink-0 flex-col border-r bg-sidebar">
        <Suspense fallback={null}>
          <Sidebar />
        </Suspense>
      </aside>

      <section className="flex w-96 shrink-0 flex-col border-r">
        <header className="flex h-14 shrink-0 items-center border-b px-4">
          <h2 className="font-semibold">받은편지함</h2>
        </header>
        <div className="flex-1 overflow-y-auto">
          <Suspense fallback={<ListSkeleton />}>
            <InboxList />
          </Suspense>
        </div>
      </section>

      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        {children}
      </main>
    </div>
  );
}

// 메일 목록을 불러오는 동안 보여줄 회색 막대들
function ListSkeleton() {
  return (
    <ul className="divide-y">
      {Array.from({ length: 8 }, (_, i) => (
        <li key={i} className="flex flex-col gap-2 px-4 py-3">
          <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
          <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
          <div className="h-3 w-full animate-pulse rounded bg-muted" />
        </li>
      ))}
    </ul>
  );
}
