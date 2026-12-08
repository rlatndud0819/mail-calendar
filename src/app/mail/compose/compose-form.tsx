"use client";

import { useActionState, type ReactNode } from "react";
import { SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { sendMailAction, type SendState } from "./actions";

export type ComposeDefaults = {
  accountId: number;
  from: string;
  to: string;
  subject: string;
  body: string;
  threadId?: string;
  inReplyTo?: string;
  references?: string;
};

// 클라이언트 컴포넌트: "보내는 중…" 표시와 에러 메시지를 위해 브라우저 상태가 필요하다.
export function ComposeForm({ defaults }: { defaults: ComposeDefaults }) {
  // useActionState: 서버 액션의 결과(state)와 실행 중 여부(pending)를 알려준다
  const [state, formAction, pending] = useActionState<SendState, FormData>(
    sendMailAction,
    { error: null },
  );

  return (
    <form action={formAction} className="flex flex-1 flex-col">
      {/* 화면에는 안 보이지만 같이 전송되는 값 */}
      <input type="hidden" name="accountId" value={defaults.accountId} />
      <input type="hidden" name="threadId" value={defaults.threadId ?? ""} />
      <input type="hidden" name="inReplyTo" value={defaults.inReplyTo ?? ""} />
      <input
        type="hidden"
        name="references"
        value={defaults.references ?? ""}
      />

      {/* Gmail처럼 "라벨 + 입력칸"이 한 줄씩, 줄 사이에 구분선 */}
      <Field label="보내는 사람">
        <span className="px-2.5 text-sm text-muted-foreground">
          {defaults.from}
        </span>
      </Field>
      <Field label="받는 사람">
        <Input
          name="to"
          defaultValue={defaults.to}
          placeholder="여러 명은 쉼표로 구분"
          className={bare}
          required
        />
      </Field>
      <Field label="제목">
        <Input
          name="subject"
          defaultValue={defaults.subject}
          className={bare}
        />
      </Field>

      <Textarea
        name="body"
        defaultValue={defaults.body}
        className={`${bare} min-h-80 flex-1 resize-none px-6 py-4 leading-6`}
        autoFocus
      />

      <footer className="flex items-center gap-3 border-t px-6 py-3">
        <Button
          type="submit"
          size="lg"
          disabled={pending}
          className="gap-1.5 px-4"
        >
          <SendHorizontal />
          {pending ? "보내는 중…" : "보내기"}
        </Button>
        {state.error && (
          <p className="text-sm text-destructive">{state.error}</p>
        )}
      </footer>
    </form>
  );
}

// 테두리 없는 입력칸 (줄 구분선이 테두리 역할을 한다)
const bare =
  "rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex h-11 items-center border-b px-6">
      <span className="w-20 shrink-0 text-sm text-muted-foreground">
        {label}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </label>
  );
}
