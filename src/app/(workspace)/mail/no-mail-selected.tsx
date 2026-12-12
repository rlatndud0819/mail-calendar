import { Mail } from "lucide-react";

export function NoMailSelected() {
  return (
    <div className="flex flex-col items-center gap-3 text-muted-foreground">
      <Mail className="size-10 opacity-40" />
      <p className="text-sm">왼쪽 목록에서 메일을 선택하세요</p>
    </div>
  );
}
