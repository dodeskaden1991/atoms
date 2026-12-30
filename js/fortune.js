/* ===================================================================
   ATMOS TERMINAL // FORTUNE ENGINE
   /fortune        – дневно късметче в чата
   /fortune share  – късметче като картинка 1080x1080
=================================================================== */

const FORTUNE_LOCATIONS = [
  "TERMINAL CORE", "LOCAL STORAGE", "ERROR 404", "SYSTEM32 ROOT", "127.0.0.1",
  "NULL POINTER", "UNKNOWN NODE", "PROXY LOOPBACK", "DEEP WEB ANON", "KERNEL PANIC",
  "ROOT DIRECTORY", "DARKNET GATEWAY", "RAM BUFFER OVERFLOW", "CYBERPUNK UNDERGROUND",
  "ROGUE AI BRAIN", "SHADOW REALM SERVER", "STREET RAT SUBNET", "MAINFRAME BREACH",
  "WASTELAND PROXY", "BACKDOOR EXPLOIT", "NEON SLUMS ROUTER", "CORP APEX MATRIX",
  "GHOST IN THE SHELL", "SATURN ORBITAL RELAY", "BLACK ICE ENCRYPT", "ANONYMOUS VPN NOD",
  "SATELLITE DOWNLINK", "QUANTUM CRYPTO CELL", "ZERO DAY EXPLOIT", "MEMETIC HAZARD HUB",
  "VOID NETWORK", "PUPPET MASTER NET", "OFFLINE AIRGAP", "HARDWARE INTERRUPT", "DISTRIBUTED CHAOS"
];

function fortunePick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function fortuneDateStr() {
  const now = new Date();
  return `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;
}

function fortuneWrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = "";
  String(text).split(/\s+/).forEach(word => {
    const test = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(test).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });
  if (line) lines.push(line);
  return lines;
}

/* Рисува картичката. data = { text, location } – ползва се и за повторно рендиране */
function fortuneRenderCard(data) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = 1080;
  canvas.height = 1080;
  const W = canvas.width, H = canvas.height;

  const stroke = (color, width, points) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
  };

  const bg = ctx.createRadialGradient(540, 540, 100, 540, 540, 800);
  bg.addColorStop(0, "#0c1013");
  bg.addColorStop(1, "#040507");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 4) stroke("rgba(0, 255, 51, 0.015)", 1, [[0, y], [W, y]]);

  /* ъгли */
  const p = 35, l = 50, green = "#00ff33";
  stroke(green, 6, [[p + l, p], [p, p], [p, p + l]]);
  stroke(green, 6, [[W - p - l, p], [W - p, p], [W - p, p + l]]);
  stroke(green, 6, [[p + l, H - p], [p, H - p], [p, H - p - l]]);
  stroke(green, 6, [[W - p - l, H - p], [W - p, H - p], [W - p, H - p - l]]);

  /* заглавна лента */
  stroke("rgba(0, 255, 51, 0.15)", 2, [[55, 95], [W - 55, 95]]);
  ctx.fillStyle = "rgba(0, 255, 51, 0.6)";
  ctx.font = "bold 24px monospace";
  ctx.fillText("▲ ATMOS TERMINAL // SYSTEM_ACTIVE", 75, 75);
  ctx.fillStyle = "rgba(0, 255, 51, 0.4)";
  ctx.font = "bold 22px monospace";
  ctx.fillText("× ×", W - 120, 75);

  /* текст: шрифтът се смалява, докато се побере между двете линии */
  let size = 43, lines;
  do {
    size--;
    ctx.font = `bold ${size}px monospace`;
    lines = fortuneWrapText(ctx, data.text, W - 180);
  } while (lines.length * size * 1.55 > H - 280 && size > 18);
  const lineH = Math.round(size * 1.55);
  const startY = H / 2 - (lines.length * lineH) / 2 + 20;
  ctx.fillStyle = "#00ff44";
  lines.forEach((line, i) => ctx.fillText(line, 90, startY + i * lineH));

  /* долна лента */
  stroke("rgba(0, 255, 51, 0.15)", 2, [[55, H - 115], [W - 55, H - 115]]);
  ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
  ctx.font = "18px monospace";
  ctx.fillText(`▶ NODE: dodeskaden1991.github.io/atoms/ // LOCATION: ${data.location}`, 75, H - 85);
  ctx.fillText("SECURITY: ENCRYPTED_STATUS_OK", 75, H - 58);
  ctx.fillStyle = "rgba(0, 255, 51, 0.15)";
  ctx.fillRect(W - 230, H - 74, 150, 18);
  ctx.fillStyle = green;
  ctx.fillRect(W - 230, H - 74, 100, 18);

  return canvas.toDataURL("image/png");
}

