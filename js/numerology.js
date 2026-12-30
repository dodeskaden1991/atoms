/* ===================================================================
   ATMOS NUMEROLOGY — /num
   Питагорова система с профили me / you
   Версия: resolved buffer (download.html не зависи от data файл)
=================================================================== */

const NUM_STYLE = {
  bgTop:      "#1a0505",
  bgMid:      "#2d0a0a",
  bgBot:      "#0a0202",
  accent:     "#d4af37",
  accentSoft: "rgba(212, 175, 55, 0.35)",
  accentDeep: "#ffd700",
  textPrimary:"#f5e6c8",
  textMuted:  "rgba(245, 230, 200, 0.55)",
  fontHead:   "serif",
  fontMono:   "monospace"
};

/* =========================================================
   ПОМОЩНИ
========================================================= */

function numGetDateStr() {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  return `${d}.${m}.${y}`;
}

function numReduce(n, allowMaster = true) {
  if (allowMaster && window.NUM_MASTER_NUMBERS.includes(n)) return n;
  while (n > 9) {
    n = String(n).split("").reduce((a, b) => a + parseInt(b), 0);
    if (allowMaster && window.NUM_MASTER_NUMBERS.includes(n)) return n;
  }
  return n;
}

function numCharValue(ch) {
  const upper = ch.toUpperCase();
  if (window.NUM_LETTERS.latin[upper]) return window.NUM_LETTERS.latin[upper];
  if (window.NUM_LETTERS.cyrillic[upper]) return window.NUM_LETTERS.cyrillic[upper];
  return null;
}

function numIsVowel(ch) {
  const upper = ch.toUpperCase();
  return window.NUM_VOWELS.latin.includes(upper) || window.NUM_VOWELS.cyrillic.includes(upper);
}

function numIsLetter(ch) {
  return /[A-Za-zА-Яа-яЁё]/.test(ch);
}

function numValidateDate(dateStr) {
  const match = dateStr.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (!match) return { ok: false, error: "Невалидна дата. Формат: ДД.ММ.ГГГГ" };

  const day = parseInt(match[1]);
  const month = parseInt(match[2]);
  const year = parseInt(match[3]);

  if (month < 1 || month > 12) return { ok: false, error: "Невалиден месец (1-12)." };
  if (day < 1 || day > 31) return { ok: false, error: "Невалиден ден (1-31)." };

  const daysInMonth = new Date(year, month, 0).getDate();
  if (day > daysInMonth) return { ok: false, error: `Невалиден ден за месец ${month}.` };

  const currentYear = new Date().getFullYear();
  if (year < 1800) return { ok: false, error: "Годината е твърде стара (мин. 1800)." };
  if (new Date(year, month - 1, day) > new Date()) return { ok: false, error: "Датата не може да е в бъдещето." };
  if (year > currentYear) return { ok: false, error: "Годината не може да е в бъдещето." };

  return { ok: true, day, month, year };
}

function numParseNameAndDate(input) {
  const parts = input.trim().split(/\s+/);
  if (parts.length < 2) return { ok: false, error: "Липсват данни. Формат: <име> <ДД.ММ.ГГГГ>" };

  const lastPart = parts[parts.length - 1];
  if (!/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(lastPart)) {
    return { ok: false, error: "Липсва дата. Формат: <име> <ДД.ММ.ГГГГ>" };
  }

  const name = parts.slice(0, -1).join(" ");
  const dateValidation = numValidateDate(lastPart);
  if (!dateValidation.ok) return dateValidation;

  const cleanName = name.replace(/[^A-Za-zА-Яа-яЁё\s\-]/g, "").trim();
  if (cleanName.length < 2) return { ok: false, error: "Невалидно име. Използвай кирилица или латиница." };

  return { ok: true, name: cleanName, date: lastPart, ...dateValidation };
}

function numSaveProfile(key, data) {
  try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) {}
}

