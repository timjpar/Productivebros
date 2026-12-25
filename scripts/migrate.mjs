import { readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.warn("DATABASE_URL is not set: skipping database setup. The app needs it to run.");
  process.exit(0);
}
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  // Two deploys can build at once; the lock makes them take turns.
  await client.query("begin");
  await client.query("select pg_advisory_xact_lock(7203301)");
  await client.query(await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"));
  await client.query("commit");
  console.log("Database ready.");
} finally {
  await client.end();
}
