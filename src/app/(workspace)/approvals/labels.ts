import type { EventRequest } from "@/db/schema";

// 결재 화면들이 함께 쓰는 이름표와 글자 모양 (서버·브라우저 양쪽에서 쓴다)

export const CATEGORIES: Record<EventRequest["category"], string> = {
  schedule: "일정",
  meeting: "회의",
  outing: "외근·출장",
  leave: "휴가",
  etc: "기타",
};

export const STATUSES: Record<EventRequest["status"], string> = {
  pending: "결재 대기",
  approved: "승인",
  rejected: "반려",
};

// 문서 번호: "일정-2026-0007"
export function documentNo(request: Pick<EventRequest, "id" | "createdAt">) {
  const year = formatStamp(request.createdAt).slice(0, 4);
  return `일정-${year}-${String(request.id).padStart(4, "0")}`;
}

// 도장에 찍는 날짜: "2026.12.13" (한국 시간)
export function formatStamp(date: Date) {
  return new Date(date.getTime() + 9 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10)
    .replaceAll("-", ".");
}

// "12월 15일 (화) 10:00 ~ 11:00", "12월 15일 (화) ~ 12월 17일 (목) · 종일"
export function formatPeriod({
  start,
  end,
  allDay,
}: Pick<EventRequest, "start" | "end" | "allDay">) {
  const [startDay, startTime] = start.split("T");
  const [endDay, endTime] = end.split("T");
  if (allDay) {
    const days =
      startDay === endDay
        ? formatDay(startDay)
        : `${formatDay(startDay)} ~ ${formatDay(endDay)}`;
    return `${days} · 종일`;
  }
  return startDay === endDay
    ? `${formatDay(startDay)} ${startTime} ~ ${endTime}`
    : `${formatDay(startDay)} ${startTime} ~ ${formatDay(endDay)} ${endTime}`;
}

function formatDay(day: string) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("ko-KR", {
    timeZone: "UTC", // 날짜 글자 그대로 읽기 위해 (시차 계산 없음)
    month: "long",
    day: "numeric",
    weekday: "short",
  });
}
