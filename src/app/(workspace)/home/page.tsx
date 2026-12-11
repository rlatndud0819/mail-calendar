import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "cn";
import { SenderAvatar } from "@/components/sender-avatar";
import { getAccountsOf } from "@/lib/accounts";
import { listEvents, type CalendarEvent } from "@/lib/calendar";
import { countUnread, listInbox, type MailSummary } from "@/lib/gmail";
import { senderName } from "@/lib/mail-format";
import { requireUserEmail } from "@/lib/session";
import {
  formatLongDate,
  formatTime,
  parseEventTime,
  seoulHour,
  thisWeek,
  type Day,
} from "./seoul-time";

// /home — 출근하면 처음 보는 화면 (디자인 시안 A)
// ┌──────────────────────────────────────┐
// │ 좋은 아침이에요 · 오늘 날짜 요약        │
// ├──────────────────┬───────────────────┤
// │ 오늘 일정          │ 안 읽은 메일        │
// ├──────────────────┴───────────────────┤
// │ 이번 주 (월~일)                        │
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
      countUnread(account),
      listInbox(account, { max: 5, query: "is:unread" }),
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

  const summary = [
    formatLongDate(now),
    todayEvents && `일정 ${todayEvents.length}개`,
    unreadCount !== null && `안 읽은 메일 ${unreadCount}통`,
  ].filter(Boolean);

  return (
    <>
      <section>
        <h1 className="text-2xl font-bold tracking-tight">{greeting(now)}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {summary.join(" · ")}
        </p>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="오늘 일정" more={{ href: "/calendar", label: "캘린더" }}>
          {todayEvents === null ? (
            <Failed />
          ) : todayEvents.length === 0 ? (
            <Empty>오늘은 일정이 없어요.</Empty>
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
          count={unreadCount}
          more={{ href: "/mail", label: "받은편지함" }}
        >
          {unreadMails === null ? (
            <Failed />
          ) : unreadMails.length === 0 ? (
            <Empty>모두 읽었어요.</Empty>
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

      <Card title="이번 주">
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
  count,
  more,
  children,
}: {
  title: string;
  count?: number | null;
  more?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/60">
      <header className="flex items-center gap-2">
        <h2 className="font-semibold">{title}</h2>
        {count != null && count > 0 && (
          <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
            {count}
          </span>
        )}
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

function EventChip({ event }: { event: CalendarEvent }) {
  const time = event.allDay ? "종일" : formatTime(parseEventTime(event.start));
  return (
    <a
      href={event.url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-3 rounded-xl bg-accent px-4 py-3 text-sm text-accent-foreground hover:brightness-95"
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
      className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted"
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
        "flex h-full min-h-28 flex-col gap-1.5 rounded-xl p-2.5",
        isToday ? "bg-accent ring-1 ring-primary/30" : "bg-muted",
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
          className="truncate rounded-md bg-card px-1.5 py-1 text-[11px] font-medium shadow-xs"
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
  const block = "animate-pulse rounded-2xl bg-card/70";
  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="h-7 w-48 animate-pulse rounded bg-card/70" />
        <div className="h-4 w-72 animate-pulse rounded bg-card/70" />
      </div>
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

function greeting(now: Date) {
  const hour = seoulHour(now);
  if (hour < 12) return "좋은 아침이에요 👋";
  if (hour < 18) return "좋은 오후예요 👋";
  return "오늘도 수고하셨어요 👋";
}
