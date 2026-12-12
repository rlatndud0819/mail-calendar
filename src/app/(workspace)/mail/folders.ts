// 메일 화면의 탭. 주소가 곧 어떤 목록을 볼지 정한다.
export const FOLDERS = {
  inbox: {
    href: "/mail",
    label: "받은편지함",
    empty: "받은편지함이 비어 있어요.",
  },
  unread: {
    href: "/mail/unread",
    label: "안 읽음",
    empty: "안 읽은 메일이 없어요.",
  },
  spam: { href: "/mail/spam", label: "스팸", empty: "스팸메일이 없어요." },
} as const;

export type Folder = keyof typeof FOLDERS;
