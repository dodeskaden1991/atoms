/* Atmos Push - известия за лични съобщения и обобщение на чата.
   - Работи през стандартния Web Push (VAPID) и service worker-а (sw.js).
   - Във Firebase се пази: прякор, технически адрес на устройството, списък със стаи, час на последна активност.
   - В известията НЯМА текст на съобщения.
   Публичният VAPID ключ се взема от:  python atmos-push.py --gen-keys  (в менюто на audio-stream.sh -> "Настройка на известията") */
(function () {
  "use strict";

  const VAPID_PUBLIC_KEY = "BCP5npoNRnpvy2JZBcRFoZQe_21isjO7KJsUDMA--9UaWpudva2mKhIOj0NYtPS3hbFJjNmCqiYuqGKoNNuIqow";
  const SUBS_PATH = "atmos_push/subs";
  const LS_ID = "atmos_push_id";
  const LS_PREFS = "atmos_push_prefs";
  const PING_MS = 60000;

  /* ------------------------------------------------------------ помощни */
  const ua = navigator.userAgent || "";
  const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;

  function configured() { return VAPID_PUBLIC_KEY && VAPID_PUBLIC_KEY.indexOf("PASTE_") !== 0; }

  function supportProblem() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      if (isIOS && !isStandalone) return "На iPhone/iPad известията работят само в приложение, добавено на началния екран: Сподели → „Добави към началния екран“, после отвори Atmos оттам.";
      return "Този браузър не поддържа известия (Push).";
    }
    if (!window.isSecureContext) return "Известията изискват защитена връзка (https).";
    if (isIOS && !isStandalone) return "На iPhone/iPad първо добави Atmos на началния екран (Сподели → „Добави към началния екран“) и включи известията от там.";
    return "";
  }

  function urlB64ToUint8Array(b64) {
    const pad = "=".repeat((4 - (b64.length % 4)) % 4);
    const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, c => c.charCodeAt(0));
  }
  function bufEqual(a, b) {
    if (!a || !b || a.byteLength !== b.byteLength) return false;
    const x = new Uint8Array(a), y = new Uint8Array(b);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
    return true;
  }
  async function sha256hex(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  }
  function nick() { try { return String(getNickname()).slice(0, 40); } catch (_) { return "Anonymous"; } }
  function rooms() {
    try {
      return (getJoinedRooms() || []).filter(r => typeof r === "string" && r && r.length <= 40).slice(0, 20);
    } catch (_) { return []; }
  }
  function dbRef(id) { return window.db.ref(SUBS_PATH + "/" + id); }
  function savedId() { return localStorage.getItem(LS_ID) || ""; }
  function savedPrefs() {
    try { return Object.assign({ private: true, digest: true }, JSON.parse(localStorage.getItem(LS_PREFS) || "{}")); }
    catch (_) { return { private: true, digest: true }; }
  }
  function withTimeout(promise, ms, msg) {
    return Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]);
  }
  async function getRegistration() {
    return withTimeout(navigator.serviceWorker.ready, 8000, "Service worker-ът не е готов. Презареди страницата и опитай пак.");
  }

  /* ------------------------------------------------------------ ядро */
  async function currentSubscription() {
    if (supportProblem()) return null;
    try {
      const reg = await navigator.serviceWorker.getRegistration();   // връща веднага (без чакане)
      return reg ? await reg.pushManager.getSubscription() : null;
    } catch (_) { return null; }
  }

  async function status() {
    const problem = supportProblem();
    const perm = ("Notification" in window) ? Notification.permission : "denied";
    const sub = problem ? null : await currentSubscription();
    return {
      supported: !problem, problem, configured: configured(), permission: perm,
      enabled: !!(sub && savedId() && perm === "granted"),
      nick: nick(), prefs: savedPrefs(), id: savedId()
    };
  }

  async function enable(prefs) {
    const problem = supportProblem();
    if (problem) throw new Error(problem);
    if (!configured()) throw new Error("Известията още не са настроени от администратора (липсва публичен ключ).");
    if (!window.db) throw new Error("Няма връзка с базата.");

    const perm = await Notification.requestPermission();   // трябва да е от натискане на бутон/Enter
    if (perm !== "granted") throw new Error("Разрешението за известия е отказано. Разреши ги от настройките на сайта в браузъра.");

    const reg = await getRegistration();
    const key = urlB64ToUint8Array(VAPID_PUBLIC_KEY);
    let sub = await reg.pushManager.getSubscription();
    if (sub && sub.options && sub.options.applicationServerKey && !bufEqual(sub.options.applicationServerKey, key.buffer)) {
      await sub.unsubscribe(); sub = null;      // абонамент с друг ключ
    }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });

    const j = sub.toJSON();
    if (!j.endpoint || !j.keys || !j.keys.p256dh || !j.keys.auth) throw new Error("Браузърът върна непълен абонамент.");
    const id = (await sha256hex(j.endpoint)).slice(0, 24);
    prefs = Object.assign(savedPrefs(), prefs || {});
    const ref = dbRef(id);
    const hasCreated = (await ref.child("created").once("value")).exists();
    const record = {
      nick: nick(), endpoint: j.endpoint, keys: { p256dh: j.keys.p256dh, auth: j.keys.auth },
      prefs: { private: !!prefs.private, digest: !!prefs.digest }, rooms: rooms(),
      seen: Date.now(), visible: document.visibilityState === "visible"
    };
    if (!hasCreated) record.created = Date.now();
    await ref.update(record);

    const old = savedId();
    if (old && old !== id) { try { await dbRef(old).remove(); } catch (_) {} }
    localStorage.setItem(LS_ID, id);
    localStorage.setItem(LS_PREFS, JSON.stringify(prefs));
    renderStates();
    return id;
  }

  async function savePrefs(prefs) {
    prefs = Object.assign(savedPrefs(), prefs);
    localStorage.setItem(LS_PREFS, JSON.stringify(prefs));
    const id = savedId();
    if (id) await dbRef(id).update({ prefs: { private: !!prefs.private, digest: !!prefs.digest } });
  }

  async function disable() {
    const id = savedId();
    try { const sub = await currentSubscription(); if (sub) await sub.unsubscribe(); } catch (_) {}
    if (id) { try { await dbRef(id).remove(); } catch (_) {} }
    localStorage.removeItem(LS_ID);
    renderStates();
  }

  // Поддържа записа във Firebase актуален: прякор, стаи, "видян" и дали страницата е видима.
  async function ping(visible) {
    const id = savedId();
    if (!id || !window.db) return;
    try {
      const snap = await dbRef(id).child("endpoint").once("value");
      if (!snap.exists()) {            // изтрит е (напр. от почистване) -> ще се възстанови при следващо включване
        localStorage.removeItem(LS_ID); renderStates(); return;
      }
      await dbRef(id).update({ seen: Date.now(), visible: !!visible, nick: nick(), rooms: rooms() });
    } catch (_) {}
  }

  // При отваряне: ако браузърът е сменил абонамента - прехвърляме записа; ако е изчистен - махаме записа.
  async function syncOnLoad() {
    const id = savedId();
    if (!id || supportProblem() || !configured()) return;
    const sub = await currentSubscription();
    if (!sub || Notification.permission !== "granted") {
      try { await dbRef(id).remove(); } catch (_) {}
      localStorage.removeItem(LS_ID); renderStates(); return;
    }
    const j = sub.toJSON();
    const nid = (await sha256hex(j.endpoint)).slice(0, 24);
    if (nid !== id) { try { await enable(savedPrefs()); } catch (_) {} }
    else { await ping(document.visibilityState === "visible"); }
  }

  /* ------------------------------------------------------------ интерфейс */
  const CSS = `
  .apm-back{display:none;position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.72);align-items:center;justify-content:center;padding:16px}
  .apm-back.on{display:flex}
  .apm-box{width:100%;max-width:440px;max-height:90vh;overflow:auto;background:var(--bg-secondary,#161b22);color:var(--text-primary,#c9d1d9);border:1px solid var(--border-color,#30363d);border-radius:10px;padding:14px 16px;font-family:var(--font,ui-monospace,Menlo,Consolas,monospace);font-size:14px;line-height:1.5}
  .apm-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
  .apm-head b{color:var(--text-accent,#58a6ff)}
  .apm-box button{font:inherit;color:inherit;background:transparent;border:1px solid var(--border-color,#30363d);border-radius:6px;padding:6px 12px;cursor:pointer}
  .apm-box button:hover{border-color:var(--text-accent,#58a6ff);color:var(--text-accent,#58a6ff)}
  .apm-box button:disabled{opacity:.5;cursor:default}
  .apm-status{margin:6px 0 10px;padding:8px;border:1px dashed var(--border-color,#30363d);border-radius:6px}
  .apm-box label{display:block;margin:6px 0;cursor:pointer}
  .apm-actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
  .apm-note{font-size:12px;opacity:.75}
  .apm-msg{min-height:1.2em;margin-top:6px;font-size:13px}`;

  let modal = null;
  function ensureModal() {
    if (modal) return modal;
    const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    modal = document.createElement("div");
    modal.className = "apm-back"; modal.id = "atmosPushModal"; modal.setAttribute("aria-hidden", "true");
    modal.innerHTML = `
      <div class="apm-box" role="dialog" aria-modal="true" aria-labelledby="apmTitle">
        <div class="apm-head"><b id="apmTitle">🔔 Известия</b><button type="button" id="apmClose" aria-label="Затвори">✕</button></div>
        <div class="apm-status" id="apmStatus">…</div>
        <label><input type="checkbox" id="apmPrivate" checked> 💬 Лични съобщения към мен</label>
        <label><input type="checkbox" id="apmDigest" checked> 📡 Обобщение на чата (най-много на 5 мин)</label>
        <div class="apm-actions">
          <button type="button" id="apmOn">Включи известията</button>
          <button type="button" id="apmOff">Изключи</button>
        </div>
        <div class="apm-msg" id="apmMsg"></div>
        <div class="apm-note">Известията НЕ съдържат текст на съобщения. Във Firebase се пазят прякорът ти, технически адрес на устройството и списък със стаите ти, до изключване (или 30 дни без използване). Идват само докато компютърът със сървъра е включен. При смяна на прякор известията следват новия.</div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener("click", e => { if (e.target === modal) closePanel(); });
    modal.querySelector("#apmClose").addEventListener("click", closePanel);
    document.addEventListener("keydown", e => { if (e.key === "Escape") closePanel(); });
    const $ = id => modal.querySelector(id);
    $("#apmOn").addEventListener("click", async () => {
      const msg = $("#apmMsg"); msg.textContent = "⏳ Включване…"; $("#apmOn").disabled = true;
      try {
        await enable({ private: $("#apmPrivate").checked, digest: $("#apmDigest").checked });
        msg.textContent = "✅ Известията са включени на това устройство.";
      } catch (e) { msg.textContent = "❌ " + (e && e.message ? e.message : e); }
      $("#apmOn").disabled = false; refreshPanel();
    });
    $("#apmOff").addEventListener("click", async () => {
      await disable(); $("#apmMsg").textContent = "Известията са изключени."; refreshPanel();
    });
    ["#apmPrivate", "#apmDigest"].forEach(sel => $(sel).addEventListener("change", async () => {
      const s = await status();
      if (s.enabled) { try { await savePrefs({ private: $("#apmPrivate").checked, digest: $("#apmDigest").checked }); $("#apmMsg").textContent = "✅ Запазено."; } catch (_) {} }
    }));
    return modal;
  }

  async function refreshPanel() {
    if (!modal) return;
    const s = await status();
    const el = modal.querySelector("#apmStatus");
    let t;
    if (!s.supported) t = "⚠️ " + s.problem;
    else if (!s.configured) t = "⚠️ Известията още не са настроени от администратора.";
    else if (s.permission === "denied") t = "🚫 Браузърът блокира известията за този сайт. Разреши ги от настройките на сайта и опитай пак.";
    else if (s.enabled) t = `✅ ВКЛЮЧЕНИ на това устройство. Прякор: ${s.nick}`;
    else t = `🔕 Изключени. Прякор: ${s.nick}`;
    el.textContent = t;
    modal.querySelector("#apmPrivate").checked = !!s.prefs.private;
    modal.querySelector("#apmDigest").checked = !!s.prefs.digest;
    modal.querySelector("#apmOn").textContent = s.enabled ? "Обнови" : "Включи известията";
    modal.querySelector("#apmOn").disabled = !s.supported || !s.configured;
    modal.querySelector("#apmOff").disabled = !s.enabled;
  }

  function openPanel() {
    ensureModal(); modal.classList.add("on"); modal.setAttribute("aria-hidden", "false");
    modal.querySelector("#apmMsg").textContent = ""; refreshPanel();
  }
  function closePanel() { if (modal) { modal.classList.remove("on"); modal.setAttribute("aria-hidden", "true"); } }

  async function renderStates() {
    try {
      const s = await status();
      const txt = s.enabled ? "(включени)" : "";
      document.querySelectorAll("#notifyState").forEach(el => { el.textContent = txt; });
      const mb = document.getElementById("notifyMenuBtn");
      if (mb) mb.textContent = s.enabled ? "🔔 Известия ✓" : "🔔 Известия";
    } catch (_) {}
  }

  /* ------------------------------------------------------------ команда /notify за терминала */
  async function runCommand(arg) {
    const a = String(arg || "").trim().toLowerCase();
    const s = await status();
    const lines = [];
    if (a === "" || a === "status") {
      lines.push(!s.supported ? "⚠️ " + s.problem
        : !s.configured ? "⚠️ Известията още не са настроени от администратора."
        : s.permission === "denied" ? "🚫 Браузърът блокира известията за този сайт."
        : s.enabled ? `🔔 Известията са ВКЛЮЧЕНИ (прякор: ${s.nick}; лични: ${s.prefs.private ? "да" : "не"}, чат: ${s.prefs.digest ? "да" : "не"}).`
        : "🔕 Известията са изключени.");
      lines.push("Команди: notify on | notify off | notify panel | notify private on|off | notify chat on|off");
    } else if (a === "on") {
      try { await enable(); lines.push("✅ Известията са включени."); } catch (e) { lines.push("❌ " + e.message); }
    } else if (a === "off") {
      await disable(); lines.push("🔕 Известията са изключени.");
    } else if (a === "panel") {
      openPanel(); lines.push("Отварям панела за известия…");
    } else if (/^(private|chat) (on|off)$/.test(a)) {
      const [what, val] = a.split(" ");
      if (!s.enabled) lines.push("Първо включи известията: notify on");
      else { await savePrefs(what === "private" ? { private: val === "on" } : { digest: val === "on" }); lines.push("✅ Запазено."); }
    } else {
      lines.push("Непозната команда. Команди: notify on | notify off | notify panel | notify private on|off | notify chat on|off");
    }
    return lines;
  }

  /* ------------------------------------------------------------ стартиране */
  function init() {
    // входни точки: долу (до "Инсталирай"), страничното меню, команда
    document.addEventListener("click", e => {
      const t = e.target.closest && e.target.closest("#notifyBtn, #notifyMenuBtn");
      if (t) { e.preventDefault(); openPanel(); }
    });
    renderStates();

    // смяна на прякор -> обновяваме записа
    if (typeof window.setNickname === "function" && !window.setNickname.__atmosPush) {
      const orig = window.setNickname;
      const wrapped = function () { const r = orig.apply(this, arguments); ping(document.visibilityState === "visible"); return r; };
      wrapped.__atmosPush = true;
      window.setNickname = wrapped;
    }

    setInterval(() => { if (document.visibilityState === "visible") ping(true); }, PING_MS);
    document.addEventListener("visibilitychange", () => ping(document.visibilityState === "visible"));
    window.addEventListener("pagehide", () => ping(false));
    setTimeout(syncOnLoad, 1500);
  }

  window.AtmosPush = { open: openPanel, status, enable, disable, runCommand, version: 1 };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
