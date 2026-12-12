import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { cn } from "cn";
import { getAccountsOf } from "@/lib/accounts";
import { canModifyMail } from "@/lib/gmail";
import { getUnreadCount } from "@/lib/mail-sync";
import { requireUserEmail } from "@/lib/session";
import { ReconnectButton } from "../reconnect-button";
import { FOLDERS, type Folder } from "./folders";
import { MailList } from "./mail-list";
import { MarkAllRead } from "./mark-all-read";

// 받은편지함·안 읽음·스팸이 함께 쓰는 틀. 각 폴더의 layout.tsx가 이걸 부른다.
// 레이아웃은 페이지를 옮겨 다녀도 다시 그려지지 않는다.
// → 메일을 눌러도 오른쪽 본문만 바뀌고, 목록은 그대로 유지된다.
//
// ┌──────────────┬─────────────────┐
// │ 탭 + 목록     │  {children}     │
// │              │  (본문/작성 화면) │
// └──────────────┴─────────────────┘
export function MailFrame({
  folder,
  children,
}: {
  folder: Folder;
  children: ReactNode;
}) {
  return (
    <>
      <section className="flex w-96 shrink-0 flex-col border-r">
        <nav
          aria-label="메일함"
          className="flex h-16 shrink-0 items-stretch gap-1 border-b px-3"
        >
          {(Object.keys(FOLDERS) as Folder[]).map((key) => (
            <Link
              key={key}
              href={FOLDERS[key].href}
              aria-current={key === folder ? "page" : undefined}
              className={cn(
                "-mb-px flex items-center border-b-2 px-2.5 text-sm",
                key === folder
                  ? "border-primary font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {FOLDERS[key].label}
            </Link>
          ))}
        </nav>
        {folder !== "spam" && (
          <Suspense fallback={null}>
            <UnreadBar />
          </Suspense>
        )}
        <div className="flex-1 overflow-y-auto">
          <Suspense fallback={<ListSkeleton />}>
            <MailList folder={folder} />
          </Suspense>
        </div>
      </section>

      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        {children}
      </main>
    </>
  );
}

// 안 읽은 메일 수와 "모두 읽음" 버튼. 안 읽은 메일이 없으면 숨긴다.
async function UnreadBar() {
  const email = await requireUserEmail();
  const [account] = getAccountsOf(email);
  if (!account) return null;

  let count: number;
  try {
    count = await getUnreadCount(account);
  } catch {
    return null; // 왜 실패했는지는 아래 목록이 알려준다
  }
  if (count === 0) return null;

  return (
    <div className="flex min-h-11 shrink-0 items-center justify-between gap-2 border-b bg-muted px-4 py-1.5 text-xs">
      {canModifyMail(account) ? (
        <>
          <MarkAllRead accountId={account.id} count={count} />
        </>
      ) : (
        <>
          <span className="text-muted-foreground">안 읽은 메일 {count}통</span>
          <ReconnectButton
            redirectTo="/mail"
            className="underline underline-offset-2"
          >
            모두 읽음을 쓰려면 권한 허용
          </ReconnectButton>
        </>
      )}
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
