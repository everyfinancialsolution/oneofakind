/* ONE OF A KIND | Seller Central tools: inventory + QR labels, shipping labels, finance, accounts.
   seller-central.js signs the user in and calls the page builder below. Permissions are enforced by the database. */
(() => {
  const SITE = "https://oneofakindretro.com/";
  const sku = id => "OOAK-" + String(id).padStart(6, "0");
  const STOCK = ["received", "stored", "picked", "shipped", "returned"];
  const day = d => new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

  let QR;
  const loadQR = async () => { if (!QR) QR = (await import("https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm")).default; };
  const qr = text => { const q = QR(0, "M"); q.addData(String(text)); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); };

  // A spreadsheet must never run a cell that a user typed, so formula-like text is quoted.
  const csv = (name, rows) => {
    const cell = v => { let s = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(s) && isNaN(+s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + rows.map(r => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
    a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const print = (html, size) => {
    let box = document.getElementById("print");
    if (!box) { box = document.body.appendChild(document.createElement("div")); box.id = "print"; }
    let css = document.getElementById("printsize");
    if (!css) { css = document.head.appendChild(document.createElement("style")); css.id = "printsize"; }
    css.textContent = `@page{size:${size};margin:${size === "A4" ? "8mm" : "4mm"}}`;
    box.innerHTML = html;
    setTimeout(() => window.print(), 100);
  };

  const tabbar = (tabs, on) => `<nav class="sctabs">${tabs.map(t => `<button class="btn sm${t[0] === on ? " p" : ""}" data-tab="${t[0]}">${t[1]}</button>`).join("")}</nav>`;
  const stats = list => `<div class="pgrid">${list.map(x => `<section class="card"><p class="sub">${x[0]}</p><h3 class="scnum">${x[1]}</h3></section>`).join("")}</div>`;

  // Common click handling: tabs switch, data-a buttons run an action.
  const clicker = (self, say) => e => {
    const t = e.target.closest("[data-tab]");
    if (t) { self.tab = t.dataset.tab; return self.draw(); }
    const a = e.target.closest("[data-a]");
    if (!a) return;
    const i = a.dataset.a.indexOf(":"), kind = a.dataset.a.slice(0, i < 0 ? undefined : i), id = i < 0 ? "" : a.dataset.a.slice(i + 1);
    a.disabled = true;
    Promise.resolve(self.act(kind, id)).catch(x => say(x.message || "That did not work.")).finally(() => (a.disabled = false));
  };

  window.SCTOOLS = {
    /* ---------------- Inventory ---------------- */
    inventory(c) {
      const { sb, uid, prof, root, esc, rs, say, panel, empty, must, ask, reload } = c;
      let editing = null;
      const admin = !!prof.is_admin, pick = new Set();
      let meta = {}, moves = [], trail = [], returns = [], ctl = null, counted = [], supOf = () => "";
      let items = [], places = [], stock = [], find = new URLSearchParams(location.search).get("item") || "", filter = "all", made = "";
      const place = id => places.find(p => p.id === id) || { code: "?", name: "?" };
      const held = id => stock.find(s => s.listing_id === id);
      // age counts from the received date, then the listing date; the last edit is only a fallback
      const since = l => new Date((meta[l.id] || {}).received_at || l.created_at || l.updated_at);
      const spot = id => { const s = held(id); return s ? `${place(s.location_id).code} ${s.shelf}`.trim() : ""; };
      const shown = () => {
        const q = find.trim().toLowerCase(), num = (q.match(/(?:item=|ooak-)?0*(\d+)$/) || [])[1];
        return items.filter(l => (filter === "all" || (filter === "warehouse" ? held(l.id) : l.status === filter)) &&
          (!q || (num && +num === l.id) || `${(l.data || {}).t} ${(l.data || {}).b} ${l.shop} ${spot(l.id)} ${(meta[l.id] || {}).sku || ""} ${(meta[l.id] || {}).barcode || ""} ${supOf(l.id)}`.toLowerCase().includes(q)));
      };
      const label = l => window.OOKLABEL.html(l, spot(l.id), qr(window.OOKLABEL.url(l.id)), (meta[l.id] || {}).sku, supOf(l.id));

      const list = () => {
        const rows = shown();
        return rows.length ? rows.map(l => `<div class="scrow"><input type="checkbox" data-pick="${l.id}" aria-label="Select ${sku(l.id)}"${pick.has(l.id) ? " checked" : ""}>
          <div class="scinfo"><b>${esc((l.data || {}).t || "Untitled")}</b><span class="sub">${(meta[l.id] || {}).sku ? esc(meta[l.id].sku) + " · " : ""}${sku(l.id)} · ${rs(l.price)} · ${l.status}${(meta[l.id] || {}).qty > 1 ? " · qty " + meta[l.id].qty : ""}${admin && l.shop ? " · " + esc(l.shop) : ""}</span>${spot(l.id) ? `<span class="sub">In warehouse: ${esc(spot(l.id))} · ${held(l.id).status}</span>` : ""}</div>
          <div class="scacts">${l.status === "sold" ? "" : `<button class="btn sm p" data-a="edit:${l.id}">Edit</button>`}<button class="btn sm" data-a="ctl:${l.id}">Stock</button><button class="btn sm" data-a="label:${l.id}">Print label</button></div></div>`).join("") : empty("Nothing matches.");
      };

      const opts = (list, on) => list.map(x => `<option${x === on ? " selected" : ""}>${x}</option>`).join("");
      const field = (id, label, value, extra) => `<label class="f"><span>${label}</span><input id="${id}" value="${esc(value)}" ${extra || ""}></label>`;
      const editForm = () => {
        const d = editing.data || {};
        return `<form class="card" id="scedit"><h3>Edit ${sku(editing.id)}</h3>
          ${field("e_t", "Title", d.t, 'maxlength="120" required')}${field("e_p", "Price in rupees", editing.price, 'type="number" min="100" max="5000000" required')}
          ${field("e_bn", "Brand new price in rupees (optional, real price only)", d.bnp || "", 'type="number" min="100" max="20000000"')}${field("e_lp", "Listed price in rupees (optional)", d.lpr || "", 'type="number" min="100" max="20000000"')}
          ${field("e_b", "Brand", d.b, 'maxlength="60"')}<label class="f"><span>Category</span><select id="e_k">${opts(c.CATS, d.k)}</select></label>
          <label class="f"><span>Condition</span><select id="e_c">${opts(["Excellent", "Great", "Good", "Fair"], d.c)}</select></label>
          <label class="f"><span>For</span><select id="e_g">${opts(["Women", "Men", "Unisex", "Kids"], d.g)}</select></label>
          <label class="f"><span>Size</span><select id="e_s">${opts(c.SIZES, d.s)}</select></label>
          <label class="f"><span>Description and measurements</span><textarea id="e_d" rows="4" maxlength="1500" required>${esc(d.desc)}</textarea></label>
          ${field("e_f", "Flaws", d.flaw, 'maxlength="300"')}
          <label class="f"><span>Real photos (up to 8, replaces the current ones)</span><input type="file" id="e_ph" accept="image/jpeg,image/png,image/webp" multiple></label>
          <div class="sckyc">${[d.img, ...(d.imgs || [])].filter((u, i, a) => u && a.indexOf(u) === i).map(c.thumb).join("")}</div>
          <div class="cta"><button class="btn p">Save</button><button type="button" class="btn" data-a="cancel">Cancel</button></div></form>`;
      };

      const views = {
        edit: () => editForm(),
        ctl: () => { const l = items.find(x => x.id === ctl) || {}, m = meta[ctl] || {};
          return `<form class="card" id="scctl"><h3>Stock control · ${sku(ctl)}</h3><p class="sub">${esc((l.data || {}).t || "")}</p>
            ${field("k_s", "Your SKU", m.sku || "", 'maxlength="40" placeholder="TEE-BLK-M"')}${field("k_b", "Barcode (EAN, UPC or your own)", m.barcode || "", 'maxlength="40" inputmode="numeric" placeholder="Scan or type"')}
            ${field("k_q", "Quantity on hand", m.qty == null ? 1 : m.qty, 'type="number" min="0" max="100000" required')}${field("k_c", "Cost price in rupees (private)", m.cost == null ? "" : m.cost, 'type="number" min="0" max="5000000"')}
            ${admin ? `<label class="f"><span>Owner of the stock</span><select id="k_o"><option value="seller"${m.ownership !== "platform" ? " selected" : ""}>Seller</option><option value="platform"${m.ownership === "platform" ? " selected" : ""}>Platform (ONE OF A KIND)</option></select></label>` : ""}
            ${admin ? field("k_v", "Supplier code (private)", supOf(ctl), 'maxlength="30" placeholder="SUP-014"') : ""}
            ${field("k_n", "Note for the history", "", 'maxlength="200" placeholder="Why did this change?"')}
            <div class="cta"><button class="btn p">Save</button><button type="button" class="btn" data-a="ctlcancel">Cancel</button></div></form>`; },
        moves: () => panel(`Stock history (${moves.length})`, moves.length ? moves.map(m => `<div class="scrow"><div class="scinfo"><b>${m.kind} ${m.qty_delta > 0 ? "+" : ""}${m.qty_delta}</b><span class="sub">${sku(m.listing_id)} · ${day(m.created_at)}${m.note ? " · " + esc(m.note) : ""}</span></div></div>`).join("") : empty("No stock changes recorded yet. Save stock details on an item to start the history."))
          + panel(`Warehouse moves (${trail.length})`, trail.length ? trail.map(h => `<div class="scrow"><div class="scinfo"><b>${h.from_status ? "" : "Received · "}${esc(place(h.to_location).code)} ${esc(h.to_shelf || "")} · ${esc(h.to_status)}</b><span class="sub">${h.listing_id ? sku(h.listing_id) + " · " : ""}${day(h.changed_at)}${h.from_status ? " · was " + esc(place(h.from_location).code) + " " + esc(h.from_shelf || "") + " · " + esc(h.from_status) : ""}</span></div></div>`).join("") : empty("No warehouse moves recorded yet.")),
        age: () => { const now = Date.now(), B = [["0 to 30 days", 0, 30], ["31 to 60 days", 31, 60], ["61 to 90 days", 61, 90], ["Over 90 days", 91, 1e9]];
          const open = items.filter(l => l.status !== "sold").map(l => ({ l, d: Math.floor((now - since(l)) / 864e5) }));
          return stats(B.map(b => [b[0], open.filter(x => x.d >= b[1] && x.d <= b[2]).length]))
            + panel("Oldest stock first", open.length ? open.sort((a, b) => b.d - a.d).slice(0, 50).map(x => `<div class="scrow"><div class="scinfo"><b>${esc((x.l.data || {}).t || "Untitled")}</b><span class="sub">${sku(x.l.id)} · ${x.d} days · ${rs(x.l.price)}</span></div><div class="scacts"><button class="btn sm" data-a="ctl:${x.l.id}">Stock</button></div></div>`).join("") : empty("No unsold stock."))
            + `<div class="cta"><button class="btn sm" data-a="agecsv">Export ageing CSV</button></div>`; },
        count: () => `<form class="card" id="sccount"><h3>Stock count</h3><p class="sub">Enter what you counted. Differences are recorded in the history.</p>${items.filter(l => l.status !== "sold").map(l => `<label class="f"><span>${esc((l.data || {}).t || sku(l.id))} · ${(meta[l.id] || {}).sku ? esc(meta[l.id].sku) + " · " : ""}${sku(l.id)} (system: ${(meta[l.id] || {}).qty == null ? 1 : meta[l.id].qty})</span><input data-cnt="${l.id}" type="number" min="0" max="100000" placeholder="Not counted"></label>`).join("")}<div class="cta"><button class="btn p">Save count</button></div></form>`
          + (counted.length ? panel("Differences found", counted.map(x => `<div class="scrow"><div class="scinfo"><b>${sku(x.listing_id)}</b><span class="sub">Expected ${x.expected}, counted ${x.counted}</span></div></div>`).join("")) : ""),
        stock: () => stats([["Items", items.length], ["Live", items.filter(l => l.status === "live").length], ["In warehouse", stock.filter(s => s.status !== "shipped" && s.status !== "returned").length], ["Unsold value", rs(items.filter(l => l.status !== "sold").reduce((a, l) => a + l.price, 0))]])
          + `<section class="card"><div class="scbar"><input id="i_q" type="search" placeholder="Search item, SKU, supplier" value="${esc(find)}"><button class="btn sm p" data-a="scan">Scan QR</button><select id="i_f">${["all", "live", "pending", "rejected", "hidden", "sold", "warehouse"].map(f => `<option${f === filter ? " selected" : ""}>${f}</option>`).join("")}</select></div>
            <div class="scacts" style="margin:10px 0"><button class="btn sm" data-a="all">Select all shown</button><button class="btn sm p" data-a="labels">Print selected labels</button><button class="btn sm" data-a="csv">Export CSV</button></div><div id="i_list">${list()}</div></section>`,
        receive: () => `<form class="card" id="scin"><h3>Receive a piece</h3><label class="f"><span>Item code or listing number</span><input id="w_l" required placeholder="OOAK-000123"><small>A handheld scanner can type it for you.</small></label>
            <label class="f"><span>Location</span><select id="w_p" required>${places.filter(p => p.active).map(p => `<option value="${p.id}">${esc(p.code)} · ${esc(p.name)}, ${esc(p.city)}</option>`).join("")}</select></label><label class="f"><span>Shelf or bin</span><input id="w_s" maxlength="20" placeholder="A-03"></label><button class="btn p">Add to warehouse</button></form>`
          + panel(`Warehouse stock (${stock.length})`, stock.length ? stock.map(x => `<div class="scrow"><div class="scinfo"><b>${esc(x.title || "Deleted listing")}</b><span class="sub">${x.listing_id ? sku(x.listing_id) + " · " : ""}${esc(place(x.location_id).code)} ${esc(x.shelf)}</span></div>
              <div class="scacts"><select data-stock="${x.id}" aria-label="Status">${STOCK.map(s => `<option${s === x.status ? " selected" : ""}>${s}</option>`).join("")}</select><select data-move="${x.id}" aria-label="Location">${places.map(p => `<option value="${p.id}"${p.id === x.location_id ? " selected" : ""}>${esc(p.code)}</option>`).join("")}</select><button class="btn sm" data-a="shelf:${x.id}">Change shelf</button></div></div>`).join("") : empty("Nothing in the warehouse yet.")),
        places: () => panel("Locations", places.map(p => { const n = stock.filter(s => s.location_id === p.id && s.status !== "shipped" && s.status !== "returned").length; return `<div class="scrow"><div class="scinfo"><b>${esc(p.code)} · ${esc(p.name)}</b><span class="sub">${esc(p.city)} · ${n} item(s)${p.active ? "" : " · closed"}</span></div><div class="scacts"><button class="btn sm" data-a="locqr:${p.id}">Print sign</button><button class="btn sm" data-a="${p.active ? "locoff" : "locon"}:${p.id}">${p.active ? "Close" : "Reopen"}</button></div></div>`; }).join("") || empty("No locations yet."))
          + `<form class="card" id="scloc"><h3>Add a location</h3><label class="f"><span>Short code</span><input id="l_c" minlength="2" maxlength="20" required placeholder="KHI-01"></label><label class="f"><span>Name</span><input id="l_n" maxlength="60" required placeholder="Karachi Hub"></label><label class="f"><span>City</span><input id="l_y" maxlength="40" required></label><button class="btn p">Add location</button></form>`,
        qr: () => `<form class="card" id="scqr"><h3>QR code generator</h3><label class="f"><span>Text, link or code. One per line for several.</span><textarea id="q_t" rows="4" maxlength="2000" required placeholder="OOAK-000123"></textarea></label><button class="btn p">Make QR codes</button></form>`
          + (made ? `<section class="card"><div class="tags">${made}</div><div class="cta"><button class="btn p" data-a="qrprint">Print</button></div></section>` : ""),
      };

      // stock checks: records that disagree with each other (nothing is changed here)
      const mismatches = () => {
        const out = [];
        items.forEach(l => {
          const m = meta[l.id] || {}, w = held(l.id), at = w && w.status;
          if (l.status === "sold" && (at === "received" || at === "stored")) out.push([l, "Sold, but still on the shelf"]);
          if (l.status === "live" && (at === "shipped" || at === "returned")) out.push([l, `For sale, but the warehouse says ${at}`]);
          if (l.status === "live" && m.qty === 0) out.push([l, "For sale, but quantity is 0"]);
          if ((m.reserved || 0) > (m.qty == null ? 1 : m.qty)) out.push([l, "More held than in stock"]);
        });
        return out;
      };
      const title = id => ((items.find(l => l.id === id) || {}).data || {}).t || sku(id);
      const codeInput = id => `<label class="f"><span>Item code or listing number</span><input id="${id}" required placeholder="OOAK-000123"></label>`;
      views.holds = () => { const on = Object.values(meta).filter(m => m.reserved > 0);
        return `<form class="card" id="schold"><h3>Hold or release</h3>${codeInput("h_l")}<label class="f"><span>Action</span><select id="h_a"><option value="1">Hold one</option><option value="-1">Release one</option></select></label><label class="f"><span>Note</span><input id="h_n" maxlength="200" placeholder="Who is it held for?"></label><button class="btn p">Save</button></form>`
          + panel(`Held now (${on.length})`, on.length ? on.map(m => `<div class="scrow"><div class="scinfo"><b>${esc(title(m.listing_id))}</b><span class="sub">${sku(m.listing_id)} · ${m.reserved} held</span></div></div>`).join("") : empty("Nothing is on hold.")); };
      views.returns = () => (admin ? `<form class="card" id="scret"><h3>Open a return</h3>${codeInput("r_l")}<label class="f"><span>Reason</span><input id="r_r" minlength="3" maxlength="200" required></label><button class="btn p">Open return</button></form>` : "")
        + panel(`Returns (${returns.length})`, returns.length ? returns.map(r => `<div class="scrow"><div class="scinfo"><b>${esc(r.title || "Deleted listing")}</b><span class="sub">${r.listing_id ? sku(r.listing_id) + " · " : ""}${day(r.opened_at)} · ${esc(r.status)} · ${esc(r.reason)}${r.inspection ? " · " + esc(r.inspection) : ""}</span></div>${admin && r.status === "open" ? `<div class="scacts"><button class="btn sm p" data-a="retok:${r.id}">Passed, restock</button><button class="btn sm" data-a="retno:${r.id}">Failed</button></div>` : ""}</div>`).join("") : empty("No returns yet."));
      views.checks = () => { const bad = mismatches(); return panel(`Stock checks (${bad.length})`, bad.length ? bad.map(([l, why]) => `<div class="scrow"><div class="scinfo"><b>${esc((l.data || {}).t || "Untitled")}</b><span class="sub">${sku(l.id)} · ${why}</span></div><div class="scacts"><button class="btn sm" data-a="ctl:${l.id}">Stock</button></div></div>`).join("") : empty("Listings and warehouse records agree.")); };

      const self = {
        tab: "stock",
        async load() {
          const [a, p, s] = await Promise.all([
            admin ? sb.rpc("admin_inventory_v2").then(r => r.error ? sb.rpc("admin_inventory") : r) : sb.from("listings").select("id,shop,price,status,data,created_at,updated_at").eq("owner", uid).order("id", { ascending: false }).limit(500),
            sb.from("warehouse_locations").select("id,code,name,city,active").order("code"),
            sb.from("warehouse_items").select("id,listing_id,title,location_id,shelf,status").order("updated_at", { ascending: false }).limit(1000),
            loadQR(),
          ]);
          items = must(a); places = must(p); stock = must(s);
          const [mm, mv] = await Promise.all([sb.from("inventory_meta").select("listing_id,sku,barcode,ownership,cost,qty,reserved,received_at").limit(2000), sb.from("inventory_movements").select("listing_id,kind,qty_delta,note,created_at").order("id", { ascending: false }).limit(200)]);
          meta = {}; (mm.data || []).forEach(x => (meta[x.listing_id] = x)); moves = mv.data || [];
          supOf = await window.OOKLABEL.suppliers(sb);
          const wh = await sb.from("warehouse_history").select("listing_id,from_location,to_location,from_shelf,to_shelf,from_status,to_status,changed_at").order("id", { ascending: false }).limit(200);
          trail = wh.data || [];
          const rt = await sb.from("inventory_returns").select("id,listing_id,title,reason,status,inspection,opened_at").order("id", { ascending: false }).limit(200);
          returns = rt.data || [];
        },
        draw() {
          const tabs = [["stock", "Stock"], ["moves", "History"], ["age", "Ageing"], ["count", "Stock count"], ["holds", "Holds"], ["returns", "Returns"], ["checks", "Checks"], ...(admin ? [["receive", "Receive and move"], ["places", "Locations"]] : []), ["qr", "QR generator"]];
          root.innerHTML = tabbar(tabs, self.tab) + views[self.tab]();
        },
        async act(kind, id) {
          const run = async p => { const r = await p; if (r.error) throw r.error; say("Saved."); await reload(); };
          if (kind === "edit") {
            editing = admin ? must(await sb.rpc("admin_get_listing", { lid: +id })) : must(await sb.from("listings").select("id,price,status,data").eq("id", id).maybeSingle());
            self.tab = "edit"; self.draw(); return root.scrollIntoView();
          }
          if (kind === "cancel") { self.tab = "stock"; return self.draw(); }
          if (kind === "ctl") { ctl = +id; self.tab = "ctl"; self.draw(); return root.scrollIntoView(); }
          if (kind === "ctlcancel") { self.tab = "stock"; return self.draw(); }
          if (kind === "retok" || kind === "retno") {
            const note = ask("Inspection note:");
            if (note !== null && note !== undefined) await run(sb.rpc("inv_return_close", { p_id: +id, p_restock: kind === "retok", p_note: note.slice(0, 200) }));
            return;
          }
          if (kind === "agecsv") return csv("inventory-ageing.csv", [["Code", "SKU", "Title", "Days", "Price PKR"], ...items.filter(l => l.status !== "sold").map(l => [sku(l.id), (meta[l.id] || {}).sku || "", (l.data || {}).t, Math.floor((Date.now() - since(l)) / 864e5), l.price])]);
          if (kind === "label") return window.OOKLABEL.show([items.find(l => l.id === +id)], spot, i => (meta[i] || {}).sku, supOf);
          if (kind === "scan") {
            const text = await window.OOKSCAN.scan();
            if (!text) return;
            const m = text.match(/(?:item=|OOAK-)0*(\d+)/i), code = text.trim().toLowerCase();
            const hit = items.find(l => m ? l.id === +m[1] : [(meta[l.id] || {}).sku, (meta[l.id] || {}).barcode].some(v => v && String(v).toLowerCase() === code));
            find = hit ? sku(hit.id) : text.trim(); filter = "all"; self.draw();
            const s = hit && held(hit.id);
            return window.OOKSCAN.show(hit && { title: (hit.data || {}).t || "Untitled", code: sku(hit.id), price: rs(hit.price), status: s ? s.status : hit.status },
              s ? `${place(s.location_id).name} (${place(s.location_id).code}) ${s.shelf || ""}` : "");
          }
          if (kind === "labels") return pick.size ? window.OOKLABEL.show(items.filter(l => pick.has(l.id)), spot, i => (meta[i] || {}).sku, supOf) : say("Tick the items first.");
          if (kind === "all") { shown().forEach(l => pick.add(l.id)); return self.draw(); }
          if (kind === "csv") return csv("inventory.csv", [["Code", "Title", "Brand", "Size", "Shop", "Price PKR", "Status", "Location"], ...shown().map(l => [sku(l.id), l.data.t, l.data.b, l.data.s, l.shop, l.price, l.status, spot(l.id)])]);
          if (kind === "qrprint") return window.OOKLABEL.print(made);
          if (kind === "locqr") { const p = place(+id); return print(`<div class="sign">${qr(p.code)}<h1>${esc(p.code)}</h1><p>${esc(p.name)}, ${esc(p.city)}</p></div>`, "A4"); }
          if (kind === "shelf") { const v = ask("New shelf or bin:"); if (v) await run(sb.from("warehouse_items").update({ shelf: v.slice(0, 20) }).eq("id", id)); return; }
          if (kind === "locoff" || kind === "locon") return run(sb.from("warehouse_locations").update({ active: kind === "locon" }).eq("id", id));
        },
        change(e) {
          const t = e.target;
          if (t.dataset.pick) return void (t.checked ? pick.add(+t.dataset.pick) : pick.delete(+t.dataset.pick));
          if (t.id === "i_f") { filter = t.value; return self.draw(); }
          const move = t.dataset.stock ? [t.dataset.stock, { status: t.value }] : t.dataset.move ? [t.dataset.move, { location_id: +t.value }] : null;
          if (move) sb.from("warehouse_items").update(move[1]).eq("id", move[0]).then(async r => { if (r.error) throw r.error; say("Saved."); await reload(); }).catch(x => say(x.message));
        },
        async submit(e) {
          const v = i => document.getElementById(i).value.trim();
          if (e.target.id === "scqr") {
            made = v("q_t").split("\n").map(x => x.trim()).filter(Boolean).slice(0, 60).map(x => `<div class="lbl">${qr(x)}<div><b>${esc(x)}</b></div></div>`).join("");
            return self.draw();
          }
          if (e.target.id === "scctl") {
            const r = await sb.rpc("inv_save_meta", { p_listing: ctl, p_sku: v("k_s"), p_barcode: v("k_b"), p_ownership: admin ? v("k_o") : "seller", p_cost: v("k_c") === "" ? null : Math.round(+v("k_c")), p_qty: Math.round(+v("k_q")), p_note: v("k_n") });
            if (r.error) return say(r.error.code === "23505" ? "That SKU or barcode is already used on another item." : /bad_qty/.test(r.error.message) ? "Quantity must be 0 or more." : /not_allowed|platform_admin_only/.test(r.error.message) ? "You cannot change this item." : r.error.message);
            if (admin && v("k_v") !== supOf(ctl)) must(await sb.rpc("item_supplier_set", { p_listing: ctl, p_code: v("k_v") }));
            say("Saved."); self.tab = "stock"; return reload();
          }
          if (e.target.id === "sccount") {
            const lines = [...root.querySelectorAll("[data-cnt]")].filter(i => i.value !== "").map(i => ({ listing_id: +i.dataset.cnt, counted: Math.round(+i.value) }));
            if (!lines.length) return say("Enter at least one count.");
            // the database takes at most 500 lines in one call
            let found = [];
            for (let i = 0; i < lines.length; i += 500) {
              const r = await sb.rpc("inv_stock_count", { p_counts: lines.slice(i, i + 500) });
              if (r.error) return say(r.error.message);
              found = found.concat(r.data || []);
            }
            counted = found; say(counted.length ? counted.length + " difference(s) recorded." : "All counts match."); await self.load(); return self.draw();
          }
          if (e.target.id === "scedit") {
            const files = [...document.getElementById("e_ph").files], price = Math.round(+v("e_p")), button = e.target.querySelector(".p");
            if (files.length > 8) return say("Choose up to 8 photos.");
            button.disabled = true;
            try {
              const d = { t: v("e_t"), b: v("e_b"), k: v("e_k"), c: v("e_c"), g: v("e_g"), s: v("e_s"), desc: v("e_d"), flaw: v("e_f"), p: price / 280, pr: { PK: price }, bnp: Math.round(+v("e_bn")) || 0, lpr: Math.round(+v("e_lp")) || 0 };
              const urls = [];
              for (const f of files) { button.textContent = `Uploading photo ${urls.length + 1} of ${files.length}…`; urls.push(await c.upload(f)); }
              if (urls.length) { d.img = urls[0]; d.imgs = urls; }
              const r = admin ? await sb.rpc("admin_update_listing", { lid: editing.id, p_data: d, p_price: price })
                : await sb.from("listings").update({ price, data: { ...editing.data, ...d } }).eq("id", editing.id);
              if (r.error) throw r.error;
              say("Saved."); self.tab = "stock"; return reload();
            } finally { button.disabled = false; button.textContent = "Save"; }
          }
          if (e.target.id === "schold" || e.target.id === "scret") {
            const hold = e.target.id === "schold", num = (v(hold ? "h_l" : "r_l").match(/(\d+)\s*$/) || [])[1];
            if (!num) return say("Enter an item code like OOAK-000123.");
            const r = hold ? await sb.rpc("inv_hold", { p_listing: +num, p_delta: +v("h_a"), p_note: v("h_n") })
              : await sb.rpc("inv_return_open", { p_listing: +num, p_reason: v("r_r") });
            if (r.error) return say(/listing_not_found/.test(r.error.message) ? "No item has that number." : /bad_qty/.test(r.error.message) ? "You cannot hold more than you have, or release what is not held." : /not_allowed|forbidden/.test(r.error.message) ? "You cannot change this item." : r.error.code === "23505" ? "A return is already open for this item." : r.error.message);
            say("Saved."); return reload();
          }
          let table, row;
          if (e.target.id === "scin") {
            const num = (v("w_l").match(/(\d+)\s*$/) || [])[1];
            if (!num) return say("Enter an item code like OOAK-000123.");
            table = "warehouse_items"; row = { listing_id: +num, location_id: +v("w_p"), shelf: v("w_s") };
          } else { table = "warehouse_locations"; row = { code: v("l_c").toUpperCase(), name: v("l_n"), city: v("l_y") }; }
          const r = await sb.from(table).insert(row);
          if (r.error) return say(/listing_not_found/.test(r.error.message) ? "No item has that number." : r.error.code === "23505" ? "That is already added." : r.error.message);
          say("Saved."); await reload();
        },
      };
      self.click = clicker(self, say);
      // search redraws only the list, so typing is not interrupted
      root.addEventListener("input", e => { if (e.target.id === "i_q") { find = e.target.value; document.getElementById("i_list").innerHTML = list(); } });
      return self;
    },

    /* ---------------- Shipping labels ---------------- */
    labels(c) {
      const { sb, root, esc, rs, say, empty, must, reload } = c;
      const pick = new Set();
      let rows = [];
      const label = l => `<div class="ship"><div class="ship-top"><b>ONE OF A KIND</b><span>Order ${esc(l.ref)}</span></div>
        <div class="ship-to"><small>DELIVER TO</small><h2>${esc(l.name)}</h2><p>${esc(l.line)}</p><p>${esc(l.city)} ${esc(l.zip)}</p><p>Phone ${esc(l.phone)}</p></div>
        ${l.cod_total ? `<div class="ship-cod">CASH ON DELIVERY · COLLECT ${rs(l.cod_total)}${l.parcels > 1 ? " (whole order, " + l.parcels + " parcels)" : ""}</div>` : `<div class="ship-cod paid">PAID · COLLECT NOTHING</div>`}
        <div class="ship-foot">${qr(SITE + "shipping-labels.html?line=" + l.id)}<div><small>FROM</small><b>${esc(l.shop || "ONE OF A KIND")}</b><span>${esc(l.from_city || "Lahore")}, Pakistan</span><span>${l.listing_id ? sku(l.listing_id) : ""}</span><span>${esc(l.title)}</span></div></div></div>`;
      const self = {
        async load() {
          const [r] = await Promise.all([sb.rpc("shipping_labels"), loadQR()]);
          rows = must(r);
          const scanned = +new URLSearchParams(location.search).get("line");
          if (scanned) rows.sort((a, b) => (b.id === scanned) - (a.id === scanned));
        },
        draw() {
          root.innerHTML = `<section class="card"><h3>Parcels to label (${rows.length})</h3><div class="scacts" style="margin-bottom:8px"><button class="btn sm p" data-a="printsel">Print selected</button><button class="btn sm" data-a="printall">Print all</button></div>${rows.length ? rows.map(l => `<div class="scrow"><input type="checkbox" data-pick="${l.id}" aria-label="Select parcel"${pick.has(l.id) ? " checked" : ""}>
            <div class="scinfo"><b>${esc(l.title || "Item")}</b><span class="sub">Order ${esc(l.ref)} · ${esc(l.name)}, ${esc(l.city)} · ${l.status}${l.cod_total ? " · COD " + rs(l.cod_total) : ""}${l.tracking_no || l.courier ? " · " + esc([l.courier, l.tracking_no].filter(Boolean).join(" ")) : ""}</span></div>
            <div class="scacts"><button class="btn sm" data-a="one:${l.id}">Print label</button><button class="btn sm${l.status === "packing" ? " p" : ""}" data-a="ship:${l.id}">${l.status === "packing" ? "Mark shipped" : "Edit tracking"}</button></div></div>`).join("") : empty("No parcels waiting. Labels appear here when an order comes in.")}</section>`;
        },
        async act(kind, id) {
          const out = list => list.length ? print(list.map(label).join(""), "100mm 150mm") : say("Tick the parcels first.");
          if (kind === "one") return out(rows.filter(l => l.id === +id));
          if (kind === "printsel") return out(rows.filter(l => pick.has(l.id)));
          if (kind === "printall") return out(rows);
          if (kind === "ship") {
            const courier = prompt("Courier name, for example TCS or Leopards (optional):"); if (courier === null) return;
            const number = prompt("Tracking number (optional):"); if (number === null) return;
            const more = {};
            if (courier.trim()) more.p_courier = courier.trim();
            if (number.trim()) more.p_tracking = number.trim();
            const r = await sb.rpc("ship_line", { lid: +id, ...more });
            if (r.error) throw new Error(/bad_state/.test(r.error.message) ? "Enter a courier or tracking number." : "Could not update this parcel.");
            say("Saved. The buyer is told."); await reload();
          }
        },
        change(e) { const t = e.target; if (t.dataset.pick) t.checked ? pick.add(+t.dataset.pick) : pick.delete(+t.dataset.pick); },
      };
      self.click = clicker(self, say);
      return self;
    },

    /* ---------------- Finance ---------------- */
    finance(c) {
      const { sb, uid, prof, root, esc, rs, say, panel, empty, must, reload } = c;
      const admin = !!prof.is_admin, now = new Date();
      let from = iso(new Date(now.getFullYear(), now.getMonth(), 1)), to = iso(now), lines = [], ledger = [], payouts = [], book = null;
      const fee = l => Math.round(l.price * l.fee_pct / 100);
      const range = () => `<form class="card scbar" id="scrange"><label class="f"><span>From</span><input type="date" id="r_a" value="${from}" required></label><label class="f"><span>To</span><input type="date" id="r_b" value="${to}" required></label><button class="btn p">Show</button></form>`;
      const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);

      const views = {
        mine: () => {
          const done = lines.filter(l => l.released);
          return stats([["Balance", rs(sum(ledger, x => x.amount))], ["Paid sales", rs(sum(done, l => l.price))], ["Fees", rs(sum(done, fee))], ["On the way", rs(sum(lines.filter(l => !l.released && l.status !== "cancelled" && l.status !== "returned"), l => l.price - fee(l)))]])
            + panel("Statement", (ledger.length ? ledger.map(x => `<div class="kv"><span>${esc(x.note || x.kind)} · ${day(x.created_at)}</span><b style="color:${x.amount < 0 ? "var(--tom)" : "var(--forest)"}">${x.amount < 0 ? "−" : "+"}${rs(Math.abs(x.amount))}</b></div>`).join("") : empty("No money movements yet."))
              + `<div class="cta"><button class="btn" data-a="csvmine">Export CSV</button><a class="btn p" href="cloud-orders.html">Request a payout</a></div>`)
            + panel("Payouts", payouts.length ? payouts.map(p => `<div class="kv"><span>${day(p.created_at)} · ${p.status}</span><b>${rs(p.amount)}</b></div>`).join("") : empty("None yet."));
        },
        business: () => {
          if (!book) return range() + empty("Loading…");
          const inc = sum(book.entries.filter(e => e.kind === "income"), e => e.amount), exp = sum(book.entries.filter(e => e.kind === "expense"), e => e.amount);
          const earned = +book.commission + +book.protection + +book.boosts + inc;
          return range() + stats([["Orders", book.orders], ["Order value", rs(book.order_value)], ["Money earned", rs(earned)], ["Expenses", rs(exp)], ["Profit", rs(earned - exp)]])
            + panel("Profit and loss", [["Seller commission", book.commission], ["Buyer protection", book.protection], ["Listing boosts", book.boosts], ["Other income", inc], ["Expenses", -exp]].map(r => `<div class="kv"><span>${r[0]}</span><b>${rs(r[1])}</b></div>`).join("") + `<div class="kv"><span><b>Profit</b></span><b>${rs(earned - exp)}</b></div><div class="cta"><button class="btn" data-a="csvbook">Export CSV</button></div>`)
            + panel("Money you hold for others", [["Seller and buyer wallets", book.wallets_owed], ["Payouts waiting to be sent", book.payouts_waiting], ["Payouts sent in this period", book.payouts_paid]].map(r => `<div class="kv"><span>${r[0]}</span><b>${rs(r[1])}</b></div>`).join(""));
        },
        books: () => range() + `<form class="card" id="scbook"><h3>Record income or expense</h3><label class="f"><span>Type</span><select id="b_k"><option>expense</option><option>income</option></select></label><label class="f"><span>Date</span><input type="date" id="b_d" value="${iso(now)}" required></label><label class="f"><span>Category</span><input id="b_c" minlength="2" maxlength="40" required placeholder="Courier, rent, salaries, ads"></label><label class="f"><span>Amount in rupees</span><input type="number" id="b_a" min="1" max="100000000" required></label><label class="f"><span>Note</span><input id="b_n" maxlength="200"></label><button class="btn p">Save entry</button></form>`
          + panel("Entries in this period", book && book.entries.length ? book.entries.map(e => `<div class="scrow"><div class="scinfo"><b>${esc(e.category)}</b><span class="sub">${day(e.day)} · ${e.kind}${e.note ? " · " + esc(e.note) : ""}</span></div><div class="scacts"><b>${e.kind === "expense" ? "−" : "+"}${rs(e.amount)}</b><button class="btn sm" data-a="del:${e.id}">Delete</button></div></div>`).join("") : empty("No entries in this period.")),
      };

      const self = {
        tab: admin ? "business" : "mine",
        async load() {
          const [a, b, p] = await Promise.all([
            sb.from("order_lines").select("id,price,fee_pct,status,released").eq("seller", uid).limit(1000),
            sb.from("wallet_ledger").select("amount,kind,note,created_at").eq("user_id", uid).order("id", { ascending: false }).limit(1000),
            sb.from("payout_requests").select("amount,status,created_at").eq("user_id", uid).order("id", { ascending: false }).limit(100),
          ]);
          lines = must(a); ledger = must(b); payouts = must(p);
          if (admin) book = must(await sb.rpc("admin_finance", { p_from: from, p_to: to }));
        },
        draw() {
          const tabs = admin ? [["business", "Business"], ["books", "Income and expenses"], ["mine", "My wallet"]] : [["mine", "My money"]];
          root.innerHTML = tabbar(tabs, self.tab) + views[self.tab]();
        },
        async act(kind, id) {
          if (kind === "csvmine") return csv("statement.csv", [["Date", "Type", "Note", "Amount PKR"], ...ledger.map(x => [x.created_at.slice(0, 10), x.kind, x.note, x.amount])]);
          if (kind === "csvbook") return csv("accounts-" + from + "-to-" + to + ".csv", [["Line", "Amount PKR"], ["Order value", book.order_value], ["Seller commission", book.commission], ["Buyer protection", book.protection], ["Listing boosts", book.boosts], [], ["Date", "Type", "Category", "Note", "Amount PKR"], ...book.entries.map(e => [e.day, e.kind, e.category, e.note, e.amount])]);
          if (kind === "del") { if (!confirm("Delete this entry?")) return; const r = await sb.from("finance_entries").delete().eq("id", id); if (r.error) throw r.error; say("Deleted."); await reload(); }
        },
        async submit(e) {
          const v = i => document.getElementById(i).value.trim();
          if (e.target.id === "scrange") { from = v("r_a"); to = v("r_b"); return reload(); }
          const r = await sb.from("finance_entries").insert({ kind: v("b_k"), day: v("b_d"), category: v("b_c"), amount: Math.round(+v("b_a")), note: v("b_n") });
          if (r.error) throw r.error;
          say("Saved."); await reload();
        },
      };
      self.click = clicker(self, say);
      return self;
    },

    /* ---------------- Promote ---------------- */
    marketing(c) {
      const { sb, uid, prof, root, esc, rs, say, panel, empty, must, reload } = c;
      const admin = !!prof.is_admin, pick = new Set();
      let items = [], boosts = [], balance = 0, price = { boost_3d: 0, boost_7d: 0 }, card = null;
      const fields = [["name", "Your name", 30], ["shop", "Shop name", 30], ["line", "Tagline", 40], ["city", "City", 30], ["phone", "Phone or WhatsApp", 20], ["email", "Email", 40]];
      const shopUrl = () => SITE + "view.html?v=closet&a=" + encodeURIComponent(card.shop);
      const drawCard = () => {
        const cv = document.getElementById("bc"); if (!cv) return;
        const x = cv.getContext("2d");
        const text = (s, y, size, weight, colour, max) => {
          x.fillStyle = colour;
          do x.font = `${weight} ${size}px Arial, sans-serif`; while (x.measureText(s).width > max && --size > 14);
          x.fillText(s, 70, y);
        };
        x.textAlign = "left"; x.fillStyle = "#F5F1E8"; x.fillRect(0, 0, 1050, 600);
        [["#C73A1F", 0], ["#F4D35E", 350], ["#2F5D46", 700]].forEach(([colour, left]) => { x.fillStyle = colour; x.fillRect(left, 0, 350, 26); });
        x.fillStyle = "#16130F"; x.fillRect(0, 490, 1050, 110);
        text(card.shop || "Your shop", 135, 62, 800, "#C73A1F", 600);
        text(card.line, 185, 30, 400, "#16130F", 600);
        text(card.name, 285, 40, 700, "#16130F", 600);
        text(card.city, 335, 30, 400, "#16130F", 600);
        text(card.phone, 390, 34, 700, "#2F5D46", 600);
        text(card.email, 440, 28, 400, "#16130F", 600);
        text("ONE OF A KIND · oneofakindretro.com", 558, 32, 700, "#F5F1E8", 900);
        const code = QR(0, "M"); code.addData(shopUrl()); code.make();
        const n = code.getModuleCount(), cell = Math.floor(300 / n), size = cell * n, left = 980 - size, top = 120;
        x.fillStyle = "#fff"; x.fillRect(left - 16, top - 16, size + 32, size + 32);
        x.fillStyle = "#16130F";
        for (let row = 0; row < n; row++) for (let col = 0; col < n; col++) if (code.isDark(row, col)) x.fillRect(left + col * cell, top + row * cell, cell, cell);
        x.textAlign = "center"; x.font = "700 24px Arial, sans-serif"; x.fillText("Scan to see my shop", left + size / 2, top + size + 50);
      };
      const url = l => SITE + "item.html?id=" + (1000000000 + l.id);
      const live = () => items.filter(l => l.status === "live");
      const until = id => boosts.filter(b => b.listing_id === id && new Date(b.ends_at) > new Date()).map(b => b.ends_at).sort().pop();
      const name = l => esc((l.data || {}).t || "Untitled");
      const none = () => empty("You have no live listings yet. Listings can be promoted once they are approved.");

      const views = {
        boost: () => stats([["Wallet balance", rs(balance)], ["Boosted now", live().filter(l => until(l.id)).length], ["Spent on boosts", rs(boosts.reduce((a, b) => a + b.price, 0))]])
          + panel("Boost a listing", `<p class="sub">A boosted item shows first in the shop with a "Promoted" label. The fee comes out of your wallet.</p>` + (live().length ? live().map(l => `<div class="scrow">${c.thumb((l.data || {}).img)}<div class="scinfo"><b>${name(l)}</b><span class="sub">${rs(l.price)}${until(l.id) ? " · boosted until " + day(until(l.id)) : ""}</span></div>
              <div class="scacts"><button class="btn sm" data-a="boost3:${l.id}">3 days · ${rs(price.boost_3d)}</button><button class="btn sm p" data-a="boost7:${l.id}">7 days · ${rs(price.boost_7d)}</button></div></div>`).join("") : none()))
          + (admin ? `<form class="card" id="scprice"><h3>Boost prices (admin)</h3><label class="f"><span>3 days, rupees</span><input type="number" id="p_3" min="1" max="100000" value="${price.boost_3d}" required></label><label class="f"><span>7 days, rupees</span><input type="number" id="p_7" min="1" max="100000" value="${price.boost_7d}" required></label><button class="btn p">Save prices</button></form>` : ""),
        drop: () => `<form class="card" id="scdrop"><h3>Price drop</h3><p class="sub">Lower the price on several items at once. No new approval is needed.</p>
            <label class="f"><span>Lower by (percent)</span><input type="number" id="d_p" min="5" max="50" value="10" required></label>
            ${live().length ? live().map(l => `<label class="scrow"><input type="checkbox" data-pick="${l.id}"${pick.has(l.id) ? " checked" : ""}><span class="scinfo"><b>${name(l)}</b><span class="sub">${rs(l.price)}</span></span></label>`).join("") + `<button class="btn p">Lower prices</button>` : none()}</form>`,
        share: () => panel("Share your items", live().length ? live().map(l => { const text = encodeURIComponent((l.data || {}).t + " · " + rs(l.price) + " " + url(l));
            return `<div class="scrow">${c.thumb((l.data || {}).img)}<div class="scinfo"><b>${name(l)}</b><span class="sub">${rs(l.price)}</span></div><div class="scacts"><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${text}">WhatsApp</a><a class="btn sm" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url(l))}">Facebook</a><button class="btn sm" data-a="copy:${l.id}">Copy link</button><button class="btn sm" data-a="poster:${l.id}">Print QR poster</button></div></div>`; }).join("") : none()),
      };

      views.card = () => `<form class="card" id="scbc"><h3>Business card</h3><p class="sub">Standard size 89 × 51 mm. The QR code opens your shop.</p>
          ${fields.map(([k, label, max]) => `<label class="f"><span>${label}</span><input data-card="${k}" maxlength="${max}" value="${esc(card[k])}"></label>`).join("")}</form>
        <section class="card"><canvas id="bc" width="1050" height="600" style="width:100%;max-width:525px;height:auto;display:block;margin:0 auto;border:1px solid #ddd6c8;border-radius:10px"></canvas>
          <div class="cta"><button class="btn p" data-a="bcsave">Download card</button><button class="btn" data-a="bcsheet">Print a sheet of 10</button></div></section>`;

      const self = {
        tab: "boost",
        async load() {
          const [a, b, w, r] = await Promise.all([
            sb.from("listings").select("id,price,status,data").eq("owner", uid).order("id", { ascending: false }).limit(200),
            sb.from("boosts").select("listing_id,price,ends_at").eq("owner", uid).limit(500),
            sb.from("wallet_ledger").select("amount").eq("user_id", uid),
            sb.from("app_rules").select("key,num").in("key", ["boost_3d", "boost_7d"]),
            loadQR(),
          ]);
          items = must(a); boosts = must(b); balance = must(w).reduce((t, x) => t + x.amount, 0); must(r).forEach(x => (price[x.key] = +x.num));
          if (!card) {
            const me = must(await sb.from("profiles").select("shop_name,city,phone,email").eq("user_id", uid).maybeSingle()) || {};
            card = { name: "", shop: me.shop_name || prof.shop_name || "", line: "Pre-loved fashion, one of each", city: me.city || "", phone: me.phone || "", email: me.email || "" };
          }
        },
        draw() { root.innerHTML = tabbar([["boost", "Boost"], ["drop", "Price drop"], ["share", "Share"], ["card", "Business card"]], self.tab) + views[self.tab](); if (self.tab === "card") drawCard(); },
        input(e) { if (e.target.dataset.card) { card[e.target.dataset.card] = e.target.value; drawCard(); } },
        async act(kind, id) {
          const l = items.find(x => x.id === +id);
          if (kind === "boost3" || kind === "boost7") {
            const days = kind === "boost3" ? 3 : 7, cost = price["boost_" + days + "d"];
            if (balance < cost) return say("Your wallet has " + rs(balance) + ". This boost costs " + rs(cost) + ". Sales add money to your wallet.");
            if (!confirm(`Boost this item for ${days} days? ${rs(cost)} is taken from your wallet and is not refunded.`)) return;
            const r = await sb.rpc("boost_listing", { lid: l.id, p_days: days });
            if (r.error) throw new Error(/insufficient/.test(r.error.message) ? "Not enough money in your wallet." : /not_live/.test(r.error.message) ? "Only live items can be boosted." : "Could not boost this item.");
            say("Boosted."); return reload();
          }
          if (kind === "bcsave") { const link = document.createElement("a"); link.href = document.getElementById("bc").toDataURL("image/png"); link.download = "business-card.png"; return link.click(); }
          if (kind === "bcsheet") { const png = document.getElementById("bc").toDataURL("image/png"); return print(`<div class="bcsheet">${`<img src="${png}" alt="">`.repeat(10)}</div>`, "A4"); }
          if (kind === "copy") { await navigator.clipboard.writeText(url(l)); return say("Link copied."); }
          if (kind === "poster") return print(`<div class="sign">${qr(url(l))}<h1>${rs(l.price)}</h1><p>${name(l)}</p><p>Scan to buy on oneofakindretro.com</p></div>`, "A4");
        },
        change(e) { const t = e.target; if (t.dataset.pick) t.checked ? pick.add(+t.dataset.pick) : pick.delete(+t.dataset.pick); },
        async submit(e) {
          const n = i => Math.round(+document.getElementById(i).value);
          if (e.target.id === "scbc") return;
          if (e.target.id === "scprice") {
            const r = await sb.rpc("admin_set_boost_price", { p_3: n("p_3"), p_7: n("p_7") });
            if (r.error) throw r.error;
            say("Prices saved."); return reload();
          }
          const pct = n("d_p"), chosen = live().filter(l => pick.has(l.id));
          if (!chosen.length) return say("Tick the items first.");
          if (!(pct >= 5 && pct <= 50)) return say("Choose between 5 and 50 percent.");
          if (!confirm(`Lower ${chosen.length} price(s) by ${pct}%?`)) return;
          for (const l of chosen) {
            const next = Math.max(100, Math.round(l.price * (100 - pct) / 100));
            const r = await sb.from("listings").update({ price: next, data: { ...l.data, p: next / 280, pr: { ...(l.data.pr || {}), PK: next } } }).eq("id", l.id);
            if (r.error) throw r.error;
          }
          pick.clear(); say("Prices lowered."); await reload();
        },
      };
      self.click = clicker(self, say);
      return self;
    },

    /* ---------------- Accounts ---------------- */
    accounts(c) {
      const { sb, uid, prof, root, esc, rs, say, panel, empty, must } = c;
      const admin = !!prof.is_admin;
      let me = {}, all = [], open = null, find = "";
      const list = () => {
        const q = find.toLowerCase(), rows = all.filter(a => `${a.email} ${a.shop_name} ${a.city}`.toLowerCase().includes(q));
        return rows.length ? rows.map(a => `<div class="scrow"><div class="scinfo"><b>${esc(a.shop_name || a.email || "Account")}</b><span class="sub">${esc(a.email)} · ${a.is_admin ? "admin" : a.is_seller ? "seller" : "buyer"} · ID ${a.kyc}</span></div><div class="scacts"><b>${rs(a.balance)}</b><button class="btn sm" data-a="stmt:${a.user_id}">Statement</button></div></div>`).join("") : empty("No accounts match.");
      };
      const views = {
        me: () => panel("Your account", [["Email", me.email], ["Shop name", me.shop_name], ["City", me.city], ["Account type", admin ? "Admin" : "Seller"], ["Identity check", me.kyc]].map(r => `<div class="kv"><span>${r[0]}</span><b>${esc(r[1] || "—")}</b></div>`).join("")
          + `<div class="cta"><a class="btn p" href="kyc.html">Identity check</a><a class="btn" href="cloud-orders.html">Notifications and payouts</a><button class="btn" data-a="signout">Sign out</button></div>`),
        all: () => (open ? panel(`Statement: ${esc(open.name)}`, (open.rows.length ? open.rows.map(x => `<div class="kv"><span>${esc(x.note || x.kind)} · ${day(x.created_at)}</span><b>${x.amount < 0 ? "−" : "+"}${rs(Math.abs(x.amount))}</b></div>`).join("") : empty("No money movements.")) + `<div class="cta"><button class="btn" data-a="csvstmt">Export CSV</button><button class="btn" data-a="close">Close</button></div>`) : "")
          + `<section class="card"><h3>All accounts (${all.length})</h3><div class="scbar"><input type="search" id="a_q" placeholder="Search email, shop or city" value="${esc(find)}"><button class="btn sm" data-a="csvall">Export CSV</button></div><div id="a_list">${list()}</div></section>`,
      };
      const self = {
        tab: "me",
        async load() {
          me = must(await sb.from("profiles").select("email,shop_name,city,kyc").eq("user_id", uid).maybeSingle());
          const s = await sb.auth.getSession(); me.email = me.email || s.data.session.user.email;
          if (admin) all = must(await sb.rpc("admin_accounts"));
        },
        draw() { root.innerHTML = tabbar(admin ? [["me", "My account"], ["all", "All accounts"]] : [["me", "My account"]], self.tab) + views[self.tab](); },
        async act(kind, id) {
          if (kind === "signout") { await sb.auth.signOut(); location.href = "index.html"; return; }
          if (kind === "close") { open = null; return self.draw(); }
          if (kind === "stmt") { const a = all.find(x => x.user_id === id); open = { name: a.shop_name || a.email, rows: must(await sb.rpc("admin_statement", { target: id })) }; self.draw(); return root.scrollIntoView(); }
          if (kind === "csvstmt") return csv("statement.csv", [["Date", "Type", "Note", "Amount PKR"], ...open.rows.map(x => [x.created_at.slice(0, 10), x.kind, x.note, x.amount])]);
          if (kind === "csvall") return csv("accounts.csv", [["Email", "Shop", "City", "Seller", "ID check", "Balance PKR"], ...all.map(a => [a.email, a.shop_name, a.city, a.is_seller ? "yes" : "no", a.kyc, a.balance])]);
        },
      };
      self.click = clicker(self, say);
      root.addEventListener("input", e => { if (e.target.id === "a_q") { find = e.target.value; document.getElementById("a_list").innerHTML = list(); } });
      return self;
    },
  };
})();
