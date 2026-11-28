# How the QUEST backend works

Stack: **Supabase Auth** (who may administer) + **Supabase Storage** (the PDFs) + **Postgres KV table** (thesis records) + one **Edge Function** (`supabase/functions/server/index.tsx`, Hono) that enforces all rules. The browser never touches the data directly; it calls the function.

## 1. The three stores and why
| Store | Holds | Why |
|---|---|---|
| Auth | admin accounts (`app_metadata.role = "admin"`) | passwords/sessions are never hand-rolled |
| Storage bucket `make-23654ec3-theses` (private) | `<thesis-id>/thesis.pdf` | big binaries don't belong in rows; private so files are only reachable through short-lived signed URLs |
| KV `thesis:<id>` | one JSON record per thesis | metadata + status + last check result |

`supabase/reference/schema.sql` shows the same model as real Postgres tables with Row Level Security, if you outgrow KV.

## 2. A thesis record
`title, author, discipline, year, abstract, keywords, filePath, fileName, fileSize` describe the work and file.
Two independent state fields drive the whole UI:
- **`status`**: `active` | `archived` — editorial state. Archive/restore only flips this (plus `archivedAt`). Nothing is deleted, so "Preserved, not removed" holds by construction.
- **`fileStatus`**: `accessible` | `missing` | `error` (+ `checkDetail`, `lastChecked`) — technical state of the PDF.

Keeping them separate is why an archived thesis still shows file-health results.

## 3. Rules (all server-side)
- **Public** `GET /public/theses` returns only `status = active`, and only public fields. `GET /public/theses/:id/file` returns a 5‑minute signed URL, again only for active theses.
- **Admin** routes (`/admin/*`) require a Supabase JWT whose `app_metadata.role === "admin"`. Users can't edit `app_metadata`, so sign-up can't grant admin.
- **First admin**: `POST /setup` creates one admin, then locks itself (`config:admin-exists`). The sign-in screen shows "Create your account" only until that happens.
- **Upload** validates: required fields; `.pdf`; ≤ 25 MB; file starts with `%PDF-`. The file is stored first, then the record is written (a record never points at nothing), then an immediate accessibility check runs.
- **Counts** (Total / Active / Archived / needs attention) are computed from records, never stored, so they can't drift.

## 4. Accessibility check logic
For each thesis the function lists its Storage folder:
- object found with size > 0 → `accessible`
- no object → `missing` ("File not found (404)")
- listing fails or size is 0 → `error` ("Read access denied (403)")

"Run all checks" and per-row "Recheck" call this. Schedule settings live in `config:schedule`; the "Next run" shown is computed from it. To run it automatically, add the `pg_cron` job at the bottom of `schema.sql`.

## 5. Data flow examples
- *Upload*: form → `POST /admin/theses` (multipart) → validate → Storage → KV record → check → list refreshes.
- *Archive*: row action → `POST /admin/theses/:id/archive` → `status="archived"` → disappears from public + Active tab, appears in Archived; Undo calls `/restore`.

## 6. Notes
Sample data (9 theses, including one missing/unreadable file) is seeded on first request. Make is not intended for sensitive data; add real RLS/tables before production use.
