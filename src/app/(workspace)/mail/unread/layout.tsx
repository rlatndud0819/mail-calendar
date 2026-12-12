import { MailFrame } from "../mail-frame";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <MailFrame folder="unread">{children}</MailFrame>;
}
