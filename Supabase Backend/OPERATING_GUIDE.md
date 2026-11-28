# QUEST – Operating guide

Status check: calling `https://hczsffjitxqvhwzwudfm.supabase.co/functions/v1/make-server-23654ec3/health` currently returns
`NOT_FOUND`, i.e. the backend function is NOT deployed yet. Steps 1–3 fix that. The website itself needs no changes.

## One-time setup

### 1. Create the database table
Supabase dashboard → project `hczsffjitxqvhwzwudfm` → **SQL Editor** → New query → run:

    create table if not exists kv_store_23654ec3 (
      key   text primary key,
      value jsonb not null
    );

(The table is created empty. Sample theses are added automatically on the first request.)

### 2. Deploy the backend function
The function must be named exactly `make-server-23654ec3` (the website calls that URL) and must allow requests
without Supabase's own JWT check (the function checks admin logins itself).

Using the Supabase CLI on your computer (install: https://supabase.com/docs/guides/cli):

    supabase login
    supabase link --project-ref hczsffjitxqvhwzwudfm
    mkdir -p supabase/functions/make-server-23654ec3
    cp supabase/functions/server/index.tsx supabase/functions/server/kv_store.tsx supabase/functions/make-server-23654ec3/
    mv supabase/functions/make-server-23654ec3/index.tsx supabase/functions/make-server-23654ec3/index.ts
    supabase functions deploy make-server-23654ec3 --no-verify-jwt

(If the deploy complains about the `.tsx` import, rename `kv_store.tsx` to `kv_store.ts` and update the import line at the top of `index.ts`.)

No secrets are needed: `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to functions automatically.

### 3. Verify
Open in a browser or run:

    curl https://hczsffjitxqvhwzwudfm.supabase.co/functions/v1/make-server-23654ec3/health
    -> {"status":"ok"}

Then in the dashboard: **Table Editor → kv_store_23654ec3** should fill with `thesis:…` rows after the first
public request, and **Storage** should show the private bucket `make-23654ec3-theses`.

### 4. Create the administrator (do this immediately)
Open the site → footer **Admin Login** (or `#/admin/login`). While no admin exists, the page says
"Create your account". Enter your email + a password of 8+ characters → this account becomes the only
administrator and the setup option disappears. To add/remove admins later: dashboard → Authentication → Users
(an admin needs `"role": "admin"` in **app_metadata**).

## Daily use

| Task | Where | How |
|---|---|---|
| Sign in / out | `#/admin/login` | Email + password. "Sign out" top right. |
| Upload a thesis | Thesis collection → **Upload thesis +** | Fill title, author, year, discipline (required); abstract/keywords optional; choose a PDF ≤ 25 MB; **Upload thesis**. It appears in Active and is checked instantly. |
| Find theses | Thesis collection | Tabs All / Active / Archived, search box, discipline and year filters, paging. |
| Archive | Active tab → row **Archive** | Hidden from the public site; file + details kept. **Undo** in the green bar reverses it. |
| Restore | Archived tab → row **Restore ↗** | Returns it to the public library. |
| Check files | **02 File accessibility** | **Run all checks** for everything, **Recheck** for one row. |
| Read results | same page | Accessible = readable; Missing = file not in storage (re-upload or restore the file); Error = exists but unreadable/empty. Problem rows are listed under **Attention needed**. |
| Change schedule | File accessibility → Scheduled checks → Daily/Weekly | Saves the setting (see below). |

## Make checks run automatically (optional)
The schedule setting is stored, but something must trigger the check. In SQL Editor enable the **pg_cron** and
**pg_net** extensions (Database → Extensions), then run:

    select cron.schedule('thesis-file-check', '0 9 * * *', $$
      select net.http_post(
        url := 'https://hczsffjitxqvhwzwudfm.supabase.co/functions/v1/make-server-23654ec3/admin/checks/run',
        headers := jsonb_build_object('Authorization','Bearer <ADMIN_ACCESS_TOKEN>'));
    $$);

Note: this endpoint requires an admin token. For a long-lived job, create a dedicated admin user and use
a token for it, or ask to have a cron-secret route added.

## Before real use
- Delete the 9 sample theses (Table Editor → delete rows whose key starts `thesis:`, and their files in Storage).
- Records live in a key-value table; `supabase/reference/schema.sql` is the proper-table version for later.
- Logic is explained in `DATABASE.md`.

## Troubleshooting
- `NOT_FOUND` from the function URL → step 2 not done / wrong function name.
- `relation "kv_store_23654ec3" does not exist` in function logs → step 1 not done.
- Sign-in says "Unauthorized" in admin pages → the user lacks `role: admin` in app_metadata.
- Logs: dashboard → Edge Functions → make-server-23654ec3 → Logs.
