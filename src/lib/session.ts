import "server-only";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { auth } from "@/auth";

// 로그인한 사용자의 이메일을 돌려준다. 로그인 안 했으면 첫 화면(로그인)으로 보낸다.
// 여러 페이지에서 똑같이 쓰는 "로그인 확인"을 한 곳에 모았다.
export async function requireUserEmail() {
  await io(); // 요청마다 새로 계산 (Auth.js 난수, SQLite 조회)
  const session = await auth();
  if (!session?.user?.email) redirect("/");
  return session.user.email;
}
