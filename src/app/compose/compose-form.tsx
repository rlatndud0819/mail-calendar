"use client";

import { useActionState } from "react";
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

  const input =
    "w-full rounded-lg border border-current/20 bg-transparent px-3 py-2 text-sm outline-none focus:border-current/50";

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {/* 화면에는 안 보이지만 같이 전송되는 값 */}
      <input type="hidden" name="accountId" value={defaults.accountId} />
      <input type="hidden" name="threadId" value={defaults.threadId ?? ""} />
      <input type="hidden" name="inReplyTo" value={defaults.inReplyTo ?? ""} />
      <input
        type="hidden"
        name="references"
        value={defaults.references ?? ""}
      />

      <p className="text-sm opacity-70">보내는 사람: {defaults.from}</p>
      <input
        name="to"
        defaultValue={defaults.to}
        placeholder="받는 사람 (여러 명은 쉼표로 구분)"
        className={input}
        required
      />
      <input
        name="subject"
        defaultValue={defaults.subject}
        placeholder="제목"
        className={input}
      />
      <textarea
        name="body"
        defaultValue={defaults.body}
        rows={14}
        className={`${input} font-sans leading-6`}
        autoFocus
      />

      {state.error && <p className="text-sm text-red-500">{state.error}</p>}

      <button
        disabled={pending}
        className="self-start rounded-full bg-foreground px-5 py-2 text-sm text-background hover:opacity-80 disabled:opacity-50"
      >
        {pending ? "보내는 중…" : "보내기"}
      </button>
    </form>
  );
}
