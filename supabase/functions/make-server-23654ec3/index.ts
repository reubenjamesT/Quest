import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js@2";
import * as kv from "./kv_store.tsx";
const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// ─────────────────────────────────────────────────────────────────────────────
// QUEST thesis backend. See /DATABASE.md for the data model walkthrough.
//   kv  thesis:<id>   -> thesis record (metadata + status + file check result)
//   kv  config:schedule -> scheduled check settings
//   kv  config:admin-exists -> flag so /setup can only create the first admin
//   Storage bucket (private)  -> the PDF files themselves
//   Supabase Auth             -> administrator accounts
// ─────────────────────────────────────────────────────────────────────────────
const P = "/make-server-23654ec3";
const BUCKET = "make-23654ec3-theses";
const MAX_BYTES = 25 * 1024 * 1024;

const sb = () =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

let ready: Promise<void> | null = null;
function init() {
  ready ??= (async () => {
    const s = sb();
    const { data } = await s.storage.listBuckets();
    if (!data?.some((b: any) => b.name === BUCKET)) {
      await s.storage.createBucket(BUCKET, { public: false, fileSizeLimit: MAX_BYTES });
    }
    if (!(await kv.get("config:seeded"))) {
      // Demo records only when explicitly requested (set SEED_DEMO=true); production starts empty.
      if (Deno.env.get("SEED_DEMO") === "true") await seed();
      else { await kv.set("config:schedule", { enabled: true, frequency: "daily", hourUtc: 9 }); await kv.set("config:seeded", true); }
    }
  })().catch((e) => { ready = null; throw e; });
  return ready;
}

// Minimal valid one-page PDF used for seeded records.
const tinyPdf = (title: string) =>
  new TextEncoder().encode(
    `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 144]>>endobj\ntrailer<</Root 1 0 R/Info<</Title(${title.replace(/[()\\]/g, "")})>>>>\n%%EOF`,
  );

async function seed() {
  const rows: [string, string, string, number, boolean, boolean][] = [
    ["Rethinking belonging in the inclusive classroom", "Isabella Santos", "Education", 2026, true, false],
    ["Community-led pathways to climate resilience", "Marcus Reyes", "Environmental science", 2026, true, false],
    ["Digital access and the changing world of work", "Sofia Navarro", "Social sciences", 2026, false, false],
    ["Learning beyond the university gates", "Gabriel Cruz", "Education", 2025, true, false],
    ["A local approach to sustainable urban futures", "Elena Mendoza", "Architecture", 2025, true, false],
    ["Mapping local biodiversity through citizen science", "Daniel Lim", "Environmental science", 2025, false, false],
    ["Community health beyond the city", "Patricia Ramos", "Human services", 2025, true, true],
    ["Water security in coastal communities", "Andrea Villanueva", "Environmental science", 2024, true, false],
    ["Language, identity and student belonging", "Rafael Domingo", "Language", 2024, true, false],
  ];
  const s = sb();
  for (const [title, author, discipline, year, hasFile, zeroByte] of rows) {
    const id = crypto.randomUUID();
    const path = `${id}/thesis.pdf`;
    if (hasFile) {
      // zeroByte simulates an unreadable file so the "Error" state can be demonstrated.
      await s.storage.from(BUCKET).upload(path, zeroByte ? new Uint8Array(0) : tinyPdf(title), { contentType: "application/pdf" });
    }
    await kv.set(`thesis:${id}`, {
      id, title, author, discipline, year,
      abstract: "", keywords: [],
      filePath: path, fileName: "thesis.pdf", fileSize: hasFile && !zeroByte ? 210 : 0,
      status: "active", archivedAt: null,
      fileStatus: "accessible", checkDetail: null, lastChecked: null,
      createdAt: new Date().toISOString(),
    });
  }
  await kv.set("config:schedule", { enabled: true, frequency: "daily", hourUtc: 9 });
  await kv.set("config:seeded", true);
  await runChecks();
}

// ── Auth: every /admin route requires a valid Supabase user JWT ─────────────
async function requireAdmin(c: any, next: any) {
  const token = c.req.header("Authorization")?.split(" ")[1];
  if (!token) return c.json({ error: "Unauthorized" }, 401);
  const { data, error } = await sb().auth.getUser(token);
  if (error || !data.user || data.user.app_metadata?.role !== "admin") {
    return c.json({ error: "Unauthorized" }, 401);
  }
  c.set("user", data.user);
  await next();
}
app.use(`${P}/admin/*`, requireAdmin);
app.use(`${P}/*`, async (_c, next) => { await init(); await next(); });

