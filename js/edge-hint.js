/* Подсказка за Microsoft Edge: понякога стартира радио потока със забавяне (30-50 сек), а Chrome и Firefox - веднага.
   Показва се САМО в Edge и САМО ако звукът не е тръгнал 8 секунди след натискане на Play. */
(function () {
  "use strict";
  const ua = navigator.userAgent || "";
  if (!/\bEdg(?:A|iOS)?\//.test(ua)) return;       // Edge за компютър, Android и iOS
  const WAIT_MS = 8000;

  let box = null, timer = null;
  function ensureBox() {
    if (box) return box;
    box = document.createElement("div");
    box.id = "edgeHint";
    box.setAttribute("role", "status");
    box.style.cssText = "position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99999;display:none;" +
      "max-width:min(92vw,460px);box-sizing:border-box;padding:10px 14px;border-radius:10px;" +
      "background:var(--bg-secondary,#161b22);color:var(--text-primary,#c9d1d9);border:1px solid var(--text-accent,#58a6ff);" +
      "font:13px/1.5 var(--font,ui-monospace,Menlo,Consolas,monospace);box-shadow:0 4px 18px rgba(0,0,0,.5)";
    box.innerHTML = '<span>⏳ Свързвам се със звука… В <b>Microsoft Edge</b> това понякога отнема до около минута ' +
      '(в Chrome и Firefox радиото тръгва веднага). Остани на страницата или пробвай друг браузър.</span> ' +
      '<button type="button" style="margin-left:8px;font:inherit;color:inherit;background:transparent;border:1px solid var(--border-color,#30363d);border-radius:6px;padding:2px 8px;cursor:pointer">Разбрах</button>';
    box.querySelector("button").addEventListener("click", () => {
      try { sessionStorage.setItem("edgeHintOff", "1"); } catch (_) {}
      hide();
    });
    document.body.appendChild(box);
    return box;
  }
  function dismissed() { try { return sessionStorage.getItem("edgeHintOff") === "1"; } catch (_) { return false; } }
  function show() { if (dismissed()) return; ensureBox().style.display = "block"; }
  function hide() { clearTimeout(timer); timer = null; if (box) box.style.display = "none"; }

  function watch(audio) {
    audio.addEventListener("loadstart", () => {            // започва зареждане на потока (зададен е src)
      if (!audio.getAttribute("src")) return;
      clearTimeout(timer); timer = setTimeout(show, WAIT_MS);
    });
    ["playing", "pause", "emptied", "error", "abort"].forEach(ev => audio.addEventListener(ev, hide));
  }
  function init() { document.querySelectorAll("audio").forEach(watch); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