function numLoadProfile(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function numClearProfile(key) {
  try { localStorage.removeItem(key); } catch (e) {}
}

/* =========================================================
   СТАЯ #numerology
========================================================= */

function ensureNumerologyRoom() {
  try {
    const rooms = JSON.parse(localStorage.getItem("rooms") || "[]");
    if (!rooms.includes("numerology")) {
      rooms.push("numerology");
      localStorage.setItem("rooms", JSON.stringify(rooms));
    }
  } catch (e) {}
}

function numPushToChat(text) {
  const pushFn = function() {
    if (typeof db !== "undefined") {
      db.ref("atmos_chat").push({
        name: "[NUMEROLOGY]",
        text: text,
        timestamp: Date.now(),
        room: "numerology"
      });
    }
  };

  if (window.__isOraclePage) {
    window.__oracleLastPush = pushFn;
    return;
  }

  ensureNumerologyRoom();
  pushFn();
}

/* =========================================================
   ИЗЧИСЛЕНИЯ
========================================================= */

/* Life Path:
   1) ден, месец и година се свеждат до една цифра, събират се и се редуцират;
   2) само ако излезе 11 или 22 – проверка: ден + месец + година без редуциране.
      Царското число остава, само ако и проверката го даде. */
function numCalcLifePath(day, month, year) {
  const first = numReduce(day, false) + numReduce(month, false) + numReduce(year, false);
  if (window.NUM_MASTER_NUMBERS.includes(first)) {
    return numReduce(day + month + year, true);
  }
  return numReduce(first, false);
}

function numCalcBirthday(day) {
  return numReduce(day, true);
}

function numCalcExpression(name) {
  let sum = 0;
  for (const ch of name) {
    const v = numCharValue(ch);
    if (v) sum += v;
  }
  return numReduce(sum, true);
}

function numCalcSoulUrge(name) {
  let sum = 0;
  for (const ch of name) {
    if (numIsVowel(ch)) {
      const v = numCharValue(ch);
      if (v) sum += v;
    }
  }
  return numReduce(sum, true);
}

function numCalcPersonality(name) {
  let sum = 0;
  for (const ch of name) {
    if (numIsLetter(ch) && !numIsVowel(ch)) {
      const v = numCharValue(ch);
      if (v) sum += v;
    }
  }
  return numReduce(sum, true);
}

function numCalcMaturity(lifePath, expression) {
  return numReduce(lifePath + expression, true);
}

function numCalcBalance(name) {
  const words = name.split(/[\s\-]+/).filter(w => w.length > 0);
  let sum = 0;
  for (const w of words) {
    const firstLetter = w.charAt(0);
    const v = numCharValue(firstLetter);
    if (v) sum += v;
  }
  return numReduce(sum, false);
}

function numCalcKarmicLessons(name) {
  const present = new Set();
  for (const ch of name) {
    const v = numCharValue(ch);
    if (v) present.add(v);
  }
  const missing = [];
  for (let i = 1; i <= 9; i++) {
    if (!present.has(i)) missing.push(i);
  }
  return missing;
}

function numCalcHiddenPassion(name) {
  const counts = {};
  for (const ch of name) {
    const v = numCharValue(ch);
    if (v) counts[v] = (counts[v] || 0) + 1;
  }
  const max = Math.max(0, ...Object.values(counts));
  return Object.keys(counts).filter(k => counts[k] === max).map(Number);
}

function numCalcLifeCycles(day, month, year) {
  return {
    forming: numReduce(month, false),
    productive: numReduce(day, false),
    harvest: numReduce(year, false)
  };
}

function numCalcPinnacles(day, month, year) {
  const d = numReduce(day, false);
  const m = numReduce(month, false);
  const y = numReduce(year, false);
  const p1 = numReduce(m + d, false);
  const p2 = numReduce(d + y, false);
  const p3 = numReduce(p1 + p2, false);
  const p4 = numReduce(m + y, false);
  return { p1, p2, p3, p4 };
}

function numCalcChallenges(day, month, year) {
  const d = numReduce(day, false);
  const m = numReduce(month, false);
  const y = numReduce(year, false);
  const c1 = Math.abs(m - d);
  const c2 = Math.abs(d - y);
  const c3 = Math.abs(c1 - c2);
  const c4 = Math.abs(m - y);
  return { c1, c2, c3, c4 };
}

function numCalcPersonalYear(day, month, currentYear) {
  const d = numReduce(day, false);
  const m = numReduce(month, false);
  const y = numReduce(currentYear, false);
  return numReduce(d + m + y, false);
}

function numCalcPersonalMonth(personalYear, currentMonth) {
  return numReduce(personalYear + currentMonth, false);
}

function numCalcPersonalDay(personalMonth, currentDay) {
  return numReduce(personalMonth + currentDay, false);
}

/* Крайъгълен камък (първа буква), завършващ камък (последна) и първа гласна на личното име */
function numCalcStones(name) {
  const letters = [...(name.split(/[\s\-]+/)[0] || "")].filter(ch => numCharValue(ch));
  const stone = ch => ch ? { letter: ch.toUpperCase(), value: numCharValue(ch) } : null;
  return {
    corner: stone(letters[0]),
    cap: stone(letters[letters.length - 1]),
    vowel: stone(letters.find(numIsVowel))
  };
}

/* Текущ житейски цикъл, връх и предизвикателство (възрастите са приблизителни) */
function numCurrentPeriod(day, month, year) {
  const now = new Date();
  let age = now.getFullYear() - year;
  if (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day)) age--;

  const end1 = 36 - numReduce(numCalcLifePath(day, month, year), false);
  const idx = age < end1 ? 0 : age < end1 + 9 ? 1 : age < end1 + 18 ? 2 : 3;
  const cycles = numCalcLifeCycles(day, month, year);
  const cycle = age < 28 ? cycles.forming : age < 56 ? cycles.productive : cycles.harvest;

  return {
    age,
    cycle,
    pinnacle: Object.values(numCalcPinnacles(day, month, year))[idx],
    challenge: Object.values(numCalcChallenges(day, month, year))[idx]
  };
}

/* Допълнителните раздели на пълния анализ (за чата, картинката и download.html) */
function numExtraSections(profile, lifePath, expression) {
  const { name, day, month, year } = profile;
  const maturity = numCalcMaturity(lifePath, expression);
  const balance = numCalcBalance(name);
  const karmic = numCalcKarmicLessons(name);
  const p = numCurrentPeriod(day, month, year);
  const item = (table, n) => table[n] ? `${n} – ${table[n].title}. ${table[n].description}` : "";

  const st = numCalcStones(name);
  const c = numCalcLifeCycles(day, month, year);
  const stoneText = (label, s) => s ? `${label}: ${s.letter} (${s.value})` : "";

  return [
    { title: "ЗРЯЛОСТ", lines: [item(window.NUM_MATURITY, maturity)] },
    { title: "СКРИТА СТРАСТ", lines: [numCalcHiddenPassion(name)
        .map(n => `${n} – ${window.NUM_HIDDEN_PASSION[n].title}`).join(", ")] },
    { title: "КАРМИЧНИ УРОЦИ", lines: [karmic.length ? `Липсващи числа: ${karmic.join(", ")}` : "Няма липсващи числа."] },
    { title: "БАЛАНС", lines: [window.NUM_BALANCE[balance] || ""] },
    { title: "КРАЙЪГЪЛНИ КАМЪНИ", lines: [[stoneText("Начален", st.corner), stoneText("Завършващ", st.cap), stoneText("Първа гласна", st.vowel)].filter(Boolean).join("  •  ")] },
    { title: "ТРИТЕ ЦИКЪЛА", lines: [`Формиращ ${c.forming}  •  Продуктивен ${c.productive}  •  Жътва ${c.harvest}`] },
    { title: "СЕГАШЕН ЦИКЪЛ", lines: [item(window.NUM_LIFE_CYCLES, p.cycle)] },
    { title: "СЕГАШЕН ВРЪХ", lines: [item(window.NUM_PINNACLES, p.pinnacle)] },
    { title: "ПРЕДИЗВИКАТЕЛСТВО", lines: [item(window.NUM_CHALLENGES, p.challenge)] }
  ];
}

