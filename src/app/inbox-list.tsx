import Link from "next/link";
import type { ConnectedAccount } from "@/db/schema";
import { listInbox, type MailSummary } from "@/lib/gmail";

// 서버 컴포넌트: 서버에서 Gmail API를 호출하고, 결과 목록만 HTML로 보낸다.
// (토큰은 서버에만 있고 브라우저로는 전달되지 않는다)
export async function InboxList({ account }: { account: ConnectedAccount }) {
  let mails: MailSummary[];
  try {
    mails = await listInbox(account);
  } catch (error) {
    console.error("[gmail] 받은편지함 불러오기 실패:", error);
    return (
      <p className="text-sm text-red-500">
        메일을 불러오지 못했어요. 로그아웃 후 다시 로그인해 보세요.
      </p>
    );
  }

  if (mails.length === 0) {
    return <p className="text-sm opacity-60">받은편지함이 비어 있어요.</p>;
  }

  return (
    <ul className="divide-y divide-current/10 rounded-lg border border-current/20">
      {mails.map((mail) => (
        <li key={mail.id}>
          {/* 누르면 메일 본문 페이지로 이동 */}
          <Link
            href={`/mail/${account.id}/${mail.id}`}
            className="flex gap-3 px-4 py-3 text-sm hover:bg-current/5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={`truncate ${mail.unread ? "font-semibold" : "opacity-80"}`}
                >
                  {senderName(mail.from)}
                </span>
                <span className="shrink-0 text-xs opacity-60">
                  {formatDate(mail.date)}
                </span>
              </div>
              <p className={`truncate ${mail.unread ? "font-semibold" : ""}`}>
                {mail.subject}
              </p>
              <p className="truncate opacity-60">{mail.snippet}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// "홍길동 <hong@example.com>" → "홍길동", 이름이 없으면 이메일 주소
function senderName(from: string) {
  const match = from.match(/^\s*"?([^"<]*?)"?\s*<(.+)>\s*$/);
  if (!match) return from;
  return match[1] || match[2];
}

// 오늘 온 메일은 시각, 그 외에는 날짜만 보여준다 (한국 시간 기준)
function formatDate(date: Date | null) {
  if (!date) return "";
  const timeZone = "Asia/Seoul";
  const day = (d: Date) => d.toLocaleDateString("ko-KR", { timeZone });
  if (day(date) === day(new Date())) {
    return date.toLocaleTimeString("ko-KR", {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
    });
  }
  return date.toLocaleDateString("ko-KR", {
    timeZone,
    month: "short",
    day: "numeric",
  });
}
