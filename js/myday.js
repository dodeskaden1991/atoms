/* ===================================================================
   ATMOS // МОЯТ ДЕН
   /myday                       – за запазения профил (общ с нумерологията)
   /myday Иван Петров 9.02.1991 – задава профил и показва деня
   /myday share                 – картинка 1080x1920

   Нищо не се тегли наново: всичко се смята от дата + име + рождена дата,
   затова до полунощ резултатът е един и същ.
=================================================================== */

const MYDAY_PROFILE_KEY = "atmos_numerology_me";

/* ---------- ИЗТОЧНИЦИ: нов оракул = нов запис в този списък ----------
   list()            – масив със символите
   build(item, rev)  – { name, symbol, keyword, text, tone, image, reversed } */
function mydayCardSource(label, listName, urlFn) {
  return {
    label: label,
    list: () => window[listName] || [],
    build: (c, rev) => {
      const reversed = rev && !c.noReversed;
      const side = reversed ? "reversed" : "upright";
      return {
        name: c.tree ? `${c.name} (${c.tree})` : c.name,
        symbol: c.symbol || "✦",
        keyword: (c.keywords[side] || [])[0] || "",
        text: c[side],
        tone: c.tone ? c.tone[reversed ? 1 : 0] : 0,
        image: window[urlFn] ? window[urlFn](c) || "" : "",
        reversed: reversed
      };
    }
  };
}

const MYDAY_SOURCES = [
  mydayCardSource("Таро", "atmosTarot", "getTarotImageUrl"),
  mydayCardSource("Руни", "atmosRunes", "getRuneImageUrl"),
  mydayCardSource("Огам", "atmosOgham", "getOghamImageUrl"),
  {
    label: "Lenormand",
    list: () => window.atmosLenormand || [],
    build: c => ({
      name: c.nameBg || c.name,
      symbol: c.symbol || "✦",
      keyword: (c.keywords || [])[0] || "",
      text: c.effect ? c.effect.charAt(0).toUpperCase() + c.effect.slice(1) + "." : c.meaning,
      tone: Math.sign(c.tone || 0),
      image: c.imageUrl || "",
      reversed: false
    })
  }
];

/* ---------- ЛУНА ---------- */
const MYDAY_MOON = [
  { name: "Новолуние", texts: ["Тихо начало. Намисли си едно нещо и го запиши.", "Полето е празно – избери какво да посееш.", "Добър ден за намерение, не за равносметка."] },
  { name: "Растящ сърп", texts: ["Намерението иска първа крачка.", "Малкото действие днес тежи повече от големия план.", "Подхрани това, което току-що си започнал."] },
  { name: "Първа четвърт", texts: ["Време за решение: напред или по друг път.", "Препятствието показва кое наистина искаш.", "Действай, дори да не е съвършено."] },
  { name: "Растяща луна", texts: ["Доизглади и поправи, краят се приближава.", "Търпението сега носи плод.", "Добави още малко усилие там, където вече върви."] },
  { name: "Пълнолуние", texts: ["Нещата излизат на светло. Виж ги честно.", "Чувствата са силни – не решавай на горещо.", "Отбележи какво си постигнал."] },
  { name: "Намаляваща луна", texts: ["Сподели наученото.", "Благодари и раздай нещо от излишното.", "Обмисли какво проработи и какво не."] },
  { name: "Последна четвърт", texts: ["Разчисти: една задача, един шкаф, една обида.", "Пусни това, което не носи плод.", "Кажи „не“ на нещо излишно."] },
  { name: "Намаляващ сърп", texts: ["Почини преди новия кръг.", "Затвори тихо старото.", "Тишината днес е полезна."] }
];

const MYDAY_LINKS = {
  grow: { "1": "Растящата луна подкрепя посланието – дай му ход.", "0": "Луната расте, но посоката още се избира.", "-1": "Луната расте, затова не подхранвай това, което те тежи." },
  fade: { "1": "Намаляващата луна кани да довършиш, вместо да започваш.", "0": "Намаляващата луна е добро време за преглед.", "-1": "Намаляващата луна помага да пуснеш тежкото." }
};

const MYDAY_ADVICE = {
  "1": ["Направи крачката, която отлагаш.", "Кажи на някого добра дума още днес.", "Приеми поканата, ако дойде.", "Довърши нещо и се зарадвай.", "Поискай това, от което имаш нужда.", "Сподели идеята си с човек, на когото вярваш.", "Отдели време за нещо, което обичаш.", "Довери се на първия си ясен импулс."],
  "0": ["Наблюдавай, преди да отговориш.", "Избери едно важно нещо и се дръж за него.", "Задай още един въпрос.", "Излез за кратка разходка и помисли.", "Подреди мястото пред себе си.", "Не обещавай, преди да провериш.", "Остави едно решение да преспи.", "Запиши какво те занимава."],
  "-1": ["Не взимай важно решение на горещо.", "Намали темпото и пий вода.", "Потърси помощ, вместо да носиш сам.", "Избегни излишен спор.", "Провери два пъти сроковете и сумите.", "Бъди мек към себе си.", "Свърши само най-нужното.", "Изчакай, преди да изпратиш рязко съобщение."]
};

