/* ===================================================================
   ATMOS TERMINAL // GLOBAL STORY GENERATOR ENGINE (v2.0)
   /generate <текст>  – вертикално стори 1080x1920

   storyRenderCard(data) само рисува и връща PNG, затова може да се
   ползва и от download.html:  data = { text, styleName, date, id }
=================================================================== */

const STORY_DEFAULT_TEXT = "Създавай неща, които те карат да забравиш за телефона си.";

/* Редът на първите 16 не се променя – styleMode в базата е индекс в този списък */
const STORY_STYLES = [
  { name: "CYBER_SUNSET", bgGradient: ["#f9d423", "#ff4e50", "#f857a6"], textColor: "#ffffff", accentColor: "#f857a6", subTextColor: "rgba(255, 255, 255, 0.4)", borderColor: "rgba(255, 255, 255, 0.2)", fontFamily: "sans-serif", decorations: "circle" },
  { name: "AURORA_CHILL", bgGradient: ["#00c6ff", "#0072ff", "#130cb7"], textColor: "#ffffff", accentColor: "#00f6ff", subTextColor: "rgba(255, 255, 255, 0.5)", borderColor: "rgba(0, 246, 255, 0.25)", fontFamily: "monospace", decorations: "cross" },
  { name: "NEO_MINT", bgGradient: ["#0ba360", "#3cba92", "#111111"], textColor: "#ffffff", accentColor: "#3cba92", subTextColor: "rgba(255, 255, 255, 0.4)", borderColor: "rgba(60, 186, 146, 0.3)", fontFamily: "sans-serif", decorations: "lines" },
  { name: "AESTHETIC_NOIR", bgGradient: ["#2c3e50", "#000000", "#111111"], textColor: "#f5f5f7", accentColor: "#e55d87", subTextColor: "rgba(255, 255, 255, 0.3)", borderColor: "rgba(255, 255, 255, 0.1)", fontFamily: "serif", decorations: "minimal" },
  { name: "TOXIC_MATRIX", bgGradient: ["#000000", "#051307", "#00ff33"], textColor: "#00ff33", accentColor: "#ffffff", subTextColor: "rgba(0, 255, 51, 0.3)", borderColor: "rgba(0, 255, 51, 0.4)", fontFamily: "monospace", decorations: "cross" },
  { name: "ELECTRIC_PLUM", bgGradient: ["#61045f", "#aa076b", "#1a0018"], textColor: "#ffffff", accentColor: "#ff007f", subTextColor: "rgba(255, 255, 255, 0.35)", borderColor: "rgba(255, 0, 127, 0.25)", fontFamily: "sans-serif", decorations: "circle" },
  { name: "VAPOR_DREAM", bgGradient: ["#74ebd5", "#9ecefa", "#acb6e5"], textColor: "#111111", accentColor: "#ff4081", subTextColor: "rgba(17, 17, 17, 0.4)", borderColor: "rgba(17, 17, 17, 0.15)", fontFamily: "sans-serif", decorations: "circle" },
  { name: "ECLIPSE_RED", bgGradient: ["#110000", "#4a0000", "#000000"], textColor: "#ffffff", accentColor: "#ff3333", subTextColor: "rgba(255, 51, 51, 0.3)", borderColor: "rgba(255, 51, 51, 0.2)", fontFamily: "serif", decorations: "cross" },
  { name: "ZEN_MATCHA", bgGradient: ["#a8ff78", "#78ffd6"], textColor: "#1e3d2f", accentColor: "#000000", subTextColor: "rgba(30, 61, 47, 0.5)", borderColor: "rgba(30, 61, 47, 0.2)", fontFamily: "serif", decorations: "minimal" },
  { name: "GOLDEN_DUNES", bgGradient: ["#111a24", "#c29c53", "#1a2a3a"], textColor: "#ffffff", accentColor: "#f3e5ab", subTextColor: "rgba(243, 229, 171, 0.4)", borderColor: "rgba(194, 156, 83, 0.3)", fontFamily: "serif", decorations: "lines" },
  { name: "NEBULA_CORE", bgGradient: ["#4e54c8", "#8f94fb", "#000000"], textColor: "#ffffff", accentColor: "#8f94fb", subTextColor: "rgba(255, 255, 255, 0.4)", borderColor: "rgba(143, 148, 251, 0.3)", fontFamily: "monospace", decorations: "cross" },
  { name: "CORAL_REEF", bgGradient: ["#ff9966", "#ff5e62"], textColor: "#ffffff", accentColor: "#ffffff", subTextColor: "rgba(255, 255, 255, 0.5)", borderColor: "rgba(255, 255, 255, 0.25)", fontFamily: "sans-serif", decorations: "circle" },
  { name: "TOKYO_NOIR", bgGradient: ["#0f2027", "#203a43", "#2c5364"], textColor: "#00ffcc", accentColor: "#ff007f", subTextColor: "rgba(255, 255, 255, 0.4)", borderColor: "rgba(0, 255, 204, 0.2)", fontFamily: "monospace", decorations: "lines" },
  { name: "ICE_BREAKER", bgGradient: ["#e0eafc", "#cfdef3"], textColor: "#2c3e50", accentColor: "#0072ff", subTextColor: "rgba(44, 62, 80, 0.5)", borderColor: "rgba(44, 62, 80, 0.15)", fontFamily: "sans-serif", decorations: "minimal" },
  { name: "AMBER_ALERT", bgGradient: ["#ff4e50", "#f9d423", "#111111"], textColor: "#ffffff", accentColor: "#ff4e50", subTextColor: "rgba(255, 255, 255, 0.35)", borderColor: "rgba(255, 78, 80, 0.25)", fontFamily: "monospace", decorations: "cross" },
  { name: "SOFT_CREAM", bgGradient: ["#f7f5f0", "#eaddca"], textColor: "#333333", accentColor: "#8b5a2b", subTextColor: "rgba(51, 51, 51, 0.4)", borderColor: "rgba(139, 90, 43, 0.2)", fontFamily: "serif", decorations: "minimal" },

  /* нови стилове */
  { name: "STARLIT_SKY", bgGradient: ["#020111", "#191970", "#3a2f6b"], textColor: "#ffffff", accentColor: "#ffd97d", subTextColor: "rgba(255, 255, 255, 0.5)", borderColor: "rgba(255, 217, 125, 0.3)", fontFamily: "serif", decorations: "stars" },
  { name: "SYNTHWAVE_GRID", bgGradient: ["#12002f", "#5b0a75", "#ff2975"], textColor: "#ffffff", accentColor: "#00f0ff", subTextColor: "rgba(255, 255, 255, 0.55)", borderColor: "rgba(0, 240, 255, 0.35)", fontFamily: "monospace", decorations: "grid" },
  { name: "OCEAN_ABYSS", bgGradient: ["#005c97", "#032b43", "#000814"], textColor: "#eafcff", accentColor: "#48e5c2", subTextColor: "rgba(234, 252, 255, 0.45)", borderColor: "rgba(72, 229, 194, 0.3)", fontFamily: "sans-serif", decorations: "waves" },
  { name: "COSMIC_RINGS", bgGradient: ["#0b0b0b", "#1f1c18", "#000000"], textColor: "#f4ead5", accentColor: "#d4af37", subTextColor: "rgba(244, 234, 213, 0.45)", borderColor: "rgba(212, 175, 55, 0.35)", fontFamily: "serif", decorations: "rings" },
  { name: "FOREST_SPIRIT", bgGradient: ["#1d3b2a", "#0f2419", "#050c08"], textColor: "#eef5e6", accentColor: "#a7d46f", subTextColor: "rgba(238, 245, 230, 0.45)", borderColor: "rgba(167, 212, 111, 0.3)", fontFamily: "serif", decorations: "stars" },
  { name: "PAPER_INK", bgGradient: ["#fbf7ee", "#efe6d2"], textColor: "#1c1c1c", accentColor: "#b3202a", subTextColor: "rgba(28, 28, 28, 0.5)", borderColor: "rgba(28, 28, 28, 0.25)", fontFamily: "serif", decorations: "lines" }
];

