# How changes reach oneofakindretro.com

Live updates are never made directly. Every change goes through this layer:

1. **Edit in git**: change files only inside `site/` (an exact mirror of Hostinger `public_html`).
2. **Gate**: `node tools/verify.cjs` loads all ~176 pages at phone (390px) and desktop (1366px).
   - It blocks on: HTTP errors, JavaScript errors, missing files, pages wider than the screen, and links to pages that don't exist.
   - It warns on: unreadable (low-contrast) text and broken images.
3. **Commit**, then `tools/release.sh` builds `dist/oneofakindretro-<date>-<sha>.zip`, with a SHA-256 checksum and a file manifest. It refuses to package if the gate fails.
4. **Deploy**: upload only the changed files (`git diff --name-only <last-live-tag> HEAD -- site/`) in one batch, then clear the Hostinger cache.
5. **Check live**: `node tools/verify.cjs --live`. If it passes, tag the commit `live-YYYY-MM-DD-N`.
6. **Perfect zip on Hostinger**: the verified zip is kept in `public_html/_releases/`. That folder is locked by `.htaccess` (`Require all denied`), so the public cannot download it.

## Rollback
- Fast: `git checkout <previous live tag> -- site/<file>`, then upload that file.
- Full: unzip the previous release zip from `_releases/`, or restore a daily snapshot in hPanel (Websites → Backups).

## Never commit
`backend/*.sql`, keys, `.env` files. The site ships only the public Supabase publishable key (`assets/backend-config.js`).
