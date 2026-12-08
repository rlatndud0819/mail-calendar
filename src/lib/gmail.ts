import "server-only";
import { gmail } from "@googleapis/gmail";
import type { ConnectedAccount } from "@/db/schema";
import { getGoogleClient } from "./google";

// 화면에 필요한 메일 정보만 추린 모양
export type MailSummary = {
  id: string;
  from: string;
  subject: string;
  date: Date | null;
  snippet: string; // 본문 앞부분 미리보기
  unread: boolean;
};

// 받은편지함의 최근 메일 목록을 가져온다.
export async function listInbox(account: ConnectedAccount, max = 20) {
  const api = gmail({ version: "v1", auth: getGoogleClient(account) });

  // 1) 메일 ID 목록만 먼저 받는다 (Gmail API는 목록에 내용을 안 준다)
  const list = await api.users.messages.list({
    userId: "me",
    labelIds: ["INBOX"],
    maxResults: max,
  });
  const ids = (list.data.messages ?? []).map((m) => m.id!).filter(Boolean);

  // 2) 각 메일의 헤더(보낸 사람, 제목, 날짜)만 동시에 받아온다. 본문은 안 받는다.
  const messages = await Promise.all(
    ids.map((id) =>
      api.users.messages.get({
        userId: "me",
        id,
        format: "metadata",
        metadataHeaders: ["From", "Subject", "Date"],
      }),
    ),
  );

  return messages.map(({ data }): MailSummary => {
    const header = (name: string) =>
      data.payload?.headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase())
        ?.value ?? "";
    return {
      id: data.id!,
      from: header("From"),
      subject: header("Subject") || "(제목 없음)",
      date: data.internalDate ? new Date(Number(data.internalDate)) : null,
      snippet: decodeEntities(data.snippet ?? ""),
      unread: data.labelIds?.includes("UNREAD") ?? false,
    };
  });
}

// Gmail은 미리보기 글자를 HTML 기호(&amp; &#39; 등)로 바꿔서 준다. 원래 글자로 되돌린다.
function decodeEntities(text: string) {
  return text
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}
