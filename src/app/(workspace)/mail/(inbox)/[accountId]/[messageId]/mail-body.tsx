"use client";

import DOMPurify from "dompurify";
import { ImageIcon, ImageOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMemo, useState, useSyncExternalStore } from "react";

// 클라이언트 컴포넌트: 브라우저에서 실행된다.
// DOMPurify는 브라우저의 HTML 해석기를 쓰기 때문에 여기서 정리한다.
export function MailBody({
  html,
  text,
  imagesByDefault,
}: {
  html: string | null;
  text: string | null;
  imagesByDefault: boolean;
}) {
  // Gmail처럼 이미지는 기본으로 보여준다. 스팸은 열어 본 사실이 보낸 쪽에 알려지지 않게 숨긴다.
  const [showImages, setShowImages] = useState(imagesByDefault);
  // 클라이언트 컴포넌트도 처음엔 서버에서 한 번 그려진다.
  // 서버에는 브라우저 HTML 해석기가 없어서 DOMPurify를 못 쓰므로, 브라우저에서만 본문을 만든다.
  const inBrowser = useSyncExternalStore(
    noopSubscribe,
    () => true, // 브라우저에서의 값
    () => false, // 서버에서의 값
  );

  const srcDoc = useMemo(() => {
    if (!html || !inBrowser) return null;

    // 1차 방어: 스크립트, 이벤트 핸들러(onclick 등), 폼 같은 위험한 요소를 지운다.
    const clean = DOMPurify.sanitize(html, {
      FORBID_TAGS: ["form", "input", "button", "textarea", "select"],
    });

    // 2차 방어: 문서 자체에 보안 정책(CSP)을 건다.
    // - 스크립트는 전부 금지
    // - 외부 이미지는 기본 허용, "이미지 숨기기"를 누르면 막는다 (열람 추적 픽셀 차단용)
    const imgSrc = showImages ? "data: https: http:" : "data:";
    const csp = `default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src ${imgSrc};`;

    return `<!doctype html><html><head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<base target="_blank">
<style>body{margin:0;padding:16px;font-family:sans-serif;color:#111;background:#fff;word-break:break-word}</style>
</head><body>${clean}</body></html>`;
  }, [html, showImages, inBrowser]);

  if (html && !inBrowser) {
    return <p className="text-sm text-muted-foreground">본문 준비 중…</p>;
  }

  if (!srcDoc) {
    // HTML이 없는 메일: 일반 텍스트로 보여준다 (React가 글자를 그대로 출력하므로 안전)
    return (
      <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-6">
        {text ?? "(본문 없음)"}
      </pre>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-2">
      <Button
        variant="ghost"
        size="xs"
        onClick={() => setShowImages((v) => !v)}
        className="self-end text-muted-foreground"
      >
        {showImages ? <ImageOff /> : <ImageIcon />}
        {showImages ? "외부 이미지 숨기기" : "외부 이미지 표시"}
      </Button>
      {/* 3차 방어: sandbox iframe.
          allow-scripts가 없으므로 스크립트가 절대 실행되지 않고,
          allow-same-origin이 없으므로 OneDesk의 쿠키·페이지에 접근할 수 없다.
          링크는 새 탭으로만 열린다. */}
      <iframe
        title="메일 본문"
        sandbox="allow-popups allow-popups-to-escape-sandbox"
        srcDoc={srcDoc}
        className="min-h-[60vh] w-full flex-1 rounded-lg border bg-white"
      />
    </div>
  );
}

// 값이 바뀔 일이 없으니 구독할 것도 없다
function noopSubscribe() {
  return () => {};
}
