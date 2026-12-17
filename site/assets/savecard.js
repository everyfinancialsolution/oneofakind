/* ONE OF A KIND: save cards and labels as an image or a PDF, without any other service. */
(() => {
  const clean = name => String(name || "card").trim().replace(/[^\p{L}\p{N}]+/gu, "-");
  function give(blob, file) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const image = (canvas, name) => canvas.toBlob(blob => give(blob, clean(name) + ".png"), "image/png");

  /* one page per canvas, each page exactly the card size in millimetres */
  function pdf(canvases, wmm, hmm, name) {
    const pt = mm => (mm * 72 / 25.4).toFixed(2), W = pt(wmm), H = pt(hmm);
    const parts = [], offsets = [];
    let size = 0;
    const put = chunk => {
      const bytes = typeof chunk === "string" ? new TextEncoder().encode(chunk) : chunk;
      parts.push(bytes);
      size += bytes.length;
    };
    const obj = (n, body) => { offsets[n] = size; put(`${n} 0 obj\n`); body(); put("\nendobj\n"); };
    put("%PDF-1.4\n");
    obj(1, () => put("<< /Type /Catalog /Pages 2 0 R >>"));
    obj(2, () => put(`<< /Type /Pages /Count ${canvases.length} /Kids [${canvases.map((c, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`));
    canvases.forEach((canvas, i) => {
      const page = 3 + i * 3, content = page + 1, img = page + 2;
      const flat = document.createElement("canvas");
      flat.width = canvas.width;
      flat.height = canvas.height;
      const g = flat.getContext("2d");
      g.fillStyle = "#fff";
      g.fillRect(0, 0, flat.width, flat.height);
      g.drawImage(canvas, 0, 0);
      const jpeg = Uint8Array.from(atob(flat.toDataURL("image/jpeg", .95).split(",")[1]), c => c.charCodeAt(0));
      const draw = `q ${W} 0 0 ${H} 0 0 cm /Im Do Q`;
      obj(page, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im ${img} 0 R >> >> /Contents ${content} 0 R >>`));
      obj(content, () => put(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`));
      obj(img, () => {
        put(`<< /Type /XObject /Subtype /Image /Width ${flat.width} /Height ${flat.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
        put(jpeg);
        put("\nendstream");
      });
    });
    const xref = size;
    put(`xref\n0 ${offsets.length}\n0000000000 65535 f \n` + offsets.slice(1).map(o => String(o).padStart(10, "0") + " 00000 n \n").join(""));
    put(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    give(new Blob(parts, { type: "application/pdf" }), clean(name) + ".pdf");
  }

  window.OOKSAVE = { image, pdf };
})();
