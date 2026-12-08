import "server-only";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

// DB 파일 위치. 기본값은 프로젝트의 data/onedesk.db (git에는 안 올라감)
const dbPath = process.env.DATABASE_PATH ?? "data/onedesk.db";

const sqlite = new Database(dbPath);
// 읽기/쓰기를 동시에 해도 덜 막히게 하는 SQLite 권장 설정
sqlite.pragma("journal_mode = WAL");
// SQLite는 기본적으로 외래키 검사를 꺼두므로 켠다
sqlite.pragma("foreign_keys = ON");

// 앱 어디서든 `import { db } from "@/db"`로 쓰는 DB 객체
export const db = drizzle(sqlite, { schema });
