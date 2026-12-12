import type { ReactNode } from "react";
import { getAccountsOf } from "@/lib/accounts";
import { listByLabels, type MailSummary } from "@/lib/gmail";
import { senderName } from "@/lib/mail-format";
import { getInbox } from "@/lib/mail-sync";
import { requireUserEmail } from "@/lib/session";
import { FOLDERS, type Folder } from "./folders";
import { MailListItem } from "./mail-list-item";

// 한 번에 보여줄 메일 수 (안 읽음·스팸)
const MAX = 50;

// 메일 목록. 받은편지함은 Gmail과 동기화한 뒤 DB에 저장된 메일을 보여준다.
// DB에는 최근 받은편지함만 있으므로, 안 읽음과 스팸은 Gmail에 직접 물어본다.
// (토큰은 서버에만 있고 브라우저로는 전달되지 않는다)
export async function MailList({ folder }: { folder: Folder }) {
  const email = await requireUserEmail();
  // 지금은 연결된 계정이 하나라서 첫 번째 계정만 보여준다
  const [account] = getAccountsOf(email);
  if (!account) return <Empty>연결된 Gmail 계정이 없어요.</Empty>;

  let mails: MailSummary[];
  try {
    if (folder === "inbox") mails = await getInbox(account);
    else if (folder === "unread")
      mails = await listByLabels(account, ["INBOX", "UNREAD"], MAX);
    else mails = await listByLabels(account, ["SPAM"], MAX);
  } catch (error) {
    console.error(`[gmail] ${FOLDERS[folder].label} 불러오기 실패:`, error);
    return (
      <Empty>메일을 불러오지 못했어요. 로그아웃 후 다시 로그인해 보세요.</Empty>
    );
  }

  if (mails.length === 0) return <Empty>{FOLDERS[folder].empty}</Empty>;

  return (
    <>
      <ul className="divide-y">
        {mails.map((mail) => (
          <li key={mail.id}>
            <MailListItem
              href={`${FOLDERS[folder].href}/${account.id}/${mail.id}`}
              sender={senderName(mail.from)}
              subject={mail.subject}
              snippet={mail.snippet}
              date={formatDate(mail.date)}
              unread={mail.unread}
            />
          </li>
        ))}
      </ul>
      {folder !== "inbox" && mails.length === MAX && (
        <Empty>최근 {MAX}통까지만 보여줘요.</Empty>
      )}
    </>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="p-6 text-center text-sm text-muted-foreground">{children}</p>
  );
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