function numTodaySections(data) {
  const py = window.NUM_PERSONAL_YEAR[data.py] || { title: "", keywords: [], description: "" };
  return [
    { title: "ДНЕС", lines: [window.NUM_PERSONAL_DAY[data.pd] || ""] },
    { title: `ЛИЧЕН МЕСЕЦ ${data.pm}`, lines: [window.NUM_PERSONAL_MONTH[data.pm] || ""] },
    { title: `ЛИЧНА ГОДИНА ${data.py}`, lines: [py.title, py.description] },
    { title: "КЛЮЧОВИ ДУМИ ЗА ГОДИНАТА", lines: [py.keywords.join("  •  ")] }
  ];
}

/* Секции под заглавие: най-едрият шрифт, при който всичко се побира */
function numDrawSections(ctx, sections, top, maxSize) {
  const S = NUM_STYLE;
  const width = ctx.canvas.width;
  const bottom = ctx.canvas.height - 145;
  let size = maxSize + 1, blocks, height;
  do {
    size--;
    ctx.font = `${size}px ${S.fontHead}`;
    blocks = sections.map(s => ({
      title: s.title,
      lines: s.lines.reduce((all, t) => all.concat(numWrapText(ctx, t, width - 180)), [])
    }));
    height = blocks.reduce((h, s) => h + 36 + size * 0.6 + s.lines.length * (size + 8), 0);
  } while (top + height > bottom && size > 14);

  const gap = Math.max(0, Math.min(64, (bottom - top - height) / blocks.length));
  let y = top;
  blocks.forEach(s => {
    ctx.fillStyle = S.accent;
    ctx.font = `bold 19px ${S.fontMono}`;
    ctx.fillText(s.title, width / 2, y + 12);
    y += 32 + size * 0.6;
    ctx.fillStyle = S.textPrimary;
    ctx.font = `${size}px ${S.fontHead}`;
    s.lines.forEach(line => {
      ctx.fillText(line, width / 2, y);
      y += size + 8;
    });
    y += 4 + gap;
  });
}

/* =========================================================
   СЪВМЕСТИМОСТ
========================================================= */

/* Двойка числа → 40–100 (таблицата е 60–90, разтегнута) */
function numPairScore(a, b) {
  if (!a || !b) return 70;
  return 40 + (getScore(a, b) - 60) * 2;
}

function numAverage(list) {
  return Math.round(list.reduce((s, x) => s + x, 0) / list.length);
}

function numPersonNumbers(p) {
  const stones = numCalcStones(p.name);
  const period = numCurrentPeriod(p.day, p.month, p.year);
  return {
    lp: numCalcLifePath(p.day, p.month, p.year),
    expr: numCalcExpression(p.name),
    soul: numCalcSoulUrge(p.name),
    pers: numCalcPersonality(p.name),
    cycles: Object.values(numCalcLifeCycles(p.day, p.month, p.year)),
    pinnacles: Object.values(numCalcPinnacles(p.day, p.month, p.year)),
    karmic: numCalcKarmicLessons(p.name),
    passion: numCalcHiddenPassion(p.name),
    corner: stones.corner && stones.corner.value,
    vowel: stones.vowel && stones.vowel.value,
    pinnacle: period.pinnacle,
    challenge: period.challenge
  };
}

function numCalcCompatibility(type, meData, youData) {
  const a = numPersonNumbers(meData), b = numPersonNumbers(youData);

  /* Преки съвпадения */
  const matches = [];
  const same = (label, x, y) => { if (x && x === y) matches.push(`${label} ${x}`); };
  same("житейски път", a.lp, b.lp);
  same("сърдечно желание", a.soul, b.soul);
  same("израз", a.expr, b.expr);
  same("крайъгълен камък", a.corner, b.corner);
  same("първа гласна", a.vowel, b.vowel);
  same("сегашен връх", a.pinnacle, b.pinnacle);
  a.passion.filter(n => b.passion.includes(n)).forEach(n => matches.push(`повтарящо се число ${n}`));

  /* Уроци: единият носи това, което липсва на другия */
  const helps = a.karmic.filter(n => !b.karmic.includes(n)).length + b.karmic.filter(n => !a.karmic.includes(n)).length;
  const shared = a.karmic.filter(n => b.karmic.includes(n)).length;
  const lessons = Math.max(40, Math.min(100, 65 + helps * 7 - shared * 10 - (a.challenge === b.challenge ? 5 : 0)));

  const parts = {
    soul: ["Сърдечна връзка", numPairScore(a.soul, b.soul), "Доколко вътрешните ви желания си пасват"],
    lp: ["Житейски път", numPairScore(a.lp, b.lp), "Дали вървите в една посока"],
    expr: ["Таланти и израз", numPairScore(a.expr, b.expr), "Как действате заедно"],
    pers: ["Социална химия", numPairScore(a.pers, b.pers), "Как се виждате един друг"],
    time: ["Цикли и върхове", numAverage(a.cycles.map((n, i) => numPairScore(n, b.cycles[i]))
      .concat(a.pinnacles.map((n, i) => numPairScore(n, b.pinnacles[i])))), "Дали периодите в живота ви съвпадат"],
    lessons: ["Уроци", lessons, "Дали се допълвате в липсващото"],
    matches: ["Съвпадения", Math.min(100, 45 + matches.length * 15), "Общите ви числа"]
  };

  const weights = {
    love:   { soul: 0.3, lp: 0.2, time: 0.15, lessons: 0.15, matches: 0.2 },
    biz:    { expr: 0.3, lp: 0.25, time: 0.2, lessons: 0.15, matches: 0.1 },
    friend: { pers: 0.25, soul: 0.25, time: 0.1, lessons: 0.15, matches: 0.25 }
  }[type];

  let score = 0;
  const details = [];
  Object.entries(weights).forEach(([key, w]) => {
    const [label, value, desc] = parts[key];
    score += value * w;
    details.push({ label, score: value, desc });
  });
  score = Math.round(score);

  const verdict = score >= NUM_VERDICT_HIGH ? "high" : score >= NUM_VERDICT_MID ? "mid" : "low";
  return { score, verdict, details, matches, type };
}

