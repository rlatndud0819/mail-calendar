import Link from "next/link";
import { Suspense } from "react";
import { FilePen } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import { listEventRequests } from "@/lib/event-requests";
import { requireUserEmail } from "@/lib/session";
import { CATEGORIES, documentNo, formatPeriod, formatStamp } from "./labels";
import { StatusBadge } from "./status-badge";

const TABS = [
  { key: "pending", label: "결재 대기" },
  { key: "approved", label: "승인" },
  { key: "rejected", label: "반려" },
  { key: "all", label: "전체" },
] as const;

// /approvals?tab=approved — 결재함
export default function ApprovalsPage({
  searchParams,
}: PageProps<"/approvals">) {
  return (
    <main className="flex-1 overflow-y-auto bg-muted">
      <div className="mx-auto flex max-w-4xl flex-col gap-5 p-8">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">결재함</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              결재하면 바로 승인되고 Google Calendar에 등록돼요.
            </p>
          </div>
          <Link href="/approvals/new" className={buttonVariants({ size: "lg" })}>
            <FilePen />
            일정 기안
          </Link>
        </header>
        <Suspense
          fallback={
            <p className="text-sm text-muted-foreground">불러오는 중…</p>
          }
        >
          <RequestList searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function RequestList({
  searchParams,
}: Pick<PageProps<"/approvals">, "searchParams">) {
  const { tab } = await searchParams;
  const current = TABS.find((t) => t.key === tab) ?? TABS[0];
  const email = await requireUserEmail();
  const requests = listEventRequests(
    email,
    current.key === "all" ? undefined : current.key,
  );

  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <nav className="flex gap-1 border-b px-4">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/approvals?tab=${t.key}`}
            aria-current={t === current ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-3 text-sm",
              t === current
                ? "border-primary font-semibold text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {requests.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          {current.key === "pending"
            ? "결재할 기안서가 없어요."
            : "기안서가 없어요."}
        </p>
      ) : (
        <ul className="divide-y">
          {requests.map((request) => (
            <li key={request.id}>
              <Link
                href={`/approvals/${request.id}`}
                className="flex items-center gap-4 px-6 py-4 hover:bg-muted/60"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    <span className="text-muted-foreground">
                      [{CATEGORIES[request.category]}]
                    </span>{" "}
                    {request.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {formatPeriod(request)}
                  </p>
                </div>
                <div className="shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                  <p>{documentNo(request)}</p>
                  <p className="mt-0.5">기안 {formatStamp(request.createdAt)}</p>
                </div>
                <StatusBadge status={request.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
