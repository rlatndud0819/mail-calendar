"use client";

import { startTransition, useActionState } from "react";
import { Stamp, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { decideAction, type ActionState } from "../actions";

// 결재 의견 + 반려/승인 버튼
export function DecisionForm({
  id,
  canApprove,
  autoApproveFailed,
}: {
  id: number;
  canApprove: boolean;
  autoApproveFailed: boolean;
}) {
  const [state, decide, pending] = useActionState<ActionState, FormData>(
    decideAction,
    { error: null },
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        // 누른 버튼(승인/반려)의 값도 같이 보낸다
        const { submitter } = e.nativeEvent as SubmitEvent;
        const form = new FormData(e.currentTarget, submitter);
        startTransition(() => decide(form));
      }}
      className="flex flex-col gap-3 rounded-lg border bg-card p-6"
    >
      <input type="hidden" name="id" value={id} />
      <label htmlFor="comment" className="text-sm font-semibold">
        결재 의견
      </label>
      <Textarea
        id="comment"
        name="comment"
        maxLength={1000}
        placeholder="반려할 때는 사유를 꼭 적어 주세요"
      />
      {canApprove && autoApproveFailed && !state.error && (
        <p role="alert" className="text-sm text-destructive">
          캘린더에 등록하지 못해서 대기로 남겨 뒀어요. 잠시 후 다시 승인해
          주세요.
        </p>
      )}
      <div className="flex items-center justify-end gap-2">
        {state.error && (
          <p role="alert" className="mr-auto text-sm text-destructive">
            {state.error}
          </p>
        )}
        <Button
          type="submit"
          name="decision"
          value="reject"
          variant="destructive"
          size="lg"
          disabled={pending}
          className="px-4"
        >
          <Undo2 />
          반려
        </Button>
        <Button
          type="submit"
          name="decision"
          value="approve"
          size="lg"
          disabled={pending || !canApprove}
          className="px-4"
        >
          <Stamp />
          {pending ? "처리 중…" : "승인"}
        </Button>
      </div>
    </form>
  );
}