const NUM_VERDICT_HIGH = 78;
const NUM_VERDICT_MID = 70;

function getScore(a, b) {
  const matrix = window.NUM_COMPATIBILITY_SCORES;
  const ra = a > 9 ? numReduce(a, false) : a;
  const rb = b > 9 ? numReduce(b, false) : b;
  return matrix[ra] && matrix[ra][rb] ? matrix[ra][rb] : 50;
}

/* =========================================================
   DISPATCHER
========================================================= */

function numerologyMessage(cmd) {
  if (!cmd) return numShowHelp();

  const parts = cmd.trim().split(/\s+/).filter(x => x.length > 0);

  if (parts.length === 1) {
    const me = numLoadProfile("atmos_numerology_me");
    if (!me) return numShowHelp();
    return numShowFullAnalysis(me, "me");
  }

  const sub = parts[1].toLowerCase();

  if (sub === "me") {
    const rest = cmd.replace(/^\/num\s+me\s*/i, "").trim();
    if (!rest) {
      const me = numLoadProfile("atmos_numerology_me");
      if (!me) return "Error: Няма записан профил. Използвай: /num me <име> <ДД.ММ.ГГГГ>";
      return numShowFullAnalysis(me, "me");
    }
    const parsed = numParseNameAndDate(rest);
    if (!parsed.ok) return "Error: " + parsed.error;
    const profile = {
      name: parsed.name,
      date: parsed.date,
      day: parsed.day,
      month: parsed.month,
      year: parsed.year,
      savedAt: Date.now()
    };
    numSaveProfile("atmos_numerology_me", profile);
    return "✅ Профил записан.\n\n" + numShowFullAnalysis(profile, "me");
  }

  if (sub === "you") {
    if (parts.length === 2) {
      const you = numLoadProfile("atmos_numerology_you");
      if (!you) return "Error: Няма записан втори профил. Използвай: /num you <име> <ДД.ММ.ГГГГ>";
      return numShowFullAnalysis(you, "you");
    }
    const rest = cmd.replace(/^\/num\s+you\s*/i, "").trim();
    const parsed = numParseNameAndDate(rest);
    if (!parsed.ok) return "Error: " + parsed.error;
    const profile = {
      name: parsed.name,
      date: parsed.date,
      day: parsed.day,
      month: parsed.month,
      year: parsed.year,
      savedAt: Date.now()
    };
    numSaveProfile("atmos_numerology_you", profile);
    return "✅ Втори профил записан.\n\n" + numShowFullAnalysis(profile, "you");
  }

  if (sub === "love" || sub === "biz" || sub === "friend") {
    return numShowCompatibility(sub);
  }

  if (sub === "today") {
    return numShowToday();
  }

  if (sub === "share") {
    return numShare();
  }

  if (sub === "clear") {
    const target = parts[2];
    if (target === "me") {
      numClearProfile("atmos_numerology_me");
      return "✅ Твоят профил е изтрит.";
    } else if (target === "you") {
      numClearProfile("atmos_numerology_you");
      return "✅ Вторият профил е изтрит.";
    }
    return "Error: Използвай /num clear me или /num clear you";
  }

  return "Error: Непозната команда. Използвай /num за помощ.";
}

/* =========================================================
   HELP
========================================================= */

function numShowHelp() {
  return `ATMOS NUMEROLOGY — Питагорова система

Начин на употреба:

1) Запиши своя профил:
   /num me <име> <ДД.ММ.ГГГГ>
   Пример: /num me Иван Петров 14.03.1990

2) Запиши втори човек (за съвместимост):
   /num you <име> <ДД.ММ.ГГГГ>
   Пример: /num you Мария Иванова 22.07.1992

3) Виж анализи:
   /num           → твоят пълен анализ
   /num you       → анализът на другия

4) Съвместимост:
   /num love      → любовна съвместимост
   /num biz       → бизнес съвместимост
   /num friend    → приятелска съвместимост

5) Дневно:
   /num today     → лично послание за днес

6) Други:
   /num share     → генерирай картинка на последния резултат
   /num clear me  → изтрий твоя профил
   /num clear you → изтрий втория профил

Името може да е на кирилица или латиница.
Датата е във формат ДД.ММ.ГГГГ (1800 — днес).`;
}

/* =========================================================
   ПЪЛЕН АНАЛИЗ
========================================================= */

