"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { ConnectedAccount, EventRequest } from "@/db/schema";
import { getAccountOf } from "@/lib/accounts";
import { canWriteCalendar, insertEvent } from "@/lib/calendar";
import {
  createEventRequest,
  getEventRequest,
  markApproved,
  markRejected,
} from "@/lib/event-requests";
import { CATEGORIES } from "./labels";

// 서버 액션은 화면을 거치지 않고도 불릴 수 있으니, 로그인과 값을 전부 여기서 검사한다.
export type ActionState = { error: string | null };

// 결재하기: 기안서를 저장하고 곧바로 승인한다 (혼자 쓰는 앱이라 결재자가 따로 없다).
// 등록에 실패해도 기안서는 대기 상태로 남아서, 기안서 화면에서 다시 승인할 수 있다.
export async function submitRequestAction(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const session = await auth();
  if (!session?.user?.email) return { error: "로그인이 필요해요." };

  const account = getAccountOf(
    session.user.email,
    Number(form.get("accountId")),
  );
  if (!account) return { error: "계정을 찾을 수 없어요." };

  const text = (name: string) => String(form.get(name) ?? "").trim();

  const category = text("category");
  if (!isCategory(category)) return { error: "구분을 선택해 주세요." };

  const title = text("title");
  const location = text("location");
  const reason = text("reason");
  if (!title) return { error: "일정 제목을 입력해 주세요." };
  if (!reason) return { error: "기안 사유를 입력해 주세요." };
  if (title.length > 200) return { error: "제목이 너무 길어요." };
  if (location.length > 200) return { error: "장소가 너무 길어요." };
  if (reason.length > 5000) return { error: "기안 사유가 너무 길어요." };

  const allDay = form.get("allDay") === "on";
  const startDate = text("startDate");
  const endDate = text("endDate");
  const start = allDay ? startDate : `${startDate}T${text("startTime")}`;
  const end = allDay ? endDate : `${endDate}T${text("endTime")}`;
  if (!isValidTime(start, allDay) || !isValidTime(end, allDay)) {
    return { error: "날짜와 시간을 확인해 주세요." };
  }
  // 모양이 같은 글자라서 그대로 비교하면 시간 순서가 된다
  if (allDay ? end < start : end <= start) {
    return { error: "끝나는 시각이 시작보다 늦어야 해요." };
  }

  const request = createEventRequest({
    accountId: account.id,
    category,
    title,
    allDay,
    start,
    end,
    location,
    reason,
  });

  const error = await approve(account, request, null);

  revalidatePath("/", "layout"); // 왼쪽 메뉴의 대기 건수도 새로 그린다
  redirect(`/approvals/${request.id}${error ? "?failed=1" : ""}`);
}

// Google Calendar에 등록하고 승인으로 바꾼다. 실패하면 이유를 돌려주고 대기 상태로 둔다.
async function approve(
  account: ConnectedAccount,
  request: EventRequest,
  comment: string | null,
): Promise<string | null> {
  if (!canWriteCalendar(account)) {
    return "일정 등록 권한이 없어요. 로그아웃 후 다시 로그인해 주세요.";
  }
  // 등록에 성공한 뒤에만 승인으로 바꾼다
  let url: string | null;
  try {
    url = await insertEvent(account, request);
  } catch (error) {
    console.error("[calendar] 일정 등록 실패:", error);
    return "캘린더에 등록하지 못했어요. 잠시 후 다시 승인해 주세요.";
  }
  markApproved(request.id, comment, url);
  return null;
}

// 결재: 승인하면 Google Calendar에 등록하고, 반려하면 사유만 남긴다.
export async function decideAction(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const session = await auth();
  if (!session?.user?.email) return { error: "로그인이 필요해요." };

  const found = getEventRequest(session.user.email, Number(form.get("id")));
  if (!found) return { error: "기안서를 찾을 수 없어요." };
  const { request } = found;
  if (request.status !== "pending") return { error: "이미 결재된 기안서예요." };

  const comment = String(form.get("comment") ?? "").trim();
  if (comment.length > 1000) return { error: "결재 의견이 너무 길어요." };

  const decision = form.get("decision");
  if (decision === "reject") {
    if (!comment) return { error: "반려 사유를 입력해 주세요." };
    if (!markRejected(request.id, comment)) {
      return { error: "이미 결재된 기안서예요." };
    }
  } else if (decision === "approve") {
    const account = getAccountOf(session.user.email, request.accountId);
    if (!account) return { error: "계정을 찾을 수 없어요." };
    const error = await approve(account, request, comment || null);
    if (error) return { error };
  } else {
    return { error: "잘못된 요청이에요." };
  }

  revalidatePath("/", "layout");
  return { error: null };
}

function isCategory(value: string): value is EventRequest["category"] {
  return Object.hasOwn(CATEGORIES, value);
}

// "2026-12-15" 또는 "2026-12-15T10:00" 모양이고, 실제로 있는 날짜인지 (2월 30일 등은 거절)
function isValidTime(value: string, allDay: boolean) {
  const shape = allDay
    ? /^\d{4}-\d{2}-\d{2}$/
    : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
  if (!shape.test(value)) return false;
  const date = new Date(allDay ? `${value}T00:00Z` : `${value}Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
  );
}
