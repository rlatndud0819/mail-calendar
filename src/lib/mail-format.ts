// 메일 목록·홈 화면에서 함께 쓰는 작은 글자 처리 함수

// "홍길동 <hong@example.com>" → "홍길동", 이름이 없으면 이메일 주소
export function senderName(from: string) {
  const match = from.match(/^\s*"?([^"<]*?)"?\s*<(.+)>\s*$/);
  if (!match) return from;
  return match[1] || match[2];
}
