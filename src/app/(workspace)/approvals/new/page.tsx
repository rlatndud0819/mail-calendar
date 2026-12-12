import { Suspense } from "react";
import { getAccountsOf } from "@/lib/accounts";
import { getEventRequest } from "@/lib/event-requests";
import { requireUserEmail } from "@/lib/session";
import { RequestForm, type RequestDefaults } from "./request-form";

// 주소: /approvals/new                         → 빈 기안서
//       /approvals/new?start=2026-12-15        → 달력에서 날짜를 누른 경우
//       /approvals/new?start=2026-12-15T10:00  → 주간 보기에서 시간을 누른 경우
//       /approvals/new?from=3                  → 3번 기안서 내용으로 다시 기안
export default function NewRequestPage({
  searchParams,
}: PageProps<"/approvals/new">) {
  return (
    <main className="flex-1 overflow-y-auto bg-muted">
      <div className="mx-auto max-w-3xl p-8">
        <Suspense
          fallback={
            <p className="text-sm text-muted-foreground">불러오는 중…</p>
          }
        >
          <NewRequest searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function NewRequest({
  searchParams,
}: Pick<PageProps<"/approvals/new">, "searchParams">) {
  const { start, from } = await searchParams;
  const email = await requireUserEmail();
  const [account] = getAccountsOf(email);
  if (!account) {
    return <p className="text-muted-foreground">연결된 Google 계정이 없어요.</p>;
  }

  const previous = from ? getEventRequest(email, Number(from))?.request : null;
  const defaults: RequestDefaults = previous
    ? {
        category: previous.category,
        title: previous.title,
        allDay: previous.allDay,
        ...splitTimes(previous.start, previous.end),
        location: previous.location,
        reason: previous.reason,
      }
    : {
        category: "schedule",
        title: "",
        allDay: false,
        ...defaultTimes(typeof start === "string" ? start : ""),
        location: "",
        reason: "",
      };

  // key: 다른 기안서를 바탕으로 열면 입력칸을 새로 만든다
  return (
    <RequestForm
      key={`${from}-${start}`}
      accountId={account.id}
      calendarEmail={account.email}
      defaults={defaults}
    />
  );
}

function splitTimes(start: string, end: string) {
  const [startDate, startTime = "10:00"] = start.split("T");
  const [endDate, endTime = "11:00"] = end.split("T");
  return { startDate, startTime, endDate, endTime };
}

// 누른 시각부터 1시간. 날짜만 있으면 10시, 아무것도 없으면 오늘(한국 시간) 10시부터.
function defaultTimes(start: string) {
  const today = new Date(Date.now() + 9 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const full = start.length === 10 ? `${start}T10:00` : start;
  const begin = new Date(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(full) ? `${full}Z` : NaN,
  );
  const from = Number.isNaN(begin.getTime())
    ? new Date(`${today}T10:00Z`)
    : begin;
  const to = new Date(from.getTime() + 60 * 60 * 1000);
  return splitTimes(
    from.toISOString().slice(0, 16),
    to.toISOString().slice(0, 16),
  );
}
