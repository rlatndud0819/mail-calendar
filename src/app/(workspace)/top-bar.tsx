import { Search } from "lucide-react";
import { getAccountsOf } from "@/lib/accounts";
import { requireUserEmail } from "@/lib/session";
import { Breadcrumb } from "./breadcrumb";

// 위쪽 상단바: 지금 위치 · 검색창 · 내 계정
export async function TopBar() {
  const email = await requireUserEmail();
  const [account] = getAccountsOf(email);
  const canSend = account?.scope?.includes("/auth/gmail.send") ?? false;

  return (
    <>
      <Breadcrumb />

      {/* 검색은 아직 없다. 자리만 잡아 두고 비활성화 */}
      <label className="mx-auto flex h-9 w-full max-w-md items-center gap-2 rounded-lg bg-muted px-3 text-sm text-muted-foreground">
        <Search className="size-4 shrink-0" />
        <input
          disabled
          placeholder="메일·일정 검색 (준비 중)"
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
      </label>

      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden text-right md:block">
          <p className="max-w-56 truncate text-xs font-medium">{email}</p>
          {account && !canSend && (
            <p className="text-[11px] text-destructive">
              보내기 권한 없음 · 다시 로그인
            </p>
          )}
        </div>
        <div
          aria-hidden
          className="flex size-8 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground"
        >
          {email[0]?.toUpperCase()}
        </div>
      </div>
    </>
  );
}
