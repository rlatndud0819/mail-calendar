import type { ReactNode } from "react";
import { getAccountsOf } from "@/lib/accounts";
import { listInbox, type MailSummary } from "@/lib/gmail";
import { requireUserEmail } from "@/lib/session";
import { MailListItem } from "./mail-list-item";

// 가운데 메일 목록. 서버에서 Gmail API를 호출하고 결과만 화면으로 보낸다.
// (토큰은 서버에만 있고 브라우저로는 전달되지 않는다)
export async function InboxList() {
  const email = await requireUserEmail();
  // 지금은 연결된 계정이 하나라서 첫 번째 계정만 보여준다
  const [account] = getAccountsOf(email);
  if (!account) return <Empty>연결된 Gmail 계정이 없어요.</Empty>;

  let mails: MailSummary[];
  try {
    mails = await listInbox(account);
  } catch (error) {
    console.error("[gmail] 받은편지함 불러오기 실패:", error);
    return (
      <Empty>메일을 불러오지 못했어요. 로그아웃 후 다시 로그인해 보세요.</Empty>
    );
  }

  if (mails.length === 0) return <Empty>받은편지함이 비어 있어요.</Empty>;

  return (
    <ul className="divide-y">
      {mails.map((mail) => (
        <li key={mail.id}>
          <MailListItem
            href={`/mail/${account.id}/${mail.id}`}
            sender={senderName(mail.from)}
            subject={mail.subject}
            snippet={mail.snippet}
            date={formatDate(mail.date)}
            unread={mail.unread}
          />
        </li>
      ))}
    </ul>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="p-6 text-center text-sm text-muted-foreground">{children}</p>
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