function numShowFullAnalysis(profile, slot) {
  const { name, day, month, year, date } = profile;
  const lifePath = numCalcLifePath(day, month, year);
  const birthday = numCalcBirthday(day);
  const expression = numCalcExpression(name);
  const soulUrge = numCalcSoulUrge(name);
  const personality = numCalcPersonality(name);
  const maturity = numCalcMaturity(lifePath, expression);
  const extra = numExtraSections(profile, lifePath, expression);
  const balance = numCalcBalance(name);
  const karmic = numCalcKarmicLessons(name);
  const hiddenPassion = numCalcHiddenPassion(name);

  const lp = window.NUM_LIFE_PATH[lifePath] || { title: "—", keywords: [], description: "" };
  const ex = window.NUM_EXPRESSION[expression] || { title: "—", keywords: [], description: "" };
  const su = window.NUM_SOUL_URGE[soulUrge] || { title: "—", keywords: [], description: "" };
  const pe = window.NUM_PERSONALITY[personality] || { title: "—", keywords: [], description: "" };
  const bd = window.NUM_BIRTHDAY[birthday] || { title: "—", description: "" };
  const mt = window.NUM_MATURITY[maturity] || { title: "—", description: "" };

  let out = "";
  out += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  out += `📊 ПЪЛЕН НУМЕРОЛОГИЧЕН АНАЛИЗ\n`;
  out += `Име: ${name}\nДата: ${date}\n`;
  out += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;

  out += `🎯 LIFE PATH (Рожденна пътека) — ${lifePath}\n`;
  out += `„${lp.title}"\n`;
  out += `Ключови думи: ${lp.keywords.join(", ")}\n`;
  out += `${lp.description}\n\n`;

  out += `💫 EXPRESSION (Израз) — ${expression}\n`;
  out += `„${ex.title}"\n`;
  out += `Ключови думи: ${ex.keywords.join(", ")}\n`;
  out += `${ex.description}\n\n`;

  out += `❤️ SOUL URGE (Желание на сърцето) — ${soulUrge}\n`;
  out += `„${su.title}"\n`;
  out += `Ключови думи: ${su.keywords.join(", ")}\n`;
  out += `${su.description}\n\n`;

  out += `🎭 PERSONALITY (Личност) — ${personality}\n`;
  out += `„${pe.title}"\n`;
  out += `Ключови думи: ${pe.keywords.join(", ")}\n`;
  out += `${pe.description}\n\n`;

  out += `🎁 BIRTHDAY (Рождено число) — ${birthday}\n`;
  out += `„${bd.title}"\n`;
  out += `${bd.description}\n\n`;

  out += `🌱 MATURITY (Зрялост) — ${maturity}\n`;
  out += `„${mt.title}"\n`;
  out += `${mt.description}\n\n`;

  if (hiddenPassion.length) {
    out += `🔍 HIDDEN PASSION (Скрита страст) — ${hiddenPassion.join(", ")}\n`;
    hiddenPassion.forEach(n => {
      const h = window.NUM_HIDDEN_PASSION[n];
      out += `„${h.title}"\n${h.description}\n`;
    });
    out += `\n`;
  }

  if (karmic.length > 0) {
    out += `⚖️ KARMIC LESSONS (Кармични уроци)\n`;
    out += `Липсващи числа: ${karmic.join(", ")}\n`;
    karmic.forEach(k => {
      out += `  [${k}] ${window.NUM_KARMIC[k]}\n`;
    });
    out += `\n`;
  } else {
    out += `⚖️ KARMIC LESSONS: Няма липсващи числа — всички уроци са научени.\n\n`;
  }

  out += `⚖️ BALANCE (Баланс) — ${balance}\n${window.NUM_BALANCE[balance] || ""}\n`;

  out += `\n🧭 СЕГАШЕН ПЕРИОД\n`;
  extra.slice(4).forEach(s => { out += `${s.title}: ${s.lines[0]}\n`; });

  numSaveLastResult({ type: "full", slot, profile, lifePath, expression, soulUrge, personality, birthday, maturity });
  numPushToChat(out);

  return out;
}

/* =========================================================
   СЪВМЕСТИМОСТ
========================================================= */

function numShowCompatibility(type) {
  const me = numLoadProfile("atmos_numerology_me");
  const you = numLoadProfile("atmos_numerology_you");

  if (!me) return "Error: Първо запиши себе си: /num me <име> <ДД.ММ.ГГГГ>";
  if (!you) return "Error: Няма втори профил. Запиши го: /num you <име> <ДД.ММ.ГГГГ>";

  const result = numCalcCompatibility(type, me, you);
  const typeLabels = { love: "ЛЮБОВ", biz: "БИЗНЕС", friend: "ПРИЯТЕЛСТВО" };

  let out = "";
  out += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  out += `💞 СЪВМЕСТИМОСТ — ${typeLabels[type]}\n`;
  out += `${me.name}  ✕  ${you.name}\n`;
  out += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
  out += `📊 ОБЩ РЕЗУЛТАТ: ${result.score}%\n\n`;

  result.details.forEach(d => {
    out += `• ${d.label}: ${d.score}%\n  ${d.desc}\n\n`;
  });

  if (result.matches.length) out += `🔗 Съвпадения: ${result.matches.join(", ")}\n\n`;

  const verdictText = window.NUM_COMPATIBILITY_TEXT[type][result.verdict];
  out += `📝 ОБОБЩЕНИЕ:\n${verdictText}\n`;

  numSaveLastResult({ type, me, you, result });
  numPushToChat(out);

  return out;
}

/* =========================================================
   TODAY
========================================================= */

function numShowToday() {
  const me = numLoadProfile("atmos_numerology_me");
  if (!me) return "Error: Първо запиши себе си: /num me <име> <ДД.ММ.ГГГГ>";

  const today = new Date();
  const py = numCalcPersonalYear(me.day, me.month, today.getFullYear());
  const pm = numCalcPersonalMonth(py, today.getMonth() + 1);
  const pd = numCalcPersonalDay(pm, today.getDate());

  const pyData = window.NUM_PERSONAL_YEAR[py];
  const pmText = window.NUM_PERSONAL_MONTH[pm];
  const pdText = window.NUM_PERSONAL_DAY[pd];

  let out = "";
  out += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  out += `📅 ЛИЧЕН ДЕН — ${numGetDateStr()}\n`;
  out += `${me.name}\n`;
  out += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
  out += `Лична година: ${py} — ${pyData.title}\n`;
  out += `${pyData.description}\n\n`;
  out += `Личен месец: ${pm}\n${pmText}\n\n`;
  out += `Личен ден: ${pd}\n${pdText}\n`;

  numSaveLastResult({ type: "today", me, py, pm, pd });
  numPushToChat(out);

  return out;
}

/* =========================================================
   LAST RESULT
========================================================= */

function numSaveLastResult(data) {
  try { localStorage.setItem("atmos_numerology_last", JSON.stringify(data)); } catch (e) {}
}

