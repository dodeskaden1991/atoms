// Atmos PWA: регистрация на service worker, бутон "Инсталирай" за всички браузъри и цвят на лентата.
(function () {
  "use strict";

  // 1) Service worker
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function (e) { console.warn("[pwa] sw:", e); });
    });
  }

  // 2) Цвят на лентата на телефона = цветът на текущата тема на сайта
  function applyThemeColor() {
    try {
      var cs = getComputedStyle(document.documentElement);
      var c = (cs.getPropertyValue("--bg-primary") || "").trim();
      if (!c) return;
      var meta = document.querySelector('meta[name="theme-color"]');
      if (!meta) { meta = document.createElement("meta"); meta.name = "theme-color"; document.head.appendChild(meta); }
      if (meta.content !== c) meta.content = c;
    } catch (_) {}
  }
  window.addEventListener("load", function () {
    applyThemeColor();
    setTimeout(applyThemeColor, 800);
    try {
      var mo = new MutationObserver(applyThemeColor);
      mo.observe(document.documentElement, { attributes: true });
      if (document.body) mo.observe(document.body, { attributes: true });
    } catch (_) {}
  });

  // 3) Бутон "Инсталирай"
  var row = document.getElementById("installRow");
  var btn = document.getElementById("installBtn");
  var help = document.getElementById("installHelp");
  if (!row || !btn) return;

  var ua = navigator.userAgent || "";
  var standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  if (standalone) return;   // вече е инсталирано/отворено като приложение

  var isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var isMobile = isIOS || /android|mobile/i.test(ua);
  var deferred = null;

  function helpText() {
    if (isIOS) return "На iPhone/iPad: натисни „Сподели“ (квадратче със стрелка нагоре) → „Добави към началния екран“.";
    if (/SamsungBrowser/i.test(ua)) return "Samsung Internet: меню (☰) → „Добави страницата към“ → „Начален екран“ (или „Инсталирай приложението“, ако има такава опция).";
    if (/EdgA|Edg\//i.test(ua)) return "Edge: меню (⋯) → „Добави към телефона“ или „Инсталирай приложението“.";
    if (/Firefox/i.test(ua)) return "Firefox: меню (⋮) → „Инсталиране“.";
    return "Отвори менюто на браузъра → „Инсталирай приложението“ или „Добави към началния екран“.";
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();          // пазим събитието и го пускаме при натискане на бутона
    deferred = e;
    row.style.display = "block";
  });
  window.addEventListener("appinstalled", function () {
    deferred = null;
    row.style.display = "none";
    if (help) help.style.display = "none";
  });

  // Браузърите без автоматична покана (Safari/iOS, Samsung, Firefox) получават бутон с инструкция.
  if (isMobile) row.style.display = "block";

  btn.addEventListener("click", function (e) {
    e.preventDefault();
    if (deferred) {
      var d = deferred;
      deferred = null;
      d.prompt();
      if (d.userChoice && d.userChoice.then) d.userChoice.then(function () {}, function () {});
      return;
    }
    if (help) {
      help.textContent = helpText() + " (Името на опцията може да е малко различно според версията.)";
      help.style.display = help.style.display === "block" ? "none" : "block";
    }
  });
})();
