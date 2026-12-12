import { cn } from "cn";

// 보낸 사람 이름의 첫 글자를 회색 동그라미에 넣는다.
export function SenderAvatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full border bg-muted text-sm font-medium text-muted-foreground",
        className,
      )}
    >
      {[...name.trim()][0]?.toUpperCase() ?? "?"}
    </div>
  );
}