function numLoadLastResult() {
  try {
    const raw = localStorage.getItem("atmos_numerology_last");
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

/* =========================================================
   SHARE
========================================================= */

async function numShare() {
  const last = numLoadLastResult();
  if (!last) return "Error: Няма скорошен резултат. Използвай /num, /num love, /num today първо.";

  if (last.type === "full") return await numRenderFullCard(last);
  if (last.type === "love" || last.type === "biz" || last.type === "friend") return await numRenderCompatCard(last);
  if (last.type === "today") {
    const today = new Date();
    const py = numCalcPersonalYear(last.me.day, last.me.month, today.getFullYear());
    const pm = numCalcPersonalMonth(py, today.getMonth() + 1);
    const pd = numCalcPersonalDay(pm, today.getDate());
    return await numRenderTodayCard(Object.assign({}, last, { py, pm, pd }));
  }

  return "Error: Непознат тип резултат.";
}

/* ---------- РЕНДЕР: Full ---------- */

async function numRenderFullCard(data) {
  const S = NUM_STYLE;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = 1080;
  canvas.height = 1920;

  const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bgGrad.addColorStop(0, S.bgTop);
  bgGrad.addColorStop(0.5, S.bgMid);
  bgGrad.addColorStop(1, S.bgBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(245, 230, 200, 0.06)";
  for (let i = 0; i < 500; i++) {
    ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 1, 1);
  }

  ctx.strokeStyle = S.accentSoft; ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);
  ctx.strokeStyle = S.accent; ctx.lineWidth = 1;
  ctx.strokeRect(55, 55, canvas.width - 110, canvas.height - 110);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = S.accent;
  ctx.font = `bold 42px ${S.fontHead}`;
  ctx.fillText("✦ ATMOS NUMEROLOGY ✦", canvas.width / 2, 120);

  ctx.fillStyle = S.textMuted;
  ctx.font = `18px ${S.fontMono}`;
  ctx.fillText(`FULL ANALYSIS // ${numGetDateStr()}`, canvas.width / 2, 165);

  ctx.fillStyle = S.textPrimary;
  ctx.font = `bold 38px ${S.fontHead}`;
  ctx.fillText(data.profile.name, canvas.width / 2, 220);

  ctx.fillStyle = S.textMuted;
  ctx.font = `22px ${S.fontMono}`;
  ctx.fillText(data.profile.date, canvas.width / 2, 260);

  ctx.strokeStyle = S.accentSoft; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(120, 295); ctx.lineTo(canvas.width - 120, 295); ctx.stroke();

  const titleOf = (table, n) => table[n] ? table[n].title : "—";
  const numbers = [
    { label: "LIFE PATH", value: data.lifePath, title: titleOf(window.NUM_LIFE_PATH, data.lifePath) },
    { label: "EXPRESSION", value: data.expression, title: titleOf(window.NUM_EXPRESSION, data.expression) },
    { label: "SOUL URGE", value: data.soulUrge, title: titleOf(window.NUM_SOUL_URGE, data.soulUrge) },
    { label: "PERSONALITY", value: data.personality, title: titleOf(window.NUM_PERSONALITY, data.personality) },
    { label: "BIRTHDAY", value: data.birthday, title: titleOf(window.NUM_BIRTHDAY, data.birthday) }
  ];

  const boxW = 880;
  const boxH = 100;
  const startY = 320;
  const gapY = 12;

  numbers.forEach((n, i) => {
    const y = startY + i * (boxH + gapY);
    const x = (canvas.width - boxW) / 2;

    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(x, y, boxW, boxH);
    ctx.strokeStyle = S.accentSoft;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, boxW, boxH);

    ctx.fillStyle = S.accentDeep;
    ctx.font = `bold 66px ${S.fontHead}`;
    ctx.fillText(n.value, x + 100, y + boxH / 2);

    ctx.textAlign = "left";
    ctx.fillStyle = S.accent;
    ctx.font = `bold 19px ${S.fontMono}`;
    ctx.fillText(n.label, x + 210, y + 32);

    ctx.fillStyle = S.textPrimary;
    ctx.font = `bold 28px ${S.fontHead}`;
    ctx.fillText(n.title, x + 210, y + 70);

    ctx.textAlign = "center";
  });

  numDrawSections(ctx, numExtraSections(data.profile, data.lifePath, data.expression),
    startY + numbers.length * (boxH + gapY) + 20, 25);

  ctx.strokeStyle = S.accentSoft; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(120, canvas.height - 130); ctx.lineTo(canvas.width - 120, canvas.height - 130); ctx.stroke();

  ctx.fillStyle = S.textMuted;
  ctx.font = `18px ${S.fontMono}`;
  ctx.fillText("ATMOS NUMEROLOGY ENGINE // PYTHAGOREAN", canvas.width / 2, canvas.height - 105);

  ctx.fillStyle = S.accent;
  ctx.font = `bold 22px ${S.fontHead}`;
  ctx.fillText("dodeskaden1991.github.io/atoms/", canvas.width / 2, canvas.height - 76);

  let imageBase64;
  try { imageBase64 = canvas.toDataURL("image/png"); }
  catch (e) { return "Грешка: canvas е замърсен от CORS."; }

  return numOutputImage(imageBase64, "atmos_numerology", data);
}

/* ---------- РЕНДЕР: Compatibility ---------- */

