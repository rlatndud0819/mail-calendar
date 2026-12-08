import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { io } from "next/cache";
import { auth } from "@/auth";
import { getAccountOf } from "@/lib/accounts";
import { getMessage } from "@/lib/gmail";
import { MailBody } from "./mail-body";

type Params = Promise<{ accountId: string; messageId: string }>;

// 주소: /mail/{연결계정 번호}/{Gmail 메일 ID}
export default function MailPage({ params }: { params: Params }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 bg-background p-8 text-foreground">
      <Link href="/" className="text-sm opacity-70 hover:opacity-100">
        ← 받은편지함
      </Link>
      {/* 주소의 값(params)과 로그인 정보는 요청마다 달라서 Suspense 안에서 읽는다 */}
      <Suspense fallback={<p className="text-sm opacity-50">메일 불러오는 중…</p>}>
        <MailView params={params} />
      </Suspense>
    </main>
  );
}

async function MailView({ params }: { params: Params }) {
  const { accountId, messageId } = await params;
  // Gmail 메일 ID는 영문/숫자뿐이다. 이상한 값은 바로 404
  if (!/^[A-Za-z0-9]+$/.test(messageId)) notFound();

  await io(); // 여기부터 요청마다 새로 계산 (Auth.js 난수, SQLite 조회)
  const session = await auth();
  if (!session?.user?.email) redirect("/");

  // 내 계정이 아니거나 없는 번호면 404
  const account = getAccountOf(session.user.email, Number(accountId));
  if (!account) notFound();

  let mail;
  try {
    mail = await getMessage(account, messageId);
  } catch (error) {
    console.error("[gmail] 메일 불러오기 실패:", error);
    return <p className="text-sm text-red-500">메일을 불러오지 못했어요.</p>;
  }

  return (
    <article className="flex flex-col gap-4">
      <header className="flex flex-col gap-1 border-b border-current/10 pb-4">
        <h1 className="text-xl font-semibold">{mail.subject}</h1>
        <p className="text-sm">{mail.from}</p>
        <p className="text-xs opacity-60">
          받는 사람: {mail.to}
          {mail.date &&
            ` · ${mail.date.toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}`}
        </p>
        <Link
          href={`/compose?account=${account.id}&reply=${mail.id}`}
          className="mt-2 self-start rounded-full border border-current/20 px-4 py-1.5 text-sm hover:bg-current/10"
        >
          답장
        </Link>
      </header>
      <MailBody html={mail.html} text={mail.text} />
    </article>
  );
}
