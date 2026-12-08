import { auth } from "@/auth";
import { getAccountsOf } from "@/lib/accounts";
import { listEvents } from "@/lib/calendar";

// GET /api/calendar/events?start=...&end=...
// 브라우저의 달력이 "이 기간 일정 주세요" 하고 부르는 API.
// 달력은 달을 넘길 때마다 새 기간으로 이 주소를 다시 부른다.
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.email) {
    return Response.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  const [account] = getAccountsOf(session.user.email);
  if (!account)
    return Response.json({ error: "연결된 계정이 없어요." }, { status: 404 });

  // 기간 검사: 날짜 형식이 맞고, 너무 긴 기간(100일 초과)은 거절
  const { searchParams } = new URL(request.url);
  const start = new Date(searchParams.get("start") ?? "");
  const end = new Date(searchParams.get("end") ?? "");
  const days = (end.getTime() - start.getTime()) / 86_400_000;
  if (Number.isNaN(days) || days <= 0 || days > 100) {
    return Response.json({ error: "기간이 올바르지 않아요." }, { status: 400 });
  }

  try {
    return Response.json(await listEvents(account, start, end));
  } catch (error) {
    console.error("[calendar] 일정 불러오기 실패:", error);
    return Response.json(
      { error: "일정을 불러오지 못했어요." },
      { status: 502 },
    );
  }
}
