import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

// .env.local의 ALLOWED_EMAILS를 쉼표로 나눠 목록으로 만든다.
// 예: "a@gmail.com, b@gmail.com" → ["a@gmail.com", "b@gmail.com"]
const allowedEmails = (process.env.ALLOWED_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

export const { handlers, auth, signIn, signOut } = NextAuth({
  // AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET 환경변수는 Auth.js가 자동으로 읽는다.
  providers: [Google],
  callbacks: {
    // Google 로그인이 끝난 직후 호출된다. false를 돌려주면 로그인이 거부된다.
    signIn({ profile }) {
      const email = profile?.email?.toLowerCase();
      return (
        !!email && profile?.email_verified === true && allowedEmails.includes(email)
      );
    },
  },
});
