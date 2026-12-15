// Tastino "@" accanto a Mappa e Torre: al passaggio (o al tocco) mostra "Contatta l'assistenza", al clic apre una email all'assistenza.
(() => {
  "use strict";
  const MAIL = "megatutorialplus@gmail.com";
  const EN = () => document.documentElement.lang === "en";
  const css = `#as-btn { position: absolute; left: 82px; bottom: calc(env(safe-area-inset-bottom, 0px) + 10px); z-index: 3; width: 30px; height: 30px; min-width: 0; padding: 0;
  border-radius: 50%; display: grid; place-items: center; opacity: 0.8; box-shadow: 0 1px 6px rgba(60, 30, 10, 0.25); font: 700 17px Georgia, serif; line-height: 1; }
#as-btn:hover, #as-btn:focus-visible { opacity: 1; }
#as-btn::after { content: attr(data-tip); position: absolute; left: 50%; bottom: 36px; transform: translateX(-50%); white-space: nowrap; pointer-events: none;
  background: #efe0bd; color: #9a3a20; border: 1px solid #9a3a20; border-radius: 6px; padding: 4px 8px; font: 600 0.85rem Georgia, serif; opacity: 0; transition: opacity 0.15s; }
#as-btn:hover::after, #as-btn:focus-visible::after, #as-btn.tip::after { opacity: 1; }`;
  function init() {
    if (document.getElementById("as-btn")) return;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    const host = (document.getElementById("mp-btn") || {}).parentElement || document.body;
    const b = document.createElement("button"); b.id = "as-btn"; b.textContent = "@";
    const tip = () => EN() ? "Contact support" : "Contatta l'assistenza";
    const set = () => { b.dataset.tip = tip(); b.setAttribute("aria-label", tip()); };
    set(); new MutationObserver(set).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    b.addEventListener("touchstart", () => { b.classList.add("tip"); setTimeout(() => b.classList.remove("tip"), 1800); }, { passive: true });
    b.onclick = () => {
      try { window.__am && window.__am.Snd && window.__am.Snd.click && window.__am.Snd.click(); } catch (e) {}
      const sub = EN() ? "VIBRANIAM ANIMA MACHINAE - Support" : "VIBRANIAM ANIMA MACHINAE - Assistenza";
      const body = (EN() ? "Write your message here:\n\n\n---\n" : "Scrivi qui il tuo messaggio:\n\n\n---\n") + navigator.userAgent;
      location.href = "mailto:" + MAIL + "?subject=" + encodeURIComponent(sub) + "&body=" + encodeURIComponent(body);
    };
    host.appendChild(b);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(init, 400)); else setTimeout(init, 400);
})();
