"use client";

import { useEffect } from "react";
import { markReadAction } from "./actions";

// 화면에는 아무것도 그리지 않고, 메일이 실제로 열렸을 때 읽음으로 바꾼다.
// (서버에서 그릴 때 바꾸면 링크 미리 불러오기만으로도 읽음이 될 수 있어서 브라우저에서 한다)
export function MarkReadOnOpen({
  accountId,
  messageId,
}: {
  accountId: number;
  messageId: string;
}) {
  useEffect(() => {
    // 실패해도 메일을 읽는 데는 지장이 없다. 안 읽음으로 남고, 다음에 열 때 다시 시도한다.
    markReadAction(accountId, messageId).catch(() => {});
  }, [accountId, messageId]);
  return null;
}
