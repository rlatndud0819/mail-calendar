import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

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
  ...timestamps,
});

export type User = typeof users.$inferSelect;
export type ConnectedAccount = typeof connectedAccounts.$inferSelect;
