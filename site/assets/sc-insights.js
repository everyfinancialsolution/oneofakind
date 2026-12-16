/* ONE OF A KIND | Seller Central extras: sales summary and delivery-partner card on the Dashboard.
   Read-only. Uses the signed-in seller's own rows (same rules as the rest of Seller Central). */
(async () => {
  if ((document.body.dataset.page || "central") !== "central") return;
  const CB = window.OOAK_BACKEND || {};
  const root = document.getElementById("sc");
  if (!root || !(CB.supabase && CB.supabase.url)) return;
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rs = n => "Rs " + Math.round(+n || 0).toLocaleString("en-PK");
  let html = null, busy = false;

  async function build() {
    const m = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm");
    const sb = m.createClient(CB.supabase.url, CB.supabase.anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
    const s = (await sb.auth.getSession()).data.session;
    if (!s) return null;
    const uid = s.user.id;
    const [lines, listings] = await Promise.all([
      sb.from("order_lines").select("price,fee_pct,status,released").eq("seller", uid).limit(1000),
      sb.from("listings").select("status").eq("owner", uid).limit(1000),
    ]);
    if (lines.error || listings.error) return null;
    const L = (lines.data || []).filter(x => !["cancelled", "refunded", "returned"].includes(x.status));
    const gross = L.reduce((a, x) => a + (+x.price || 0), 0);
    const net = x => (+x.price || 0) * (1 - (+x.fee_pct || 0) / 100);
    const earned = L.reduce((a, x) => a + net(x), 0);
    const paid = L.filter(x => x.released).reduce((a, x) => a + net(x), 0);
    const live = listings.data.filter(l => l.status === "live").length;
    const sold = listings.data.filter(l => l.status === "sold").length;
    const rate = live + sold ? Math.round((sold / (live + sold)) * 100) : 0;
    const aov = L.length ? gross / L.length : 0;
    const bar = (label, val, max) => `<div style="margin:10px 0"><div class="kv" style="display:flex;justify-content:space-between"><span>${label}</span><b>${rs(val)}</b></div><div style="height:6px;border-radius:6px;background:rgba(255,255,255,.1);overflow:hidden"><div style="height:100%;width:${max ? Math.min(100, Math.round((val / max) * 100)) : 0}%;background:linear-gradient(90deg,#F1D08F,#C9A25A)"></div></div></div>`;
    return `<section class="card" id="scx1"><h3>Sales summary</h3>
      <div class="pgrid" style="margin:8px 0 0">
        <div><p class="sub">Orders</p><p class="scnum">${L.length}</p></div>
        <div><p class="sub">Gross sales</p><p class="scnum">${rs(gross)}</p></div>
        <div><p class="sub">Average order</p><p class="scnum">${rs(aov)}</p></div>
        <div><p class="sub">Sell-through</p><p class="scnum">${rate}%</p></div>
      </div>
      ${bar("Your earnings after fees", earned, gross)}${bar("Paid out to you", paid, earned)}${bar("On its way to you", earned - paid, earned)}
      <p class="sub">Figures use your own orders. Cancelled and refunded orders are left out.</p></section>
      <section class="card" id="scx2"><h3>Delivery partner</h3>
      <p class="sub">World Wings Fly Trading, official logistics partner. Create a tracking code and print a parcel label with a QR code for each order.</p>
      <div class="cta"><a class="btn p" href="courier.html">Open courier desk</a><a class="btn" href="track.html">Track a parcel</a></div></section>`;
  }

  async function inject() {
    if (busy) return; busy = true;
    try {
      if (html === null) html = (await build()) || "";
      const grid = root.querySelector(".pgrid");
      if (html && grid && !root.querySelector("#scx1") && root.querySelector(".sctabs .btn.p")?.dataset.tab === "home") {
        const tasks = [...root.querySelectorAll("section.card")].find(c => /Your tasks/.test(c.textContent));
        (tasks || grid.parentNode.lastElementChild).insertAdjacentHTML("beforebegin", html);
      }
    } catch (e) { html = ""; } finally { busy = false; }
  }
  new MutationObserver(() => { if (!root.querySelector("#scx1")) inject(); }).observe(root, { childList: true });
  inject();
})();
