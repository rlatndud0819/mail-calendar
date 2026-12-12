import "server-only";
import { calendar } from "@googleapis/calendar";
import type { ConnectedAccount, EventRequest } from "@/db/schema";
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

// 일정을 등록할 권한이 있는 계정인지 (권한을 넓히기 전에 로그인했다면 없다)
export function canWriteCalendar(account: ConnectedAccount) {
  return account.scope?.split(" ").includes(CALENDAR_WRITE_SCOPE) ?? false;
}
const CALENDAR_WRITE_SCOPE = "https://www.googleapis.com/auth/calendar.events";

// 승인된 기안서를 기본 캘린더에 등록하고, Google Calendar에서 여는 주소를 돌려준다.
export async function insertEvent(
  account: ConnectedAccount,
  request: EventRequest,
) {
  const api = calendar({ version: "v3", auth: getGoogleClient(account) });
  const time = (value: string) => ({
    dateTime: `${value}:00`,
    timeZone: "Asia/Seoul",
  });

  try {
    const { data } = await api.events.insert({
      calendarId: "primary",
      requestBody: {
        id: request.googleEventId,
        summary: request.title,
        location: request.location || undefined,
        description: request.reason,
        start: request.allDay ? { date: request.start } : time(request.start),
        // Google은 종일 일정의 끝을 "다음날"로 받는다 (끝 날짜는 포함 안 됨)
        end: request.allDay ? { date: nextDay(request.end) } : time(request.end),
      },
    });
    return data.htmlLink ?? null;
  } catch (error) {
    // 409 = 같은 ID의 일정이 이미 있다. 지난번 승인 때 등록까지는 됐다는 뜻이므로 성공으로 본다.
    const e = error as { status?: number; response?: { status?: number } };
    if ((e?.status ?? e?.response?.status) !== 409) throw error;
    const { data } = await api.events.get({
      calendarId: "primary",
      eventId: request.googleEventId,
    });
    return data.htmlLink ?? null;
  }
}

function nextDay(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
