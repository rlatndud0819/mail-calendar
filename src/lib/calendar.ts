import "server-only";
import { calendar } from "@googleapis/calendar";
import type { ConnectedAccount } from "@/db/schema";
import { getGoogleClient } from "./google";

// 화면(FullCalendar)에 넘길 일정 모양
export type CalendarEvent = {
  id: string;
  title: string;
  start: string; // 종일 일정이면 "2026-12-09", 아니면 "2026-12-09T10:00:00+09:00"
  end?: string;
  allDay: boolean;
  location?: string;
  url?: string; // Google Calendar에서 열기
};

// 기본 캘린더(primary)에서 start~end 사이 일정을 가져온다.
export async function listEvents(
  account: ConnectedAccount,
  start: Date,
  end: Date,
) {
  const api = calendar({ version: "v3", auth: getGoogleClient(account) });
  const { data } = await api.events.list({
    calendarId: "primary",
    timeMin: start.toISOString(),
    timeMax: end.toISOString(),
    // 반복 일정("매주 월요일")을 날짜별 일정으로 펼쳐서 받는다
    singleEvents: true,
    orderBy: "startTime",
    maxResults: 250,
  });

  return (data.items ?? [])
    .filter((e) => e.status !== "cancelled")
    .map((e): CalendarEvent => ({
      id: e.id!,
      title: e.summary || "(제목 없음)",
      // 종일 일정은 date, 시간 있는 일정은 dateTime에 값이 들어 있다
      start: e.start?.dateTime ?? e.start?.date ?? "",
      end: e.end?.dateTime ?? e.end?.date ?? undefined,
      allDay: !e.start?.dateTime,
      location: e.location ?? undefined,
      url: e.htmlLink ?? undefined,
    }));
}
