# ONE OF A KIND: full project record (2026-12-16)

Written so this chat can be deleted without losing anything. Read this with HANDOVER.md (short version and next-chat prompt).

## 1. The business and the site
- ONE OF A KIND / ONE OF A KIND RETRO LLC: secondhand and vintage marketplace, https://oneofakindretro.com
- Static site of about 178 HTML pages plus assets (app.js, app.css, i18n.js, seller-central.js, sc-tools.js, admin-portal.js, staff.css, sc-light.css, collection-hero.css and others).
- Hosting: Hostinger account u639979631, folder domains/oneofakindretro.com/public_html. Backend: Supabase project hrhscamynscrkyfqalhd (public publishable key is in assets/backend-config.js; no secret keys ship in the app).
- Company number for all cover photos: +44 7708 213434. Prices in rupees.
- Theme: paper #F5F1E8, ink #16130F, tomato #C73A1F, line #E4DDCE, sand #EDE6D6, gold #E8C27A. Light pages only; no dark bands.

## 2. Where everything lives
- GitHub: everyfinancialsolution/oneofakind (public). Branch claude/site-sync-1216 holds the full site source (site/, tools/, DEPLOY.md, HANDOVER.md, this file). Draft pull request #1. The main branch only has an old zip.
- Live Hostinger: service worker version v89, all files match the GitHub branch.
- Backups on Hostinger, one level above public_html: pwa-backup-1216/ (original seller pages, app.js.pre4, app.js.pre5, v89/ with the files replaced in the last release). Hostinger also keeps daily snapshots.
- Local working copy (may be gone): /home/user/ookretro-site with git tags live-2026-12-15-baseline and live-2026-12-16-1 to -13.
- Release check: node tools/verify.cjs --live loads all pages at 390 and 1366 width. Last result: 178 pages, 0 blockers, 0 warnings.

## 3. Rules and limits to keep
- Preserve the theme, layout, colours and typography. Targeted patches only. Never rebuild the site.
- GitHub first, then Hostinger (backup, bump const V in sw.js, hosting_cache_clear, md5 check).
- Database changes additive, migration-controlled, with a rollback noted.
- Never commit backend SQL, keys or .env files (the repo is public). Never paste passwords or tokens in chat.
- No brand logos or implied affiliation. Do not sign up for accounts or create developer accounts for the owner.
- Confirm before deleting on Hostinger. Keep .htaccess, backend/, README.md, LAUNCH-CHECKLIST.md.
- Nothing public launches until the owner says yes (launch checklist step 12).
- Treat the owner's email as private. Do not show emails openly on pages.
- Hostinger connector: use hosting_shell_run and hosting_files_upload (not hosting_files_generate-upload-url). Hand-pasting long base64 corrupts files. A single simple curl of a raw GitHub file onto the server works; long compound commands got a 403.
- GitHub: GraphQL is blocked. Open pull requests with gh api repos/OWNER/REPO/pulls. The Claude GitHub app must be installed on the repo for pushes to work.

## 4. What was done (all live)
Earlier work:
- Sold archive (sold items are never deleted). One company number and rupee prices.
- Shop pages tidied, home page cleaned (no delivery banner, "World Wide Delivery" in the footer, 4 cards, no dark bands).
- Seller Central works on mobile as an installable app; Admin portal and web app are separately installable too (three manifests and icons).
- Admin, Seller Central and the dashboards share the website theme (staff shell, light sub-pages, courier page restyled).
- Filters drawer fixed; footer links collapse into dropdowns on phones; emails replaced by labels in seller footers.
- Seller Central can list items in any section; bulk listing tools (search, filter, pause, resume, price change, CSV).
- Hostinger cleaned of old files (approved deletes only).

