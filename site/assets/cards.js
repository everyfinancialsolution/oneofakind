/* ONE OF A KIND: draws membership, loyalty, invitation and edition cards on a canvas. Print size 85.6 x 54 mm at 300 dpi. */
(() => {
  const W = 1012, H = 638;
  const FD = '"Bricolage Grotesque","DM Sans",system-ui,sans-serif';
  const FB = '"DM Sans",system-ui,sans-serif';
  const TYPES = {
    member: ["Member card", "MEMBER"],
    exclusive: ["Exclusive member card", "EXCLUSIVE MEMBER"],
    monthly: ["Monthly membership card", "MONTHLY MEMBERSHIP"],
    club: ["Private Club card", "PRIVATE CLUB"],
    loyalty: ["Loyalty card", "LOYALTY CARD"],
    invite: ["Invitation card", "YOU ARE INVITED"],
    edition: ["Limited edition card", "LIMITED EDITION"],
    appointment: ["Appointment invitation card", "YOUR APPOINTMENT"]
  };
  /* bg colours, text, foil */
  const DESIGNS = {
    ivory: ["Ivory", "#FFFBF2", "#EDE4D0", "#16130F", "#C73A1F"],
    red: ["House red", "#D4492C", "#7A1F0F", "#FFF6E8", "#F4D9A0"],
    ink: ["Ink and gold", "#2A241C", "#0E0C09", "#F5F1E8", "#E8C27A"],
    emerald: ["Emerald", "#1F5A45", "#0B2A20", "#F1F7F2", "#E8C27A"],
    plum: ["Plum", "#6B2D5C", "#2A0F25", "#FBEFF7", "#F2C9A0"],
    gold: ["Gold", "#F2D79B", "#B98D3E", "#16130F", "#5A3A06"]
  };

  function fit(g, text, weight, size, family, max) {
    do g.font = `${weight} ${size}px ${family}`;
    while (g.measureText(text).width > max && (size -= 2) > 14);
    return size;
  }
  function spaced(g, text, x, y, gap, right) {
    const width = [...text].reduce((n, c) => n + g.measureText(c).width + gap, -gap);
    let at = right ? x - width : x;
    for (const c of text) { g.fillText(c, at, y); at += g.measureText(c).width + gap; }
  }

  /* card = {type, design, name, number, valid, line, stamps} */
  function draw(canvas, card) {
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext("2d");
    const [, from, to, ink, foil] = DESIGNS[card.design] || DESIGNS.ink;
    const label = (TYPES[card.type] || TYPES.member)[1];
    g.save();
    g.beginPath(); g.roundRect(0, 0, W, H, 44); g.clip();
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, from); bg.addColorStop(1, to);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    /* fine engraved rings, like a banknote */
    g.strokeStyle = foil; g.lineWidth = 1; g.globalAlpha = .17;
    for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(W - 70, 70, 60 + i * 17, 42 + i * 13, i * .11, 0, Math.PI * 2); g.stroke(); }
    g.globalAlpha = 1;
    /* a soft band of light */
    const sheen = g.createLinearGradient(0, 0, W, H);
    sheen.addColorStop(.3, "rgba(255,255,255,0)"); sheen.addColorStop(.48, "rgba(255,255,255,.14)"); sheen.addColorStop(.66, "rgba(255,255,255,0)");
    g.fillStyle = sheen; g.fillRect(0, 0, W, H);

    g.strokeStyle = foil; g.lineWidth = 3;
    g.beginPath(); g.roundRect(24, 24, W - 48, H - 48, 28); g.stroke();

    /* mark and name of the shop */
    g.textBaseline = "alphabetic"; g.textAlign = "left";
    g.fillStyle = foil; g.beginPath(); g.arc(98, 100, 34, 0, Math.PI * 2); g.fill();
    g.fillStyle = from; g.textAlign = "center"; g.font = `800 40px ${FD}`; g.fillText("1", 98, 114);
    g.textAlign = "left"; g.fillStyle = ink; g.font = `800 34px ${FD}`; g.fillText("ONE OF A KIND", 150, 98);
    g.font = `600 17px ${FB}`; g.fillStyle = foil; spaced(g, "SECONDHAND, ONE OF EACH", 151, 128, 3);

    g.fillStyle = foil; g.font = `800 22px ${FB}`; spaced(g, label, 66, 222, 6);

    const name = card.name.trim() || "Your Name";
    g.fillStyle = ink; fit(g, name, 800, 74, FD, W - 140); g.fillText(name, 64, 320);
    if (card.line) { g.globalAlpha = .85; fit(g, card.line, 500, 30, FB, W - 140); g.fillText(card.line, 66, 372); g.globalAlpha = 1; }

    if (card.type === "loyalty") {
      for (let i = 0; i < 10; i++) {
        const x = 98 + i * 90.6, y = 450, done = i < (card.stamps || 0);
        g.beginPath(); g.arc(x, y, 32, 0, Math.PI * 2);
        if (done) { g.fillStyle = foil; g.fill(); g.fillStyle = from; } else { g.strokeStyle = foil; g.lineWidth = 2; g.stroke(); g.fillStyle = foil; }
        g.textAlign = "center"; g.font = `800 24px ${FD}`; g.fillText(done ? "✓" : String(i + 1), x, y + 9);
      }
      g.textAlign = "left";
    } else {
      /* chip */
      const chip = g.createLinearGradient(66, 420, 160, 490);
      chip.addColorStop(0, "#F7E3AE"); chip.addColorStop(.5, "#B98D3E"); chip.addColorStop(1, "#F2D79B");
      g.fillStyle = chip; g.beginPath(); g.roundRect(66, 422, 96, 70, 12); g.fill();
      g.strokeStyle = "rgba(60,38,6,.55)"; g.lineWidth = 2; g.beginPath();
      for (const y of [445, 469]) { g.moveTo(66, y); g.lineTo(162, y); }
      g.moveTo(98, 422); g.lineTo(98, 492); g.moveTo(130, 422); g.lineTo(130, 492); g.stroke();
    }

    g.fillStyle = foil; g.font = `700 16px ${FB}`;
    const visit = card.type === "appointment";
    spaced(g, visit ? "REFERENCE" : "CARD NUMBER", 66, 542, 3);
    spaced(g, visit ? "DATE AND TIME" : card.type === "invite" ? "DATE" : "VALID UNTIL", W - 66, 542, 3, true);
    g.fillStyle = ink; g.font = `600 32px ${FB}`;
    spaced(g, card.number, 66, 582, 3);
    spaced(g, card.valid || (visit ? "To be confirmed" : "No end date"), W - 66, 582, 1, true);
    g.restore();
  }

  const number = () => "OOK " + Array.from(crypto.getRandomValues(new Uint16Array(2)), n => String(n % 10000).padStart(4, "0")).join(" ");
  const ready = () => Promise.all([document.fonts.load(`800 40px "Bricolage Grotesque"`), document.fonts.load(`600 30px "DM Sans"`)]).catch(() => {});
  window.OOKCARDS = { TYPES, DESIGNS, draw, number, ready };
})();
