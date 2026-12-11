import { cn } from "cn";

// 보낸 사람 이름의 첫 글자를 색깔 동그라미에 넣는다 (Gmail처럼).
// 같은 이름은 항상 같은 색이 나오도록 이름으로 색을 고른다.
// (Tailwind는 코드에 "그대로 적힌" 클래스만 만들어 주므로 색 목록을 문자열로 적어둔다)
const COLORS = [
  "bg-blue-100 text-blue-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-violet-100 text-violet-700",
  "bg-cyan-100 text-cyan-700",
  "bg-orange-100 text-orange-700",
  "bg-fuchsia-100 text-fuchsia-700",
];

export function SenderAvatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  // 이름 글자들의 코드값을 더해서 색 목록 중 하나를 고른다
  const sum = [...name].reduce((acc, ch) => acc + ch.codePointAt(0)!, 0);
  return (
    <div
      aria-hidden
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
        COLORS[sum % COLORS.length],
        className,
      )}
    >
      {[...name.trim()][0]?.toUpperCase() ?? "?"}
    </div>
  );
}
