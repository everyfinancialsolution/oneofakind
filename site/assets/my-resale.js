/* ONE OF A KIND | managed resale (book a pickup, follow your items) and support/disputes.
   Every rule is enforced by the database (backend/supabase-phase6-resale-help.sql), not by this page. */
(async () => {
  const CB = window.OOAK_BACKEND || {};
  const root = document.getElementById("sc");
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rs = n => "Rs " + Math.round(+n || 0).toLocaleString("en-PK");
  const day = t => (t ? new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");
  const say = m => { const t = document.getElementById("scmsg"); t.textContent = m; t.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => (t.hidden = true), 6000); };
  const panel = (t, body) => `<section class="card"><h3>${t}</h3>${body}</section>`;
  const sub = t => `<p class="sub">${t}</p>`;
  const WHY = { missing_details: "Add your city, full address and phone number.", too_many: "You already have the maximum number open.", too_short: "Please write a few more words (at least 10 letters).", order_not_found: "That order number is not on your account." };
  const why = x => WHY[x && x.message] || (/PGRST202|42883|42P01/.test((x && x.code) || "") ? "This is being set up. Please try again shortly." : "That did not work. Please try again.");
  const PICK = { booked: "Booked", collected: "Collected", received: "At our hub", closed: "Finished", cancelled: "Cancelled" };
  const ITEM = { received: "Received", inspected: "Inspected", listed: "On sale", rejected: "Not accepted", returned: "Returned to you" };
  const CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad"];
  let sb, D, tab = location.hash === "#help" ? "help" : "resale";

  const stateOf = i => i.paid_at ? `Paid ${rs(i.paid_amount)} on ${day(i.paid_at)}` : i.sold_price ? `Sold for ${rs(i.sold_price)}. Your share ${rs(i.share)}, payment due` : ITEM[i.status] || i.status;
  /* 60-day storage window from the day we received the item */
  const window60 = i => {
    if (i.paid_at || i.sold_price || i.status === "rejected" || i.status === "returned") return "";
    const left = 60 - Math.floor((Date.now() - new Date(i.received_at)) / 864e5);
    return left > 8 ? `${left} days left` : left > 0 ? `${left} days left: mark down or collect` : "Storage window ended";
  };

  const resale = () => panel("Book a pickup", `${sub("We collect, photograph, list, pack and ship. You keep 85% of each sale. Unsold items come back after 60 days.")}
    <form id="mr_form">
      <label class="f"><span>City</span><select id="mr_city">${CITIES.map(c => `<option>${c}</option>`).join("")}</select></label>
      <label class="f"><span>Pickup address</span><input id="mr_addr" autocomplete="street-address" maxlength="300" required></label>
      <label class="f"><span>Phone or WhatsApp</span><input id="mr_phone" type="tel" autocomplete="tel" maxlength="30" required></label>
      <label class="f"><span>Preferred time</span><select id="mr_slot"><option>Morning, 10 AM to 1 PM</option><option>Afternoon, 2 PM to 6 PM</option></select></label>
      <label class="f"><span>Number of bags</span><input id="mr_bags" type="number" min="1" max="20" value="1"></label>
      <label class="f"><span>About how many items</span><input id="mr_items" type="number" min="1" max="500" value="8"></label>
      <label class="f"><span>Mostly</span><select id="mr_cat"><option>Mixed</option><option>Women</option><option>Men</option><option>Kids</option><option>Shoes and bags</option></select></label>
      <div class="cta"><button class="btn p" type="submit">Book pickup</button></div>
    </form>`)
    + panel(`Your pickups (${D.pickups.length})`, D.pickups.length ? D.pickups.map(p => `<div class="kv"><span>${esc(p.city)} · ${day(p.created_at)}<br><small class="sub">${p.items} items · ${p.bags} bag(s) · ${esc(p.slot)}</small></span><b>${PICK[p.status] || esc(p.status)}</b></div>${p.status === "booked" ? `<div class="cta"><button class="btn sm" data-cancel="${p.id}">Cancel this pickup</button></div>` : ""}`).join("") : sub("No pickups yet."))
    + panel(`Your items (${D.items.length})`, D.items.length ? D.items.map(i => `<div class="kv"><span>${esc(i.title)}<br><small class="sub">Received ${day(i.received_at)}${window60(i) ? " · " + window60(i) : ""}${i.note ? " · " + esc(i.note) : ""}</small></span><b>${stateOf(i)}</b></div>`).join("") : sub("Items show here once our team has received them."));

  const help = () => panel("Get help or report a problem", `<form id="hc_form">
      <label class="f"><span>What is it about?</span><select id="hc_kind"><option value="support">A question or a problem</option><option value="dispute">A problem with an order I bought</option></select></label>
      <label class="f"><span>Order number (needed for an order problem)</span><input id="hc_ref" maxlength="40"></label>
      <label class="f"><span>Tell us what happened</span><textarea id="hc_body" rows="4" maxlength="2000" required></textarea></label>
      <div class="cta"><button class="btn p" type="submit">Send</button></div>
    </form>`)
    + panel(`Your requests (${D.cases.length})`, D.cases.length ? D.cases.map(c => `<div class="kv"><span>${c.kind === "dispute" ? "Order " + esc(c.order_ref) : "Question"} · ${day(c.created_at)}<br><small class="sub">${esc(c.body)}</small>${c.reply ? `<br><small><b>Our reply:</b> ${esc(c.reply)}</small>` : ""}</span><b>${c.status === "open" ? "Open" : c.status === "resolved" ? "Resolved" : "Closed"}</b></div>`).join("") : sub("Nothing sent yet."));

  const draw = () => {
    root.innerHTML = `<nav class="sctabs">${[["resale", "Sell for me"], ["help", "Help and disputes"]].map(t => `<button class="btn sm${t[0] === tab ? " p" : ""}" data-tab="${t[0]}">${t[1]}</button>`).join("")}</nav>${tab === "help" ? help() : resale()}`;
  };
  const load = async () => {
    const r = await sb.rpc("mr_mine");
    if (r.error) throw r.error;
    D = r.data; draw();
  };
  const call = async (fn, args, done) => {
    const r = await sb.rpc(fn, args);
    if (r.error) return say(why(r.error));
    say(done); await load();
  };

  root.addEventListener("click", e => {
    const t = e.target.closest("[data-tab]");
    if (t) { tab = t.dataset.tab; return draw(); }
    const c = e.target.closest("[data-cancel]");
    if (c && confirm("Cancel this pickup?")) { c.disabled = true; call("mr_cancel", { p_id: +c.dataset.cancel }, "Pickup cancelled.").catch(x => say(why(x))).finally(() => (c.disabled = false)); }
  });
  root.addEventListener("submit", e => {
    e.preventDefault();
    const $ = i => document.getElementById(i).value, b = e.target.querySelector("button[type=submit]");
    b.disabled = true;
    const job = e.target.id === "mr_form"
      ? call("mr_book", { p_city: $("mr_city"), p_address: $("mr_addr"), p_phone: $("mr_phone"), p_slot: $("mr_slot"), p_bags: +$("mr_bags"), p_items: +$("mr_items"), p_category: $("mr_cat") }, "Pickup booked. We will contact you to confirm the time.")
      : call("case_open", { p_kind: $("hc_kind"), p_order_ref: $("hc_ref"), p_body: $("hc_body") }, "Sent. We will reply here.");
    job.catch(x => say(why(x))).finally(() => (b.disabled = false));
  });

  try {
    if (!(CB.supabase && CB.supabase.url)) throw new Error("off");
    const m = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm");
    sb = m.createClient(CB.supabase.url, CB.supabase.anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
    const { data } = await sb.auth.getSession();
    if (!data.session) { root.innerHTML = panel("Sign in to continue", `${sub("Sign in with your email to book a pickup or ask for help. We send you a 6-digit code.")}<div class="cta"><a class="btn p" href="account.html">Sign in</a></div>`); return; }
    await load();
  } catch (x) {
    root.innerHTML = panel("Something went wrong", `${sub(why(x))}<div class="cta"><a class="btn p" href="my-resale.html">Try again</a></div>`);
  }
})();
