/* Install-to-home-screen button for the Seller Central and Admin apps.
   Each app has its own manifest (id, name, icon), so the phone installs them as separate apps next to the shop app.
   Android/Chrome: uses the browser's install prompt. iPhone/iPad: shows the Share > Add to Home Screen steps. */
(() => {
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) return;
  const name = (document.querySelector('meta[name="apple-mobile-web-app-title"]') || {}).content || "this app";
  let ev = null;
  const bar = document.createElement("div");
  bar.id = "pwainst"; bar.hidden = true;
  bar.setAttribute("style", "position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:80;background:#16130F;color:#F5F1E8;border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center;box-shadow:0 8px 28px rgba(0,0,0,.3);font:600 14px/1.3 system-ui,sans-serif");
  bar.innerHTML = '<span style="flex:1"></span><button type="button" data-i style="background:#E8C27A;color:#16130F;border:0;border-radius:999px;padding:10px 16px;font:700 14px system-ui;cursor:pointer;min-height:44px"></button><button type="button" data-x aria-label="Close" style="background:none;border:0;color:#F5F1E8;font-size:22px;cursor:pointer;min-width:44px;min-height:44px">×</button>';
  const label = bar.firstChild, btn = bar.querySelector("[data-i]");
  const show = () => { if (sessionStorage.getItem("pwainst-x")) return; document.body.appendChild(bar); bar.hidden = false; };
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); ev = e; label.textContent = "Install " + name + " on your home screen"; btn.textContent = "Install"; show(); });
  window.addEventListener("appinstalled", () => { bar.remove(); });
  if (ios) { label.textContent = "Install " + name + ": tap Share, then Add to Home Screen"; btn.textContent = "OK"; setTimeout(show, 1500); }
  bar.addEventListener("click", async e => {
    if (e.target.closest("[data-x]")) { sessionStorage.setItem("pwainst-x", 1); bar.remove(); return; }
    if (e.target.closest("[data-i]")) { if (ev) { ev.prompt(); await ev.userChoice.catch(() => {}); ev = null; } bar.remove(); }
  });
})();
