import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  connectedAccounts,
  messages,
  type ConnectedAccount,
} from "@/db/schema";
import {
  fetchMetas,
  gmailApi,
  isNotFound,
  type GmailApi,
  type MailMeta,
  type MailSummary,
} from "./gmail";

// ─────────────────────────────────────────────
// 받은편지함 동기화
//
// 화면은 항상 DB(messages 표)를 읽는다. Gmail에는 "지난번 이후 바뀐 것"만 물어본다.
//
//   처음(또는 기록이 너무 오래됨) → 전체 동기화: 최근 메일 100통을 받아 저장
//   그다음부터                    → 증분 동기화: history API로 바뀐 메일 ID만 받아
//                                   그 메일들만 다시 받아오거나 지운다
//
// DB에는 받은편지함(INBOX 라벨)에 있는 메일만 남긴다.
// ─────────────────────────────────────────────

// 이 시간 안에 다시 요청이 오면 Gmail에 묻지 않고 DB만 읽는다 (새로고침 연타 대비)
const MIN_SYNC_INTERVAL_MS = 30_000;
// 전체 동기화 때 가져올 최근 메일 수
const FULL_SYNC_SIZE = 100;

// 같은 계정 동기화가 동시에 두 번 돌지 않게 (홈 화면 카드들이 한꺼번에 부를 때)
const running = new Map<number, Promise<void>>();

export function syncInbox(account: ConnectedAccount): Promise<void> {
  const last = account.gmailSyncedAt?.getTime() ?? 0;
  if (Date.now() - last < MIN_SYNC_INTERVAL_MS) return Promise.resolve();

  const current = running.get(account.id);
  if (current) return current;

  const job = runSync(account.id).finally(() => running.delete(account.id));
  running.set(account.id, job);
  return job;
}

async function runSync(accountId: number) {
  // 다른 요청이 그사이 동기화했을 수 있으니 최신 상태를 다시 읽는다
  const account = db
    .select()
    .from(connectedAccounts)
    .where(eq(connectedAccounts.id, accountId))
    .get();
  if (!account) return;

  const api = gmailApi(account);
  if (account.gmailHistoryId) {
    try {
      await incrementalSync(api, account.id, account.gmailHistoryId);
      return;
    } catch (error) {
      // 기록 번호가 너무 오래되면(약 1주일) Gmail이 404를 준다 → 처음부터 다시
      if (!isNotFound(error)) throw error;
      console.warn("[mail-sync] 변경 기록이 만료되어 전체 동기화합니다");
    }
  }
  await fullSync(api, account.id);
}

async function fullSync(api: GmailApi, accountId: number) {
  // 목록을 받기 "전"의 기록 번호를 저장해야, 그 사이 온 메일을 다음 증분 때 놓치지 않는다
  const { data: profile } = await api.users.getProfile({ userId: "me" });

  const { data: list } = await api.users.messages.list({
    userId: "me",
    labelIds: ["INBOX"],
    maxResults: FULL_SYNC_SIZE,
  });
  const ids = (list.messages ?? []).map((m) => m.id!).filter(Boolean);
  const { found } = await fetchMetas(api, ids);
  const unreadCount = await fetchUnreadCount(api);

  // 한 번에 저장 (중간에 실패하면 아무것도 안 바뀐다)
  db.transaction((tx) => {
    tx.delete(messages).where(eq(messages.accountId, accountId)).run();
    for (const meta of found) upsert(tx, accountId, meta);
    tx.update(connectedAccounts)
      .set({
        gmailHistoryId: profile.historyId,
        gmailSyncedAt: new Date(),
        gmailUnreadCount: unreadCount,
      })
      .where(eq(connectedAccounts.id, accountId))
      .run();
  });
}

async function incrementalSync(
  api: GmailApi,
  accountId: number,
  startHistoryId: string,
) {
  const changed = new Set<string>(); // 새로 왔거나 라벨이 바뀐 메일
  const deleted = new Set<string>(); // 완전히 삭제된 메일
  let historyId = startHistoryId;
  let pageToken: string | undefined;

  do {
    const { data } = await api.users.history.list({
      userId: "me",
      startHistoryId,
      pageToken,
    });
    for (const h of data.history ?? []) {
      for (const { message } of h.messagesAdded ?? []) changed.add(message!.id!);
      for (const { message } of h.labelsAdded ?? []) changed.add(message!.id!);
      for (const { message } of h.labelsRemoved ?? []) changed.add(message!.id!);
      for (const { message } of h.messagesDeleted ?? []) deleted.add(message!.id!);
    }
    historyId = data.historyId ?? historyId;
    pageToken = data.nextPageToken ?? undefined;
  } while (pageToken);

  for (const id of deleted) changed.delete(id);

  // 바뀐 게 없으면 메일은 다시 받지 않는다 (가장 흔한 경우)
  const { found, missing } = changed.size
    ? await fetchMetas(api, [...changed])
    : { found: [], missing: [] };
  const unreadCount =
    changed.size || deleted.size ? await fetchUnreadCount(api) : undefined;

  db.transaction((tx) => {
    const gone = [...deleted, ...missing];
    for (const meta of found) {
      // 받은편지함에서 빠진 메일(보관·휴지통, 내가 보낸 메일 등)은 DB에서도 뺀다
      if (meta.labelIds.includes("INBOX")) upsert(tx, accountId, meta);
      else gone.push(meta.id);
    }
    if (gone.length) {
      tx.delete(messages)
        .where(
          and(eq(messages.accountId, accountId), inArray(messages.gmailId, gone)),
        )
        .run();
    }
    tx.update(connectedAccounts)
      .set({
        gmailHistoryId: historyId,
        gmailSyncedAt: new Date(),
        ...(unreadCount !== undefined && { gmailUnreadCount: unreadCount }),
      })
      .where(eq(connectedAccounts.id, accountId))
      .run();
  });
}

