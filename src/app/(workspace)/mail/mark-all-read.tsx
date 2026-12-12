"use client";

import { useState, useTransition } from "react";
import { CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { markAllReadAction } from "./actions";

// 한 번에 되돌릴 방법이 없으므로, 누르면 몇 통인지 보여주고 한 번 더 확인한다.
export function MarkAllRead({
  accountId,
  count,
}: {
  accountId: number;
  count: number;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <>
        <span className="text-muted-foreground">안 읽은 메일 {count}통</span>
        <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>
          <CheckCheck />
          모두 읽음
        </Button>
      </>
    );
  }

  return (
    <div className="flex flex-1 flex-wrap items-center gap-2 text-xs">
      <p role={error ? "alert" : undefined} className="mr-auto">
        {error ?? `${count}통 모두 읽음 처리할까요?`}
      </p>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() => {
          setConfirming(false);
          setError(null);
        }}
      >
        취소
      </Button>
      <Button
        size="sm"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const message = await markAllReadAction(accountId);
            setError(message);
            if (!message) setConfirming(false);
          })
        }
      >
        {pending ? "처리 중…" : "모두 읽음"}
      </Button>
    </div>
  );
}
