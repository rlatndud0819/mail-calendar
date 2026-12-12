import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "cn";
import { SenderAvatar } from "@/components/sender-avatar";
import { getAccountsOf } from "@/lib/accounts";
import { listEvents, type CalendarEvent } from "@/lib/calendar";
import { countPending } from "@/lib/event-requests";
import type { MailSummary } from "@/lib/gmail";
import { senderName } from "@/lib/mail-format";
import { getInbox, getUnreadCount } from "@/lib/mail-sync";
import { requireUserEmail } from "@/lib/session";
import {
  formatLongDate,
  formatTime,
  parseEventTime,
  thisWeek,
  type Day,
} from "./seoul-time";

// /home — 출근하면 처음 보는 화면. 인사말 대신 오늘 처리할 일의 건수를 먼저 보여준다.
// ┌──────────────────────────────────────┐
// │ 오늘의 업무 · 오늘 날짜                │
// │ 결재 대기 | 오늘 일정 | 안 읽은 메일     │
// ├──────────────────┬───────────────────┤
// │ 오늘 일정          │ 안 읽은 메일        │
// ├──────────────────┴───────────────────┤
// │ 이번 주 일정 (월~일)                   │
// └──────────────────────────────────────┘
export default function HomePage() {
  return (
    <main className="flex-1 overflow-y-auto bg-muted">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 p-8">
        <Suspense fallback={<DashboardSkeleton />}>
          <Dashboard />
        </Suspense>
      </div>
    </main>
  );
}