const MYDAY_MANTRA_THEMES = {
  "1": ["courage", "creativity", "transformation"],
  "0": ["peace", "creativity"],
  "-1": ["protection", "healing", "peace"]
};

/* ---------- СМЯТАНЕ ---------- */
function mydayHash(text) {
  let x = 2166136261;
  for (const ch of text) x = Math.imul(x ^ ch.codePointAt(0), 16777619) >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b) >>> 0;
  x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

function mydayDateStr(d) {
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
}

function mydayMoon(date) {
  const period = 29.530588853;
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12).getTime();
  const days = (noon - Date.UTC(2000, 0, 6, 18, 14)) / 864e5;
  const phase = (((days % period) + period) % period) / period;  // 0 = новолуние, 0.5 = пълнолуние
  return { phase: phase, index: Math.floor(phase * 8 + 0.5) % 8, light: Math.round((1 - Math.cos(2 * Math.PI * phase)) * 50) };
}

function mydayProfile() {
  try {
    const p = JSON.parse(localStorage.getItem(MYDAY_PROFILE_KEY) || "null");
    return p && p.name && p.day && p.month && p.year ? p : null;
  } catch (e) { return null; }
}

function mydayBuild(profile, date = new Date()) {
  const name = profile.name.toLowerCase().trim().replace(/\s+/g, " ");
  const seed = `${mydayDateStr(date)}|${name}|${profile.day}.${profile.month}.${profile.year}`;
  const roll = (key, size) => mydayHash(`${seed}|${key}`) % size;

  const sources = MYDAY_SOURCES.filter(s => s.list().length);
  if (!sources.length) return null;
  const source = sources[roll("oracle", sources.length)];
  const list = source.list();
  const symbol = source.build(list[roll("card", list.length)], roll("reversed", 2) === 1);

  const tone = String(symbol.tone);
  const moon = mydayMoon(date);
  const moonInfo = MYDAY_MOON[moon.index];

  const py = numCalcPersonalYear(profile.day, profile.month, date.getFullYear());
  const pm = numCalcPersonalMonth(py, date.getMonth() + 1);
  const number = numCalcPersonalDay(pm, date.getDate());

  const dayInfo = (window.CHAKRA_PLANETARY_DAYS || {})[date.getDay()] || {};
  const chakra = (window.atmosChakras || []).find(c => c.id === dayInfo.chakra) || {};

  const short = (window.atmosMantras || []).filter(m => (m.transliteration || "").length <= 60);
  const fitting = short.filter(m => MYDAY_MANTRA_THEMES[tone].includes(m.theme));
  const pool = fitting.length ? fitting : short;
  const mantra = pool.length ? pool[roll("mantra", pool.length)] : {};

  return {
    date: mydayDateStr(date),
    name: profile.name,
    oracle: source.label,
    symbolName: symbol.name,
    symbol: symbol.symbol,
    keyword: symbol.keyword,
    text: symbol.text || "",
    image: symbol.image,
    reversed: symbol.reversed,
    moonPhase: moon.phase,
    moonName: moonInfo.name,
    moonLight: moon.light,
    moonText: moonInfo.texts[roll("moon", moonInfo.texts.length)],
    link: MYDAY_LINKS[moon.phase < 0.5 ? "grow" : "fade"][tone],
    advice: MYDAY_ADVICE[tone][roll("advice", MYDAY_ADVICE[tone].length)],
    number: number,
    numberText: (window.NUM_PERSONAL_DAY || {})[number] || "",
    chakraName: chakra.name || "",
    chakraColor: chakra.colorHex || "#c77dff",
    chakraText: chakra.action || "",
    mantra: mantra.transliteration || "",
    mantraName: mantra.name || ""
  };
}

function mydayText(d) {
  return [
    `━━━━━━━━━━━━━━━━━━━━━━`,
    `🌞 МОЯТ ДЕН — ${d.date}`,
    `${d.name}`,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    ``,
    `🌙 ${d.moonName} (${d.moonLight}% осветена): ${d.moonText}`,
    ``,
    `${d.symbol} ${d.oracle}: ${d.symbolName}${d.reversed ? " (обърната)" : ""}`,
    `${d.text}`,
    `${d.link}`,
    ``,
    `🔢 Личен ден ${d.number}: ${d.numberText}`,
    `🪷 Чакра на деня: ${d.chakraName}. ${d.chakraText}`,
    `🕉 Мантра: ${d.mantra}`,
    ``,
    `✅ Съвет: ${d.advice}`
  ].join("\n");
}

