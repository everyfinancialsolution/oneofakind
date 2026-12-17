/* ONE OF A KIND | Seller Central. Sellers manage listings; admins get one approvals queue.
   Permissions are enforced by the database (backend/supabase-seller-central.sql), not by this page. */
(async () => {
  const CB = window.OOAK_BACKEND || {};
  const root = document.getElementById("sc");
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rs = n => "Rs " + Math.round(+n || 0).toLocaleString("en-PK");
  const say = m => { const t = document.getElementById("scmsg"); t.textContent = m; t.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => (t.hidden = true), 6000); };
  const imgOk = u => /^(data:image\/(jpeg|png|webp);base64,|https:\/\/[a-z0-9]+\.supabase\.co\/)/.test(u || "");
  const thumb = u => (imgOk(u) ? `<img src="${esc(u)}" alt="">` : `<span class="scnoimg"></span>`);
  const CATS = ["Cream Quality", "New with Tags", "Vintage and Y2K", "Grade A", "Grade B", "Grade C", "Gems and Stones", "Curated Lots"];
  const SIZES = ["XS", "S", "M", "L", "XL", "One size"];
  const panel = (t, body) => `<section class="card"><h3>${t}</h3>${body}</section>`;
  const empty = t => `<p class="sub">${t}</p>`;

  let sb, uid, prof, tab = "home", D = {};

  /* Load supabase-js from our own server first (works even when the CDN is blocked or slow), CDN only as a fallback. */
  const loadSupabase = () => window.supabase && window.supabase.createClient ? Promise.resolve(window.supabase) : new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = "assets/vendor/supabase-2.45.4.js";
    s.onload = () => (window.supabase && window.supabase.createClient ? ok(window.supabase) : no(new Error("Load failed")));
    s.onerror = () => import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm").then(ok, no);
    document.head.appendChild(s);
  });

  const start = async () => {
    if (!(CB.supabase && CB.supabase.url)) { root.innerHTML = panel("Unavailable", empty("Seller Central is not connected yet.")); return; }
    const m = await loadSupabase();
    sb = m.createClient(CB.supabase.url, CB.supabase.anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
    const { data } = await sb.auth.getSession();
    if (!data.session) {
      root.innerHTML = panel("Sign in to continue", `${empty("Use your email. We send you a 6-digit code.")}<div class="cta"><a class="btn p" href="account.html">Sign in</a><a class="btn" href="seller-handbook.html">Seller handbook</a></div>`);
      return;
    }
    uid = data.session.user.id;
    const p = await sb.from("profiles").select("is_admin,is_seller,shop_name,kyc").eq("user_id", uid).maybeSingle();
    if (p.error) throw p.error;
    prof = p.data || {};
    if (!prof.is_seller && !prof.is_admin) {
      root.innerHTML = panel("Become a seller", `${empty("Your account is not a seller yet. Apply, and we approve you here.")}<div class="cta"><a class="btn p" href="sell.html">Apply to sell</a><a class="btn" href="how-to-sell.html">How to sell</a></div>`);
      return;
    }
    await load();
  };

  const must = r => { if (r.error) throw r.error; return r.data || []; };

  const PAGE = document.body.dataset.page || "central";
  let tool;

  async function load() {
    root.innerHTML = empty("Loading…");
    if (PAGE !== "central") {
      tool = tool || window.SCTOOLS[PAGE]({ sb, uid, prof, root, esc, rs, say, panel, empty, must, ask, thumb, upload, CATS, SIZES, reload: load, redraw: () => tool.draw() });
      await tool.load();
      return tool.draw();
    }
    const [listings, lines, ledger, payouts, places, stock] = await Promise.all([
      sb.from("listings").select("id,price,status,review_note,data,updated_at").eq("owner", uid).order("id", { ascending: false }).limit(200),
      sb.from("order_lines").select("id,listing_id,title,price,fee_pct,status,released").eq("seller", uid).order("id", { ascending: false }).limit(1000),
      sb.from("wallet_ledger").select("amount").eq("user_id", uid),
      sb.from("payout_requests").select("id,amount,status,created_at").eq("user_id", uid).order("id", { ascending: false }).limit(20),
      sb.from("warehouse_locations").select("id,code,name,city,active").order("code"),
      sb.from("warehouse_items").select("id,listing_id,owner,title,location_id,shelf,status").order("updated_at", { ascending: false }).limit(200),
    ]);
    D = { listings: must(listings), lines: must(lines), balance: must(ledger).reduce((a, x) => a + x.amount, 0), payouts: must(payouts), places: must(places), stock: must(stock) };
    if (prof.is_admin) D.q = must(await sb.rpc("admin_approval_queue"));
    draw();
  }

  const place = id => D.places.find(p => p.id === id) || { code: "?", name: "?" };
  const STOCK = ["received", "stored", "picked", "shipped", "returned"];
  const where = l => { const x = D.stock.find(s => s.listing_id === l.id); return x ? `<span class="sub">In warehouse: ${esc(place(x.location_id).name)} ${esc(x.shelf)} · ${x.status}</span>` : ""; };

  const LABEL = { live: "Live", pending: "Awaiting approval", rejected: "Needs changes", hidden: "Paused", sold: "Sold" };

  const fee = l => Math.round(l.price * l.fee_pct / 100);
  const net = l => l.price - fee(l);
  const good = l => l.status !== "cancelled" && l.status !== "returned";
  const total = (list, f) => list.reduce((a, x) => a + f(x), 0);
  const kv = rows => rows.map(r => `<div class="kv"><span>${r[0]}</span><b>${r[1]}</b></div>`).join("");
  let OF = "all";

  const views = {
    reports() {
      const sold = D.lines.filter(good), paid = sold.filter(l => l.released), back = D.lines.length - sold.length;
      const count = s => D.listings.filter(l => l.status === s).length;
      const cats = {};
      D.listings.filter(l => l.status === "sold").forEach(l => { const k = (l.data && l.data.k) || "Other"; cats[k] = (cats[k] || 0) + 1; });
      const top = Object.entries(cats).sort((a, b) => b[1] - a[1]);
      const through = count("sold") + count("live") ? Math.round(100 * count("sold") / (count("sold") + count("live"))) : 0;
      return `<div class="pgrid">${[["Items sold", sold.length], ["Sales", rs(total(sold, l => l.price))], ["Commission", rs(total(sold, fee))], ["Your earnings", rs(total(sold, net))]]
        .map(x => `<section class="card"><p class="sub">${x[0]}</p><h3 class="scnum">${x[1]}</h3></section>`).join("")}</div>`
        + panel("Money", kv([["Added to your balance", rs(total(paid, net))], ["Still on the way", rs(total(sold.filter(l => !l.released), net))], ["Average sale price", rs(sold.length ? total(sold, l => l.price) / sold.length : 0)]]))
        + panel("Listings", kv([["Live now", count("live")], ["Sold", count("sold")], ["Sold out of live and sold", through + "%"], ["Cancelled or returned orders", back]]))
        + panel("What sells", top.length ? kv(top.map(t => [esc(t[0]), t[1]])) : empty("Nothing sold yet."))
        + `<p class="sub">Covers your latest 200 listings and 1,000 order lines.</p><div class="cta"><button class="btn sm" data-a="salescsv">Export sales CSV</button></div>`;
    },
    home() {
      const c = s => D.listings.filter(l => l.status === s).length;
      const ship = D.lines.filter(l => l.status === "packing").length;
      const tasks = [
        c("rejected") && [`${c("rejected")} listing(s) need changes`, "listings"],
        ship && [`${ship} item(s) to pack and ship`, "orders"],
        prof.kyc !== "approved" && !prof.is_admin && ["Finish your identity check to get paid", "kyc"],
      ].filter(Boolean);
      return `<div class="pgrid">${[["Live", c("live")], ["Awaiting approval", c("pending")], ["Sold", c("sold")], ["To ship", ship], ["Balance", rs(D.balance)]]
        .map(x => `<section class="card"><p class="sub">${x[0]}</p><h3 class="scnum">${x[1]}</h3></section>`).join("")}</div>`
        + panel("Your tasks", tasks.length ? tasks.map(t => t[1] === "kyc" ? `<a class="lk smi" href="kyc.html">${t[0]}<span>›</span></a>` : `<button class="lk smi" data-tab="${t[1]}">${t[0]}<span>›</span></button>`).join("") : empty("Nothing waiting for you."));
    },
    listings() {
      const rows = D.listings.filter(l => (LF.st === "all" || l.status === LF.st) && (!LF.q || ((l.data && l.data.t || "") + " " + l.id + " " + (l.data && l.data.b || "")).toLowerCase().includes(LF.q.toLowerCase())));
      const bar = D.listings.length ? `<div class="scbulk"><div class="scbulkf"><input id="lf_q" type="search" placeholder="Search title, brand or #id" value="${esc(LF.q)}" aria-label="Search listings"><select id="lf_st" aria-label="Status">${[["all", "All"], ["live", "Live"], ["pending", "Waiting"], ["hidden", "Paused"], ["rejected", "Needs changes"], ["sold", "Sold"]].map(x => `<option value="${x[0]}"${LF.st === x[0] ? " selected" : ""}>${x[1]}</option>`).join("")}</select></div>
        <div class="scbulka"><span class="sub" id="lf_n">${LF.sel.size} selected</span><button class="btn sm" data-bulk="all">Select shown</button><button class="btn sm" data-bulk="none">Clear</button><button class="btn sm" data-bulk="pause">Pause</button><button class="btn sm" data-bulk="resume">Resume</button><button class="btn sm" data-bulk="price">Change price %</button><button class="btn sm" data-bulk="csv">Export CSV</button></div></div>` : "";
      return panel("Your listings (" + rows.length + ")", bar + (rows.length ? rows.map(l => `<div class="scrow"><label class="scck"><input type="checkbox" data-sel="${l.id}"${LF.sel.has(String(l.id)) ? " checked" : ""} aria-label="Select #${l.id}"></label>${thumb(l.data && l.data.img)}<div class="scinfo"><b>${esc(l.data && l.data.t || "Untitled")}</b><span class="sub">#${l.id} · ${rs(l.price)} · ${LABEL[l.status] || l.status}</span>${where(l)}${l.review_note ? `<span class="sub scwhy">${esc(l.review_note)}</span>` : ""}</div>
        <div class="scacts">${l.status === "sold" ? "" : `<button class="btn sm" data-a="price:${l.id}">Price</button>`}${l.status === "live" || l.status === "pending" ? `<button class="btn sm" data-a="pause:${l.id}">Pause</button>` : ""}${l.status === "hidden" || l.status === "rejected" ? `<button class="btn sm" data-a="resume:${l.id}">${l.status === "rejected" ? "Send again" : "Resume"}</button>` : ""}${l.status === "sold" ? "" : `<button class="btn sm" data-a="del:${l.id}">Delete</button>`}<button class="btn sm" data-a="tag:${l.id}">Label</button></div></div>`).join("") : empty(D.listings.length ? "Nothing matches." : "No listings yet.")));
    },
    add() {
      return (window.SCADD ? window.SCADD.form() : `<form class="card" id="scadd"><h3>Add listings</h3><p class="sub">Choose one photo per piece, up to 20. Each photo becomes its own listing with the details below, and waits for approval.</p>
        <label class="f"><span>Photos</span><input type="file" id="a_ph" accept="image/jpeg,image/png,image/webp" multiple required></label>
        <label class="f"><span>Title</span><input id="a_t" maxlength="120" required placeholder="Levi's denim jacket"><small>With several photos, a number is added to each title.</small></label>
        <label class="f"><span>Price in rupees</span><input id="a_p" type="number" min="100" max="5000000" required></label>
        <label class="f"><span>Category</span><select id="a_c">${CATS.map(c => `<option>${c}</option>`).join("")}</select></label>
        <label class="f"><span>Condition</span><select id="a_q"><option>Excellent</option><option>Great</option><option selected>Good</option><option>Fair</option></select></label>
        <label class="f"><span>For</span><select id="a_g"><option>Women</option><option>Men</option><option>Unisex</option><option>Kids</option></select></label>
        <label class="f"><span>Size</span><select id="a_s">${SIZES.map(c => `<option>${c}</option>`).join("")}</select></label>
        <label class="f"><span>Brand</span><input id="a_b" maxlength="60"></label>
        <label class="f"><span>Description and measurements</span><textarea id="a_d" rows="3" maxlength="1500" required></textarea></label>
        <label class="f"><span>Flaws (leave empty if none)</span><input id="a_f" maxlength="300"></label>
        <button class="btn p">Send for approval</button></form>`) + `
      <form class="card" id="scimport"><h3>Import a spreadsheet</h3><p class="sub">Add up to 200 products at once. Fill in the template, save it as CSV (UTF-8), and select the photos it names.</p>
        <div class="cta"><button type="button" class="btn" data-a="template">Download template</button></div>
        <label class="f"><span>CSV file</span><input type="file" id="m_csv" accept=".csv,text/csv"></label>
        <label class="f"><span>Photos named in the file</span><input type="file" id="m_ph" accept="image/jpeg,image/png,image/webp" multiple></label>
        <button class="btn p">Import</button><p class="sub" id="m_err" role="alert" style="white-space:pre-line;color:#C73A1F"></p></form>`;
    },
    orders() {
      const rows = D.lines.filter(l => OF === "all" || l.status === OF);
      const bar = D.lines.length ? `<div class="sctabs">${["all", "packing", "shipped", "delivered", "returned", "cancelled"].map(s => `<button class="btn sm${s === OF ? " p" : ""}" data-a="of:${s}">${s === "all" ? "All" : s === "packing" ? "To pack" : s[0].toUpperCase() + s.slice(1)}</button>`).join("")}</div>` : "";
      return panel(`Orders (${rows.length})`, bar + (rows.length ? rows.map(l => `<div class="kv"><span>${esc(l.title || "Item " + l.id)}<br><span class="sub">${l.status}${l.released ? " · paid to balance" : ""}${good(l) ? ` · commission ${rs(fee(l))} · you get ${rs(net(l))}` : ""}</span></span><b>${rs(l.price)}</b></div>${l.status === "packing" ? `<button class="btn sm p" data-a="ship:${l.id}">Mark shipped</button>` : ""}`).join("") : empty(D.lines.length ? "Nothing in this group." : "No orders yet."))
        + `<div class="cta"><a class="btn" href="cloud-orders.html">Returns and messages</a></div>`);
    },
    money() {
      return panel("Balance", `<h3 class="scnum">${rs(D.balance)}</h3>${empty("Sales are added 3 days after delivery.")}<div class="cta"><a class="btn p" href="cloud-orders.html">Request a payout</a><a class="btn" href="fees.html">Fees and payouts</a></div>`)
        + panel("Payout requests", D.payouts.length ? D.payouts.map(p => `<div class="kv"><span>${new Date(p.created_at).toLocaleDateString()} · ${p.status}</span><b>${rs(p.amount)}</b></div>`).join("") : empty("None yet."));
    },
    approvals() {
      const q = D.q;
      return panel(`New listings (${q.listings.length})`, q.listings.length ? q.listings.map(l => `<div class="scrow">${thumb(l.data && l.data.img)}<div class="scinfo"><b>${esc(l.data && l.data.t)}</b><span class="sub">#${l.id} · ${esc(l.shop)} · ${rs(l.price)} · ${esc(l.data && l.data.k)} · ${esc(l.data && l.data.c)} · ${esc(l.data && l.data.s)}</span><span class="sub">${esc(l.data && l.data.desc)}</span>${l.data && l.data.flaw ? `<span class="sub scwhy">Flaw: ${esc(l.data.flaw)}</span>` : ""}</div>
          <div class="scacts"><button class="btn sm p" data-a="ok:${l.id}">Approve</button><button class="btn sm" data-a="no:${l.id}">Reject</button></div></div>`).join("") : empty("No listings waiting."))
        + panel(`Seller applications (${q.applications.length})`, q.applications.length ? q.applications.map(a => `<div class="scrow"><div class="scinfo"><b>${esc(a.shop_name)}</b><span class="sub">${esc(a.full_name)} · ${esc(a.city)} · ${esc(a.email)} · ${esc(a.phone)}</span><span class="sub">${esc(a.category)}: ${esc(a.about)}</span></div>
          <div class="scacts"><button class="btn sm p" data-a="appok:${a.id}">Approve</button><button class="btn sm" data-a="appno:${a.id}">Reject</button></div></div>`).join("") : empty("No applications waiting."))
        + panel(`Identity checks (${q.kyc.length})`, q.kyc.length ? q.kyc.map(k => `<div class="scrow"><div class="scinfo"><b>${esc(k.full_name)}</b><span class="sub">CNIC ${esc(k.cnic)}</span><div class="sckyc">${["front", "back", "selfie"].map(x => thumb(k.docs && k.docs[x])).join("")}</div></div>
          <div class="scacts"><button class="btn sm p" data-a="kycok:${k.user_id}">Approve</button><button class="btn sm" data-a="kycno:${k.user_id}">Reject</button></div></div>`).join("") : empty("No identity checks waiting."))
        + panel(`Payouts (${q.payouts.length})`, q.payouts.length ? q.payouts.map(p => `<div class="scrow"><div class="scinfo"><b>${rs(p.net)} by ${esc(p.method)}</b><span class="sub">${esc(p.shop_name || p.email)} · to ${esc(p.dest)}</span></div>
          <div class="scacts"><button class="btn sm p" data-a="paid:${p.id}">Mark as sent</button><button class="btn sm" data-a="payno:${p.id}">Reject</button></div></div>`).join("") : empty("No payout requests."));
    },
    sellers() {
      return panel(`Sellers (${D.q.sellers.length})`, D.q.sellers.length ? D.q.sellers.map(s => `<div class="scrow"><div class="scinfo"><b>${esc(s.shop_name)}</b><span class="sub">${esc(s.email)} · ${esc(s.city)} · ${s.live} live · ${s.sold} sold${s.is_seller ? "" : " · suspended"}</span></div>
        <div class="scacts"><button class="btn sm" data-a="${s.is_seller ? "susp" : "rein"}:${s.user_id}">${s.is_seller ? "Suspend" : "Reinstate"}</button></div></div>`).join("") : empty("No sellers yet."))
        + `<div class="cta"><a class="btn" href="server-admin.html">Open Admin Central</a></div>`;
    },
  };

  /* Deep links: seller-central.html#add, #listings, #orders, #money (and #approvals/#sellers for admins). */
  const fromHash = () => { const h = location.hash.slice(1); if (views[h] && (prof.is_admin || (h !== "approvals" && h !== "sellers"))) { tab = h; return true; } return false; };
  function draw() {
    if (!draw.init) { draw.init = 1; fromHash(); addEventListener("hashchange", () => { if (fromHash()) draw(); }); }
    const tabs = [["home", "Dashboard"], ["listings", "Listings"], ["add", "Add"], ["orders", "Orders"], ["money", "Payouts"], ["reports", "Reports"]];
    if (prof.is_admin) {
      const n = D.q.listings.length + D.q.applications.length + D.q.kyc.length + D.q.payouts.length;
      tabs.push(["approvals", `Approvals${n ? " (" + n + ")" : ""}`], ["sellers", "Sellers"]);
    }
    root.innerHTML = `<p class="sub">${esc(prof.shop_name || (prof.is_admin ? "Admin" : ""))}</p><nav class="sctabs">${tabs.map(t => `<button class="btn sm${t[0] === tab ? " p" : ""}" data-tab="${t[0]}">${t[1]}</button>`).join("")}</nav>${views[tab]()}<nav class="scbar" aria-label="Seller Central tabs">${[["home","Home","M3 11l9-8 9 8v10a1 1 0 01-1 1h-5v-7H9v7H4a1 1 0 01-1-1z"],["listings","Listings","M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"],["add","Add","M12 5v14M5 12h14"],["orders","Orders","M21 16V8l-9-5-9 5v8l9 5zM3.3 7.5L12 12.5l8.7-5M12 22V12.5"],["money","Payouts","M12 2v20M17 6H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"]].map(t => `<button data-tab="${t[0]}"${t[0] === tab ? ' class="on" aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${t[2]}"/></svg>${t[1]}</button>`).join("")}</nav>`;
  }

  const shrink = file => new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, 1000 / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", 0.8));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Could not read " + file.name)); };
    im.src = url;
  });

  const ask = q => { const v = prompt(q); return v && v.trim(); };

  // ---------- spreadsheet import (CSV, which Excel and Google Sheets both save) ----------
  const COLUMNS = ["title", "price", "brand", "category", "condition", "for", "size", "description", "flaws", "photos"];
  const template = () => {
    const rows = [COLUMNS, ["Levi's denim jacket", "2500", "Levi's", "Grade A", "Good", "Women", "M", "Chest 40 in, length 24 in", "", "jacket-front.jpg; jacket-back.jpg"]];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map(r => r.map(v => '"' + v.replace(/"/g, '""') + '"').join(",")).join("\r\n")], { type: "text/csv" }));
    a.download = "products-template.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const parseCsv = text => {
    text = text.replace(/^\ufeff/, "");
    const head = text.split(/\r?\n/, 1)[0], sep = head.split(";").length > head.split(",").length ? ";" : ",";
    const rows = []; let row = [], cell = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) { if (ch !== '"') cell += ch; else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else if (ch === '"' && !cell) quoted = true;
      else if (ch === sep) { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(v => v.trim()));
  };
  // every row is checked before anything is saved
  const readRows = (table, photos) => {
    const head = (table[0] || []).map(h => h.trim().toLowerCase()), errors = [], out = [];
    const missing = ["title", "price", "description"].filter(k => !head.includes(k));
    if (missing.length) return { out, errors: ["The first row needs these column names: " + missing.join(", ")] };
    if (table.length < 2) return { out, errors: ["There are no products under the column names."] };
    if (table.length > 201) return { out, errors: ["Import up to 200 products at a time."] };
    const files = new Map(photos.map(f => [f.name.toLowerCase(), f]));
    table.slice(1).forEach((r, i) => {
      const get = k => String(r[head.indexOf(k)] || "").trim(), bad = m => errors.push(`Row ${i + 2}: ${m}`);
      const pick = (k, list, fallback) => { const v = get(k); if (!v) return fallback; const hit = list.find(x => x.toLowerCase() === v.toLowerCase()); if (!hit) bad(`"${v}" is not a ${k} we use (${list.join(", ")}).`); return hit || fallback; };
      const price = Number(get("price").replace(/[,\s]|rs\.?/gi, ""));
      if (!get("title")) bad("title is empty.");
      if (!get("description")) bad("description is empty.");
      if (!(Number.isInteger(price) && price >= 100 && price <= 5000000)) bad("price must be a whole number from 100 to 5,000,000.");
      const pictures = get("photos").split(";").map(x => x.trim()).filter(Boolean).slice(0, 8).map(x => { const f = files.get(x.toLowerCase()); if (!f) bad(`photo "${x}" was not selected.`); return f; });
      out.push({ price, pictures, data: { t: get("title").slice(0, 120), b: get("brand").slice(0, 60), k: pick("category", CATS, "Grade A"), c: pick("condition", ["Excellent", "Great", "Good", "Fair"], "Good"), g: pick("for", ["Women", "Men", "Unisex", "Kids"], "Women"), s: pick("size", SIZES, "One size"), desc: get("description").slice(0, 1500), flaw: get("flaws").slice(0, 300) } });
    });
    return { out, errors };
  };
  const importSheet = async form => {
    const button = form.querySelector(".p"), report = document.getElementById("m_err");
    const file = document.getElementById("m_csv").files[0];
    if (!file) return say("Choose your CSV file.");
    const { out, errors } = readRows(parseCsv(await file.text()), [...document.getElementById("m_ph").files]);
    report.textContent = errors.slice(0, 15).join("\n") + (errors.length > 15 ? `\n…and ${errors.length - 15} more.` : "");
    if (errors.length) return say("Nothing was imported. Fix the rows listed and try again.");
    button.disabled = true;
    let done = 0;
    try {
      for (const row of out) {
        button.textContent = `Importing ${done + 1} of ${out.length}…`;
        const urls = [];
        for (const f of row.pictures) urls.push(await upload(f));
        const data = { ...row.data, shop: prof.shop_name || "", p: row.price / 280, pr: { PK: row.price }, at: Date.now() };
        if (urls.length) { data.img = urls[0]; data.imgs = urls; }
        const r = await sb.from("listings").insert({ shop: prof.shop_name, price: row.price, status: "live", data });
        if (r.error) throw r.error;
        done++;
      }
      say(`${done} product(s) imported.`); tab = "listings"; await load();
    } catch (x) {
      report.textContent = `${done} of ${out.length} were imported, then it stopped: ${x.message || "unknown error"}. Delete the imported rows from the file before trying again.`;
      button.disabled = false; button.textContent = "Import";
    }
  };

  // Photos go to the public listing-photos bucket, in the signed-in user's own folder.
  const upload = async file => {
    const small = await shrink(file), blob = await (await fetch(small)).blob();
    const name = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
    const bucket = sb.storage.from("listing-photos"), path = uid + "/" + name + ".jpg";
    const r = await bucket.upload(path, blob, { contentType: "image/jpeg" });
    if (r.error) throw new Error("Could not upload " + file.name + ": " + r.error.message);
    return bucket.getPublicUrl(path).data.publicUrl;
  };
  window.SCCTX = { get sb() { return sb; }, get uid() { return uid; }, get prof() { return prof; }, upload, say: m => say(m), reload: async () => { tab = "listings"; await load(); } };

  const LF = { q: "", st: "all", sel: new Set() };
  const picked = () => D.listings.filter(l => LF.sel.has(String(l.id)));
  async function bulk(kind) {
    if (kind === "all") { document.querySelectorAll("[data-sel]").forEach(c => { c.checked = true; LF.sel.add(c.dataset.sel); }); return count(); }
    if (kind === "none") { LF.sel.clear(); document.querySelectorAll("[data-sel]").forEach(c => (c.checked = false)); return count(); }
    const rows = picked(); if (!rows.length) return say("Tick the listings first.");
    const l = sb.from("listings"), run = async p => { const r = await p; if (r.error) throw r.error; };
    if (kind === "csv") {
      const q = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
      const csv = ["id,title,brand,price_rs,status"].concat(rows.map(x => [x.id, (x.data || {}).t, (x.data || {}).b, x.price, x.status].map(q).join(","))).join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "my-listings.csv"; document.body.appendChild(a); a.click(); a.remove(); return;
    }
    if (kind === "pause") { const ids = rows.filter(x => x.status === "live" || x.status === "pending").map(x => x.id); if (!ids.length) return say("None of the ticked listings are live."); await run(l.update({ status: "hidden" }).in("id", ids)); say(ids.length + " paused."); }
    else if (kind === "resume") { const ids = rows.filter(x => x.status === "hidden").map(x => x.id); if (!ids.length) return say("None of the ticked listings are paused."); await run(l.update({ status: "live" }).in("id", ids)); say(ids.length + " back on sale."); }
    else if (kind === "price") {
      const v = ask("Change price by how many percent? For example -10 for 10% off, or 15 to raise by 15%."); if (!v) return;
      const pc = +v; if (!isFinite(pc) || pc < -90 || pc > 200) return say("Enter a percent between -90 and 200.");
      const todo = rows.filter(x => x.status !== "sold" && x.price > 0); let n = 0;
      for (const x of todo) { const np = Math.min(5000000, Math.max(100, Math.round(x.price * (1 + pc / 100)))); await run(l.update({ price: np, data: { ...x.data, p: np / 280, pr: { ...((x.data || {}).pr || {}), PK: np } } }).eq("id", x.id)); n++; }
      say(n + " prices updated.");
    }
    LF.sel.clear(); tab = "listings"; await load();
  }
  const count = () => { const n = document.getElementById("lf_n"); if (n) n.textContent = LF.sel.size + " selected"; };

  async function act(kind, id) {
    const run = async p => { const r = await p; if (r.error) throw r.error; if (r.data === false) throw new Error("That item has already changed."); };
    const l = sb.from("listings");
    if (kind === "tag") return window.OOKLABEL.show([{ ...D.listings.find(x => x.id == id), shop: prof.shop_name }], null, null, await window.OOKLABEL.suppliers(sb));
    if (kind === "price") {
      const v = ask("New price in rupees (100 to 5,000,000):"); if (!v) return;
      const n = Math.round(+v); if (!(n >= 100 && n <= 5000000)) return say("Enter a price between Rs 100 and Rs 5,000,000.");
      const row = D.listings.find(x => x.id == id);
      await run(l.update({ price: n, data: { ...row.data, p: n / 280, pr: { ...(row.data.pr || {}), PK: n } } }).eq("id", id));
    } else if (kind === "pause") await run(l.update({ status: "hidden" }).eq("id", id));
    else if (kind === "resume") await run(l.update({ status: "live" }).eq("id", id));
    else if (kind === "del") { if (!confirm("Delete this listing for good?")) return; await run(l.delete().eq("id", id)); }
    else if (kind === "ok") await run(sb.rpc("admin_review_listing", { lid: +id, ok: true }));
    else if (kind === "no") { const w = ask("What should the seller change?"); if (!w) return; await run(sb.rpc("admin_review_listing", { lid: +id, ok: false, why: w })); }
    else if (kind === "appok") await run(sb.rpc("admin_decide_seller_app", { p_id: +id, p_decision: "approve" }));
    else if (kind === "appno") { const w = ask("Reason for rejecting? The applicant will see it."); if (!w) return; await run(sb.rpc("admin_decide_seller_app", { p_id: +id, p_decision: "reject", p_note: w })); }
    else if (kind === "ship") {
      const courier = prompt("Courier name, for example TCS or Leopards (optional):"); if (courier === null) return;
      const number = prompt("Tracking number (optional):"); if (number === null) return;
      const more = {};
      if (courier.trim()) more.p_courier = courier.trim();
      if (number.trim()) more.p_tracking = number.trim();
      await run(sb.rpc("ship_line", { lid: +id, ...more }));
    }
    else if (kind === "template") return template();
    else if (kind === "of") { OF = id; return draw(); }
    else if (kind === "salescsv") {
      // text a user typed must never run as a spreadsheet formula
      const cell = v => { let s = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(s) && isNaN(+s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
      const lines = [["Order line", "Listing", "Title", "Status", "Price PKR", "Commission PKR", "You get PKR", "Paid to balance"]].concat(D.lines.map(l => [l.id, l.listing_id, l.title, l.status, l.price, good(l) ? fee(l) : 0, good(l) ? net(l) : 0, l.released ? "yes" : "no"]));
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.map(r => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" })); a.download = "my-sales.csv"; document.body.appendChild(a); a.click(); a.remove(); return;
    }
    else if (kind === "kycok") await run(sb.rpc("admin_kyc_decide", { target: id, approve: true }));
    else if (kind === "kycno") { const w = ask("Reason for rejecting this identity check?"); if (!w) return; await run(sb.rpc("admin_kyc_decide", { target: id, approve: false, why: w })); }
    else if (kind === "paid") { const w = ask("Send the money first. Then enter the bank or wallet transaction reference:"); if (!w) return; await run(sb.rpc("payout_done", { pid: +id, gateway: w })); }
    else if (kind === "payno") { if (!confirm("Reject this payout request? The money returns to the seller's balance.")) return; await run(sb.rpc("payout_reject", { pid: +id })); }
    else if (kind === "susp") { const w = ask("Reason for suspending this seller? Their listings are taken down."); if (!w) return; await run(sb.rpc("admin_set_seller", { target: id, active: false, why: w })); }
    else if (kind === "rein") await run(sb.rpc("admin_set_seller", { target: id, active: true }));
    say("Saved."); await load();
  }

  root.addEventListener("change", e => {
    const t = e.target;
    if (!tool && t.dataset && t.dataset.sel) { t.checked ? LF.sel.add(t.dataset.sel) : LF.sel.delete(t.dataset.sel); return count(); }
    if (!tool && (t.id === "lf_q" || t.id === "lf_st")) { LF.q = (document.getElementById("lf_q") || {}).value || ""; LF.st = (document.getElementById("lf_st") || {}).value || "all"; return draw(); }
    if (tool && tool.change) tool.change(e);
  });
  root.addEventListener("input", e => { if (tool && tool.input) tool.input(e); });

  root.addEventListener("click", e => {
    if (tool) return tool.click(e);
    const t = e.target.closest("[data-tab]");
    if (t) { tab = t.dataset.tab; return draw(); }
    const bk = e.target.closest("[data-bulk]");
    if (bk) { bk.disabled = true; return bulk(bk.dataset.bulk).catch(x => say(x.message || "That did not work.")).finally(() => (bk.disabled = false)); }
    const a = e.target.closest("[data-a]");
    if (!a) return;
    const [kind, id] = a.dataset.a.split(":");
    a.disabled = true;
    act(kind, id).catch(x => say(x.message || "That did not work.")).finally(() => (a.disabled = false));
  });

  root.addEventListener("submit", async e => {
    e.preventDefault();
    if (tool) return tool.submit && tool.submit(e).catch(x => say(x.message || "That did not work."));
    if (e.target.id === "scadd" && window.SCADD) return window.SCADD.submit(e);
    if (e.target.id === "scimport") return importSheet(e.target).catch(x => say(x.message || "Could not read the file."));
    const $ = i => document.getElementById(i), files = [...$("a_ph").files], btn = e.target.querySelector("button");
    if (files.length > 20) return say("Choose up to 20 photos at a time.");
    btn.disabled = true;
    let done = 0;
    try {
      const price = Math.round(+$("a_p").value), title = $("a_t").value.trim();
      for (const f of files) {
        btn.textContent = `Uploading ${done + 1} of ${files.length}…`;
        const data = { t: files.length > 1 ? `${title} ${done + 1}` : title, b: $("a_b").value.trim(), k: $("a_c").value, c: $("a_q").value, g: $("a_g").value, s: $("a_s").value, desc: $("a_d").value.trim(), flaw: $("a_f").value.trim(), shop: prof.shop_name || "", p: price / 280, pr: { PK: price }, at: Date.now(), img: await upload(f) };
        const r = await sb.from("listings").insert({ shop: prof.shop_name, price, status: "live", data });
        if (r.error) throw r.error;
        done++;
      }
      say(`${done} listing(s) sent.`); tab = "listings"; await load();
    } catch (x) {
      say(`${done} sent. ${x.message || "The rest did not upload."}`);
      btn.disabled = false; btn.textContent = "Send for approval";
    }
  });

  start().catch(x => { const soon = /42703|42P01|PGRST20/.test(x.code || ""); if (/dynamically imported module|module script|Failed to fetch|NetworkError|Load failed/i.test(String(x && x.message))) x = { message: "We could not reach the sign-in service. Check your internet connection and try again." }; root.innerHTML = panel(soon ? "Almost ready" : "Something went wrong", `${empty(soon ? "Seller Central is being set up. Please check back shortly." : esc(x.message || x))}<div class="cta"><a class="btn p" href="seller-central.html">Try again</a></div>`); });
})();
