/* ONE OF A KIND: scan an item label with the phone or laptop camera, and show where the item is. */
(() => {
  document.head.insertAdjacentHTML("beforeend", `<style>
.scanbox{border:0;border-radius:20px;padding:18px;width:min(440px,94vw);max-height:88vh;overflow:auto;background:#F5F1E8;color:#16130F}
.scanbox::backdrop{background:rgba(22,19,15,.6)}
.scanbox h3{margin:0 0 6px}
.scanbox video{width:100%;aspect-ratio:1;object-fit:cover;border-radius:16px;background:#16130F;display:block}
.scanbox .row{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}
.scanbox .row .btn{flex:1;min-height:44px;cursor:pointer;display:flex;align-items:center;justify-content:center;text-align:center}
.scanbox .where{background:#fff;border:2px solid #16130F;border-radius:16px;padding:16px;margin:12px 0;font:800 28px/1.2 var(--fd,system-ui);text-align:center;overflow-wrap:anywhere}
.scanbox input[type=file]{display:none}
</style>`);

  function box(html) {
    const d = document.body.appendChild(document.createElement("dialog"));
    d.className = "scanbox";
    d.innerHTML = html;
    d.addEventListener("click", e => { if (e.target.closest("[data-close]")) d.close(); });
    d.addEventListener("close", () => d.remove());
    d.showModal();
    return d;
  }

  async function reader() {
    if ("BarcodeDetector" in window) {
      const detector = new window.BarcodeDetector();
      return async source => ((await detector.detect(source))[0] || {}).rawValue;
    }
    /* iPhone and some laptops have no built-in reader */
    const jsQR = (await import("https://cdn.jsdelivr.net/npm/jsqr@1.4.0/+esm")).default;
    const canvas = document.createElement("canvas"), g = canvas.getContext("2d", { willReadFrequently: true });
    return async source => {
      const w = source.videoWidth || source.width, h = source.videoHeight || source.height;
      if (!w) return;
      const k = Math.min(1, 900 / Math.max(w, h));
      canvas.width = w * k;
      canvas.height = h * k;
      g.drawImage(source, 0, 0, canvas.width, canvas.height);
      return (jsQR(g.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height) || {}).data;
    };
  }

  /* resolves with the text in the code, or null when closed */
  function scan() {
    return new Promise(done => {
      const d = box(`<h3>Scan a label</h3><p class="sub" data-msg>Point the camera at the QR code on the item.</p><video playsinline muted></video>
        <div class="row"><label class="btn">Use a photo<input type="file" accept="image/*" capture="environment"></label><button type="button" class="btn" data-close>Close</button></div>`);
      const video = d.querySelector("video"), say = t => (d.querySelector("[data-msg]").textContent = t);
      let stream, found = null, open = true;
      const ready = reader();
      const finish = text => { found = text; d.close(); };
      d.addEventListener("close", () => {
        open = false;
        if (stream) stream.getTracks().forEach(t => t.stop());
        done(found);
      });
      d.querySelector("input").addEventListener("change", async e => {
        const file = e.target.files[0];
        if (!file) return;
        try {
          const text = await (await ready)(await createImageBitmap(file));
          if (text) finish(text); else say("No code found in that photo. Try again, closer and in good light.");
        } catch (x) { say("That photo could not be read."); }
      });
      (async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
          if (!open) return stream.getTracks().forEach(t => t.stop());
          video.srcObject = stream;
          await video.play();
          const read = await ready;
          const look = async () => {
            if (!open) return;
            const text = await read(video).catch(() => null);
            if (text) return finish(text);
            setTimeout(look, 200);
          };
          look();
        } catch (x) {
          video.hidden = true;
          say("The camera is not available. Allow camera access, or use a photo of the label.");
        }
      })();
    });
  }

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  /* item = {title, code, price, status}; where = shelf text, empty when not placed */
  function show(item, where) {
    box(item
      ? `<h3>${esc(item.title)}</h3><p class="sub">${esc([item.code, item.price, item.status].filter(Boolean).join(" · "))}</p><div class="where">${esc(where || "Not in the warehouse yet")}</div><div class="row"><button type="button" class="btn p" data-close>OK</button></div>`
      : `<h3>Item not found</h3><p class="sub">That code does not match any item you can see.</p><div class="row"><button type="button" class="btn p" data-close>OK</button></div>`);
  }

  window.OOKSCAN = { scan, show };
})();