function storyDateStr() {
  const now = new Date();
  return `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;
}

/* Черен или бял надпис според фона на бутона */
function storyContrast(hex) {
  const n = parseInt(hex.slice(1), 16);
  const light = ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000;
  return light > 140 ? "#000000" : "#ffffff";
}

/* Едни и същи точки при повторно рендиране на едно и също стори */
function storyRandom(seedText) {
  let s = 2166136261;
  for (const ch of seedText) s = Math.imul(s ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* Пренася по думи, пази новите редове и чупи твърде дълги думи (линкове) */
function storyWrapText(ctx, text, maxWidth) {
  const lines = [];
  String(text).split(/\n/).forEach(paragraph => {
    let line = "";
    paragraph.split(/\s+/).filter(Boolean).forEach(word => {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) { line = test; return; }
      if (line) lines.push(line);
      line = "";
      for (const ch of word) {
        if (line && ctx.measureText(line + ch).width > maxWidth) { lines.push(line); line = ch; }
        else line += ch;
      }
    });
    if (line) lines.push(line);
  });
  return lines;
}

function storyDrawDecorations(ctx, style, W, H, random) {
  const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const ring = r => { ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2); ctx.stroke(); };
  ctx.save();

  if (style.decorations === "circle") {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)"; ctx.lineWidth = 4;
    ring(400);
  } else if (style.decorations === "cross") {
    ctx.strokeStyle = style.accentColor; ctx.lineWidth = 2;
    const o = 100;
    line(o, o, o + 20, o); line(o, o, o, o + 20);
    line(W - o, o, W - o - 20, o); line(W - o, o, W - o, o + 20);
  } else if (style.decorations === "lines") {
    ctx.strokeStyle = "rgba(128, 128, 128, 0.08)"; ctx.lineWidth = 1;
    for (let x = 200; x < W; x += 200) line(x, 0, x, H);
  } else if (style.decorations === "stars") {
    ctx.fillStyle = style.accentColor;
    for (let i = 0; i < 260; i++) {
      ctx.globalAlpha = 0.15 + random() * 0.6;
      ctx.beginPath(); ctx.arc(random() * W, random() * H, 1 + random() * 2.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (style.decorations === "grid") {
    ctx.strokeStyle = style.accentColor; ctx.lineWidth = 2; ctx.globalAlpha = 0.25;
    for (let i = -8; i <= 8; i++) line(W / 2 + i * 40, 1450, W / 2 + i * 260, H);
    for (let y = 1450, step = 20; y < H; y += step, step *= 1.35) line(0, y, W, y);
  } else if (style.decorations === "waves") {
    ctx.strokeStyle = style.accentColor; ctx.lineWidth = 3;
    for (let k = 0; k < 7; k++) {
      ctx.globalAlpha = 0.3 - k * 0.035;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 12) {
        const y = 1500 + k * 55 + Math.sin(x / 90 + k) * 24;
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
  } else if (style.decorations === "rings") {
    ctx.strokeStyle = style.accentColor; ctx.lineWidth = 2;
    [520, 640, 760, 900].forEach((r, i) => { ctx.globalAlpha = 0.22 - i * 0.04; ring(r); });
  }
  ctx.restore();
}

function storyRenderCard(data) {
  const style = STORY_STYLES.find(s => s.name === data.styleName) || STORY_STYLES[0];
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = 1080;
  canvas.height = 1920;
  const W = canvas.width, H = canvas.height;
  const random = storyRandom(`${data.id}|${data.text}`);

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, style.bgGradient[0]);
  bg.addColorStop(0.5, style.bgGradient[1]);
  bg.addColorStop(1, style.bgGradient[2] || style.bgGradient[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(255, 255, 255, 0.015)";
  for (let i = 0; i < 40000; i++) ctx.fillRect(random() * W, random() * H, 3, 3);

  storyDrawDecorations(ctx, style, W, H, random);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  /* Размер на текста: първо се смалява шрифтът, после кутията расте надолу */
  const boxX = 100, boxY = 450, boxW = W - 200;
  const maxTextWidth = boxW - 120;
  let boxH = 950, size = 61, lines, lineH;
  const fit = () => {
    ctx.font = `bold ${size}px ${style.fontFamily}`;
    lines = storyWrapText(ctx, data.text, maxTextWidth);
    lineH = Math.round(size * 1.42);
    return lines.length * lineH <= boxH - 250;
  };
  do { size--; } while (!fit() && size > 34);
  if (lines.length * lineH > boxH - 250) {
    boxH = 1230;
    while (!fit() && size > 22) size--;
  }
  const maxLines = Math.floor((boxH - 250) / lineH);
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + "…";
  }

  ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
  if (style.textColor.startsWith("#1") || style.textColor.startsWith("#2") || style.textColor.startsWith("#3")) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";  // тъмен текст – светла кутия
  }
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = style.borderColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  ctx.fillStyle = style.textColor;
  ctx.font = `bold 32px ${style.fontFamily}`;
  ctx.fillText("▲ ATMOS ENGINE // DISCOVERED", W / 2, 250);
  ctx.fillStyle = style.subTextColor;
  ctx.font = `18px monospace`;
  ctx.fillText(`GEN_ID: ${data.id} // THEME: ${style.name}`, W / 2, 290);
  ctx.fillStyle = style.accentColor;
  ctx.font = `bold 120px ${style.fontFamily}`;
  ctx.fillText("“", W / 2, 390);

  ctx.fillStyle = style.textColor;
  ctx.font = `bold ${size}px ${style.fontFamily}`;
  const centerY = boxY + (boxH - 160) / 2;
  const startY = centerY - (lines.length * lineH) / 2 + lineH / 2;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, startY + i * lineH));

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = style.subTextColor;
  ctx.font = `24px monospace`;
  ctx.fillText(`DATE: ${data.date}`, W / 2, boxY + boxH - 110);
  ctx.fillStyle = style.accentColor;
  ctx.font = `bold 28px ${style.fontFamily}`;
  ctx.fillText("dodeskaden1991.github.io/atoms/", W / 2, boxY + boxH - 55);
  ctx.fillStyle = style.subTextColor;
  ctx.font = "20px monospace";
  ctx.fillText("SHARE TO STORIES // PERSISTENCE ACTIVE", W / 2, H - 180);

  return canvas.toDataURL("image/png");
}