function fortuneSaveToCache(entry) {
  try {
    const cache = JSON.parse(localStorage.getItem('fortune_cache') || '[]');
    cache.push(entry);
    while (cache.length > 5) cache.shift();
    while (cache.length) {
      try { localStorage.setItem('fortune_cache', JSON.stringify(cache)); break; }
      catch (e) { cache.shift(); }
    }
  } catch (e) {}
}

function fortuneOutputImage(imageBase64) {
  const output = document.getElementById("terminalOutput") || document.body;
  const downloadHref = "https://tinyurl.com/3m6mkef4";
  const isModernUI = window.__isModernUI === true;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  const linkStyle = "background: #00ff33; color: #000; padding: 10px 18px; border: none; font-weight: bold; font-family: monospace; cursor: pointer; display: inline-block; text-transform: uppercase; text-decoration: none; border-radius: 4px;";
  const social = (href, label, bg, extra = "") =>
    `<a href="${href}" target="_blank" rel="noopener noreferrer" style="background: ${bg}; color: #fff; padding: 8px 15px; text-decoration: none; font-weight: bold; display: inline-block; border-radius: 4px; ${extra}">[${label}]</a>`;

  const share = isModernUI ? "" : `
      <p style="color: #555; margin-bottom: 10px;">[МРЕЖИ] Публикувай квадрата от твоята галерия:</p>
      <div class="share-buttons-group" style="display: flex; flex-wrap: wrap; gap: 10px;">
        ${social(isMobile ? "https://m.facebook.com/" : "https://www.facebook.com/", "FACEBOOK", "#3b5998")}
        ${social("https://www.instagram.com/", "INSTAGRAM", "#e1306c")}
        ${social("https://x.com/intent/tweet", "X / TWITTER", "#111", "border: 1px solid #fff;")}
      </div>`;

  setTimeout(() => {
    output.insertAdjacentHTML("beforeend", `
      <div class="terminal-card-container" style="margin: 20px 0; padding: 15px; border: 1px dashed #00ff33; background: #000; font-family: monospace;">
        <p style="color: #00ff33; margin-bottom: 10px;">[SYSTEM] Картичката е генерирана успешно:</p>
        <img src="${imageBase64}" style="width: 100%; max-width: 350px; border: 1px solid #00ff33; display: block; margin-bottom: 15px;" alt="Atmos Fortune"/>
        <a href="${downloadHref}" target="_blank" rel="noopener noreferrer" style="${linkStyle} margin-bottom: 15px;">[СВАЛИ ИЗОБРАЖЕНИЕТО]</a>
        ${share}
      </div>`);
    window.scrollTo(0, document.body.scrollHeight);
  }, 500);
}

function fortuneShare(text) {
  const date = fortuneDateStr();
  const data = { text: `[${date}] ${text}`, location: fortunePick(FORTUNE_LOCATIONS) };
  const imageBase64 = fortuneRenderCard(data);

  fortuneSaveToCache({ text: data.text, date: date, timestamp: Date.now(), type: 'fortune', image: imageBase64 });

  const activeDb = window.db || (typeof firebase !== "undefined" ? firebase.database() : null);
  if (activeDb) {
    activeDb.ref("fortune_buffer").set({
      type: "fortune",
      text: data.text,
      resolved: data,
      date: date,
      timestamp: Date.now()
    }).catch(() => {});
  }

  if (window.__isOraclePage) {
    window.__oracleLastImage = imageBase64;
    return data.text;
  }

  fortuneOutputImage(imageBase64);
  return "Модулът за споделяне е готов.";
}

function fortuneMessage(cmd) {
  const fortunes = window.atmosFortunes && window.atmosFortunes.length ? window.atmosFortunes : ["Късметът е с теб!"];
  const parts = (cmd || "/fortune").trim().split(/\s+/);

  if (parts.length === 1) {
    const line = `[FORTUNE] ${fortunePick(fortunes)}`;
    sendSystemLine(line);
    return window.__isOraclePage ? line : "Fortune delivered.";
  }

  if (parts.length === 2 && parts[1].toLowerCase() === "share") {
    return fortuneShare(fortunePick(fortunes));
  }

  return "Използвай: /fortune или /fortune share";
}
