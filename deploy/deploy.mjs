// MaaNikke 静态站点部署脚本 —— Cloudflare Pages 直传 API（无需 wrangler）
// 哈希规则与 wrangler 一致: blake3(base64(内容) + 扩展名).hex.slice(0,32)
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, relative, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { blake3 } from "./blake3test/node_modules/hash-wasm/dist/index.esm.js";

const API = "https://api.cloudflare.com/client/v4";
const TOKEN = process.env.CF_API_TOKEN;
const PROJECT = process.env.CF_PROJECT || "maanikke";
const SITE_DIR = fileURLToPath(new URL("..", import.meta.url));
const IGNORE = new Set([".npm-cache", "node_modules", "deploy", ".git", ".wrangler", ".tmp"]);
const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".gif": "image/gif", ".webp": "image/webp", ".svg": "image/svg+xml",
  ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2",
};

if (!TOKEN) { console.error("缺少 CF_API_TOKEN 环境变量"); process.exit(2); }
const jsonHeaders = { "Content-Type": "application/json" };

async function cf(path, opts = {}, token = TOKEN) {
  const r = await fetch(API + path, { ...opts, headers: { Authorization: `Bearer ${token}`, ...(opts.headers || {}) } });
  const body = await r.json().catch(() => ({}));
  return { status: r.status, body };
}

// 1) Account ID
let accountId = process.env.CF_ACCOUNT_ID || "";
if (!accountId) {
  const { status, body } = await cf("/accounts");
  if (status !== 200 || !body.result?.length) { console.error("获取 Account 失败:", JSON.stringify(body.errors || body).slice(0, 400)); process.exit(1); }
  accountId = body.result[0].id;
  console.log("[1] Account:", accountId, "(", body.result[0].name, ")");
} else console.log("[1] Account:", accountId);

// 2) 项目
const g = await cf(`/accounts/${accountId}/pages/projects/${PROJECT}`);
if (g.status === 200) {
  console.log("[2] 项目已存在:", g.body.result.subdomain);
} else {
  const c = await cf(`/accounts/${accountId}/pages/projects`, { method: "POST", body: JSON.stringify({ name: PROJECT, production_branch: "main" }), headers: jsonHeaders });
  if (c.status !== 200) { console.error("创建项目失败:", JSON.stringify(c.body).slice(0, 400)); process.exit(1); }
  console.log("[2] 项目已创建:", c.body.result.subdomain);
}

// 3) upload-token (JWT)
const ut = await cf(`/accounts/${accountId}/pages/projects/${PROJECT}/upload-token`);
if (ut.status !== 200) { console.error("获取 upload-token 失败:", JSON.stringify(ut.body).slice(0, 400)); process.exit(1); }
const jwt = ut.body.result.jwt;
console.log("[3] JWT 已获取");

// 4) 收集文件，按 wrangler 规则计算 blake3 哈希
const rawFiles = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (IGNORE.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else rawFiles.push(p);
  }
})(SITE_DIR);

const files = [];
for (const p of rawFiles) {
  const buf = readFileSync(p);
  const rel = "/" + relative(SITE_DIR, p).split(sep).join("/");
  const ext = extname(p).substring(1); // 无点扩展名
  const hash = (await blake3(buf.toString("base64") + ext)).slice(0, 32);
  const mime = MIME[extname(p).toLowerCase()] || "application/octet-stream";
  files.push({ path: p, rel, hash, size: buf.length, contentType: mime, ext });
}
console.log(`[4] 文件数: ${files.length}, 总大小: ${(files.reduce((a, f) => a + f.size, 0) / 1024 / 1024).toFixed(2)} MB`);

// 5) check-missing
const { status: cmStatus, body: cmBody } = await cf("/pages/assets/check-missing", {
  method: "POST", headers: jsonHeaders, body: JSON.stringify({ hashes: files.map((f) => f.hash) }),
}, jwt);
if (cmStatus !== 200) { console.error("check-missing 失败:", cmStatus, JSON.stringify(cmBody).slice(0, 400)); process.exit(1); }
const missing = new Set(cmBody.result || []);
const toUpload = files.filter((f) => missing.has(f.hash));
console.log(`[5] 需上传: ${toUpload.length} 个（跳过已缓存 ${files.length - toUpload.length} 个）`);

// 6) assets/upload
const BUCKET_MAX = 40 * 1024 * 1024;
const buckets = [];
let cur = [], curSize = 0;
for (const f of toUpload) {
  if (cur.length && curSize + f.size > BUCKET_MAX) { buckets.push(cur); cur = []; curSize = 0; }
  cur.push(f); curSize += f.size;
}
if (cur.length) buckets.push(cur);
let uploaded = 0;
for (const bucket of buckets) {
  const payload = bucket.map((f) => ({
    key: f.hash,
    value: readFileSync(f.path).toString("base64"),
    metadata: { contentType: f.contentType },
    base64: true,
  }));
  const up = await cf("/pages/assets/upload", { method: "POST", headers: jsonHeaders, body: JSON.stringify(payload) }, jwt);
  if (up.status !== 200) { console.error("assets/upload 失败:", up.status, JSON.stringify(up.body).slice(0, 600)); process.exit(1); }
  uploaded += bucket.length;
  console.log(`[6] 已上传 ${uploaded}/${toUpload.length}`);
}

// 7) upsert-hashes
const uh = await cf("/pages/assets/upsert-hashes", { method: "POST", headers: jsonHeaders, body: JSON.stringify({ hashes: files.map((f) => f.hash) }) }, jwt);
if (uh.status !== 200) console.warn("[7] upsert-hashes 警告:", uh.status, JSON.stringify(uh.body).slice(0, 300));
else console.log("[7] hashes 已登记");

// 8) 创建部署
const manifest = Object.fromEntries(files.map((f) => [f.rel, f.hash]));
const fd = new FormData();
fd.append("manifest", JSON.stringify(manifest));
const dep = await cf(`/accounts/${accountId}/pages/projects/${PROJECT}/deployments`, { method: "POST", body: fd });
if (dep.status !== 200) { console.error("创建部署失败:", dep.status, JSON.stringify(dep.body).slice(0, 800)); process.exit(1); }
const depId = dep.body.result.id;
console.log(`[8] 部署已创建: ${depId}  url=${dep.body.result.url || ""}`);

// 9) 轮询部署状态
for (let i = 0; i < 40; i++) {
  await new Promise((r) => setTimeout(r, 3000));
  const st = await cf(`/accounts/${accountId}/pages/projects/${PROJECT}/deployments/${depId}`);
  const stage = st.body.result?.latest_stage;
  const queued = st.body.result?.stages?.find((s) => s.name === "queued");
  console.log(`[9] 轮询 ${i + 1}: deployStage=${stage?.status || "?"} queued=${queued?.status || "?"}`);
  if (stage?.name === "deploy" && stage?.status === "success" && queued?.status === "success") {
    console.log("    部署完成!");
    break;
  }
  if (stage?.status === "failure") { console.error("    部署失败"); process.exit(1); }
}
console.log("生产 URL: https://" + PROJECT + ".pages.dev");