function storySaveToCache(entry) {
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

function storyOutputImage(imageBase64, style) {
  const output = document.getElementById("terminalOutput") || document.body;
  const isModernUI = window.__isModernUI === true;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const tinyUrl = "https://tinyurl.com/3m6mkef4";
  const onAccent = storyContrast(style.accentColor);

  const direct = !isModernUI && !isMobile;
  const href = direct ? imageBase64 : tinyUrl;
  const linkAttr = direct ? `download="atmos_story_${Date.now()}.png"` : 'target="_blank"';
  const social = (url, label, bg, extra = "") =>
    `<a href="${url}" target="_blank" rel="noopener noreferrer" style="background: ${bg}; color: #fff; padding: 8px 15px; text-decoration: none; font-weight: bold; display: inline-block; border-radius: 4px; ${extra}">[${label}]</a>`;
  const share = isModernUI ? "" : `
      <p style="color: #555; margin-bottom: 10px;">[СПОДЕЛЯНЕ] Отвори приложението и качи от галерията:</p>
      <div class="share-buttons-group" style="display: flex; flex-wrap: wrap; gap: 10px;">
        ${social(isMobile ? "https://m.facebook.com/" : "https://www.facebook.com/", "FACEBOOK", "#3b5998")}
        ${social("https://www.instagram.com/", "INSTAGRAM", "#e1306c")}
        ${social("https://x.com/intent/tweet", "X / TWITTER", "#111", "border: 1px solid #fff;")}
      </div>`;

  setTimeout(() => {
    output.insertAdjacentHTML("beforeend", `
      <div class="terminal-card-container" style="margin: 20px 0; padding: 15px; border: 1px dashed #00ff33; background: #000; font-family: monospace;">
        <p style="color: #00ff33; margin-bottom: 10px;">[SYSTEM] Вертикалното Стори (1080x1920) е рендирано успешно с тема <span style="color: ${onAccent}; background: ${style.accentColor}; padding: 2px 6px;">${style.name}</span>:</p>
        <img src="${imageBase64}" style="width: 100%; max-width: 220px; border: 1px solid #333; display: block; margin-bottom: 15px; box-shadow: 0 4px 15px rgba(0,0,0,0.5);" alt="Atmos Story Image"/>
        <a href="${href}" ${linkAttr} rel="noopener noreferrer" style="background: #00ff33; color: #000; padding: 10px 18px; font-weight: bold; font-family: monospace; cursor: pointer; display: inline-block; margin-bottom: 15px; text-transform: uppercase; text-decoration: none; border-radius: 4px;">[СВАЛИ ИЗОБРАЖЕНИЕТО ЗА СТОРИ]</a>
        ${share}
      </div>`);
    window.scrollTo(0, document.body.scrollHeight);
  }, 500);
}

function generateStoryMessage(cmd) {
  /* всичко след първата дума е текстът */
  let text = (cmd || "").replace(/^\s*\S+\s*/, "").trim();
  if (!text || text.toLowerCase() === "text") text = STORY_DEFAULT_TEXT;

  const styleIndex = Math.floor(Math.random() * STORY_STYLES.length);
  const style = STORY_STYLES[styleIndex];
  const data = { text: text, styleName: style.name, date: storyDateStr(), id: `ST_${Date.now().toString().substring(6)}` };

  try {
    const imageBase64 = storyRenderCard(data);
    storySaveToCache({ text: text, date: data.date, timestamp: Date.now(), type: 'story', image: imageBase64, style: style.name });

    const activeDb = window.db || (typeof firebase !== "undefined" ? firebase.database() : null);
    if (activeDb) {
      activeDb.ref("fortune_buffer").set({
        type: "story",
        text: text,
        date: data.date,
        styleMode: styleIndex % 16,  // за старата download.html, която познава 16 стила
        styleName: style.name,
        resolved: data,
        isStory: true,
        timestamp: Date.now()
      }).catch(() => {});
    }

    if (window.__isOraclePage) {
      window.__oracleLastImage = imageBase64;
      return text;
    }

    storyOutputImage(imageBase64, style);
    return "Генераторът на истории приключи работа.";
  } catch (e) {
    console.error(e);
    return "Грешка при рендиране на Стори модула.";
  }
}