/* ---------- КАРТИНКА ---------- */
const MYDAY_STYLE = { gold: "#e8c36a", soft: "rgba(232, 195, 106, 0.35)", text: "#f4efe2", muted: "rgba(244, 239, 226, 0.55)" };

function mydayWrap(ctx, text, maxWidth) {
  const lines = [];
  let line = "";
  String(text || "").split(/\s+/).filter(Boolean).forEach(word => {
    const test = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(test).width > maxWidth) { lines.push(line); line = word; }
    else line = test;
  });
  if (line) lines.push(line);
  return lines;
}

/* Текст в зададена височина; връща долния край */
function mydayBlock(ctx, text, x, top, width, maxBottom, maxSize, color, style = "") {
  let size = maxSize + 1, lines;
  do {
    size--;
    ctx.font = `${style} ${size}px serif`;
    lines = mydayWrap(ctx, text, width);
  } while (top + lines.length * (size + 8) > maxBottom && size > 15);
  ctx.fillStyle = color;
  lines.forEach((l, i) => ctx.fillText(l, x, top + size / 2 + i * (size + 8)));
  return top + lines.length * (size + 8);
}

function mydayDrawMoon(ctx, x, y, r, phase) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#2a2f45";
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

  let p = phase;
  if (p > 0.5) { ctx.scale(-1, 1); p = 1 - p; }   // намаляващата свети отляво
  const c = Math.cos(2 * Math.PI * p);
  ctx.fillStyle = "#f3ecd0";
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
  ctx.ellipse(0, 0, Math.abs(c) * r, r, 0, Math.PI / 2, c > 0 ? -Math.PI / 2 : Math.PI * 1.5, c > 0);
  ctx.fill();

  ctx.strokeStyle = MYDAY_STYLE.soft; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function mydayDrawSeal(ctx, cx, cy, radius, word) {
  const ring = (r, w, color) => {
    ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  };
  ring(radius, 4, MYDAY_STYLE.gold);
  ring(radius - 52, 2, MYDAY_STYLE.gold);

  const unit = [...word.toUpperCase(), " ", "✦", " "];
  const textRadius = radius - 26;
  const times = Math.max(1, Math.round((2 * Math.PI * textRadius) / (unit.length * 26)));
  const chars = [];
  for (let i = 0; i < times; i++) chars.push(...unit);
  ctx.fillStyle = MYDAY_STYLE.gold;
  ctx.font = "bold 24px serif";
  chars.forEach((ch, i) => {
    const a = (i / chars.length) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + textRadius * Math.sin(a), cy - textRadius * Math.cos(a));
    ctx.rotate(a);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });
}

