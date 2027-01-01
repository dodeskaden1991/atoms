/* Подсказка за Microsoft Edge: понякога стартира радио потока със забавяне (30-50 сек), а Chrome и Firefox - веднага.
   Показва се САМО в Edge и САМО ако радиото е натиснато, но звукът не е тръгнал 8 секунди.
   Следи само радио плейърите (#player в radio.html, #radioBarPlayer в index.html), не и звука за известия. */
(function () {
  "use strict";
  const ua = navigator.userAgent || "";
  if (!/\bEdg(?:A|iOS)?\//.test(ua)) return;       // Edge за компютър, Android и iOS
  const WAIT_MS = 2000;
  const RADIO_IDS = ["player", "radioBarPlayer"];  // + всеки <audio data-radio>

  let box = null;
  const pending = new Set();                        // плейъри, които още чакат да тръгнат

  function dismissed() { try { return sessionStorage.getItem("edgeHintOff") === "1"; } catch (_) { return false; } }
  function ensureBox() {
    if (box) return box;
    box = document.createElement("div");
    box.id = "edgeHint";
    box.setAttribute("role", "status");
    box.style.cssText = "position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483000;display:none;" +
      "max-width:min(92vw,460px);box-sizing:border-box;padding:10px 14px;border-radius:10px;" +
      "background:var(--bg-secondary,#161b22);color:var(--text-primary,#c9d1d9);border:1px solid var(--text-accent,#58a6ff);" +
      "font:13px/1.5 var(--font,ui-monospace,Menlo,Consolas,monospace);box-shadow:0 4px 18px rgba(0,0,0,.5)";
    box.innerHTML = '<span>⏳ Свързвам се със звука… В <b>Microsoft Edge</b> това понякога отнема до около минута ' +
      '(в Chrome и Firefox радиото тръгва веднага). Остани на страницата или пробвай друг браузър.</span> ' +
      '<button type="button" style="margin-left:8px;font:inherit;color:inherit;background:transparent;border:1px solid var(--border-color,#30363d);border-radius:6px;padding:2px 8px;cursor:pointer">Разбрах</button>';
    box.querySelector("button").addEventListener("click", () => {
      try { sessionStorage.setItem("edgeHintOff", "1"); } catch (_) {}
      pending.clear(); refresh();
    });
    document.body.appendChild(box);
    return box;
  }
  // Видима е само ако някой радио плейър още чака И е минало времето
  const overdue = new Set();
  function refresh() {
    const show = !dismissed() && overdue.size > 0;
    if (show) ensureBox().style.display = "block"; else if (box) box.style.display = "none";
  }

  function watch(audio) {
    let timer = null;
    function start() {
      if (timer || !audio.getAttribute("src")) return;        // вече чакаме / няма адрес
      pending.add(audio);
      timer = setTimeout(() => { if (pending.has(audio)) { overdue.add(audio); refresh(); } }, WAIT_MS);
    }
    function stop() {
      clearTimeout(timer); timer = null;
      pending.delete(audio); overdue.delete(audio); refresh();
    }
    audio.addEventListener("play", start);
    audio.addEventListener("loadstart", start);
    // "emptied" се вдига и при смяна на адреса - там започваме отначало
    audio.addEventListener("emptied", () => { stop(); });
    ["playing", "pause", "error", "abort", "ended"].forEach(ev => audio.addEventListener(ev, stop));
  }

  function init() {
    const list = new Set();
    RADIO_IDS.forEach(id => { const el = document.getElementById(id); if (el) list.add(el); });
    document.querySelectorAll("audio[data-radio]").forEach(el => list.add(el));
    list.forEach(watch);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