// 받은편지함의 안 읽은 메일을 전부 읽음으로 바꾼다 (DB에 없는 오래된 메일 포함).
export async function markInboxRead(account: ConnectedAccount) {
  const api = gmailApi(account);

  // 바꾸면서 목록을 넘기면 중간에 빠지는 메일이 생길 수 있어서, ID를 먼저 다 모은다
  const ids: string[] = [];
  let pageToken: string | undefined;
  do {
    const { data } = await api.users.messages.list({
      userId: "me",
      labelIds: ["INBOX", "UNREAD"],
      maxResults: 500,
      pageToken,
    });
    for (const m of data.messages ?? []) if (m.id) ids.push(m.id);
    pageToken = data.nextPageToken ?? undefined;
  } while (pageToken);

  // Gmail은 한 번에 1000통까지 바꿀 수 있다
  for (let i = 0; i < ids.length; i += 1000) {
    const chunk = ids.slice(i, i + 1000);
    await api.users.messages.batchModify({
      userId: "me",
      requestBody: { ids: chunk, removeLabelIds: ["UNREAD"] },
    });
    // 다음 동기화를 기다리지 않고 화면에 바로 보이게 DB도 고친다
    saveAsRead(account.id, chunk);
  }
  await refreshUnreadCount(api, account.id);
}

// 메일 한 통을 읽음으로 바꾼다.
export async function markMessageRead(account: ConnectedAccount, id: string) {
  const api = gmailApi(account);
  await api.users.messages.modify({
    userId: "me",
    id,
    requestBody: { removeLabelIds: ["UNREAD"] },
  });
  saveAsRead(account.id, [id]);
  await refreshUnreadCount(api, account.id);
}

// DB에 저장된 메일을 읽음으로 바꾼다 (받은편지함에 없는 메일이면 아무 일도 없다)
function saveAsRead(accountId: number, ids: string[]) {
  db.update(messages)
    .set({
      unread: false,
      labelIds: sql`trim(replace(' ' || ${messages.labelIds} || ' ', ' UNREAD ', ' '))`,
    })
    .where(
      and(eq(messages.accountId, accountId), inArray(messages.gmailId, ids)),
    )
    .run();
}

async function refreshUnreadCount(api: GmailApi, accountId: number) {
  const unreadCount = await fetchUnreadCount(api);
  db.update(connectedAccounts)
    .set({ gmailUnreadCount: unreadCount })
    .where(eq(connectedAccounts.id, accountId))
    .run();
}

// 받은편지함의 안 읽은 메일 수 (라벨 정보 한 번 조회로 정확한 숫자)
async function fetchUnreadCount(api: GmailApi) {
  const { data } = await api.users.labels.get({ userId: "me", id: "INBOX" });
  return data.messagesUnread ?? 0;
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

function upsert(tx: Tx, accountId: number, meta: MailMeta) {
  const row = {
    threadId: meta.threadId,
    from: meta.from,
    subject: meta.subject,
    snippet: meta.snippet,
    date: meta.date,
    unread: meta.unread,
    labelIds: meta.labelIds.join(" "),
  };
  tx.insert(messages)
    .values({ accountId, gmailId: meta.id, ...row })
    .onConflictDoUpdate({
      target: [messages.accountId, messages.gmailId],
      set: row,
    })
    .run();
}

// ─────────────────────────────────────────────
// 화면에서 쓰는 읽기 함수: 동기화 후 DB에서 읽는다

// 동기화가 실패해도 저장해 둔 메일이 있으면 그걸 보여준다.
// (한 번도 동기화한 적이 없으면 보여줄 게 없으니 에러를 그대로 올린다)
async function syncOrFallback(account: ConnectedAccount) {
  try {
    await syncInbox(account);
  } catch (error) {
    if (!account.gmailHistoryId) throw error;
    console.error("[mail-sync] 동기화 실패, 저장된 메일을 보여줍니다:", error);
  }
}

export async function getInbox(
  account: ConnectedAccount,
  { max = 20, unreadOnly = false }: { max?: number; unreadOnly?: boolean } = {},
): Promise<MailSummary[]> {
  await syncOrFallback(account);

  const rows = db
    .select()
    .from(messages)
    .where(
      and(
        eq(messages.accountId, account.id),
        unreadOnly ? eq(messages.unread, true) : undefined,
      ),
    )
    .orderBy(desc(messages.date))
    .limit(max)
    .all();

  return rows.map((r) => ({
    id: r.gmailId,
    from: r.from,
    subject: r.subject,
    date: r.date,
    snippet: r.snippet,
    unread: r.unread,
  }));
}

export async function getUnreadCount(account: ConnectedAccount) {
  await syncOrFallback(account);
  const row = db
    .select({ count: connectedAccounts.gmailUnreadCount })
    .from(connectedAccounts)
    .where(eq(connectedAccounts.id, account.id))
    .get();
  return row?.count ?? 0;
}