function mydayLoadImage(url) {
  return new Promise(resolve => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function mydayRenderCard(d) {
  const S = MYDAY_STYLE;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height, mid = W / 2;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#0b1026");
  bg.addColorStop(0.55, "#1c1440");
  bg.addColorStop(1, "#07060f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = S.soft; ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, W - 80, H - 80);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = S.gold;
  ctx.font = "bold 58px serif";
  ctx.fillText("✦ МОЯТ ДЕН ✦", mid, 115);
  ctx.fillStyle = S.muted;
  ctx.font = "22px monospace";
  ctx.fillText(d.date, mid, 170);
  ctx.fillStyle = S.text;
  ctx.font = "bold 34px serif";
  ctx.fillText(d.name, mid, 218, W - 160);

  /* луна */
  mydayDrawMoon(ctx, 170, 350, 72, d.moonPhase);
  ctx.textAlign = "left";
  ctx.fillStyle = S.gold;
  ctx.font = "bold 32px serif";
  ctx.fillText(d.moonName, 280, 305);
  ctx.fillStyle = S.muted;
  ctx.font = "20px monospace";
  ctx.fillText(`${d.moonLight}% осветена`, 280, 345);
  mydayBlock(ctx, d.moonText, 280, 372, 710, 460, 28, S.text, "italic");
  ctx.textAlign = "center";

  /* символът на деня */
  const cy = 735, radius = 260;
  mydayDrawSeal(ctx, mid, cy, radius, d.oracle);
  const img = await mydayLoadImage(d.image);
  if (img) {
    const k = Math.min(230 / img.width, 330 / img.height);
    ctx.save();
    ctx.translate(mid, cy);
    if (d.reversed) ctx.rotate(Math.PI);
    ctx.drawImage(img, -img.width * k / 2, -img.height * k / 2, img.width * k, img.height * k);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(mid, cy);
    if (d.reversed) ctx.rotate(Math.PI);
    ctx.fillStyle = S.text;
    ctx.font = "170px serif";
    ctx.fillText(d.symbol, 0, 0);
    ctx.restore();
  }

  ctx.fillStyle = S.text;
  ctx.font = "bold 44px serif";
  ctx.fillText(d.symbolName, mid, 1048, W - 160);
  ctx.fillStyle = S.gold;
  ctx.font = "bold 22px monospace";
  ctx.fillText([d.oracle, d.reversed ? "обърната" : "", d.keyword].filter(Boolean).join(" • ").toUpperCase(), mid, 1095, W - 160);

  /* послание */
  mydayBlock(ctx, `${d.text} ${d.link}`, mid, 1135, W - 180, 1345, 32, S.text);

  /* число и чакра */
  const box = (x, title, big, small, color) => {
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.fillRect(x, 1370, 430, 240);
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.strokeRect(x, 1370, 430, 240);
    ctx.fillStyle = color;
    ctx.font = "bold 20px monospace";
    ctx.fillText(title, x + 215, 1400);
    ctx.font = "bold 56px serif";
    ctx.fillText(big, x + 215, 1455, 400);
    mydayBlock(ctx, small, x + 215, 1502, 390, 1600, 23, S.text);
  };
  box(90, "ЛИЧЕН ДЕН", String(d.number), d.numberText, S.gold);
  box(560, "ЧАКРА НА ДЕНЯ", d.chakraName, d.chakraText, d.chakraColor);

  /* практика */
  mydayBlock(ctx, `🕉 ${d.mantra}`, mid, 1632, W - 180, 1690, 30, S.gold, "italic");
  mydayBlock(ctx, `Съвет: ${d.advice}`, mid, 1702, W - 180, 1775, 32, S.text, "bold");

  ctx.strokeStyle = S.soft; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(120, H - 130); ctx.lineTo(W - 120, H - 130); ctx.stroke();
  ctx.fillStyle = S.muted;
  ctx.font = "18px monospace";
  ctx.fillText("ATMOS // МОЯТ ДЕН", mid, H - 103);
  ctx.fillStyle = S.gold;
  ctx.font = "bold 22px serif";
  ctx.fillText("dodeskaden1991.github.io/atoms/", mid, H - 72);

  return canvas.toDataURL("image/png");
}

/* ---------- КОМАНДИ ---------- */
async function mydayShare(data) {
  const image = await mydayRenderCard(data);

  const activeDb = window.db || (typeof firebase !== "undefined" ? firebase.database() : null);
  if (activeDb) {
    activeDb.ref("fortune_buffer").set({ type: "myday", date: data.date, resolved: data, timestamp: Date.now() }).catch(() => {});
  }

  const pushFn = () => {
    if (typeof db !== "undefined") {
      db.ref("atmos_chat").push({ name: "[МОЯТ ДЕН]", text: mydayText(data), timestamp: Date.now(), room: "myday" });
    }
  };

  if (window.__isOraclePage) {
    window.__oracleLastImage = image;
    window.__oracleLastPush = pushFn;
    return mydayText(data);
  }

  pushFn();
  const output = document.getElementById("terminalOutput") || document.body;
  output.insertAdjacentHTML("beforeend", `
    <div style="margin: 20px 0; padding: 15px; border: 1px dashed #e8c36a; background: #000; font-family: monospace;">
      <img src="${image}" style="width: 100%; max-width: 260px; display: block; margin-bottom: 15px;" alt="Моят ден"/>
      <a href="https://tinyurl.com/3m6mkef4" target="_blank" rel="noopener noreferrer" style="background: #00ff33; color: #000; padding: 10px 18px; font-weight: bold; display: inline-block; text-decoration: none; border-radius: 4px;">[СВАЛИ ИЗОБРАЖЕНИЕТО]</a>
    </div>`);
  window.scrollTo(0, document.body.scrollHeight);
  return "";
}

function mydayMessage(cmd) {
  const args = (cmd || "/myday").trim().split(/\s+/).slice(1);
  const share = args[0] === "share";
  const rest = share ? "" : args.join(" ");

  if (rest) {
    const parsed = numParseNameAndDate(rest);
    if (!parsed.ok) return `⚠️ ${parsed.error}`;
    numSaveProfile(MYDAY_PROFILE_KEY, {
      name: parsed.name, date: parsed.date,
      day: parsed.day, month: parsed.month, year: parsed.year, savedAt: Date.now()
    });
  }

  const profile = mydayProfile();
  if (!profile) return "⚠️ Трябват име и рождена дата: /myday Иван Петров 9.02.1991";

  const data = mydayBuild(profile);
  if (!data) return "⚠️ Липсват данните на оракулите.";
  return share ? mydayShare(data) : mydayText(data);
}
