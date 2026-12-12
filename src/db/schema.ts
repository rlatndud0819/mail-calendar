import { sql } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

// 생성 시각/수정 시각: 저장할 때 SQLite가 현재 시각(유닉스 초)을 넣어준다.
const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`)
    .$onUpdate(() => new Date()),
};

// OneDesk에 로그인하는 사람 (지금은 나 한 명).
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  name: text("name"),
  ...timestamps,
});

// 사용자가 연결한 Gmail 계정. 한 사용자가 여러 Gmail을 연결할 수 있다.
export const connectedAccounts = sqliteTable("connected_accounts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  // Google이 계정마다 부여하는 고유 ID (이메일이 바뀌어도 그대로)
  googleSub: text("google_sub").notNull().unique(),
  email: text("email").notNull(),
  // Gmail/Calendar API 호출에 쓰는 토큰
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  accessTokenExpiresAt: integer("access_token_expires_at", {
    mode: "timestamp",
  }),
  // 사용자가 허락한 권한 목록 (공백으로 구분)
  scope: text("scope"),
  // 메일 동기화 상태 (lib/mail-sync.ts)
  // Gmail의 "변경 기록 번호". 다음 동기화 때 이 번호 이후 바뀐 것만 받아온다.
  gmailHistoryId: text("gmail_history_id"),
  // 마지막으로 동기화한 시각. 너무 자주 Gmail을 부르지 않게 하는 데 쓴다.
  gmailSyncedAt: integer("gmail_synced_at", { mode: "timestamp" }),
  // 받은편지함의 안 읽은 메일 수 (동기화할 때 Gmail에서 정확한 숫자를 받아 둔다)
  gmailUnreadCount: integer("gmail_unread_count"),
  ...timestamps,
});

// Gmail에서 받아 저장해 둔 메일 (목록에 필요한 정보만, 본문은 저장하지 않는다)
// 화면은 이 표를 읽고, Gmail에는 "바뀐 것"만 물어본다.
export const messages = sqliteTable(
  "messages",
  {
    accountId: integer("account_id")
      .notNull()
      .references(() => connectedAccounts.id, { onDelete: "cascade" }),
    gmailId: text("gmail_id").notNull(), // Gmail 메일 ID
    threadId: text("thread_id"),
    from: text("from").notNull(),
    subject: text("subject").notNull(),
    snippet: text("snippet").notNull(), // 본문 앞부분 미리보기
    date: integer("date", { mode: "timestamp_ms" }),
    unread: integer("unread", { mode: "boolean" }).notNull(),
    // Gmail 라벨 목록, 공백으로 구분 (예: "INBOX UNREAD CATEGORY_UPDATES")
    labelIds: text("label_ids").notNull(),
    ...timestamps,
  },
  (t) => [
    // 같은 메일 ID라도 계정이 다르면 다른 메일이므로 (계정, 메일 ID)로 구분한다
    primaryKey({ columns: [t.accountId, t.gmailId] }),
    // 받은편지함을 최신순으로 읽을 때 빠르게
    index("messages_account_date_idx").on(t.accountId, t.date),
  ],
);

// 일정 기안서. 승인되면 Google Calendar에 등록된다. (지금은 혼자 쓰므로 올리면 자동 승인)
export const eventRequests = sqliteTable(
  "event_requests",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    // 승인되면 이 계정의 캘린더에 등록한다
    accountId: integer("account_id")
      .notNull()
      .references(() => connectedAccounts.id, { onDelete: "cascade" }),
    category: text("category", {
      enum: ["schedule", "meeting", "outing", "leave", "etc"],
    }).notNull(),
    title: text("title").notNull(),
    allDay: integer("all_day", { mode: "boolean" }).notNull(),
    // 한국 시간 글자 그대로 저장한다. 종일이면 "2026-12-15", 아니면 "2026-12-15T10:00"
    // (종일 일정의 끝 날짜는 "그날까지 포함")
    start: text("start").notNull(),
    end: text("end").notNull(),
    location: text("location").notNull(),
    reason: text("reason").notNull(), // 기안 사유
    status: text("status", { enum: ["pending", "approved", "rejected"] })
      .notNull()
      .default("pending"),
    comment: text("comment"), // 결재 의견 (반려 사유)
    decidedAt: integer("decided_at", { mode: "timestamp" }),
    // Google 일정 ID를 기안할 때 미리 정해 둔다.
    // 승인을 두 번 눌러도 같은 ID라서 일정이 두 개 생기지 않는다.
    googleEventId: text("google_event_id").notNull().unique(),
    googleEventUrl: text("google_event_url"),
    ...timestamps,
  },
  (t) => [index("event_requests_account_status_idx").on(t.accountId, t.status)],
);

export type User = typeof users.$inferSelect;
export type ConnectedAccount = typeof connectedAccounts.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type EventRequest = typeof eventRequests.$inferSelect;
