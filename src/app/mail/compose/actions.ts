"use server";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getAccountOf } from "@/lib/accounts";
import { sendMail } from "@/lib/gmail";

// 폼 제출 결과 (실패했을 때 화면에 보여줄 메시지)
export type SendState = { error: string | null };

const EMAIL = /^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/;

// 서버 액션: 브라우저의 폼이 제출되면 서버에서 실행된다.
// 브라우저에서 온 값은 무엇이든 조작될 수 있으니, 전부 여기서 다시 검사한다.
export async function sendMailAction(
  _prev: SendState,
  form: FormData,
): Promise<SendState> {
  const session = await auth();
  if (!session?.user?.email) return { error: "로그인이 필요해요." };

  // 내 계정인지 확인
  const account = getAccountOf(
    session.user.email,
    Number(form.get("accountId")),
  );
  if (!account) return { error: "계정을 찾을 수 없어요." };
  if (!account.scope?.includes("/auth/gmail.send")) {
    return { error: "보내기 권한이 없어요. 로그아웃 후 다시 로그인해 주세요." };
  }

  // 받는 사람: 쉼표로 여러 명, 각각 이메일 형식인지 검사
  const to = String(form.get("to") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (to.length === 0) return { error: "받는 사람을 입력해 주세요." };
  if (to.length > 20) return { error: "받는 사람은 20명까지 가능해요." };
  const invalid = to.find((addr) => !EMAIL.test(addr));
  if (invalid) return { error: `이메일 형식이 아니에요: ${invalid}` };

  const subject = String(form.get("subject") ?? "").trim();
  const body = String(form.get("body") ?? "");
  if (subject.length > 200) return { error: "제목이 너무 길어요." };
  if (body.length > 100_000) return { error: "본문이 너무 길어요." };

  // 답장 정보 (새 메일이면 비어 있다)
  const threadId = String(form.get("threadId") ?? "");
  if (threadId && !/^[A-Za-z0-9]+$/.test(threadId))
    return { error: "잘못된 요청이에요." };

  try {
    await sendMail(account, {
      to: to.join(", "),
      subject,
      body,
      threadId: threadId || undefined,
      inReplyTo: String(form.get("inReplyTo") ?? "") || undefined,
      references: String(form.get("references") ?? "") || undefined,
    });
  } catch (error) {
    console.error("[gmail] 메일 보내기 실패:", error);
    return { error: "메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  // 성공하면 받은편지함으로 이동 (redirect는 try 밖에서 호출해야 한다)
  redirect("/mail?sent=1");
}