This session (tags 11 to 13, service worker v87 to v89):
- Verdaan Gems and Stones: renamed everywhere; premium verified seller banner on the Gems and Stones page.
- Flagship Store: "About the Flagship Store" section (handpicked by the ONE OF A KIND team from the Ragtrail Processing Hub; Rag Houses card). The wording is Claude's own. Owner has not confirmed what "Rag Houses" means.
- Off Price: new page off-price.html (route off-price), premium verified seller Norchester, liquid-glass hero. The home banner and the top-bar Off Price link now go to this page. Norchester has no items yet, so the page says new drops will appear; the outside website link comes from the admin Off Price setting. Added to sitemap and service worker cache.
- Light collection pages: the Gems and Stones and Vintage pages had dark navy and black hero sections from the original files. Now paper background (assets/collection-hero.css appended block).
- Cookie notice: light, compact, two buttons side by side, sits above the bottom menu (assets/app.css appended block).
- Inventory phase 1 in Seller Central (assets/sc-tools.js): Stock button per item (SKU, barcode, quantity, cost, note; admins also set seller or platform ownership), search by SKU and barcode, History tab, Ageing tab (0-30, 31-60, 61-90, 90+ days, CSV export), Stock count tab (records differences).
- Supabase migration inventory_phase1_meta_movements (applied to the live database): tables inventory_meta and inventory_movements (row-level security; owner or admin can read; writes only through functions), functions inv_save_meta and inv_stock_count (security definer, owner or admin only, platform ownership admin only, admin actions logged through admin_log_add). Rollback: drop function inv_stock_count(jsonb); drop function inv_save_meta(bigint,text,text,text,integer,integer,text); drop table inventory_movements; drop table inventory_meta;
- Tested on a mock backend (no page errors; save, history, ageing and count work). Not yet tested against the real database through the page.

## 5. What was about to be done (the upgrade brief from the owner)
Rule: improve and extend; never disturb the existing theme and layout. For every module deliver: current-state findings, proposed improvements, exact files, database changes, feature list, test results, security notes, deploy steps, rollback steps.

Phases, in order:
1. Inventory (continue): multi-warehouse, receiving and inspection, reservations, returns, stock reconciliation, seller versus platform ownership, full audit trail. The warehouse tables (warehouse_locations, warehouse_items) already exist and have an admin-only receive-and-move tab.
2. Seller Central: dashboard, bulk listing, orders and fulfilment, shipping labels, finance, commissions and payouts, promotions, analytics, seller CRM.
3. Admin portal: role-based access, executive controls, customer and seller management, catalogue, warehouse operations, orders, finance and reconciliation, CRM, disputes, marketing, international configuration, reports and audit logs.
4. Dashboards: executive, sales, finance, seller performance, inventory, warehouse, CRM, marketing, SEO, international.
5. CRM: customer lifecycle, seller onboarding, leads, communication history, follow-ups, segmentation, campaigns, support tickets, retention. (There is no separate CRM page today; CRM means the admin console tools.)
6. Search and organic growth: technical, on-page, entity, semantic, AEO, GEO, local and international SEO; product and category SEO; image and video SEO; structured data; keyword tracking; internal linking; search analytics.
Quality for every module: keep existing features working, validation and error handling, secure role permissions, mobile responsive, fast, tests, audit logs for sensitive actions, rollback plan.

Smaller open items from earlier:
- Customer and seller history and notes and follow-ups in the admin console.
- Home page items noted but not fixed: Browse-by-category gap, trust grid on phone, Shop by style last row, Filters More row.
- Shop layout in a Buywander-style (keeping the current theme).

## 6. What the owner still needs to do
- Read the Flagship About wording and say what "Rag Houses" should say.
- Sign in on a real phone to Seller Central, the courier desk and the admin console with real data and try the Inventory tabs.
- Check whether backend/supabase-admin-portal.sql was ever run in Supabase (some admin screens depend on it). Keep that file out of GitHub.
- Decide whether the GitHub repo should be private.
- Say when the marketplace may launch publicly.

## 7. How to start the next chat
Clone everyfinancialsolution/oneofakind, check out claude/site-sync-1216, read HANDOVER.md and this file, then follow the next-chat prompt at the end of HANDOVER.md.

## 8. About deleting this chat
Claude cannot delete a chat. The owner deletes it from the chat list in Claude. Everything needed is in this repository and on the live site, and the Supabase changes are in the live database. Do not delete the Hostinger backups folder or the GitHub branch.
