"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { getAccountOf } from "@/lib/accounts";
import { canModifyMail } from "@/lib/gmail";
import { markInboxRead, markMessageRead } from "@/lib/mail-sync";

// 받은편지함의 안 읽은 메일을 전부 읽음으로 바꾼다 (Gmail에도 반영된다).
// 성공하면 null, 실패하면 보여줄 메시지를 돌려준다.
export async function markAllReadAction(
  accountId: number,
): Promise<string | null> {
  const session = await auth();
  if (!session?.user?.email) return "로그인이 필요해요.";
  const account = getAccountOf(session.user.email, Number(accountId));
  if (!account) return "계정을 찾을 수 없어요.";
  if (!canModifyMail(account)) return "메일을 수정할 권한이 없어요.";

  try {
    await markInboxRead(account);
  } catch (error) {
    console.error("[gmail] 모두 읽음 처리 실패:", error);
    return "처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
  }
  revalidatePath("/", "layout"); // 목록, 건수, 홈 화면을 새로 그린다
  return null;
}

// 열어 본 메일 한 통을 읽음으로 바꾼다 (Gmail에도 반영된다).
export async function markReadAction(accountId: number, messageId: string) {
  const session = await auth();
  if (!session?.user?.email) return;
  if (!/^[A-Za-z0-9]+$/.test(String(messageId))) return;
  const account = getAccountOf(session.user.email, Number(accountId));
  if (!account || !canModifyMail(account)) return;

  try {
    await markMessageRead(account, messageId);
  } catch (error) {
    console.error("[gmail] 읽음 처리 실패:", error);
    return;
  }
  revalidatePath("/", "layout");
}
