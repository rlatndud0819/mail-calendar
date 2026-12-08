import { Suspense } from "react";
import { CheckCircle2, Mail } from "lucide-react";

type SearchParams = Promise<{ sent?: string }>;

// /mail — 아직 메일을 고르지 않았을 때 오른쪽 칸
export default function MailHome({ searchParams }: PageProps<"/mail">) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
      <Suspense>
        <SentNotice searchParams={searchParams as SearchParams} />
      </Suspense>
      <Mail className="size-10 opacity-40" />
      <p className="text-sm">왼쪽 목록에서 메일을 선택하세요</p>
    </div>
  );
}

// 메일을 보낸 뒤 /mail?sent=1 로 돌아오면 안내 문구를 띄운다
async function SentNotice({ searchParams }: { searchParams: SearchParams }) {
  const { sent } = await searchParams;
  if (sent !== "1") return null;
  return (
    <p className="mb-4 flex items-center gap-2 rounded-lg bg-green-500/10 px-4 py-2 text-sm text-green-700 dark:text-green-400">
      <CheckCircle2 className="size-4" />
      메일을 보냈어요.
    </p>
  );
}
