// Boost-X entry program: validates POSTS.json and copies it to the
// output directory unchanged, so the house scorer reads exactly the
// post list that was handed in. Node 22 standard library only.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const here = new URL(".", import.meta.url).pathname;
const postsPath = join(here, "POSTS.json");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

if (!existsSync(postsPath)) {
  console.log("no POSTS.json yet; nothing to hand in");
  process.exit(0);
}

const raw = readFileSync(postsPath, "utf8");
const data: unknown = JSON.parse(raw);
const posts =
  data !== null && typeof data === "object" && "posts" in data
    ? (data as { posts: unknown }).posts
    : null;

if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  console.error("POSTS.json must list between 1 and 4 posts");
  process.exit(1);
}

const seen = new Set<string>();
let account = "";
for (const post of posts) {
  if (typeof post !== "string") {
    console.error("every post must be a URL string");
    process.exit(1);
  }
  const match = post.match(
    /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/,
  );
  if (!match) {
    console.error(`not an X status URL: ${post}`);
    process.exit(1);
  }
  const handle = match[1].toLowerCase();
  if (handle === "makefunai") {
    console.error("posts must not be by @makefunai itself");
    process.exit(1);
  }
  if (account === "") account = handle;
  if (handle !== account) {
    console.error("all posts must come from one X account");
    process.exit(1);
  }
  if (seen.has(post)) {
    console.error(`duplicate post: ${post}`);
    process.exit(1);
  }
  seen.add(post);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(postsPath, join(outDir, "POSTS.json"));
console.log(`handed in ${posts.length} post(s) from @${account}`);
