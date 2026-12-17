/* ONE OF A KIND: app-style main menu. Big icon tiles, grouped, on every page. */
(() => {
  if (window.OOKMENU) return;
  window.OOKMENU = 1;
  const I = {
    home: "M3 11l9-8 9 8M5 10v10h14V10",
    shop: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
    heart: "M12 20s-7-4.4-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.6-7 10-7 10z",
    bag: "M6 7h12l1 13H5zM9 7a3 3 0 016 0",
    box: "M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8",
    user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
    store: "M4 9l1-5h14l1 5a3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-4 0zM5 12v8h14v-8",
    plus: "M12 5v14M5 12h14",
    list: "M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1",
    truck: "M3 6h11v10H3zM14 9h4l3 3v4h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z",
    money: "M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6z",
    spin: "M20 12a8 8 0 01-14 5M4 12a8 8 0 0114-5M18 3v4h-4M6 21v-4h4",
    help: "M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.5a2.5 2.5 0 114 2c-1 .7-1.5 1.2-1.5 2.3M12 17h.01",
    chat: "M4 5h16v11H9l-5 4z",
    back: "M9 7L4 12l5 5M4 12h11a5 5 0 015 5v2",
    menu: "M4 7h16M4 12h16M4 17h16"
  };
  const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
  const GROUPS = [
    ["Shop", [["index.html", "home", "Home"], ["shop.html", "shop", "Browse"], ["saved.html", "heart", "Saved"], ["checkout.html", "bag", "Bag"], ["orders.html", "box", "My orders"], ["account.html", "user", "Account"]]],
    ["Sell", [["seller-central.html", "store", "Seller Central"], ["seller-central.html#add", "plus", "List an item"], ["inventory.html", "list", "Inventory"], ["shipping-labels.html", "truck", "Shipping"], ["finance.html", "money", "Finance"], ["my-resale.html", "spin", "Sell it for me"]]],
    ["Help", [["promise.html", "help", "Our promise"], ["club.html", "help", "Private Club"], ["help-center.html", "help", "Help"], ["shipping.html", "truck", "Delivery"], ["returns.html", "back", "Returns"], ["https://wa.me/447708213434", "chat", "WhatsApp"]]]
  ];
  const css = `
.apm{position:fixed;inset:0;border:0!important;padding:0!important;margin:auto!important;height:fit-content;width:min(560px,100%);max-width:100%;max-height:86vh;border-radius:24px;background:#F5F1E8!important;color:#16130F;box-shadow:0 24px 70px rgba(22,19,15,.35);overflow:auto;font-family:var(--fb,system-ui)}
.apm::backdrop{background:rgba(22,19,15,.55)}
.apm-top{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:18px 20px 4px}
.apm-top b{font:800 22px var(--fd,system-ui)}
.apm-x{border:1px solid #E4DDCE;background:#fff;color:#16130F;border-radius:999px;min-width:44px;min-height:44px;font-size:22px;cursor:pointer}
.apm h3{margin:14px 20px 8px;font:800 12px var(--fb,system-ui);letter-spacing:.12em;text-transform:uppercase;color:#6B6458}
.apm-g{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:0 16px}
.apm-g a{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;text-decoration:none;color:#16130F;font-size:12.5px;font-weight:700;line-height:1.2;padding:6px 2px}
.apm-g i{width:56px;height:56px;border-radius:18px;display:grid;place-items:center;background:#fff;border:1px solid #E4DDCE;transition:transform .15s}
.apm-g a:active i,.apm-g a:hover i{transform:translateY(-3px)}
.apm-g a[aria-current] i{background:#C73A1F;border-color:#C73A1F;color:#fff}
.apm-g:last-of-type{padding-bottom:22px}
.apm svg,.apbtn svg,.apbar svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.apbtn{display:inline-flex;align-items:center;gap:8px;border:1px solid #E4DDCE;background:#fff;color:#16130F;border-radius:999px;min-height:44px;padding:0 16px;font:700 14px var(--fb,system-ui);cursor:pointer}
.apbtn.apfl{position:fixed;left:16px;bottom:16px;z-index:40;background:#16130F;border-color:#16130F;color:#F5F1E8;box-shadow:0 8px 24px rgba(22,19,15,.3)}
.apbar{display:none}
body.sc .pwa-nav{display:none!important}
@media(max-width:760px){
 .apm{inset:auto 0 0 0;margin:0!important;width:100%!important;border-radius:24px 24px 0 0!important;max-height:88vh}
 .apbtn.apfl{display:none}
 .apbar{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;left:0;right:0;bottom:0;z-index:55;background:#FFFDF8;border-top:1px solid #E4DDCE;padding:6px 4px calc(6px + env(safe-area-inset-bottom))}
 .apbar a,.apbar button{display:flex;flex-direction:column;align-items:center;gap:3px;min-height:48px;justify-content:center;background:none;border:0;color:#6B6458!important;font:700 11px var(--fb,system-ui);text-decoration:none;cursor:pointer}
 .apbar [aria-current]{color:#C73A1F!important}
 .apbar .add svg{background:#C73A1F;color:#fff;border-radius:50%;width:40px;height:40px;padding:8px;box-sizing:border-box;margin-top:-18px}
 body.sc{padding-bottom:calc(76px + env(safe-area-inset-bottom))}
 body.sc:has(.scbar) .apbar{display:none}
}`;
  const here = location.pathname.split("/").pop() || "index.html";
  const cur = h => (h === here ? ' aria-current="page"' : "");

  const build = () => {
    document.head.insertAdjacentHTML("beforeend", `<style>${css}</style>`);
    const d = document.createElement("dialog");
    d.className = "apm";
    d.setAttribute("aria-label", "Main menu");
    d.innerHTML = `<div class="apm-top"><b>Menu</b><button type="button" class="apm-x" aria-label="Close menu">×</button></div>` +
      GROUPS.map(g => `<h3>${g[0]}</h3><div class="apm-g">${g[1].map(x => `<a href="${x[0]}"${cur(x[0])}><i>${svg(x[1])}</i>${x[2]}</a>`).join("")}</div>`).join("");
    document.body.appendChild(d);
    const open = () => d.showModal();
    d.addEventListener("click", e => { if (e.target === d || e.target.closest(".apm-x") || e.target.closest("a")) d.close(); });

    const button = (cls, label) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = cls;
      b.setAttribute("aria-haspopup", "dialog");
      b.innerHTML = svg("menu") + label;
      b.addEventListener("click", open);
      return b;
    };

    const actions = document.querySelector(".schd-actions");
    if (document.body.classList.contains("sc") && actions) {
      /* seller pages: a Menu button at the top, and an app bar at the bottom on phones */
      actions.appendChild(button("apbtn", "Menu"));
      const bar = document.createElement("nav");
      bar.className = "apbar";
      bar.setAttribute("aria-label", "Seller app menu");
      bar.innerHTML = [["seller-central.html", "home", "Home", ""], ["inventory.html", "list", "Inventory", ""], ["seller-central.html#add", "plus", "List", "add"], ["finance.html", "money", "Money", ""]]
        .map(x => `<a class="${x[3]}" href="${x[0]}"${cur(x[0])}>${svg(x[1])}${x[2]}</a>`).join("");
      bar.appendChild(button("", "Menu"));
      document.body.appendChild(bar);
      return;
    }
    /* shop pages: Menu joins the bottom bar on phones and floats on larger screens */
    const dock = document.querySelector("nav.dock");
    if (dock) { const b = button("", "Menu"); b.querySelector("svg").setAttribute("class", "ic"); dock.appendChild(b); }
    document.body.appendChild(button("apbtn apfl", "Menu"));
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", build);
  else build();
})();
