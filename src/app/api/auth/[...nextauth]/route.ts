// /api/auth/* 로 들어오는 모든 요청(로그인 시작, Google 콜백, 로그아웃 등)을
// Auth.js가 처리하도록 연결한다.
import { handlers } from "@/auth";

export const { GET, POST } = handlers;
