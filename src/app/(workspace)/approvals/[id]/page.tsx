import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { CalendarCheck, RotateCcw } from "lucide-react";
import { cn } from "cn";
import { buttonVariants } from "@/components/ui/button";
import { getAccountOf } from "@/lib/accounts";
import { canWriteCalendar } from "@/lib/calendar";
import { getEventRequest } from "@/lib/event-requests";
import { requireUserEmail } from "@/lib/session";
import { ReconnectButton } from "../../reconnect-button";
import { CATEGORIES, documentNo, formatPeriod, formatStamp, STATUSES } from "../labels";
import { StatusBadge } from "../status-badge";
import { DecisionForm } from "./decision-form";

// /approvals/{번호} — 기안서 한 장. 대기 중이면 아래에서 바로 결재한다.
export default function RequestPage({
  params,
  searchParams,
}: PageProps<"/approvals/[id]">) {
  return (
    <main className="flex-1 overflow-y-auto bg-muted">
      <div className="mx-auto flex max-w-3xl flex-col gap-4 p-8">
        <Link
          href="/approvals"
          className="self-start text-sm text-muted-foreground hover:text-primary"
        >
          ← 결재함
        </Link>
        <Suspense
          fallback={
            <p className="text-sm text-muted-foreground">불러오는 중…</p>
          }
        >
          <RequestDocument params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function RequestDocument({
  params,
  searchParams,
}: PageProps<"/approvals/[id]">) {
  const { id } = await params;
  const { failed } = await searchParams; // 자동 승인에 실패하고 넘어온 경우
  if (!/^\d+$/.test(id)) notFound();

  const email = await requireUserEmail();
  const found = getEventRequest(email, Number(id));
  if (!found) notFound();
  const { request } = found;
  const name = found.drafter ?? email;
  const account = getAccountOf(email, request.accountId);
  const canApprove = !!account && canWriteCalendar(account);

  return (
    <>
      <article className="rounded-lg border bg-card p-8">
        <header className="mb-6 flex items-start justify-between gap-6">
          <div className="flex flex-col items-start gap-2">
            <h1 className="text-2xl font-bold tracking-[0.2em]">일정 기안서</h1>
            <p className="text-xs text-muted-foreground tabular-nums">
              {documentNo(request)}
            </p>
            <StatusBadge status={request.status} />
          </div>
          {/* 결재란 */}
          <div className="flex shrink-0 border text-center text-xs">
            <StampBox role="기안" name={name} date={request.createdAt}>
              기안
            </StampBox>
            <StampBox role="결재" name={name} date={request.decidedAt}>
              {request.status === "pending" ? null : STATUSES[request.status]}
            </StampBox>
          </div>
        </header>

        <dl className="border-t">
          <Row label="구분">{CATEGORIES[request.category]}</Row>
          <Row label="제목">{request.title}</Row>
          <Row label="일시">{formatPeriod(request)}</Row>
          <Row label="장소">{request.location || "-"}</Row>
          <Row label="기안 사유">{request.reason}</Row>
          {request.comment && <Row label="결재 의견">{request.comment}</Row>}
        </dl>

        {request.status === "approved" && request.googleEventUrl && (
          <a
            href={request.googleEventUrl}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "outline", className: "mt-6" })}
          >
            <CalendarCheck />
            Google Calendar에서 보기
          </a>
        )}
        {request.status === "rejected" && (
          <Link
            href={`/approvals/new?from=${request.id}`}
            className={buttonVariants({ variant: "outline", className: "mt-6" })}
          >
            <RotateCcw />
            고쳐서 다시 기안
          </Link>
        )}
      </article>

      {request.status === "pending" && !canApprove && (
        <section className="flex items-center justify-between gap-4 rounded-lg border bg-card p-6">
          <p className="text-sm">
            캘린더에 일정을 등록할 권한이 아직 없어요. Google에서 허용하고
            돌아오면 승인할 수 있어요.
          </p>
          <ReconnectButton
            redirectTo={`/approvals/${request.id}`}
            className={buttonVariants({ size: "lg" })}
          >
            Google 권한 허용하기
          </ReconnectButton>
        </section>
      )}
      {request.status === "pending" && (
        <DecisionForm
          id={request.id}
          autoApproveFailed={failed === "1"}
          canApprove={canApprove}
        />
      )}
    </>
  );
}

// 결재란 한 칸: 직책 / 도장 / 이름·날짜
function StampBox({
  role,
  name,
  date,
  children,
}: {
  role: string;
  name: string;
  date: Date | null;
  children: ReactNode;
}) {
  return (
    <div className="w-24 not-last:border-r">
      <p className="border-b bg-muted py-1 font-medium">{role}</p>
      <div className="flex h-16 items-center justify-center">
        {children && (
          <span
            className={cn(
              "flex size-12 -rotate-12 items-center justify-center rounded-full border-2 text-sm font-bold",
              children === "반려"
                ? "border-muted-foreground text-muted-foreground"
                : "border-red-700 text-red-700",
            )}
          >
            {children}
          </span>
        )}
      </div>
      <p className="truncate border-t px-1 py-1">{name}</p>
      <p className="h-5 text-[11px] text-muted-foreground tabular-nums">
        {date && formatStamp(date)}
      </p>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex border-b text-sm">
      <dt className="w-28 shrink-0 bg-muted px-4 py-3 font-medium">{label}</dt>
      <dd className="min-w-0 flex-1 px-4 py-3 break-words whitespace-pre-wrap">
        {children}
      </dd>
    </div>
  );
}
