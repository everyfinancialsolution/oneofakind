# ONE OF A KIND: handover (2026-12-16)

## Setup
- Static site, about 178 pages, on Hostinger (`domains/oneofakindretro.com/public_html`). Backend: Supabase project `hrhscamynscrkyfqalhd`.
- Source in `site/`; release check in `tools/verify.cjs` (`node tools/verify.cjs --live`).
- Live service worker version: v89. Last live check: 0 blockers, 0 warnings.

## Rules
- Push to GitHub first, then deploy. Back up live files before overwriting.
- Keep the existing theme and layout (light paper background, ink text, red #C73A1F, gold #E8C27A). No dark pages. Targeted patches only.
- Database changes: additive, migration-controlled, with a rollback noted.
- Never commit backend SQL, keys or .env files. No passwords or tokens in chat. No brand logos.
- Confirm before deleting on Hostinger. Keep .htaccess, backend/, README.md, LAUNCH-CHECKLIST.md.
- Nothing public launches until the owner says yes.

## Deploying
- Hostinger connector `hosting_shell_run` (sed, heredoc appends, php, patch). Bump `const V` in `sw.js` each release. Run `hosting_cache_clear` after every deploy. Compare md5 of live files with the repo copy.
- A single simple `curl` of a raw GitHub file onto the server works. Long compound commands got a 403.
- Open PRs with `gh api repos/.../pulls`; GraphQL is blocked.

## Done recently
- Verdaan Gems and Stones premium seller banner; Flagship Store About section.
- Native Off Price page (premium seller Norchester; no items yet).
- Light collection pages; compact light cookie bar.
- Inventory phase 1 (SKU, barcode, quantity, ownership, history, ageing, stock count). Supabase: `inventory_meta`, `inventory_movements`, `inv_save_meta`, `inv_stock_count`. Rollback: drop the two functions and two tables.

## Next phases
1. Inventory: admin multi-warehouse, receiving and inspection, reservations, returns, reconciliation.
2. Seller Central: analytics, CRM, promotions, commissions and payouts.
3. Admin: role-based access, customer and seller management, disputes, audit logs.
4. Dashboards: executive, sales, finance, inventory, CRM, marketing, SEO.
5. CRM: history and notes, follow-ups, segments, campaigns, tickets.
6. SEO: structured data, internal linking, international SEO.

Per module deliver: findings, files, database changes, tests, security notes, deploy steps, rollback.

## Open items
- Owner to read the Flagship About wording ("Rag Houses" is unconfirmed wording).
- Owner to test Seller Central and the Inventory tabs on a real phone with real data.
- Check whether backend/supabase-admin-portal.sql was run in Supabase.

## Prompt to start the next chat
Clone everyfinancialsolution/oneofakind, read HANDOVER.md, then continue the upgrade in phases without stopping to ask between phases. For each phase: inspect the existing files, apply targeted patches only, make additive database changes with a rollback, test on phone and desktop sizes, run node tools/verify.cjs, push to a GitHub branch first, then deploy to Hostinger (backup, sw.js bump, cache clear, md5 check), then tell me what changed. Never change the theme or layout. Start with Phase 1 (inventory: multi-warehouse, receiving and inspection, reservations, returns, reconciliation) and keep going through Seller Central, Admin, Dashboards, CRM and SEO. Pause only for deletes, real-money or account changes, or anything that would launch publicly. At the end of each phase give a short report and update HANDOVER.md.
