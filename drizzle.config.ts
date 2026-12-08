import { defineConfig } from "drizzle-kit";

// drizzle-kit(마이그레이션 생성/적용, Studio)이 읽는 설정
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema.ts",
  out: "./drizzle", // 생성된 마이그레이션 SQL이 저장되는 폴더
  dbCredentials: {
    url: process.env.DATABASE_PATH ?? "data/onedesk.db",
  },
});
