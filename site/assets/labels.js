/* ONE OF A KIND: the warehouse label for one item: item code, QR code and details. Print it and attach it to the piece. */
(() => {
  const sku = id => "OOAK-" + String(id).padStart(6, "0");
  /* scanning the code opens this item in Inventory for the signed-in team or owner */
  const url = id => "https://oneofakindretro.com/inventory.html?item=" + id;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  document.head.insertAdjacentHTML("beforeend", `<style>
.tag{width:62mm;height:40mm;box-sizing:border-box;padding:2.5mm;display:flex;gap:2.5mm;background:#fff;color:#000;border:.3mm solid #000;border-radius:2mm;overflow:hidden;break-inside:avoid;font:500 8pt/1.25 var(--fb,system-ui);text-align:left}
.tag-qr{width:24mm;display:flex;flex-direction:column;justify-content:space-between;align-items:center;flex:none}
.tag-qr svg{width:24mm!important;height:24mm!important}
.tag-qr i{font:800 7pt var(--fb,system-ui);font-style:normal;letter-spacing:.1em}
.tag-qr span{font:800 8.5pt var(--fd,system-ui);white-space:nowrap}
.tag-in{display:flex;flex-direction:column;min-width:0;flex:1}
.tag-in em{font:800 7pt var(--fd,system-ui);font-style:normal;letter-spacing:.08em;border-bottom:.3mm solid #000;padding-bottom:.8mm;margin-bottom:1mm}
.tag-in b{font-size:9pt;line-height:1.2;max-height:2.4em;overflow:hidden;overflow-wrap:anywhere}
.tag-in span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tag-in strong{margin-top:auto;font:800 14pt var(--fd,system-ui)}
.tags{display:flex;flex-wrap:wrap;gap:3mm}
.tagbox{border:0;border-radius:20px;padding:20px;width:min(520px,94vw);max-height:86vh;overflow:auto;background:#F5F1E8;color:#16130F}
.tagbox::backdrop{background:rgba(22,19,15,.55)}
.tagbox h3{margin:0 0 6px}
.tagbox .tags{justify-content:center;margin:14px 0}
.tagbox .cta{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.tagbox .btn.p{background:#C73A1F!important;color:#fff!important}
@media print{#print .tag{margin:0}#print .tags.roll{display:block}#print .tags.roll .tag{break-after:page;border:0}}
</style>`);

  /* l = a listing row {id, price, data}; spot = warehouse place; code = the drawn QR code */
  const store = l => (/flagship/i.test(l.shop || "") ? "FLAGSHIP" : "MARKET");
  /* supplier codes this person may see: id -> code */
  async function suppliers(sb) {
    const r = await sb.rpc("item_supplier_codes");
    const map = new Map((r.data || []).map(x => [x.listing_id, x.code]));
    return id => map.get(id) || "";
  }

  function html(l, spot, code, own, sup) {
    const d = l.data || {};
    return `<div class="tag"><div class="tag-qr">${code}<span>${sku(l.id)}</span><i>${store(l)}</i></div><div class="tag-in"><em>ONE OF A KIND</em><b>${esc(d.t || "Untitled")}</b>` +
      `<span>${esc([d.b, d.s && "Size " + d.s, d.c].filter(Boolean).join(" · "))}</span>` +
      (own ? `<span>SKU ${esc(own)}</span>` : "") + (sup ? `<span>Supplier ${esc(sup)}</span>` : "") + (spot ? `<span>Shelf ${esc(spot)}</span>` : "") +
      `<strong>Rs ${Number(l.price || 0).toLocaleString("en-US")}</strong></div></div>`;
  }

  /* roll = one label on each page of a label printer; otherwise a sheet of A4 */
  function print(tags, roll) {
    let box = document.getElementById("print");
    if (!box) { box = document.body.appendChild(document.createElement("div")); box.id = "print"; }
    let css = document.getElementById("printsize");
    if (!css) { css = document.head.appendChild(document.createElement("style")); css.id = "printsize"; }
    css.textContent = `@media screen{#print{display:none}}@page{size:${roll ? "62mm 40mm" : "A4"};margin:${roll ? "0" : "8mm"}}`;
    box.innerHTML = `<div class="tags${roll ? " roll" : ""}">${tags}</div>`;
    setTimeout(() => window.print(), 100);
  }

  /* the same label drawn as a picture, 62 x 40 mm at 300 dpi */
  function canvas(l, q, spot, own, sup) {
    const d = l.data || {}, c = document.createElement("canvas"), W = 732, H = 472;
    c.width = W; c.height = H;
    const g = c.getContext("2d"), FD = '"Bricolage Grotesque",system-ui,sans-serif', FB = '"DM Sans",system-ui,sans-serif';
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "#000"; g.lineWidth = 4; g.strokeRect(4, 4, W - 8, H - 8);
    g.fillStyle = "#000";
    const n = q.getModuleCount(), cell = Math.floor(284 / n);
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(34 + k * cell, 40 + r * cell, cell, cell);
    g.textAlign = "center"; g.font = `800 36px ${FD}`; g.fillText(sku(l.id), 34 + n * cell / 2, 430);
    g.font = `800 24px ${FB}`; g.fillText(store(l), 34 + n * cell / 2, 380);
    g.textAlign = "left";
    const x = 350, max = W - x - 30;
    g.font = `800 28px ${FD}`; g.fillText("ONE OF A KIND", x, 62); g.fillRect(x, 76, max, 3);
    g.font = `800 36px ${FB}`;
    let line = "", y = 124, rows = 0;
    for (const word of String(d.t || "Untitled").split(/\s+/)) {
      if (line && g.measureText(line + " " + word).width > max) { g.fillText(line, x, y, max); y += 42; line = word; if (++rows === 1) continue; }
      else line = line ? line + " " + word : word;
    }
    g.fillText(line, x, y, max);
    g.font = `500 28px ${FB}`;
    [[d.b, d.s && "Size " + d.s, d.c].filter(Boolean).join(" · "), own && "SKU " + own, sup && "Supplier " + sup, spot && "Shelf " + spot].filter(Boolean).forEach(t => { y += 40; g.fillText(t, x, y, max); });
    g.font = `800 58px ${FD}`; g.fillText("Rs " + Number(l.price || 0).toLocaleString("en-US"), x, 430, max);
    return c;
  }

  async function show(listings, spotOf, ownOf, supOf) {
    if (!listings.length) return;
    const QR = (await import("https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm")).default;
    const made = listings.map(l => {
      const q = QR(0, "M"); q.addData(url(l.id)); q.make();
      const spot = spotOf ? spotOf(l.id) : "", own = ownOf ? ownOf(l.id) : "", sup = supOf ? supOf(l.id) : "";
      return { l, q, spot, own, sup, tag: html(l, spot, q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }), own, sup) };
    });
    const tags = made.map(m => m.tag).join("");
    const pictures = () => made.map(m => canvas(m.l, m.q, m.spot, m.own, m.sup));
    const d = document.body.appendChild(document.createElement("dialog"));
    d.className = "tagbox";
    d.setAttribute("aria-label", "Item labels");
    d.innerHTML = `<h3>${listings.length > 1 ? "Your labels are ready" : "Your label is ready"}</h3><p class="sub">Print it and attach it to the item in the warehouse.</p><div class="tags">${tags}</div>` +
      `<div class="cta"><button type="button" class="btn p" data-l="roll">Print on label printer</button><button type="button" class="btn" data-l="a4">Print on A4 sheet</button><button type="button" class="btn" data-l="img">Save as image</button><button type="button" class="btn" data-l="pdf">Save as PDF</button><button type="button" class="btn" data-l="close">Close</button></div>`;
    d.addEventListener("click", e => {
      const b = e.target.closest("[data-l]");
      if (!b) return;
      if (b.dataset.l === "close") return d.close();
      const name = listings.length > 1 ? "ook-labels" : sku(listings[0].id);
      if (b.dataset.l === "img") return pictures().forEach((c, i) => window.OOKSAVE.image(c, sku(listings[i].id)));
      if (b.dataset.l === "pdf") return window.OOKSAVE.pdf(pictures(), 62, 40, name);
      print(tags, b.dataset.l === "roll");
    });
    d.addEventListener("close", () => d.remove());
    d.showModal();
  }

  window.OOKLABEL = { sku, url, html, print, show, suppliers };
})();
