import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { auth } from "@/auth";
import { getAccountOf } from "@/lib/accounts";
import { getMessage } from "@/lib/gmail";
import { ComposeForm, type ComposeDefaults } from "./compose-form";

type SearchParams = Promise<{ account?: string; reply?: string }>;

// 주소: /compose?account=1            → 새 메일
//       /compose?account=1&reply=ID   → 그 메일에 답장
export default function ComposePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 bg-background p-8 text-foreground">
      <Link href="/" className="text-sm opacity-70 hover:opacity-100">
        ← 받은편지함
      </Link>
      <Suspense fallback={<p className="text-sm opacity-50">불러오는 중…</p>}>
        <Compose searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Compose({ searchParams }: { searchParams: SearchParams }) {
  const { account: accountId, reply } = await searchParams;
  if (reply && !/^[A-Za-z0-9]+$/.test(reply)) notFound();

  await io();
  const session = await auth();
  if (!session?.user?.email) redirect("/");

  const account = getAccountOf(session.user.email, Number(accountId));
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
    <>
      <h1 className="text-xl font-semibold">{reply ? "답장" : "새 메일"}</h1>
      <ComposeForm defaults={defaults} />
    </>
  );
}

// "홍길동 <hong@example.com>" → "hong@example.com"
function extractAddress(from: string) {
  return from.match(/<([^>]+)>/)?.[1] ?? from.trim();
}
