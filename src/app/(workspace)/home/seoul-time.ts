// 홈 화면에서 쓰는 날짜 계산. 서버가 어느 나라에 있든 한국 시간 기준으로 계산한다.
const TIME_ZONE = "Asia/Seoul";
const KST_OFFSET = 9 * 60 * 60 * 1000; // 한국은 UTC+9 (서머타임 없음)
const DAY = 24 * 60 * 60 * 1000;

export type Day = {
  key: string; // "2026-12-12"
  start: Date; // 그날 한국 시간 0시
  end: Date; // 다음날 한국 시간 0시
};

// 이번 주 월요일 ~ 일요일, 7일
export function thisWeek(now: Date): Day[] {
  // "한국 시각을 UTC인 척" 바꾸면 getUTC...로 한국 날짜·요일을 읽을 수 있다
  const k = new Date(now.getTime() + KST_OFFSET);
  const sinceMonday = (k.getUTCDay() + 6) % 7; // 월=0 … 일=6
  const monday =
    Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() - sinceMonday) -
    KST_OFFSET;

  return Array.from({ length: 7 }, (_, i) => {
    const start = new Date(monday + i * DAY);
    return {
      key: new Date(start.getTime() + KST_OFFSET).toISOString().slice(0, 10),
      start,
      end: new Date(start.getTime() + DAY),
    };
  });
}

// 일정의 시작/끝 문자열을 Date로. 종일 일정("2026-12-12")은 한국 시간 0시로 본다.
export function parseEventTime(value: string) {
  return new Date(value.length === 10 ? `${value}T00:00:00+09:00` : value);
}

// "10:00" (24시간제)
export function formatTime(date: Date) {
  return date.toLocaleTimeString("ko-KR", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

// "12월 12일 토요일"
export function formatLongDate(date: Date) {
  return date.toLocaleDateString("ko-KR", {
    timeZone: TIME_ZONE,
    month: "long",
    day: "numeric",
    weekday: "long",
  });
}

// 한국 시간 기준 몇 시인지 (인사말 고를 때)
export function seoulHour(date: Date) {
  return new Date(date.getTime() + KST_OFFSET).getUTCHours();
}
