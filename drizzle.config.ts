import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./shared/schema.mysql.ts", // o ./shared/schema.mysql.ts según tu estructura real
  out: "./drizzle",
  dialect: "mysql",
  dbCredentials: {
    host: "localhost",
    user: "root",
    database: "emolearn",
  },
});
