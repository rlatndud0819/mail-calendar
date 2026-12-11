import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAccountOf } from "@/lib/accounts";
import { requireUserEmail } from "@/lib/session";
import { getMessage } from "@/lib/gmail";
import { ComposeForm, type ComposeDefaults } from "./compose-form";

type SearchParams = Promise<{ account?: string; reply?: string }>;

// 주소: /mail/compose?account=1            → 새 메일
//       /mail/compose?account=1&reply=ID   → 그 메일에 답장
// 3단 화면의 오른쪽 칸에 그려진다
export default function ComposePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <p className="p-6 text-sm text-muted-foreground">불러오는 중…</p>
      }
    >
      <Compose searchParams={searchParams} />
    </Suspense>
  );
}

async function Compose({ searchParams }: { searchParams: SearchParams }) {
  const { account: accountId, reply } = await searchParams;
  if (reply && !/^[A-Za-z0-9]+$/.test(reply)) notFound();

  const email = await requireUserEmail();

  const account = getAccountOf(email, Number(accountId));
  if (!account) notFound();

  let defaults: ComposeDefaults = {
    accountId: account.id,
    from: account.email,
    to: "",
    subject: "",
    body: "",
  };

  // 답장이면 원본 메일을 읽어서 받는 사람/제목/인용문을 미리 채운다
  if (reply) {
    const original = await getMessage(account, reply);
    const when =
      original.date?.toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }) ?? "";
    const quoted = (original.text ?? "")
      .split(/\r?\n/)
      .map((line) => `> ${line}`)
      .join("\n");

    defaults = {
      ...defaults,
      to: extractAddress(original.replyTo),
      subject: /^re:/i.test(original.subject)
        ? original.subject
        : `Re: ${original.subject}`,
      body: original.text
        ? `\n\n${when}, ${original.from} 님이 작성:\n${quoted}`
        : "",
      threadId: original.threadId,
      inReplyTo: original.messageIdHeader,
      // 대화 이어붙이기: 원본의 References 뒤에 원본 메일 번호를 붙인다
      references: [original.references, original.messageIdHeader]
        .filter(Boolean)
        .join(" "),
    };
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex h-16 shrink-0 items-center border-b px-6">
        <h1 className="text-lg font-semibold">{reply ? "답장" : "새 메일"}</h1>
      </header>
      <ComposeForm defaults={defaults} />
    </div>
  );
}

// "홍길동 <hong@example.com>" → "hong@example.com"
function extractAddress(from: string) {
  return from.match(/<([^>]+)>/)?.[1] ?? from.trim();
}
