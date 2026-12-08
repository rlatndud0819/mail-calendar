import "server-only";
import { and, eq, getTableColumns } from "drizzle-orm";
import { db } from "@/db";
import { connectedAccounts, users } from "@/db/schema";

// 로그인한 사용자(이메일)가 연결한 Gmail 계정 목록
export function getAccountsOf(userEmail: string) {
  return db
    .select(getTableColumns(connectedAccounts))
    .from(connectedAccounts)
    .innerJoin(users, eq(users.id, connectedAccounts.userId))
    .where(eq(users.email, userEmail))
    .all();
}

// 계정 하나를 가져오되, 그 사용자의 계정일 때만 돌려준다.
// (주소창에 남의 계정 번호를 넣어도 열리지 않게)
export function getAccountOf(userEmail: string, accountId: number) {
  return db
    .select(getTableColumns(connectedAccounts))
    .from(connectedAccounts)
    .innerJoin(users, eq(users.id, connectedAccounts.userId))
    .where(and(eq(users.email, userEmail), eq(connectedAccounts.id, accountId)))
    .get();
}
