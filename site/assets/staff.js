/* ONE OF A KIND | staff desk: shipping, listing checks, resale and help. No money anywhere.
   The database decides who is staff (backend/supabase-phase8-staff.sql), not this page. */
(async () => {
  const CB = window.OOAK_BACKEND || {};
  const root = document.getElementById("sc");
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const day = t => (t ? new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");
  const say = m => { const t = document.getElementById("scmsg"); t.textContent = m; t.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => (t.hidden = true), 6000); };
  const panel = (t, body) => `<section class="card"><h3>${t}</h3>${body}</section>`;
  const sub = t => `<p class="sub">${t}</p>`;
  const btn = (a, l) => `<button class="btn sm" data-a="${a}">${l}</button>`;
  const WHY = { forbidden: "You do not have staff access.", not_paid: "That order is not confirmed yet.", bad_state: "That is not possible at this step.", listing_not_found: "No listing has that number." };
  const why = x => WHY[x && x.message] || "That did not work. Please try again.";
  let sb, D, tab = "orders";

  const row = (main, small, side, buttons) => `<div class="kv"><span>${main}<br><small class="sub">${small}</small></span><b>${side || ""}</b></div>${buttons ? `<div class="cta">${buttons}</div>` : ""}`;
  const views = {
    orders: () => panel(`Orders (${D.orders.length})`, D.orders.map(o => row(`${esc(o.ref)} · ${esc(o.title)}`, `${esc(o.name)} · ${esc(o.phone)}<br>${esc(o.line)}, ${esc(o.city)}${o.tracking_no ? `<br>${esc(o.courier)} ${esc(o.tracking_no)}` : ""}`, o.status === "packing" ? "To ship" : "Shipped", btn("ship:" + o.id, o.status === "packing" ? "Mark shipped" : "Change tracking"))).join("") || sub("Nothing to ship.")),
    listings: () => panel(`Listings waiting (${D.listings.length})`, D.listings.map(l => row(`${esc(l.title)} · ${esc(l.shop)}`, `Rs ${Number(l.price).toLocaleString("en-PK")} · ${esc(l.about)}${l.flaw ? " · Flaw: " + esc(l.flaw) : ""}`, "", btn("ok:" + l.id, "Approve") + btn("no:" + l.id, "Reject"))).join("") || sub("Nothing waiting.")),
    resale: () => panel(`Pickups (${D.pickups.length})`, D.pickups.map(p => row(`${esc(p.city)} · ${esc(p.email)}`, `${esc(p.address)} · ${esc(p.phone)} · ${esc(p.slot)} · ${p.items} items, ${p.bags} bag(s)`, esc(p.status), (p.status === "booked" ? btn("collected:" + p.id, "Collected") : "") + btn("add:" + p.id, "Add item") + btn("closed:" + p.id, "Finish"))).join("") || sub("No open pickups."))
      + panel(`Items (${D.items.length})`, D.items.map(i => row(`${esc(i.title)} · ${esc(i.email)}`, `Received ${day(i.received_at)}${i.listing_id ? " · listing " + i.listing_id : ""}${i.note ? " · " + esc(i.note) : ""}`, esc(i.status), btn("inspected:" + i.id, "Inspected") + btn("listed:" + i.id, "On sale") + btn("rejected:" + i.id, "Reject") + btn("returned:" + i.id, "Returned"))).join("") || sub("No items yet.")),
    help: () => panel(`Help and disputes (${D.cases.filter(c => c.status === "open").length} open)`, D.cases.map(c => row(`${c.kind === "dispute" ? "Order " + esc(c.order_ref) : "Question"} · ${esc(c.email)}`, `${esc(c.body)}${c.reply ? `<br>Reply: ${esc(c.reply)}` : ""}`, esc(c.status), btn("open:" + c.id, "Reply") + btn("resolved:" + c.id, "Resolve"))).join("") || sub("No requests."))
  };
  const draw = () => {
    root.innerHTML = `<nav class="sctabs">${[["orders", "Orders"], ["listings", "Listings"], ["resale", "Resale"], ["help", "Help"]].map(t => `<button class="btn sm${t[0] === tab ? " p" : ""}" data-tab="${t[0]}">${t[1]}</button>`).join("")}</nav>${views[tab]()}`;
  };
  const load = async () => { const r = await sb.rpc("staff_home_v1"); if (r.error) throw r.error; D = r.data; draw(); };

  /* each button: which database function, with what; null means the person cancelled */
  const action = (a, id) => {
    if (a === "ship") { const c = prompt("Courier name (optional):", ""); if (c === null) return null; const t = prompt("Tracking number (optional):", ""); return t === null ? null : ["staff_ship_v1", { p_line: id, p_courier: c, p_tracking: t }]; }
    if (a === "ok") return ["staff_review_v1", { p_listing: id, p_ok: true, p_why: null }];
    if (a === "no") { const w = prompt("Why is it rejected? The seller sees this."); return w && w.trim() ? ["staff_review_v1", { p_listing: id, p_ok: false, p_why: w.trim() }] : null; }
    if (a === "collected" || a === "closed") return ["staff_pickup_v1", { p_id: id, p_status: a }];
    if (a === "add") { const n = prompt("Item received. Short name:"); return n && n.trim() ? ["staff_item_add_v1", { p_pickup: id, p_title: n.trim() }] : null; }
    if (a === "listed") { const n = +prompt("Listing number of the piece now on sale:"); return n > 0 ? ["staff_item_v1", { p_id: id, p_status: a, p_note: null, p_listing: n }] : null; }
    if (a === "inspected" || a === "rejected" || a === "returned") { const w = prompt("Note for the seller (optional):", ""); return w === null ? null : ["staff_item_v1", { p_id: id, p_status: a, p_note: w.trim() || null, p_listing: null }]; }
    const x = prompt("Reply the customer will see:", ""); return x === null ? null : ["staff_case_v1", { p_id: id, p_status: a, p_reply: x.trim() || null }];
  };

  root.addEventListener("click", async e => {
    const t = e.target.closest("[data-tab]");
    if (t) { tab = t.dataset.tab; return draw(); }
    const b = e.target.closest("[data-a]");
    if (!b) return;
    const [a, id] = b.dataset.a.split(":"), job = action(a, +id);
    if (!job) return;
    b.disabled = true;
    try {
      const r = await sb.rpc(job[0], job[1]);
      if (r.error) say(why(r.error)); else { say(r.data === false ? "Nothing changed: it may already be done." : "Saved."); await load(); }
    } catch (x) { say(why(x)); }
    b.disabled = false;
  });

  try {
    if (!(CB.supabase && CB.supabase.url)) throw new Error("off");
    const m = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm");
    sb = m.createClient(CB.supabase.url, CB.supabase.anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
    const { data } = await sb.auth.getSession();
    if (!data.session) { root.innerHTML = panel("Sign in to continue", `${sub("Staff sign in with their own email.")}<div class="cta"><a class="btn p" href="account.html">Sign in</a></div>`); return; }
    await load();
  } catch (x) {
    root.innerHTML = panel("Staff desk", `${sub(why(x))}<div class="cta"><a class="btn p" href="staff.html">Try again</a></div>`);
  }
})();
