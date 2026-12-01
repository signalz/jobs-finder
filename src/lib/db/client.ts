// Database client without the "server-only" guard, so CLI scripts can import it.
// App code should import from "@/lib/db" instead.
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const client = createClient({
  url: process.env.DATABASE_URL ?? "file:./data/jobs.db",
});

export const db = drizzle(client, { schema });
export { schema };