async function numRenderCompatCard(data) {
  const S = NUM_STYLE;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = 1080;
  canvas.height = 1920;

  const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bgGrad.addColorStop(0, S.bgTop);
  bgGrad.addColorStop(0.5, S.bgMid);
  bgGrad.addColorStop(1, S.bgBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(245, 230, 200, 0.06)";
  for (let i = 0; i < 500; i++) {
    ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 1, 1);
  }

  ctx.strokeStyle = S.accentSoft; ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);
  ctx.strokeStyle = S.accent; ctx.lineWidth = 1;
  ctx.strokeRect(55, 55, canvas.width - 110, canvas.height - 110);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const typeLabels = { love: "ЛЮБОВ", biz: "БИЗНЕС", friend: "ПРИЯТЕЛСТВО" };

  ctx.fillStyle = S.accent;
  ctx.font = `bold 40px ${S.fontHead}`;
  ctx.fillText(`✦ СЪВМЕСТИМОСТ ✦`, canvas.width / 2, 110);

  ctx.fillStyle = S.textMuted;
  ctx.font = `20px ${S.fontMono}`;
  ctx.fillText(`${typeLabels[data.type]} // ${numGetDateStr()}`, canvas.width / 2, 155);

  ctx.strokeStyle = S.accentSoft; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(120, 190); ctx.lineTo(canvas.width - 120, 190); ctx.stroke();

  ctx.fillStyle = S.textPrimary;
  ctx.font = `bold 34px ${S.fontHead}`;
  ctx.fillText(data.me.name, canvas.width / 2, 250);
  ctx.fillStyle = S.accent;
  ctx.font = `bold 40px ${S.fontHead}`;
  ctx.fillText("✕", canvas.width / 2, 310);
  ctx.fillStyle = S.textPrimary;
  ctx.font = `bold 34px ${S.fontHead}`;
  ctx.fillText(data.you.name, canvas.width / 2, 370);

  ctx.fillStyle = S.accentDeep;
  ctx.font = `bold 200px ${S.fontHead}`;
  ctx.fillText(data.result.score + "%", canvas.width / 2, 560);

  const verdictText = window.NUM_COMPATIBILITY_TEXT[data.type][data.result.verdict];
  ctx.fillStyle = S.textPrimary;
  ctx.font = `italic 30px ${S.fontHead}`;
  const vLines = numWrapText(ctx, verdictText, canvas.width - 220, 5);
  vLines.forEach((line, i) => {
    ctx.fillText(line, canvas.width / 2, 720 + i * 42);
  });

  let yCursor = 950;
  data.result.details.forEach(d => {
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(140, yCursor, canvas.width - 280, 108);
    ctx.strokeStyle = S.accentSoft; ctx.lineWidth = 1;
    ctx.strokeRect(140, yCursor, canvas.width - 280, 108);

    ctx.fillStyle = S.accent;
    ctx.font = `bold 22px ${S.fontMono}`;
    ctx.fillText(d.label, canvas.width / 2, yCursor + 30);

    ctx.fillStyle = S.textPrimary;
    ctx.font = `bold 34px ${S.fontHead}`;
    ctx.fillText(d.score + "%", canvas.width / 2, yCursor + 74);

    yCursor += 122;
  });

  const matches = data.result.matches || [];
  numDrawSections(ctx, [{ title: "СЪВПАДЕНИЯ", lines: [matches.length ? matches.join("  •  ") : "Няма преки съвпадения – различията също учат."] }], yCursor + 10, 28);

  ctx.strokeStyle = S.accentSoft; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(120, canvas.height - 130); ctx.lineTo(canvas.width - 120, canvas.height - 130); ctx.stroke();

  ctx.fillStyle = S.textMuted;
  ctx.font = `18px ${S.fontMono}`;
  ctx.fillText("ATMOS NUMEROLOGY ENGINE // COMPATIBILITY", canvas.width / 2, canvas.height - 105);

  ctx.fillStyle = S.accent;
  ctx.font = `bold 22px ${S.fontHead}`;
  ctx.fillText("dodeskaden1991.github.io/atoms/", canvas.width / 2, canvas.height - 76);

  let imageBase64;
  try { imageBase64 = canvas.toDataURL("image/png"); }
  catch (e) { return "Грешка: canvas е замърсен."; }

  return numOutputImage(imageBase64, "atmos_numerology_" + data.type, data);
}

/* ---------- РЕНДЕР: Today ---------- */

async function numRenderTodayCard(data) {
  const S = NUM_STYLE;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = 1080;
  canvas.height = 1920;

  const bgGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bgGrad.addColorStop(0, S.bgTop);
  bgGrad.addColorStop(0.5, S.bgMid);
  bgGrad.addColorStop(1, S.bgBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(245, 230, 200, 0.06)";
  for (let i = 0; i < 500; i++) {
    ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 1, 1);
  }

  ctx.strokeStyle = S.accentSoft; ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);
  ctx.strokeStyle = S.accent; ctx.lineWidth = 1;
  ctx.strokeRect(55, 55, canvas.width - 110, canvas.height - 110);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = S.accent;
  ctx.font = `bold 40px ${S.fontHead}`;
  ctx.fillText("✦ ЛИЧЕН ДЕН ✦", canvas.width / 2, 120);

  ctx.fillStyle = S.textMuted;
  ctx.font = `20px ${S.fontMono}`;
  ctx.fillText(numGetDateStr(), canvas.width / 2, 165);

  ctx.fillStyle = S.textPrimary;
  ctx.font = `bold 34px ${S.fontHead}`;
  ctx.fillText(data.me.name, canvas.width / 2, 220);

  ctx.strokeStyle = S.accentSoft; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(120, 260); ctx.lineTo(canvas.width - 120, 260); ctx.stroke();

  ctx.fillStyle = S.accentDeep;
  ctx.font = `bold 240px ${S.fontHead}`;
  ctx.fillText(data.pd, canvas.width / 2, 520);

  numDrawSections(ctx, numTodaySections(data), 760, 42);

  ctx.strokeStyle = S.accentSoft; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(120, canvas.height - 130); ctx.lineTo(canvas.width - 120, canvas.height - 130); ctx.stroke();

  ctx.fillStyle = S.textMuted;
  ctx.font = `18px ${S.fontMono}`;
  ctx.fillText("ATMOS NUMEROLOGY ENGINE // DAILY", canvas.width / 2, canvas.height - 105);

  ctx.fillStyle = S.accent;
  ctx.font = `bold 22px ${S.fontHead}`;
  ctx.fillText("dodeskaden1991.github.io/atoms/", canvas.width / 2, canvas.height - 76);

  let imageBase64;
  try { imageBase64 = canvas.toDataURL("image/png"); }
  catch (e) { return "Грешка: canvas е замърсен."; }

  return numOutputImage(imageBase64, "atmos_numerology_today", data);
}

/* ---------- ПОМОЩНИ ЗА РЕНДЕР ---------- */

