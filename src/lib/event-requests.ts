import "server-only";
import { randomBytes } from "node:crypto";
import { and, count, desc, eq, getTableColumns } from "drizzle-orm";
import { db } from "@/db";
import {
  connectedAccounts,
  eventRequests,
  users,
  type EventRequest,
} from "@/db/schema";

// ─────────────────────────────────────────────
// 일정 기안서 저장소
//
// 지금은 혼자 쓰므로 기안을 올리면 곧바로 승인한다. 등록에 실패한 것만 대기로 남는다.
//
//   기안(pending) ─승인→ approved : Google Calendar에 등록됨
//                └반려→ rejected : 등록 안 됨. 내용을 고쳐 새로 기안할 수 있다
//
// 모든 읽기는 로그인한 사용자의 기안서만 돌려준다.
// ─────────────────────────────────────────────

const ownedBy = (userEmail: string) => eq(users.email, userEmail);

export function listEventRequests(
  userEmail: string,
  status?: EventRequest["status"],
) {
  return db
    .select(getTableColumns(eventRequests))
    .from(eventRequests)
    .innerJoin(
      connectedAccounts,
      eq(connectedAccounts.id, eventRequests.accountId),
    )
    .innerJoin(users, eq(users.id, connectedAccounts.userId))
    .where(
      and(
        ownedBy(userEmail),
        status ? eq(eventRequests.status, status) : undefined,
      ),
    )
    .orderBy(desc(eventRequests.id))
    .limit(100)
    .all();
}

// 기안서 한 장과 기안자 이름
export function getEventRequest(userEmail: string, id: number) {
  return db
    .select({ request: getTableColumns(eventRequests), drafter: users.name })
    .from(eventRequests)
    .innerJoin(
      connectedAccounts,
      eq(connectedAccounts.id, eventRequests.accountId),
    )
    .innerJoin(users, eq(users.id, connectedAccounts.userId))
    .where(and(ownedBy(userEmail), eq(eventRequests.id, id)))
    .get();
}

export function countPending(userEmail: string) {
  const row = db
    .select({ count: count() })
    .from(eventRequests)
    .innerJoin(
      connectedAccounts,
      eq(connectedAccounts.id, eventRequests.accountId),
    )
    .innerJoin(users, eq(users.id, connectedAccounts.userId))
    .where(and(ownedBy(userEmail), eq(eventRequests.status, "pending")))
    .get();
  return row?.count ?? 0;
}

export type NewEventRequest = Pick<
  EventRequest,
  | "accountId"
  | "category"
  | "title"
  | "allDay"
  | "start"
  | "end"
  | "location"
  | "reason"
>;

export function createEventRequest(values: NewEventRequest) {
  return db
    .insert(eventRequests)
    // Google 일정 ID는 0-9, a-v만 쓸 수 있다 → 16진수 글자는 모두 가능
    .values({ ...values, googleEventId: randomBytes(16).toString("hex") })
    .returning()
    .get();
}

// Google에 등록된 뒤에만 부른다.
export function markApproved(
  id: number,
  comment: string | null,
  googleEventUrl: string | null,
) {
  db.update(eventRequests)
    .set({
      status: "approved",
      comment,
      googleEventUrl,
      decidedAt: new Date(),
    })
    .where(eq(eventRequests.id, id))
    .run();
}

// 아직 대기 중일 때만 반려된다. 이미 처리된 기안서면 false.
export function markRejected(id: number, comment: string) {
  const result = db
    .update(eventRequests)
    .set({ status: "rejected", comment, decidedAt: new Date() })
    .where(and(eq(eventRequests.id, id), eq(eventRequests.status, "pending")))
    .run();
  return result.changes > 0;
}
