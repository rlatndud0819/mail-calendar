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
// query에 Gmail 검색어를 넣으면 거른다 (예: "is:unread" → 안 읽은 메일만)
export async function listInbox(
  account: ConnectedAccount,
  { max = 20, query }: { max?: number; query?: string } = {},
) {
  const api = gmail({ version: "v1", auth: getGoogleClient(account) });

  // 1) 메일 ID 목록만 먼저 받는다 (Gmail API는 목록에 내용을 안 준다)
  const list = await api.users.messages.list({
    userId: "me",
    labelIds: ["INBOX"],
    maxResults: max,
    q: query,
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
      data.payload?.headers?.find(
        (h) => h.name?.toLowerCase() === name.toLowerCase(),
      )?.value ?? "";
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

// 받은편지함에서 안 읽은 메일이 몇 통인지 (라벨 정보 한 번 조회로 정확한 숫자를 받는다)
export async function countUnread(account: ConnectedAccount) {
  const api = gmail({ version: "v1", auth: getGoogleClient(account) });
  const { data } = await api.users.labels.get({ userId: "me", id: "INBOX" });
  return data.messagesUnread ?? 0;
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

// ─────────────────────────────────────────────
// 메일 한 통 (본문 포함)

export type MailDetail = {
  id: string;
  threadId: string; // 같은 대화(스레드)로 묶이는 번호
  messageIdHeader: string; // 메일 고유 번호 (답장할 때 "이 메일에 대한 답장"이라고 알려주는 용도)
  references: string;
  replyTo: string; // 답장 받을 주소 (없으면 보낸 사람)
  from: string;
  to: string;
  subject: string;
  date: Date | null;
  // HTML 본문이 있으면 html, 없으면 text에 담긴다 (위험한 HTML 정리는 화면 쪽에서 한다)
  html: string | null;
  text: string | null;
};

type MessagePart = {
  mimeType?: string | null;
  headers?: { name?: string | null; value?: string | null }[] | null;
  body?: { data?: string | null } | null;
  parts?: MessagePart[] | null;
};

export async function getMessage(
  account: ConnectedAccount,
  id: string,
): Promise<MailDetail> {
  const api = gmail({ version: "v1", auth: getGoogleClient(account) });
  const { data } = await api.users.messages.get({
    userId: "me",
    id,
    format: "full",
  });

  const header = (name: string) =>
    data.payload?.headers?.find(
      (h) => h.name?.toLowerCase() === name.toLowerCase(),
    )?.value ?? "";

  const payload = (data.payload ?? {}) as MessagePart;
  const htmlPart = findPart(payload, "text/html");
  const textPart = findPart(payload, "text/plain");

  return {
    id: data.id!,
    threadId: data.threadId ?? "",
    messageIdHeader: header("Message-ID"),
    references: header("References"),
    replyTo: header("Reply-To") || header("From"),
    from: header("From"),
    to: header("To"),
    subject: header("Subject") || "(제목 없음)",
    date: data.internalDate ? new Date(Number(data.internalDate)) : null,
    html: htmlPart ? decodeBody(htmlPart) : null,
    text: textPart ? decodeBody(textPart) : null,
  };
}

// 메일은 여러 조각(part)이 트리처럼 들어 있다. 원하는 종류(text/html 등)를 깊이 우선으로 찾는다.
// (첨부파일 안에 들어 있는 다른 메일까지 뒤지지 않도록 attachment는 건너뛴다)
function findPart(part: MessagePart, mimeType: string): MessagePart | null {
  const disposition = partHeader(part, "Content-Disposition").toLowerCase();
  if (disposition.startsWith("attachment")) return null;
  if (part.mimeType === mimeType && part.body?.data) return part;
  for (const child of part.parts ?? []) {
    const found = findPart(child, mimeType);
    if (found) return found;
  }
  return null;
}

// Gmail은 본문을 base64url로 인코딩해서 준다. 바이트로 되돌린 뒤,
// Content-Type에 적힌 문자 인코딩(utf-8, euc-kr 등)으로 글자로 바꾼다.
function decodeBody(part: MessagePart) {
  const bytes = Buffer.from(part.body!.data!, "base64url");
  const charset =
    partHeader(part, "Content-Type").match(/charset="?([^";\s]+)"?/i)?.[1] ??
    "utf-8";
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    // 모르는 인코딩이면 utf-8로 시도
    return new TextDecoder("utf-8").decode(bytes);
  }
}

function partHeader(part: MessagePart, name: string) {
  return (
    part.headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase())
      ?.value ?? ""
  );
}

// ─────────────────────────────────────────────
// 메일 보내기

export type OutgoingMail = {
  to: string;
  subject: string;
  body: string; // 일반 텍스트
  // 답장일 때만
  threadId?: string;
  inReplyTo?: string;
  references?: string;
};

export async function sendMail(account: ConnectedAccount, mail: OutgoingMail) {
  // 헤더에 줄바꿈이 들어가면 다른 헤더(숨은 참조 등)를 몰래 끼워 넣을 수 있다. 미리 막는다.
  for (const value of [
    mail.to,
    mail.subject,
    mail.inReplyTo,
    mail.references,
  ]) {
    if (value && /[\r\n]/.test(value))
      throw new Error("헤더에 줄바꿈이 들어 있어요");
  }

  // 메일 원문(RFC 2822 형식): "헤더들 + 빈 줄 + 본문"
  const headers = [
    `From: ${account.email}`,
    `To: ${mail.to}`,
    `Subject: ${encodeHeader(mail.subject)}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    ...(mail.inReplyTo ? [`In-Reply-To: ${mail.inReplyTo}`] : []),
    ...(mail.references ? [`References: ${mail.references}`] : []),
  ];
  // 본문은 base64로 (한글이 깨지지 않게), 76자마다 줄바꿈하는 게 메일 규칙
  const body = Buffer.from(mail.body, "utf-8")
    .toString("base64")
    .replace(/.{76}/g, "$&\r\n");
  const raw = `${headers.join("\r\n")}\r\n\r\n${body}`;

  const api = gmail({ version: "v1", auth: getGoogleClient(account) });
  const { data } = await api.users.messages.send({
    userId: "me",
    requestBody: {
      raw: Buffer.from(raw, "utf-8").toString("base64url"),
      threadId: mail.threadId, // 답장이면 같은 대화로 묶인다
    },
  });
  return data.id;
}

// 메일 헤더에는 영어만 쓸 수 있어서, 한글 제목은 "=?UTF-8?B?...?=" 형식으로 감싼다.
function encodeHeader(text: string) {
  if (/^[\x20-\x7e]*$/.test(text)) return text; // 영어/숫자/기호만 있으면 그대로
  return `=?UTF-8?B?${Buffer.from(text, "utf-8").toString("base64")}?=`;
}
