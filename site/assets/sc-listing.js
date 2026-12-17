/* Seller Central: full listing form. One form that can list into every section of the shop:
   clothing (women / men / kids), accessories, shoes, bags, vintage and Y2K, gems and stones,
   wholesale bundles for resellers and curated lots. Fields match what the shop reads from a listing
   (see cleanRemote in app.js): t b s c k g gr ty mat col era wt city desc flaw vid ws gem imgs.
   seller-central.js hands over the context in window.SCCTX and calls SCADD.form() / SCADD.submit(). */
(() => {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const opt = (a, sel) => a.map(x => `<option${x === sel ? " selected" : ""}>${esc(x)}</option>`).join("");
  const dl = (id, a) => `<datalist id="${id}">${a.map(x => `<option value="${esc(x)}">`).join("")}</datalist>`;

  const CATS = ["Cream Quality", "New with Tags", "Vintage and Y2K", "Grade A", "Grade B", "Grade C", "Gems and Stones", "Curated Lots", "Bundles for Resell: England", "Bundles for Resell: America"];
  const CLOTHES = ["Outerwear", "Dresses", "Tops & T-shirts", "Sweaters & sweatshirts", "Jeans", "Pants & leggings", "Pants", "Shorts", "Skirts", "Activewear", "Other clothing"];
  const SHOES = ["Boots", "Trainers", "Sandals", "Other shoes"];
  const BAGS = ["Satchels & crossbody", "Backpacks", "Other bags"];
  const ACC = ["Scarves", "Hats", "Sunglasses", "Jewellery", "Other accessories"];
  const GEMTY = ["Stones", "Raw and rough", "Polished stones", "Tumbled stones", "Clusters", "Beads", "Jewellery"];
  const TYPES = { Women: [...CLOTHES, ...SHOES, ...BAGS, ...ACC], Men: [...CLOTHES.filter(x => !/Dresses|Skirts|leggings/.test(x)), ...SHOES.filter(x => x !== "Sandals"), "Hats", "Sunglasses", "Other accessories"], Kids: ["Outerwear", "Tops & T-shirts", "Dresses", "Pants & shorts", "Other clothing", "Trainers", "Boots", "Other shoes"], Unisex: [...CLOTHES.filter(x => !/Dresses|Skirts|leggings/.test(x)), ...SHOES, "Hats", "Sunglasses", "Other accessories"], "Gems & Stones": GEMTY };
  const SIZES = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "One size", "Kids 2-3Y", "Kids 4-5Y", "Kids 6-7Y", "Kids 8-9Y", "Kids 10-12Y", "UK 3", "UK 4", "UK 5", "UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11", "UK 12", "W28", "W30", "W32", "W34", "W36", "W38"];
  const ERAS = ["1960s", "1970s", "1980s", "1990s", "Y2K", "2000s", "2010s", "Modern"];
  const CITIES = ["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta", "Sialkot", "Hyderabad"];
  const COLOURS = ["Black", "White", "Cream", "Grey", "Blue", "Navy", "Green", "Red", "Pink", "Yellow", "Brown", "Beige", "Purple", "Orange", "Multi"];
  const MATS = ["Cotton", "Denim", "Wool", "Linen", "Silk", "Leather", "Polyester", "Knit", "Corduroy", "Canvas", "Mixed"];

  const kindOf = k => (k === "Gems and Stones" ? "gem" : /^Bundles for Resell|^Curated Lots/.test(k) ? "ws" : "cloth");

  const form = () => `<form class="card" id="scadd"><h3>List an item</h3>
    <p class="sub">One form for every section of the shop. Pick the category first and the right fields appear.</p>
    <label class="f"><span>Photos (up to 8 for one listing, 20 for separate ones)</span><input type="file" id="a_ph" accept="image/jpeg,image/png,image/webp" multiple required></label>
    <div class="f"><span>What do the photos show?</span>
      <label class="scrad"><input type="radio" name="a_mode" value="one" checked> One item, several photos (gallery)</label>
      <label class="scrad"><input type="radio" name="a_mode" value="many"> Different items, one photo each (a number is added to each title)</label></div>
    <label class="f"><span>Category (where it appears in the shop)</span><select id="a_c">${opt(CATS)}</select></label>
    <label class="f"><span>Title</span><input id="a_t" maxlength="120" required placeholder="Washed denim trucker jacket"></label>
    <label class="f"><span>Price in rupees</span><input id="a_p" type="number" min="100" max="5000000" required inputmode="numeric"></label>
    <label class="f"><span>Brand new price in rupees (optional)</span><input id="a_bnp" type="number" min="100" max="20000000" inputmode="numeric" placeholder="Real current price of the same item new"></label>
    <label class="f"><span>Listed price in rupees (optional)</span><input id="a_lpr" type="number" min="100" max="20000000" inputmode="numeric" placeholder="Between the new price and your price"></label>
    <div id="a_cloth">
      <label class="f"><span>For</span><select id="a_g">${opt(["Women", "Men", "Kids", "Unisex"])}</select></label>
      <label class="f"><span>Item type</span><select id="a_ty"></select></label>
      <label class="f"><span>Size</span><input id="a_s" list="a_sl" placeholder="M, UK 8, W32 or One size" maxlength="40"></label>${dl("a_sl", SIZES)}
      <label class="f"><span>Brand</span><input id="a_b" maxlength="60" placeholder="Leave empty if unbranded"></label>
      <label class="f"><span>Material</span><input id="a_mat" list="a_ml" maxlength="60"></label>${dl("a_ml", MATS)}
      <label class="f"><span>Colour</span><input id="a_col" list="a_cl" maxlength="40"></label>${dl("a_cl", COLOURS)}
      <label class="f"><span>Era (for vintage and Y2K)</span><input id="a_era" list="a_el" maxlength="40"></label>${dl("a_el", ERAS)}
    </div>
    <div id="a_gem" hidden>
      <label class="f"><span>Stone or jewellery type</span><select id="a_gty">${opt(GEMTY)}</select></label>
      <label class="f"><span>Weight (for example 120 g or 4.5 ct)</span><input id="a_gwt" maxlength="40"></label>
      <label class="f"><span>Origin</span><input id="a_gor" maxlength="60" placeholder="Swat, Hunza, Brazil"></label>
      <label class="f"><span>Authenticity</span><select id="a_gau">${opt(["Natural", "Natural, treated", "Certified", "Lab-grown", "Not sure"])}</select></label>
      <label class="f"><span>Colour</span><input id="a_gcol" list="a_cl" maxlength="40"></label>
    </div>
    <div id="a_ws" hidden>
      <label class="f"><span>Quantity in the lot</span><input id="a_wq" type="number" min="1" max="100000" inputmode="numeric"></label>
      <label class="f"><span>Counted in</span><select id="a_wu">${opt(["pieces", "kg"])}</select></label>
      <label class="f"><span>Minimum order</span><input id="a_wm" maxlength="60" placeholder="1 bale, 5 lots, 20 kg"></label>
      <label class="f"><span>Grade split in % (Cream/A, B, C)</span>
        <span class="scsplit"><input id="a_w1" type="number" min="0" max="100" placeholder="A %"><input id="a_w2" type="number" min="0" max="100" placeholder="B %"><input id="a_w3" type="number" min="0" max="100" placeholder="C %"></span></label>
      <label class="f"><span>Mostly for</span><select id="a_wg">${opt(["Women", "Men", "Kids", "Unisex"])}</select></label>
      <label class="f"><span>Ships from</span><input id="a_wc" list="a_ctl" maxlength="40"></label>
    </div>
    <label class="f"><span>Condition</span><select id="a_q">${opt(["Excellent", "Great", "Good", "Fair"], "Good")}</select></label>
    <label class="f"><span>City</span><input id="a_city" list="a_ctl" maxlength="40" placeholder="Where the item is"></label>${dl("a_ctl", CITIES)}
    <label class="f"><span>Description and measurements</span><textarea id="a_d" rows="4" maxlength="1500" required placeholder="Fabric, fit, chest, length, anything a buyer should know"></textarea></label>
    <label class="f"><span>Flaws (leave empty if none)</span><input id="a_f" maxlength="300"></label>
    ${window.SCCTX && window.SCCTX.prof && window.SCCTX.prof.is_admin ? `<label class="f"><span>Supplier code (private, printed on the label)</span><input id="a_sup" maxlength="30" placeholder="SUP-014"></label>` : ""}
    <label class="f"><span>YouTube video (optional link or id)</span><input id="a_v" maxlength="120" placeholder="https://youtu.be/..."></label>
    <button class="btn p">Send for approval</button><p class="sub" id="a_err" role="alert" style="color:#C73A1F"></p></form>`;

  /* show the fields that belong to the chosen category */
  const sync = () => {
    const c = document.getElementById("a_c"); if (!c) return;
    const kind = kindOf(c.value), g = document.getElementById("a_g"), ty = document.getElementById("a_ty");
    document.getElementById("a_cloth").hidden = kind !== "cloth";
    document.getElementById("a_gem").hidden = kind !== "gem";
    document.getElementById("a_ws").hidden = kind !== "ws";
    if (kind === "cloth" && ty) { const cur = ty.value; ty.innerHTML = opt(TYPES[g.value] || TYPES.Women, cur); }
  };
  document.addEventListener("change", e => { if (e.target && (e.target.id === "a_c" || e.target.id === "a_g")) sync(); });
  new MutationObserver(() => { const c = document.getElementById("a_c"); if (c && !c.dataset.sc) { c.dataset.sc = 1; sync(); } }).observe(document.documentElement, { childList: true, subtree: true });

  const ytId = v => { v = String(v || "").trim(); if (!v) return ""; const m = v.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || v.match(/^([\w-]{11})$/); return m ? m[1] : ""; };

  const submit = async e => {
    const C = window.SCCTX, $ = i => document.getElementById(i), v = i => ($(i) ? $(i).value.trim() : ""), err = $("a_err"), btn = e.target.querySelector("button.p");
    const fail = m => { err.textContent = m; };
    err.textContent = "";
    const files = [...$("a_ph").files], many = document.querySelector('input[name=a_mode]:checked').value === "many";
    if (!files.length) return fail("Choose at least one photo.");
    if (many && files.length > 20) return fail("Choose up to 20 photos at a time.");
    if (!many && files.length > 8) return fail("A gallery can hold up to 8 photos.");
    const price = Math.round(+$("a_p").value), title = v("a_t"), cat = v("a_c") || $("a_c").value, kind = kindOf(cat);
    if (!(price >= 100)) return fail("Enter the price in rupees (at least 100).");
    if (!title) return fail("Add a title.");
    if (kind === "ws" && !(+v("a_wq") > 0)) return fail("Enter how many pieces or kilograms are in the lot.");
    if (kind === "cloth" && !v("a_s")) return fail("Add a size, or write One size.");
    const vid = ytId(v("a_v")); if (v("a_v") && !vid) return fail("That does not look like a YouTube link.");
    const grade = /^(Cream Quality|Grade [ABC])$/.test(cat) ? cat : "";
    const base = { k: cat, c: v("a_q"), desc: v("a_d"), flaw: v("a_f"), shop: C.prof.shop_name || "", p: price / 280, pr: { PK: price }, at: Date.now() };
    if (grade) base.gr = grade;
    const bnp = Math.round(+v("a_bnp")), lpr = Math.round(+v("a_lpr"));
    if (bnp && !(bnp > price)) return fail("The brand new price must be higher than your price.");
    if (bnp) base.bnp = bnp;
    if (bnp && lpr > price && lpr < bnp) base.lpr = lpr;
    if (v("a_city")) base.city = v("a_city");
    if (vid) base.vid = vid;
    if (kind === "cloth") Object.assign(base, { g: $("a_g").value, ty: v("a_ty"), s: v("a_s"), b: v("a_b"), mat: v("a_mat"), col: v("a_col"), era: v("a_era") });
    if (kind === "gem") Object.assign(base, { g: "Gems & Stones", ty: v("a_gty"), s: "One size", b: "Unbranded", col: v("a_gcol"), gem: { wt: v("a_gwt"), origin: v("a_gor"), auth: v("a_gau") } });
    if (kind === "ws") Object.assign(base, { g: v("a_wg") || "Unisex", s: "Mixed", b: "Mixed", city: v("a_wc") || base.city, ws: { q: +v("a_wq"), u: v("a_wu"), m: v("a_wm"), g: [+v("a_w1") || 0, +v("a_w2") || 0, +v("a_w3") || 0] } });
    Object.keys(base).forEach(k => { if (base[k] === "" || base[k] === undefined) delete base[k]; });
    btn.disabled = true;
    const supplier = $("a_sup") ? $("a_sup").value.trim() : "";
    let done = 0;
    const made = [];
    try {
      if (many) {
        for (const f of files) {
          btn.textContent = `Uploading ${done + 1} of ${files.length}…`;
          const data = { ...base, t: files.length > 1 ? `${title} ${done + 1}` : title, img: await C.upload(f) };
          const r = await C.sb.from("listings").insert({ shop: C.prof.shop_name, price, status: "live", data }).select("id,shop,price,data").single();
          if (r.error) throw r.error;
          made.push(r.data); done++;
        }
      } else {
        const urls = [];
        for (const f of files) { btn.textContent = `Uploading photo ${urls.length + 1} of ${files.length}…`; urls.push(await C.upload(f)); }
        const data = { ...base, t: title, img: urls[0] }; if (urls.length > 1) data.imgs = urls;
        const r = await C.sb.from("listings").insert({ shop: C.prof.shop_name, price, status: "live", data }).select("id,shop,price,data").single();
        if (r.error) throw r.error;
        made.push(r.data); done = 1;
      }
      C.say(`${done} listing(s) sent.`); await C.reload();
      if (window.OOKLABEL) (async () => {
        for (const m of made) if (supplier) { const r = await C.sb.rpc("item_supplier_set", { p_listing: m.id, p_code: supplier }); if (r.error) C.say("Listed, but the supplier code was not saved."); }
        await window.OOKLABEL.show(made, null, null, await window.OOKLABEL.suppliers(C.sb));
      })().catch(() => C.say("Listed. Print the label from Inventory."));
    } catch (x) {
      fail(`${done} sent. ${x.message || "The rest did not upload."}`);
      btn.disabled = false; btn.textContent = "Send for approval";
    }
  };
  window.SCADD = { form, submit, types: TYPES, cats: CATS };
})();