app.get(`${P}/health`, (c) => c.json({ status: "ok" }));

// One-time bootstrap: creates the first administrator, then locks itself.
app.post(`${P}/setup`, async (c) => {
  if (await kv.get("config:admin-exists")) return c.json({ error: "Administrator already exists" }, 403);
  const { email, password } = await c.req.json();
  if (!email || !password || password.length < 8) return c.json({ error: "Email and a password of 8+ characters required" }, 400);
  const { error } = await sb().auth.admin.createUser({
    email, password, email_confirm: true, app_metadata: { role: "admin" },
  });
  if (error) return c.json({ error: error.message }, 400);
  await kv.set("config:admin-exists", true);
  return c.json({ ok: true });
});
app.get(`${P}/setup`, async (c) => c.json({ needsSetup: !(await kv.get("config:admin-exists")) }));

// ── Helpers ─────────────────────────────────────────────────────────────────
const all = async () => (await kv.getByPrefix("thesis:")) as any[];

// Check one file in Storage and record the result on the thesis.
// accessible = object exists and is non-empty; missing = no object; error = exists but unreadable.
async function checkOne(t: any) {
  const [folder, name] = t.filePath.split("/");
  const { data, error } = await sb().storage.from(BUCKET).list(folder, { search: name });
  let fileStatus = "accessible", detail: string | null = null;
  const obj = data?.find((o: any) => o.name === name);
  if (error) { fileStatus = "error"; detail = "Read access denied (403)|Review file permissions."; }
  else if (!obj) { fileStatus = "missing"; detail = "File not found (404)|Verify storage location."; }
  else if (!obj.metadata?.size) { fileStatus = "error"; detail = "Read access denied (403)|Review file permissions."; }
  const next = { ...t, fileStatus, checkDetail: detail, lastChecked: new Date().toISOString() };
  await kv.set(`thesis:${t.id}`, next);
  return next;
}
async function runChecks() {
  const list = await all();
  for (const t of list) await checkOne(t);
  await kv.set("config:last-run", { at: new Date().toISOString(), checked: list.length });
}

function nextRun(sch: any) {
  const n = new Date(); const d = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), sch.hourUtc));
  if (d <= n) d.setUTCDate(d.getUTCDate() + (sch.frequency === "weekly" ? 7 : 1));
  return d.toISOString();
}

const pub = (t: any) => ({ id: t.id, title: t.title, author: t.author, discipline: t.discipline, year: t.year, abstract: t.abstract });

// ── Public (no login): only ACTIVE theses are ever returned ─────────────────
app.get(`${P}/public/theses`, async (c) => {
  const d = c.req.query("discipline");
  const list = (await all()).filter((t) => t.status === "active" && (!d || t.discipline === d));
  list.sort((a, b) => b.year - a.year || b.createdAt.localeCompare(a.createdAt));
  return c.json({ theses: list.slice(0, Number(c.req.query("limit") ?? 50)).map(pub) });
});
// Public read: short-lived signed URL, only for active theses.
app.get(`${P}/public/theses/:id/file`, async (c) => {
  const t = await kv.get(`thesis:${c.req.param("id")}`);
  if (!t || t.status !== "active") return c.json({ error: "Not found" }, 404);
  const { data, error } = await sb().storage.from(BUCKET).createSignedUrl(t.filePath, 300);
  if (error) return c.json({ error: "File unavailable" }, 404);
  return c.json({ url: data.signedUrl });
});

// ── Admin ───────────────────────────────────────────────────────────────────
app.get(`${P}/admin/stats`, async (c) => {
  const list = await all();
  const lastRun = await kv.get("config:last-run");
  const sch = (await kv.get("config:schedule")) ?? { enabled: true, frequency: "daily", hourUtc: 9 };
  return c.json({
    total: list.length,
    active: list.filter((t) => t.status === "active").length,
    archived: list.filter((t) => t.status === "archived").length,
    accessible: list.filter((t) => t.fileStatus === "accessible").length,
    missing: list.filter((t) => t.fileStatus === "missing").length,
    error: list.filter((t) => t.fileStatus === "error").length,
    lastRun, schedule: sch, nextRun: sch.enabled ? nextRun(sch) : null,
    disciplines: [...new Set(list.map((t) => t.discipline))].sort(),
  });
});

