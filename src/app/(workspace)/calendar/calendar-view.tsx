"use client";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import listPlugin from "@fullcalendar/react/list";
import formaTheme from "@fullcalendar/react/themes/forma";
import koLocale from "@fullcalendar/react/locales/ko";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/forma/theme.css";
import "@fullcalendar/react/themes/forma/palettes/blue.css";
import "./calendar.css";
import { useState } from "react";
import type { EventSourceFuncInfo } from "@fullcalendar/react";

// 클라이언트 컴포넌트: 달력은 클릭·달 넘기기 등 브라우저에서 반응해야 한다.
export function CalendarView() {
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
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="min-h-0 flex-1">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, listPlugin, formaTheme]}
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