async function Dashboard() {
  const email = await requireUserEmail();
  const [account] = getAccountsOf(email);
  if (!account) {
    return <p className="text-muted-foreground">연결된 Google 계정이 없어요.</p>;
  }

  const now = new Date();
  const week = thisWeek(now);
  const today = week.find((d) => d.start <= now && now < d.end)!;

  // 일정·안 읽은 수·안 읽은 메일을 동시에 요청한다.
  // allSettled: 하나가 실패해도 나머지 카드는 보여주기 위해
  const [eventsResult, unreadCountResult, unreadMailsResult] =
    await Promise.allSettled([
      listEvents(account, week[0].start, week[6].end),
      getUnreadCount(account),
      getInbox(account, { max: 5, unreadOnly: true }),
    ]);
  for (const r of [eventsResult, unreadCountResult, unreadMailsResult]) {
    if (r.status === "rejected") console.error("[home] 불러오기 실패:", r.reason);
  }

  const events = eventsResult.status === "fulfilled" ? eventsResult.value : null;
  const unreadCount =
    unreadCountResult.status === "fulfilled" ? unreadCountResult.value : null;
  const unreadMails =
    unreadMailsResult.status === "fulfilled" ? unreadMailsResult.value : null;
  const todayEvents = events ? eventsOn(events, today) : null;

  return (
    <>
      <header className="flex items-baseline justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-tight">오늘의 업무</h1>
        <p className="text-sm text-muted-foreground">{formatLongDate(now)}</p>
      </header>

      <nav
        aria-label="업무 현황"
        className="grid grid-cols-3 divide-x overflow-hidden rounded-lg border bg-card"
      >
        <Stat href="/approvals" label="결재 대기" value={countPending(email)} />
        <Stat
          href="/calendar"
          label="오늘 일정"
          value={todayEvents?.length ?? null}
        />
        <Stat href="/mail/unread" label="안 읽은 메일" value={unreadCount} />
      </nav>

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="오늘 일정" more={{ href: "/calendar", label: "캘린더" }}>
          {todayEvents === null ? (
            <Failed />
          ) : todayEvents.length === 0 ? (
            <Empty>등록된 일정이 없어요.</Empty>
          ) : (
            <ul className="flex flex-col gap-2">
              {todayEvents.map((event) => (
                <li key={event.id}>
                  <EventChip event={event} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="안 읽은 메일"
          more={{ href: "/mail/unread", label: "전체 보기" }}
        >
          {unreadMails === null ? (
            <Failed />
          ) : unreadMails.length === 0 ? (
            <Empty>안 읽은 메일이 없어요.</Empty>
          ) : (
            <ul className="-mx-2 flex flex-col">
              {unreadMails.map((mail) => (
                <li key={mail.id}>
                  <MailRow mail={mail} href={`/mail/${account.id}/${mail.id}`} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="이번 주 일정">
        {events === null ? (
          <Failed />
        ) : (
          <ol className="grid grid-cols-7 gap-2">
            {week.map((day) => (
              <li key={day.key}>
                <WeekDay
                  day={day}
                  events={eventsOn(events, day)}
                  isToday={day === today}
                />
              </li>
            ))}
          </ol>
        )}
      </Card>
    </>
  );
}

// ───────── 작은 조각들 ─────────

function Card({
  title,
  more,
  children,
}: {
  title: string;
  more?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border bg-card p-5">
      <header className="flex items-center gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        {more && (
          <Link
            href={more.href}
            className="ml-auto text-xs text-muted-foreground hover:text-primary"
          >
            {more.label} →
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

// 건수 한 칸. 누르면 그 화면으로 간다. (불러오지 못했으면 "-")
function Stat({
  href,
  label,
  value,
}: {
  href: string;
  label: string;
  value: number | null;
}) {
  return (
    <Link href={href} className="flex flex-col gap-1 px-5 py-4 hover:bg-muted">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-2xl font-semibold tracking-tight tabular-nums">
        {value ?? "-"}
      </span>
    </Link>
  );
}

function EventChip({ event }: { event: CalendarEvent }) {
  const time = event.allDay ? "종일" : formatTime(parseEventTime(event.start));
  return (
    <a
      href={event.url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-3 rounded-md border px-4 py-3 text-sm hover:bg-muted"
    >
      <span className="w-10 shrink-0 font-semibold tabular-nums">{time}</span>
      <span className="truncate font-medium">{event.title}</span>
    </a>
  );
}

function MailRow({ mail, href }: { mail: MailSummary; href: string }) {
  const name = senderName(mail.from);
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-muted"
    >
      <SenderAvatar name={name} className="size-8 text-xs" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="truncate text-xs text-muted-foreground">{mail.subject}</p>
      </div>
    </Link>
  );
}

function WeekDay({
  day,
  events,
  isToday,
}: {
  day: Day;
  events: CalendarEvent[];
  isToday: boolean;
}) {
  const weekday = day.start.toLocaleDateString("ko-KR", {
    timeZone: "Asia/Seoul",
    weekday: "short",
  });
  const date = Number(day.key.slice(8));

  return (
    <div
      className={cn(
        "flex h-full min-h-28 flex-col gap-1.5 rounded-md border p-2.5",
        isToday && "border-primary",
      )}
    >
      <p
        className={cn(
          "text-xs",
          isToday ? "font-bold text-primary" : "text-muted-foreground",
        )}
      >
        {weekday} {date}
      </p>
      {events.slice(0, 2).map((event) => (
        <p
          key={event.id}
          title={event.title}
          className="truncate rounded bg-muted px-1.5 py-1 text-[11px] font-medium"
        >
          {event.title}
        </p>
      ))}
      {events.length > 2 && (
        <p className="text-[11px] text-muted-foreground">
          +{events.length - 2}개 더
        </p>
      )}
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>;
}

function Failed() {
  return (
    <p className="py-6 text-center text-sm text-destructive">
      불러오지 못했어요. 잠시 후 새로고침해 보세요.
    </p>
  );
}

function DashboardSkeleton() {
  const block = "animate-pulse rounded-lg border bg-card";
  return (
    <>
      <div className="h-7 w-32 animate-pulse rounded bg-card" />
      <div className={cn(block, "h-20")} />
      <div className="grid gap-6 md:grid-cols-2">
        <div className={cn(block, "h-56")} />
        <div className={cn(block, "h-56")} />
      </div>
      <div className={cn(block, "h-44")} />
    </>
  );
}

// ───────── 계산 ─────────

// 그날에 걸쳐 있는 일정 (여러 날짜에 걸친 일정은 각 날짜에 모두 나온다)
function eventsOn(events: CalendarEvent[], day: Day) {
  return events.filter((e) => {
    const start = parseEventTime(e.start);
    const end = e.end ? parseEventTime(e.end) : start;
    // 그날 안에 시작했거나, 그날까지 이어지는 일정
    // (끝 시각이 없거나 시작과 같은 일정도 빠지지 않게 두 조건을 함께 본다)
    return start < day.end && (end > day.start || start >= day.start);
  });
}
