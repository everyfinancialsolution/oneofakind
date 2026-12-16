/* Seller Central: branded cover-photo frame.
   Adds "Take cover photo" and "Add frame to chosen photos" to the Add listings form (#a_ph).
   The frame (logo, website, company number, "Only one") is drawn onto the picture with a canvas,
   so the framed JPEG is what gets uploaded. Nothing here talks to the database. */
(() => {
  "use strict";
  const SITE = "oneofakindretro.com", PHONE = "+44 7708 213434", TAG = "Only one. Never restocked.";
  const GOLD = "#C9A25A", INK = "#16130F", RED = "#C73A1F", S = 1000;
  const FRAMED = "ook-framed-";

  // Draw one square cover: dark bands top and bottom, photo in the middle, gold edge.
  async function frame(file) {
    if (file.name.indexOf(FRAMED) === 0) return file;           // already framed
    const url = URL.createObjectURL(file);
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("Could not read " + file.name)); i.src = url; });
    const c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d"), fam = getComputedStyle(document.body).fontFamily || "sans-serif";
    const top = 110, bot = 120, ph = S - top - bot;
    g.fillStyle = INK; g.fillRect(0, 0, S, S);
    // photo: cover-fit into the middle window
    const k = Math.max(S / im.width, ph / im.height), w = im.width * k, h = im.height * k;
    g.save(); g.beginPath(); g.rect(0, top, S, ph); g.clip(); g.drawImage(im, (S - w) / 2, top + (ph - h) / 2, w, h); g.restore();
    URL.revokeObjectURL(url);
    // gold hairlines around the photo window
    g.fillStyle = GOLD; g.fillRect(0, top - 3, S, 3); g.fillRect(0, top + ph, S, 3);
    // top band: logo mark + name + website
    const lx = 36, ly = 22, ls = 66;
    g.fillStyle = RED; rr(g, lx, ly, ls, ls, 16); g.fill();
    g.strokeStyle = "#fff"; g.lineWidth = 6; g.beginPath(); g.arc(lx + ls / 2, ly + ls / 2, ls * 0.29, 0, 7); g.stroke();
    g.fillStyle = "#fff"; g.beginPath();
    [[.55, .33], [.55, .67], [.465, .67], [.465, .44], [.4, .47], [.4, .39], [.485, .33]].forEach((p, i) => g[i ? "lineTo" : "moveTo"](lx + p[0] * ls, ly + p[1] * ls)); g.fill();
    g.fillStyle = GOLD; g.textBaseline = "alphabetic"; g.textAlign = "left";
    g.font = `800 40px ${fam}`; g.fillText("ONE OF A KIND", lx + ls + 22, 62);
    g.fillStyle = "#EDE6D6"; g.font = `500 24px ${fam}`; g.fillText(SITE, lx + ls + 22, 92);
    // bottom band: number + tagline
    g.textAlign = "center"; g.fillStyle = GOLD; g.font = `800 44px ${fam}`; g.fillText(PHONE, S / 2, S - bot + 56);
    g.fillStyle = "#EDE6D6"; g.font = `500 25px ${fam}`; g.fillText(TAG, S / 2, S - bot + 96);
    // outer gold border
    g.strokeStyle = GOLD; g.lineWidth = 8; g.strokeRect(4, 4, S - 8, S - 8);
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.88));
    return new File([blob], FRAMED + Date.now() + "-" + Math.random().toString(36).slice(2, 6) + ".jpg", { type: "image/jpeg" });
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  const setFiles = (input, files) => { const dt = new DataTransfer(); files.forEach(f => dt.items.add(f)); input.files = dt.files; input.dispatchEvent(new Event("change", { bubbles: true })); };
  const say = m => { const t = document.getElementById("sccovmsg"); if (t) t.textContent = m; };

  // Camera overlay: live back-camera preview with the frame drawn around it.
  async function camera(input) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return say("This browser has no camera access. Use 'Choose from gallery'.");
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1600 }, height: { ideal: 1600 } }, audio: false }); }
    catch (e) { return say("Camera not allowed or not found. Use 'Choose from gallery' instead."); }
    const ov = document.createElement("div"); ov.className = "sccov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Take cover photo");
    ov.innerHTML = `<div class="sccbox"><div class="sccframe"><div class="scctop"><b>ONE OF A KIND</b><span>${SITE}</span></div><video playsinline muted autoplay></video><div class="sccbot"><b>${PHONE}</b><span>${TAG}</span></div></div>
      <div class="sccbtns"><button type="button" class="btn" data-c="x">Cancel</button><button type="button" class="btn p" data-c="shot">Take photo</button></div></div>`;
    document.body.appendChild(ov);
    const v = ov.querySelector("video"); v.srcObject = stream; v.play().catch(() => {});
    const stop = () => { stream.getTracks().forEach(t => t.stop()); ov.remove(); };
    ov.addEventListener("click", async e => {
      const b = e.target.closest("[data-c]"); if (!b) return;
      if (b.dataset.c === "x") return stop();
      if (!v.videoWidth) return;
      const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext("2d").drawImage(v, 0, 0);
      const raw = await new Promise(r => c.toBlob(r, "image/jpeg", 0.92));
      stop();
      const f = await frame(new File([raw], "camera-" + Date.now() + ".jpg", { type: "image/jpeg" }));
      setFiles(input, [...input.files, f]); say("Framed photo added. Take another, or finish the form below.");
    });
  }

  function style() {
    if (document.getElementById("sccss")) return;
    const s = document.createElement("style"); s.id = "sccss";
    s.textContent = `.sccrow{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.sccprev{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.sccprev img{width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid ${GOLD}}
.sccov{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;padding:12px}
.sccbox{width:min(100%,520px)}.sccframe{position:relative;aspect-ratio:1/1;background:${INK};border:3px solid ${GOLD};border-radius:10px;overflow:hidden;display:flex;flex-direction:column}
.sccframe video{flex:1;min-height:0;width:100%;object-fit:cover;border-top:2px solid ${GOLD};border-bottom:2px solid ${GOLD}}
.scctop,.sccbot{background:${INK};color:${GOLD};text-align:center;padding:8px 10px;line-height:1.2}.scctop b{font-size:18px;display:block}.sccbot b{font-size:20px;display:block}
.scctop span,.sccbot span{color:#EDE6D6;font-size:12px}.sccbtns{display:flex;gap:10px;margin-top:12px}.sccbtns .btn{flex:1}`;
    document.head.appendChild(s);
  }

  function enhance() {
    const input = document.getElementById("a_ph");
    if (!input || input.dataset.cov) return;
    input.dataset.cov = "1"; style();
    const box = document.createElement("div");
    box.innerHTML = `<div class="sccrow"><button type="button" class="btn p sm" data-k="cam">Take cover photo</button><button type="button" class="btn sm" data-k="frame">Add frame to chosen photos</button></div>
      <small>Frame = our logo, website and company number on the picture. <b>Take cover photo</b> frames it for you. Photos chosen from gallery are framed with the second button.</small>
      <div class="sccprev" id="sccprev"></div><small id="sccovmsg" aria-live="polite"></small>`;
    input.closest("label").after(box);
    const prev = () => { const p = document.getElementById("sccprev"); p.innerHTML = ""; [...input.files].forEach(f => { const i = new Image(); i.alt = ""; i.src = URL.createObjectURL(f); p.appendChild(i); }); };
    input.addEventListener("change", prev);
    box.addEventListener("click", async e => {
      const b = e.target.closest("[data-k]"); if (!b) return;
      if (b.dataset.k === "cam") return camera(input);
      if (!input.files.length) return say("Choose photos first.");
      try { const out = []; for (const f of input.files) out.push(await frame(f)); setFiles(input, out); say(out.length + " photo(s) framed."); }
      catch (x) { say(x.message || "Could not frame the photos."); }
    });
    prev();
  }
  window.SCCOVER = { frame };
  new MutationObserver(enhance).observe(document.getElementById("sc") || document.body, { childList: true, subtree: true });
  enhance();
})();
