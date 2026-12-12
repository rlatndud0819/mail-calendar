"use client";

import {
  startTransition,
  useActionState,
  useState,
  type ReactNode,
} from "react";
import { Stamp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { EventRequest } from "@/db/schema";
import { submitRequestAction, type ActionState } from "../actions";
import { CATEGORIES } from "../labels";

export type RequestDefaults = {
  category: EventRequest["category"];
  title: string;
  allDay: boolean;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  location: string;
  reason: string;
};

export function RequestForm({
  accountId,
  calendarEmail,
  defaults,
}: {
  accountId: number;
  calendarEmail: string;
  defaults: RequestDefaults;
}) {
  const [state, submit, pending] = useActionState<ActionState, FormData>(
    submitRequestAction,
    { error: null },
  );
  const [allDay, setAllDay] = useState(defaults.allDay);
  const [startDate, setStartDate] = useState(defaults.startDate);
  const [endDate, setEndDate] = useState(defaults.endDate);

  return (
    <form
      // <form action={…}>을 쓰면 React가 제출 후 입력칸을 비운다.
      // 검사에서 걸렸을 때 쓴 내용이 남아 있도록 직접 제출한다.
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        startTransition(() => submit(form));
      }}
      className="rounded-lg border bg-card p-8"
    >
      <h1 className="text-center text-2xl font-bold tracking-[0.3em]">
        일정 기안서
      </h1>
      <p className="mt-2 mb-6 text-center text-xs text-muted-foreground">
        결재하면 바로 승인되고 {calendarEmail} 캘린더에 등록돼요
      </p>

      <input type="hidden" name="accountId" value={accountId} />

      <div className="border-t">
        <Row label="구분">
          <div className="flex flex-wrap gap-2">
            {Object.entries(CATEGORIES).map(([value, label]) => (
              <label
                key={value}
                className="cursor-pointer rounded-lg border px-3 py-1.5 text-sm has-checked:border-primary has-checked:bg-accent has-checked:font-semibold has-checked:text-accent-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
              >
                <input
                  type="radio"
                  name="category"
                  value={value}
                  defaultChecked={value === defaults.category}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </Row>
        <Row label="제목" htmlFor="title">
          <Input
            id="title"
            name="title"
            defaultValue={defaults.title}
            maxLength={200}
            placeholder="예: 거래처 미팅"
            required
            autoFocus
          />
        </Row>
        <Row label="일시">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <Input
                type="date"
                name="startDate"
                aria-label="시작 날짜"
                value={startDate}
                onChange={(e) => {
                  const next = e.target.value;
                  setStartDate(next);
                  // 시작을 끝보다 뒤로 옮기면 끝 날짜도 따라온다
                  if (next > endDate) setEndDate(next);
                }}
                className="w-36"
                required
              />
              {!allDay && (
                <Input
                  type="time"
                  name="startTime"
                  aria-label="시작 시간"
                  defaultValue={defaults.startTime}
                  className="w-32"
                  required
                />
              )}
            </div>
            <span className="text-muted-foreground">~</span>
            <div className="flex items-center gap-1">
              <Input
                type="date"
                name="endDate"
                aria-label="끝 날짜"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-36"
                required
              />
              {!allDay && (
                <Input
                  type="time"
                  name="endTime"
                  aria-label="끝 시간"
                  defaultValue={defaults.endTime}
                  className="w-32"
                  required
                />
              )}
            </div>
            <label className="flex cursor-pointer items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                name="allDay"
                checked={allDay}
                onChange={(e) => setAllDay(e.target.checked)}
                className="size-4 accent-primary"
              />
              종일
            </label>
          </div>
        </Row>
        <Row label="장소" htmlFor="location">
          <Input
            id="location"
            name="location"
            defaultValue={defaults.location}
            maxLength={200}
            placeholder="선택"
          />
        </Row>
        <Row label="기안 사유" htmlFor="reason">
          <Textarea
            id="reason"
            name="reason"
            defaultValue={defaults.reason}
            maxLength={5000}
            placeholder="이 일정이 필요한 이유"
            className="min-h-32"
            required
          />
        </Row>
      </div>

      <footer className="mt-6 flex items-center justify-end gap-3">
        {state.error && (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        )}
        <Button type="submit" size="lg" disabled={pending} className="px-4">
          <Stamp />
          {pending ? "결재 중…" : "결재하기"}
        </Button>
      </footer>
    </form>
  );
}

// 결재 문서처럼 왼쪽은 회색 항목 이름, 오른쪽은 내용
function Row({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex border-b">
      <label
        htmlFor={htmlFor}
        className="flex w-28 shrink-0 items-center bg-muted px-4 text-sm font-medium"
      >
        {label}
      </label>
      <div className="min-w-0 flex-1 p-3">{children}</div>
    </div>
  );
}
