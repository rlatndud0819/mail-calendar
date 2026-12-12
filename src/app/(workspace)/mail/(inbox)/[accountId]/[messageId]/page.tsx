import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Reply } from "lucide-react";
import { SenderAvatar } from "@/components/sender-avatar";
import { buttonVariants } from "@/components/ui/button";
import { getAccountOf } from "@/lib/accounts";
import { canModifyMail, getMessage } from "@/lib/gmail";
import { requireUserEmail } from "@/lib/session";
import { MarkReadOnOpen } from "../../../mark-read-on-open";
import { MailBody } from "./mail-body";

// 주소: /mail/{연결계정 번호}/{Gmail 메일 ID} — 3단 화면의 오른쪽 칸에 그려진다
export default function MailPage({
  params,
}: PageProps<"/mail/[accountId]/[messageId]">) {
  return (
    <Suspense
      fallback={
        <p className="p-6 text-sm text-muted-foreground">메일 불러오는 중…</p>
      }
    >
      <MailView params={params} />
    </Suspense>
  );
}

async function MailView({
  params,
}: Pick<PageProps<"/mail/[accountId]/[messageId]">, "params">) {
  const { accountId, messageId } = await params;
  // Gmail 메일 ID는 영문/숫자뿐이다. 이상한 값은 바로 404
  if (!/^[A-Za-z0-9]+$/.test(messageId)) notFound();

  const email = await requireUserEmail();
  // 내 계정이 아니거나 없는 번호면 404
  const account = getAccountOf(email, Number(accountId));
  if (!account) notFound();

  let mail;
  try {
    mail = await getMessage(account, messageId);
  } catch (error) {
    console.error("[gmail] 메일 불러오기 실패:", error);
    return (
      <p className="p-6 text-sm text-destructive">메일을 불러오지 못했어요.</p>
    );
  }

  const sender = parseSender(mail.from);

  return (
    <article className="flex flex-1 flex-col">
      {mail.unread && canModifyMail(account) && (
        <MarkReadOnOpen accountId={account.id} messageId={mail.id} />
      )}
      <header className="flex flex-col gap-4 border-b px-6 py-5">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-2xl font-semibold leading-snug">
            {mail.subject}
          </h1>
          <Link
            href={`/mail/compose?account=${account.id}&reply=${mail.id}`}
            className={buttonVariants({
              variant: "outline",
              className: "shrink-0 gap-1.5",
            })}
          >
            <Reply />
            답장
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <SenderAvatar name={sender.name} className="size-10" />
          <div className="min-w-0 flex-1 text-sm">
            <p className="truncate">
              <span className="font-medium">{sender.name}</span>
              {sender.address && (
                <span className="text-muted-foreground">
                  {" "}
                  &lt;{sender.address}&gt;
                </span>
              )}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              받는 사람: {mail.to}
            </p>
          </div>
          {mail.date && (
            <time className="shrink-0 text-xs text-muted-foreground">
              {mail.date.toLocaleString("ko-KR", {
                timeZone: "Asia/Seoul",
                month: "long",
                day: "numeric",
                weekday: "short",
                hour: "numeric",
                minute: "2-digit",
              })}
            </time>
          )}
        </div>
      </header>
      <div className="flex flex-1 flex-col p-6">
        {mail.spam && (
          <p className="mb-4 rounded-md border border-destructive/30 px-4 py-3 text-sm text-destructive">
            스팸으로 분류된 메일이에요. 링크나 첨부파일을 열지 마세요. 외부
            이미지는 숨겨 뒀어요.
          </p>
        )}
        <MailBody
          key={mail.id}
          html={mail.html}
          text={mail.text}
          imagesByDefault={!mail.spam}
        />
      </div>
    </article>
  );
}

// "홍길동 <hong@example.com>" → { name: "홍길동", address: "hong@example.com" }
function parseSender(from: string) {
  const match = from.match(/^\s*"?([^"<]*?)"?\s*<(.+)>\s*$/);
  if (!match) return { name: from, address: "" };
  return { name: match[1] || match[2], address: match[1] ? match[2] : "" };
}
