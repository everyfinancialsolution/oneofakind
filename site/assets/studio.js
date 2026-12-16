/* ONE OF A KIND | invitation cards, email templates, newsletter. Nothing here sends a message by itself. */
(async () => {
  const CB = window.OOAK_BACKEND || {};
  const $ = i => document.getElementById(i);
  const say = m => { const t = $("scmsg"); t.textContent = m; t.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => (t.hidden = true), 5000); };
  const page = document.body.dataset.page;
  const SITE = "oneofakindretro.com";

  if (page === "invitations") {
    const KINDS = {
      sell: ["You're invited to sell", "Your wardrobe has value. List for free and reach new buyers.", "seller-central.html"],
      supplier: ["Supplier invitation", "Open your shop with us. Enter your code on the Sell page.", "sell.html"],
      shop: ["You're invited", "Secondhand clothes, one of each. Come and find yours.", ""],
      drop: ["Drop day", "New one-of-one pieces. Once sold, gone.", "drop-days.html"],
    };
    const c = $("v_c"), x = c.getContext("2d");
    const wrap = (text, y, size, weight, colour, gap) => {
      x.font = `${weight} ${size}px Arial, sans-serif`; x.fillStyle = colour; x.textAlign = "center";
      let line = "";
      for (const w of text.split(/\s+/)) {
        if (line && x.measureText(line + " " + w).width > 860) { x.fillText(line, 540, y); y += gap; line = w; } else line = line ? line + " " + w : w;
      }
      if (line) { x.fillText(line, 540, y); y += gap; }
      return y;
    };
    const draw = () => {
      const [title, text, path] = KINDS[$("v_k").value], name = $("v_n").value.trim(), extra = $("v_x").value.trim(), msg = $("v_m").value.trim();
      x.fillStyle = "#16130F"; x.fillRect(0, 0, 1080, 1350);
      x.fillStyle = "#F5F1E8"; x.fillRect(40, 40, 1000, 1270);
      [["#C73A1F", 40], ["#F4D35E", 373], ["#2F5D46", 706]].forEach(([col, left]) => { x.fillStyle = col; x.fillRect(left, 40, 334, 22); });
      x.fillStyle = "#C73A1F"; x.beginPath(); x.arc(540, 220, 80, 0, 7); x.fill();
      x.fillStyle = "#fff"; x.font = "800 90px Arial"; x.textAlign = "center"; x.fillText("1", 540, 252);
      let y = wrap("ONE OF A KIND", 380, 44, 800, "#16130F", 56);
      y = wrap(title, y + 90, 76, 800, "#C73A1F", 88);
      if (name) y = wrap("Dear " + name + ",", y + 40, 44, 700, "#16130F", 56);
      y = wrap(msg || text, y + 24, 40, 400, "#16130F", 56);
      if (extra) {
        x.strokeStyle = "#16130F"; x.lineWidth = 4; x.setLineDash([16, 12]); x.strokeRect(190, y + 20, 700, 110); x.setLineDash([]);
        wrap(extra, y + 90, 48, 800, "#2F5D46", 60);
      }
      wrap(SITE + (path ? "/" + path : ""), 1250, 34, 700, "#16130F", 40);
    };
    const blob = () => new Promise(r => c.toBlob(r, "image/png"));
    $("invf").addEventListener("input", draw);
    $("invf").addEventListener("submit", e => e.preventDefault());
    $("v_dl").onclick = async () => { const a = document.createElement("a"); a.href = URL.createObjectURL(await blob()); a.download = "invitation.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
    $("v_sh").onclick = async () => {
      const file = new File([await blob()], "invitation.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: "ONE OF A KIND" }).catch(() => {});
      say("Sharing isn't available here. Download the card and send it yourself.");
    };
    draw();
  }

  if (page === "emails") {
    const T = {
      "Welcome a new seller": ["Welcome to ONE OF A KIND", "Hi {n},\n\nWelcome. You can now open Seller Central to add your pieces:\nhttps://oneofakindretro.com/seller-central.html\n\nClear photos, honest grades and real measurements sell best.\n\nONE OF A KIND"],
      "Invite a supplier": ["Your supplier invitation", "Hi {n},\n\nWe would like you to sell with us. Your supplier code is {x}.\nOpen https://oneofakindretro.com/sell.html and enter it to open your shop.\n\nONE OF A KIND"],
      "Listing approved": ["Your listing is live", "Hi {n},\n\n{x} is approved and now live in the shop.\n\nONE OF A KIND"],
      "Listing needs changes": ["Your listing needs a change", "Hi {n},\n\nWe could not approve {x} yet. Please update it in Seller Central and send it again:\nhttps://oneofakindretro.com/seller-central.html\n\nONE OF A KIND"],
      "Order shipped": ["Your order is on its way", "Hi {n},\n\nOrder {x} has been shipped. You have 3 days after delivery to report a problem.\n\nONE OF A KIND"],
      "Thank a buyer": ["Thank you from ONE OF A KIND", "Hi {n},\n\nThank you for your order {x}. We hope you love your one-of-one find.\n\nONE OF A KIND"],
    };
    $("m_k").innerHTML = Object.keys(T).map(k => `<option>${k}</option>`).join("");
    const fill = () => { const [s, b] = T[$("m_k").value]; $("m_s").value = s; $("m_b").value = b.replace("{n}", $("m_n").value.trim() || "there").replace("{x}", $("m_x").value.trim() || "[add here]"); };
    ["m_k", "m_n", "m_x"].forEach(i => $(i).addEventListener("input", fill));
    $("emf").addEventListener("submit", e => e.preventDefault());
    $("m_open").onclick = () => { location.href = `mailto:${encodeURIComponent($("m_to").value.trim()).replace(/%40/g, "@")}?subject=${encodeURIComponent($("m_s").value)}&body=${encodeURIComponent($("m_b").value)}`; };
    $("m_copy").onclick = () => navigator.clipboard.writeText($("m_s").value + "\n\n" + $("m_b").value).then(() => say("Copied."), () => say("Could not copy. Select the text and copy it."));
    fill();
  }

  if (page === "newsletter") {
    if (!(CB.supabase && CB.supabase.url)) return;
    const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    let client;
    const sb = async () => {
      if (!client) { const m = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm"); client = m.createClient(CB.supabase.url, CB.supabase.anonKey); }
      return client;
    };
    $("nlf").addEventListener("submit", async e => {
      e.preventDefault();
      const button = e.target.querySelector("button");
      button.disabled = true;
      try {
        const r = await (await sb()).from("newsletter_subscribers").insert({ email: $("n_e").value.trim().toLowerCase() });
        if (r.error && r.error.code !== "23505") throw r.error;
        // the same answer either way, so nobody can test whether an address is subscribed
        say("Thank you. You are on the list."); e.target.reset();
      } catch (x) { say("Sign-up isn't available just now. Please try again later."); }
      button.disabled = false;
    });
    // admins get the list; the database returns nothing to anyone else
    try {
      const c = await sb(), s = await c.auth.getSession();
      if (!s.data.session) return;
      const r = await c.from("newsletter_subscribers").select("email,created_at").order("created_at", { ascending: false }).limit(2000);
      if (r.error || !r.data.length) return;
      $("nl_admin").innerHTML = `<section class="card"><h3>Subscribers (${r.data.length})</h3><p class="sub">${r.data.slice(0, 20).map(x => esc(x.email)).join("<br>")}</p><div class="cta"><button class="btn p" id="nl_copy">Copy all addresses</button></div><p class="sub">Paste them into the Bcc field of your email app, so subscribers do not see each other.</p></section>`;
      $("nl_copy").onclick = () => navigator.clipboard.writeText(r.data.map(x => x.email).join(", ")).then(() => say("Copied."));
    } catch (x) { /* the public sign-up still works */ }
  }
})();
