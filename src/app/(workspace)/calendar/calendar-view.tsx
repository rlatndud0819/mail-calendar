"use client";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import listPlugin from "@fullcalendar/react/list";
import formaTheme from "@fullcalendar/react/themes/forma";
import koLocale from "@fullcalendar/react/locales/ko";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/forma/theme.css";
import "@fullcalendar/react/themes/forma/palettes/blue.css";
import "./calendar.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FilePen } from "lucide-react";
import type { EventSourceFuncInfo } from "@fullcalendar/react";
import { buttonVariants } from "@/components/ui/button";

// 클라이언트 컴포넌트: 달력은 클릭·달 넘기기 등 브라우저에서 반응해야 한다.
export function CalendarView() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  // 달력이 화면에 보이는 기간이 바뀔 때마다(달 넘기기 등) 호출된다.
  // 우리 서버의 /api/calendar/events 에 그 기간의 일정을 요청한다.
  async function fetchEvents(info: EventSourceFuncInfo) {
    const params = new URLSearchParams({
      start: info.start.toISOString(),
      end: info.end.toISOString(),
    });
    const res = await fetch(`/api/calendar/events?${params}`);
    if (!res.ok) {
      setError("일정을 불러오지 못했어요.");
      return [];
    }
    setError(null);
    return res.json();
  }

  return (
    <div className="onedesk-calendar flex flex-1 flex-col gap-2 overflow-hidden p-4">
      <div className="flex items-center gap-3">
        {error && <p className="text-sm text-destructive">{error}</p>}
        <p className="ml-auto text-xs text-muted-foreground">
          날짜를 눌러도 기안할 수 있어요
        </p>
        <Link href="/approvals/new" className={buttonVariants()}>
          <FilePen />
          일정 기안
        </Link>
      </div>
      <div className="min-h-0 flex-1">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin, formaTheme]}
          locale={koLocale}
          initialView="dayGridMonth"
          headerToolbar={{
            start: "prev,next today",
            center: "title",
            end: "dayGridMonth,timeGridWeek,listWeek",
          }}
          height="100%"
          dayMaxEvents
          nowIndicator
          events={fetchEvents}
          // 빈 날짜(주간 보기에서는 시간)를 누르면 그 시각으로 기안서를 연다
          // dateStr 예: "2026-12-15" 또는 "2026-12-15T10:00:00+09:00"
          dateClick={(info) =>
            router.push(`/approvals/new?start=${info.dateStr.slice(0, 16)}`)
          }
          // 일정을 누르면 Google Calendar에서 새 탭으로 연다
          eventClick={(info) => {
            info.jsEvent.preventDefault();
            if (info.event.url)
              window.open(info.event.url, "_blank", "noopener");
          }}
        />
      </div>
    </div>
  );
}
