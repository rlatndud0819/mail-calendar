import "server-only";
import { eq } from "drizzle-orm";
import { OAuth2Client } from "google-auth-library";
import { db } from "@/db";
import { connectedAccounts, type ConnectedAccount } from "@/db/schema";

// 연결된 Gmail 계정 하나로 Google API를 호출할 수 있는 "인증된 클라이언트"를 만든다.
// 액세스 토큰이 만료됐으면 라이브러리가 refresh token으로 알아서 새 토큰을 받아온다.
export function getGoogleClient(account: ConnectedAccount) {
  const client = new OAuth2Client({
    clientId: process.env.AUTH_GOOGLE_ID,
    clientSecret: process.env.AUTH_GOOGLE_SECRET,
  });

  client.setCredentials({
    access_token: account.accessToken,
    refresh_token: account.refreshToken,
    // 라이브러리는 만료 시각을 '밀리초'로 받는다
    expiry_date: account.accessTokenExpiresAt?.getTime(),
  });

  // 새 토큰을 받아오면 DB에도 저장해서, 다음 요청 때 다시 갱신하지 않게 한다.
  client.on("tokens", (tokens) => {
    db.update(connectedAccounts)
      .set({
        accessToken: tokens.access_token ?? account.accessToken,
        accessTokenExpiresAt: tokens.expiry_date
          ? new Date(tokens.expiry_date)
          : account.accessTokenExpiresAt,
        // Google이 드물게 refresh token을 새로 줄 때만 바꾼다
        ...(tokens.refresh_token ? { refreshToken: tokens.refresh_token } : {}),
      })
      .where(eq(connectedAccounts.id, account.id))
      .run();
  });

  return client;
}