function numWrapText(ctx, text, maxWidth, maxLines) {
  const words = (text || "").split(" ");
  const lines = [];
  let cur = "";
  for (let i = 0; i < words.length; i++) {
    const test = cur + words[i] + " ";
    if (ctx.measureText(test).width > maxWidth && i > 0) {
      lines.push(cur.trim());
      cur = words[i] + " ";
      if (maxLines && lines.length >= maxLines) {
        if (cur.trim()) lines[lines.length - 1] += "...";
        return lines;
      }
    } else {
      cur = test;
    }
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}

/* =========================================================
   OUTPUT — праща RESOLVED текстове в Firebase
   (download.html не се нуждае от numerology_data.js)
========================================================= */

function numOutputImage(imageBase64, prefix, data) {
  const activeDb = window.db || (typeof firebase !== "undefined" ? firebase.database() : null);
  if (activeDb) {
    let resolved = {};

    if (data.type === "full") {
      resolved = {
        profile: data.profile,
        lifePath: data.lifePath,
        lifePathTitle: window.NUM_LIFE_PATH?.[data.lifePath]?.title || "",
        expression: data.expression,
        expressionTitle: window.NUM_EXPRESSION?.[data.expression]?.title || "",
        soulUrge: data.soulUrge,
        soulUrgeTitle: window.NUM_SOUL_URGE?.[data.soulUrge]?.title || "",
        personality: data.personality,
        personalityTitle: window.NUM_PERSONALITY?.[data.personality]?.title || "",
        birthday: data.birthday,
        birthdayTitle: window.NUM_BIRTHDAY?.[data.birthday]?.title || "",
        maturity: data.maturity,
        maturityTitle: window.NUM_MATURITY?.[data.maturity]?.title || "",
        sections: numExtraSections(data.profile, data.lifePath, data.expression)
      };
    } else if (data.type === "love" || data.type === "biz" || data.type === "friend") {
      resolved = {
        meName: data.me.name,
        youName: data.you.name,
        score: data.result.score,
        verdict: data.result.verdict,
        verdictText: window.NUM_COMPATIBILITY_TEXT?.[data.type]?.[data.result.verdict] || "",
        details: data.result.details,
        matches: data.result.matches || []
      };
    } else if (data.type === "today") {
      const pyData = window.NUM_PERSONAL_YEAR?.[data.py] || {};
      resolved = {
        meName: data.me.name,
        py: data.py,
        pm: data.pm,
        pd: data.pd,
        title: pyData.title || "",
        pdText: window.NUM_PERSONAL_DAY?.[data.pd] || "",
        pyDescription: pyData.description || "",
        sections: numTodaySections(data)
      };
    }

    activeDb.ref("fortune_buffer").set({
      type: "numerology_" + (data.type || "full"),
      resolved: resolved,
      timestamp: Date.now(),
      date: numGetDateStr()
    }).catch(() => {});
  }
   if (window.__isOraclePage) {
    window.__oracleLastImage = imageBase64;
    return imageBase64;
  }

  const isModernUI = window.__isModernUI === true;
  const downloadHref = "https://tinyurl.com/3m6mkef4";
  const output = document.getElementById("terminalOutput") || document.body;

  if (isModernUI) {
    setTimeout(() => {
      output.innerHTML += `
        <div class="terminal-card-container" style="margin: 20px 0; padding: 15px; border: 1px dashed #d4af37; background: #000; font-family: monospace;">
          <p style="color: #d4af37; margin-bottom: 10px;">[NUMEROLOGY] Картичката е генерирана:</p>
          <img src="${imageBase64}" style="width: 100%; max-width: 260px; border: 1px solid #d4af37; display: block; margin-bottom: 15px;" alt="Atmos Numerology"/>
          <a href="${downloadHref}" target="_blank" rel="noopener noreferrer" style="background: #d4af37; color: #000; padding: 10px 18px; border: none; font-weight: bold; font-family: monospace; cursor: pointer; display: inline-block; margin-bottom: 10px; text-transform: uppercase; text-decoration: none; border-radius: 4px;">
            📥 [СВАЛИ КАРТИНКАТА]
          </a>
        </div>
      `;
      window.scrollTo(0, document.body.scrollHeight);
    }, 500);
  } else {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const fbShareUrl = isMobile ? "https://m.facebook.com/" : "https://www.facebook.com/";
    const xShareUrl = "https://x.com/intent/tweet";
    const igShareUrl = "https://www.instagram.com/";

    setTimeout(() => {
      output.innerHTML += `
        <div class="terminal-card-container" style="margin: 20px 0; padding: 15px; border: 1px dashed #d4af37; background: #000; font-family: monospace;">
          <p style="color: #d4af37; margin-bottom: 10px;">[NUMEROLOGY] Картичката е генерирана:</p>
          <img src="${imageBase64}" style="width: 100%; max-width: 260px; border: 1px solid #d4af37; display: block; margin-bottom: 15px;" alt="Atmos Numerology"/>
          <a href="${downloadHref}" target="_blank" rel="noopener noreferrer" style="background: #d4af37; color: #000; padding: 18px; font-weight: bold; font-family: monospace; cursor: pointer; display: inline-block; margin-bottom: 15px; text-transform: uppercase; text-decoration: none; border-radius: 4px;">
            [СВАЛИ КАРТИНКАТА]
          </a>
          <p style="color: #555; margin-bottom: 10px;">[СПОДЕЛЯНЕ] Качи от галерията:</p>
          <div class="share-buttons-group" style="display: flex; flex-wrap: wrap; gap: 10px;">
            <a href="${fbShareUrl}" target="_blank" rel="noopener noreferrer" style="background: #3b5998; color: #fff; padding: 8px 15px; text-decoration: none; font-weight: bold; display: inline-block; border-radius: 4px;">[FACEBOOK]</a>
            <a href="${igShareUrl}" target="_blank" rel="noopener noreferrer" style="background: #e1306c; color: #fff; padding: 8px 15px; text-decoration: none; font-weight: bold; display: inline-block; border-radius: 4px;">[INSTAGRAM]</a>
            <a href="${xShareUrl}" target="_blank" rel="noopener noreferrer" style="background: #111; color: #fff; padding: 8px 15px; text-decoration: none; font-weight: bold; border: 1px solid #fff; display: inline-block; border-radius: 4px;">[X / TWITTER]</a>
          </div>
        </div>
      `;
      window.scrollTo(0, document.body.scrollHeight);
    }, 500);
  }

  return "Картичката е генерирана.";
}