app.get(`${P}/admin/theses`, async (c) => {
  const { status, q, discipline, year, page = "1", pageSize = "5" } = c.req.query();
  let list = await all();
  if (status) list = list.filter((t) => t.status === status);
  if (discipline) list = list.filter((t) => t.discipline === discipline);
  if (year) list = list.filter((t) => String(t.year) === year);
  if (q) { const n = q.toLowerCase(); list = list.filter((t) => `${t.title} ${t.author}`.toLowerCase().includes(n)); }
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const ps = Number(pageSize), pg = Number(page);
  return c.json({ total: list.length, theses: list.slice((pg - 1) * ps, pg * ps), years: [...new Set((await all()).map((t) => t.year))].sort((a, b) => b - a) });
});

// Upload: validate -> store file -> write record (file first so a record never points at nothing).
app.post(`${P}/admin/theses`, async (c) => {
  const f = await c.req.formData();
  const get = (k: string) => String(f.get(k) ?? "").trim();
  const file = f.get("file") as File | null;
  const title = get("title"), author = get("author"), discipline = get("discipline"), year = Number(get("year"));
  if (!title || !author || !discipline || !year) return c.json({ error: "Title, author, year and discipline are required." }, 400);
  if (!file || typeof file === "string") return c.json({ error: "A PDF file is required." }, 400);
  if (!file.name.toLowerCase().endsWith(".pdf")) return c.json({ error: `${file.name} is not supported. Choose a PDF file up to 25 MB.` }, 400);
  if (file.size > MAX_BYTES) return c.json({ error: `${file.name} is larger than 25 MB.` }, 400);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") return c.json({ error: `${file.name} is not a readable PDF.` }, 400);

  const id = crypto.randomUUID(), path = `${id}/thesis.pdf`;
  const up = await sb().storage.from(BUCKET).upload(path, bytes, { contentType: "application/pdf" });
  if (up.error) return c.json({ error: up.error.message }, 500);
  const rec = {
    id, title, author, discipline, year, abstract: get("abstract"),
    keywords: get("keywords").split(",").map((k) => k.trim()).filter(Boolean),
    filePath: path, fileName: file.name, fileSize: file.size,
    status: "active", archivedAt: null, fileStatus: "accessible", checkDetail: null,
    lastChecked: null, createdAt: new Date().toISOString(),
  };
  await kv.set(`thesis:${id}`, rec);
  return c.json({ thesis: await checkOne(rec) }, 201); // checked immediately after upload
});

// Archive / restore only flip `status`; the file and metadata are never touched.
for (const [action, status] of [["archive", "archived"], ["restore", "active"]] as const) {
  app.post(`${P}/admin/theses/:id/${action}`, async (c) => {
    const t = await kv.get(`thesis:${c.req.param("id")}`);
    if (!t) return c.json({ error: "Not found" }, 404);
    const next = { ...t, status, archivedAt: status === "archived" ? new Date().toISOString() : null };
    await kv.set(`thesis:${t.id}`, next);
    return c.json({ thesis: next });
  });
}

// Scheduler hook: call hourly (pg_cron / external cron) with header `x-cron-secret: $CRON_SECRET`.
// Runs the checks only when the saved schedule (daily/weekly at hourUtc) is due.
app.post(`${P}/cron/run`, async (c) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || c.req.header("x-cron-secret") !== secret) return c.json({ error: "Unauthorized" }, 401);
  const sch = (await kv.get("config:schedule")) ?? { enabled: true, frequency: "daily", hourUtc: 9 };
  const last = await kv.get("config:last-run");
  const now = new Date();
  const periodH = sch.frequency === "weekly" ? 167 : 23;
  const due = sch.enabled && now.getUTCHours() === sch.hourUtc &&
    (!last || now.getTime() - new Date(last.at).getTime() >= periodH * 3600_000);
  if (due) await runChecks();
  return c.json({ ran: due });
});

app.post(`${P}/admin/checks/run`, async (c) => { await runChecks(); return c.json({ ok: true }); });
app.post(`${P}/admin/checks/:id`, async (c) => {
  const t = await kv.get(`thesis:${c.req.param("id")}`);
  if (!t) return c.json({ error: "Not found" }, 404);
  return c.json({ thesis: await checkOne(t) });
});
app.put(`${P}/admin/schedule`, async (c) => {
  const { frequency, enabled } = await c.req.json();
  const cur = (await kv.get("config:schedule")) ?? { hourUtc: 9 };
  const next = { ...cur, frequency: frequency === "weekly" ? "weekly" : "daily", enabled: enabled !== false };
  await kv.set("config:schedule", next);
  return c.json({ schedule: next });
});


Deno.serve(app.fetch);
