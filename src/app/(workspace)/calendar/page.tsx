import { Suspense } from "react";
import { requireUserEmail } from "@/lib/session";
import { CalendarView } from "./calendar-view";

// /calendar — 사이드바 오른쪽 전체를 달력으로 쓴다
export default function CalendarPage() {
  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <Suspense
        fallback={
          <p className="p-6 text-sm text-muted-foreground">불러오는 중…</p>
        }
      >
        <LoggedInCalendar />
      </Suspense>
    </main>
  );
}

// 로그인 확인 후 달력을 보여준다. 일정 데이터는 달력이 /api/calendar/events 로 직접 가져온다.
async function LoggedInCalendar() {
  await requireUserEmail();
  return <CalendarView />;
}
