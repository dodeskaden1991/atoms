/* ===================================================================
   ATMOS PSYCHE — Психологически анализ v4.0
   Базиран на: Фройд, Юнг, Адлер
   С multilayered blending, tint, aspect ratio
   С positive/negative context, phrases, stems, homonyms
=================================================================== */

const PSYCHE_STYLE = {
  bgTop: "#0a1a1a", bgMid: "#0d2020", bgBot: "#050d0d",
  accent: "#4ecdc4", accentSoft: "rgba(78, 205, 196, 0.35)",
  accentDeep: "#d4af37", accentRed: "#8b2020",
  textPrimary: "#e6f5f4", textMuted: "rgba(230, 245, 244, 0.55)",
  fontHead: "serif", fontMono: "monospace"
};

/* =========================================================
   ПОМОЩНИ
========================================================= */

function psycheGetDateStr() {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  return `${d}.${m}.${y}`;
}

function psycheGenerateId(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) - hash) + text.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36).substring(0, 5).toUpperCase().padStart(5, '0');
}

function ensurePsycheRoom() {
  try {
    const rooms = JSON.parse(localStorage.getItem("rooms") || "[]");
    if (!rooms.includes("psyche")) {
      rooms.push("psyche");
      localStorage.setItem("rooms", JSON.stringify(rooms));
    }
  } catch (e) {}
}

function psychePushToChat(text, room) {
  const pushFn = function() {
    if (typeof db !== "undefined") {
      db.ref("atmos_chat").push({
        name: "[PSYCHE]",
        text: text,
        timestamp: Date.now(),
        room: room || "psyche"
      });
    }
  };

  if (window.__isOraclePage) {
    window.__oracleLastPush = pushFn;
    return;
  }

  ensurePsycheRoom();
  pushFn();
}

function psycheSaveLast(data) {
  try { localStorage.setItem("atmos_psyche_last", JSON.stringify(data)); } catch (e) {}
}

function psycheLoadLast() {
  try {
    const raw = localStorage.getItem("atmos_psyche_last");
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function psycheWrapText(ctx, text, maxWidth, maxLines) {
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
   ЕЗИКОВО ЯДРО v5 — токени, корени, наставки, полярност
   (замества стария подход със substring / indexOf)
========================================================= */

const PSYCHE_SHORT_ENDINGS = new Set(['', 'а', 'я', 'та', 'ът', 'ят', 'и', 'е', 'ове', 'ите', 'то', 'ата']);
const PSYCHE_CLITICS = new Set(['се', 'си', 'го', 'я', 'ги', 'ме', 'те', 'ви', 'им', 'му', 'ѝ', 'ще', 'да', 'съм', 'бях', 'беше', 'ли', 'вече', 'пак', 'май', 'все', 'толкова', 'много']);
const PSYCHE_NEGATION_WORDS = new Set(['не', 'без', 'нито', 'никога', 'няма', 'липсва', 'нямам', 'нямаше', 'невъзможно']);
const PSYCHE_VERB_PREFIXES = ['из', 'раз', 'пре', 'при'];
const PSYCHE_KIND_POINTS = { stem: 1, word: 2, phrase: 3 };
const PSYCHE_KIND_RANK = { stem: 1, word: 2, phrase: 3 };
const PSYCHE_WEAK_FACTOR = 0.4;
const PSYCHE_REPEAT_FACTOR = 0.5;
const PSYCHE_MIN_SCORE = 4;      // baseWeight * точки — под това моделът се отхвърля
const PSYCHE_WEIGHT_SCALE = 14;  // скала на насищане: 10 * (1 - e^(-x/SCALE))

function psycheTransliterate(text) {
  const map = {
    'sht': 'щ', 'ch': 'ч', 'sh': 'ш', 'zh': 'ж',
    'ya': 'я', 'yu': 'ю', 'yo': 'йо', 'ye': 'е',
    'ts': 'ц', 'ay': 'ай', 'ey': 'ей', 'oy': 'ой',
    'a': 'а', 'b': 'б', 'c': 'ц', 'd': 'д', 'e': 'е',
    'f': 'ф', 'g': 'г', 'h': 'х', 'i': 'и', 'j': 'й',
    'k': 'к', 'l': 'л', 'm': 'м', 'n': 'н', 'o': 'о',
    'p': 'п', 'q': 'к', 'r': 'р', 's': 'с', 't': 'т',
    'u': 'у', 'v': 'в', 'w': 'у', 'x': 'кс', 'y': 'й',
    'z': 'з'
  };
  const keys = Object.keys(map).sort((a, b) => b.length - a.length);
  const lower = (text || '').toLowerCase();
  // Превръщаме САМО латински последователности — кирилицата не се пипа
  return lower.replace(/[a-z]+/g, seg => {
    let r = seg;
    for (const key of keys) r = r.split(key).join(map[key]);
    return r;
  });
}

function psycheNormalize(text) {
  return psycheTransliterate(text || '').replace(/ѝ/g, 'й').replace(/ё/g, 'е');
}

function psycheTokenize(lower) {
  const tokens = [];
  const re = /[\u0400-\u04FF0-9]+(?:-[\u0400-\u04FF0-9]+)*/g;
  let m;
  while ((m = re.exec(lower)) !== null) {
    tokens.push({ t: m[0], start: m.index, end: m.index + m[0].length });
  }
  return tokens;
}

/* ---------- Наставки ---------- */

function psycheEndingOk(rest, root, endingSet) {
  if (rest === '') return true;
  const set = root.length <= 3 ? PSYCHE_SHORT_ENDINGS : endingSet;
  if (set.has(rest)) return true;
  // съставна наставка: e1 + e2
  for (const e of set) {
    if (e && rest.length > e.length && rest.startsWith(e) && set.has(rest.slice(e.length))) return true;
  }
  return false;
}

/* Връща колко токена покрива коренът от позиция i (0 = няма съвпадение) */
function psycheRootMatchesAt(tokens, i, rootObj, endingSet) {
  const parts = rootObj.parts;
  if (i + parts.length > tokens.length) return 0;
  for (let k = 0; k < parts.length; k++) {
    const tok = tokens[i + k].t;
    const p = parts[k];
    const last = k === parts.length - 1;
    let rest;
    if (tok.startsWith(p)) rest = tok.slice(p.length);
    else if (rootObj.prefixable) {
      for (const pre of PSYCHE_VERB_PREFIXES) {
        if (tok.startsWith(pre + p)) { rest = tok.slice(pre.length + p.length); break; }
      }
    }
    if (rest === undefined) return 0;
    if (last) {
      if (rootObj.exact) { if (rest !== '') return 0; }
      else if (!psycheEndingOk(rest, p, endingSet)) return 0;
    } else if (rest.length > 4) return 0;
  }
  return parts.length;
}

/* ---------- Индекс на моделите (кешира се) ---------- */

function psycheGetIndex() {
  const models = window.atmosPsycheBasic || [];
  const sig = models.length + ':' + (window.atmosPsycheEndings || []).length + ':' + (window.atmosPsycheNegations || []).length;
  if (window.__psycheIdx && window.__psycheIdx.sig === sig) return window.__psycheIdx;

  const endingSet = new Set(['', ...(window.atmosPsycheEndings || [])]);
  const negSet = new Set(PSYCHE_NEGATION_WORDS);
  for (const n of (window.atmosPsycheNegations || [])) {
    const w = n.trim().replace(/-$/, '');
    if (w && w !== 'ни') negSet.add(w);
  }

  const entries = models.map(m => {
    const roots = new Map();
    const weak = new Set((m.weak || []).map(x => x.toLowerCase()));
    const add = (raw, kind, fromWords) => {
      const r = String(raw || '').toLowerCase().trim();
      if (!r) return;
      const ex = roots.get(r);
      if (ex) {
        if (PSYCHE_KIND_RANK[kind] > PSYCHE_KIND_RANK[ex.kind]) ex.kind = kind;
        if (kind !== 'word') { ex.exact = false; ex.prefixable = ex.parts.length === 1 && ex.root.length >= 5; } // и в stems → допуска наставки
        return;
      }
      const parts = r.split(/\s+/);
      const isWeak = weak.has(r) || (parts.length === 1 && r.length <= 3 && kind !== 'phrase');
      roots.set(r, { root: r, parts, kind, exact: kind === 'word', weak: isWeak, prefixable: parts.length === 1 && r.length >= 5 && kind !== 'word' });
    };
    (m.stems || []).forEach(s => add(s, 'stem'));
    (m.words || []).forEach(w => add(w, 'word'));
    (m.phrases || []).forEach(p => add(p, 'phrase'));
    return {
      model: m,
      roots: [...roots.values()],
      homonyms: new Set((m.homonyms || []).map(h => h.toLowerCase())),
      blacklist: (m.blacklist || []).map(b => b.toLowerCase())
    };
  });

  window.__psycheIdx = { sig, endingSet, negSet, entries };
  return window.__psycheIdx;
}

const PSYCHE_BRIDGE = new Set([...PSYCHE_CLITICS, 'като', 'или', 'и', 'нито', 'точно', 'само', 'просто', 'толкова', 'ни']);

function psycheNegatedAt(tokens, i, negSet) {
  let j = i - 1, steps = 0;
  while (j >= 0 && steps < 3) {
    const t = tokens[j].t;
    if (negSet.has(t)) return true;
    if (!PSYCHE_BRIDGE.has(t)) return false;
    j--; steps++;
  }
  return false;
}

function psycheIsNegated(tokens, i, rootObj, idx) {
  // коренът сам съдържа отрицание ("не ме бива") — не проверяваме
  if (rootObj && (rootObj.parts[0] === 'не' || rootObj.parts[0] === 'без' || rootObj.root.startsWith('не') || rootObj.root.startsWith('без'))) return false;
  return psycheNegatedAt(tokens, i, idx.negSet);
}

/* =========================================================
   КОНТЕКСТ (полярност)
========================================================= */

function psycheLexMatch(tok, lex, endingSet) {
  for (const w of lex) {
    if (!tok.startsWith(w)) continue;
    const rest = tok.slice(w.length);
    if (w.length >= 5) { if (rest.length <= 4) return true; }
    else if (psycheEndingOk(rest, w, endingSet)) return true;
  }
  return false;
}

const PSYCHE_AFFECT_ROOTS = ['спокой', 'щастлив', 'радост', 'радвам', 'красив', 'уют', 'облекч', 'доволен', 'нежн', 'топл', 'любов', 'обич', 'бистр', 'тишин',
  'страх', 'ужас', 'уплаш', 'изплаш', 'тревож', 'тревог', 'притесн', 'паник', 'отчая', 'тъжн', 'тъга', 'гняв', 'мраз', 'срам', 'вина', 'виновен', 'безсил', 'самот', 'гаден', 'гадн', 'страшн', 'потиснат', 'съмнява', 'съмнение', 'подозр', 'ревн', 'изневяр', 'предател', 'недоверие'];

function psycheToneFlags(tokens) {
  const idx = psycheGetIndex();
  const pos = (window.atmosPsychePositiveWords || []).map(w => w.toLowerCase());
  const neg = (window.atmosPsycheNegativeWords || []).map(w => w.toLowerCase());
  return tokens.map((tk, i) => {
    if (psycheNegatedAt(tokens, i, idx.negSet)) return 0;
    // „тъмно синьо", „светло сиви" — цвят, не настроение
    if (/^(тъмн|светл|мрачн)/.test(tk.t) && tokens[i + 1] && /^(син|сив|зелен|червен|кафяв|лилав|жълт|розов|оранжев|бордо|индиго|бял|черн)/.test(tokens[i + 1].t)) return 0;
    const aff = PSYCHE_AFFECT_ROOTS.some(r => tk.t.startsWith(r)) ? 2 : 1; // чувствата тежат повече от събитията
    if (psycheLexMatch(tk.t, pos, idx.endingSet)) return aff;
    if (psycheLexMatch(tk.t, neg, idx.endingSet)) return -aff;
    return 0;
  });
}

function psycheToneToContext(p, n) {
  if (p > n) return 'positive';
  if (n > p) return 'negative';
  return 'neutral';
}

function psycheContextFromTokens(tokens, flags) {
  let p = 0, n = 0;
  const lastThird = tokens.length * 2 / 3;
  flags.forEach((f, i) => {
    const w = i >= lastThird ? 1.3 : 1; // развръзката на съня тежи малко повече
    if (f > 0) p += w * f; else if (f < 0) n += w * (-f);
  });
  return psycheToneToContext(p, n);
}

function psycheDetectContext(text) {
  const tokens = psycheTokenize(psycheNormalize(text));
  return psycheContextFromTokens(tokens, psycheToneFlags(tokens));
}

function psycheModelPolarity(flags, hitIdxs, fallback, windowSize) {
  windowSize = windowSize || 8;
  let p = 0, n = 0;
  const seen = new Set();
  for (const h of hitIdxs) {
    for (let j = Math.max(0, h - windowSize); j <= Math.min(flags.length - 1, h + windowSize); j++) {
      if (seen.has(j)) continue;
      seen.add(j);
      if (flags[j] > 0) p++; else if (flags[j] < 0) n++;
    }
  }
  const r = psycheToneToContext(p, n);
  return r === 'neutral' ? fallback : r;
}

/* =========================================================
   ПОМОЩНИ ЗА ЧЕТЕНЕ (оставени за съвместимост)
========================================================= */

function psycheCheckPhrase(text, phrase) {
  if (!phrase) return false;
  const tokens = psycheTokenize(psycheNormalize(text));
  const idx = psycheGetIndex();
  const parts = phrase.toLowerCase().split(/\s+/);
  const ro = { root: phrase.toLowerCase(), parts, exact: false };
  for (let i = 0; i < tokens.length; i++) if (psycheRootMatchesAt(tokens, i, ro, idx.endingSet)) return true;
  return false;
}

function psycheCheckWord(text, word) {
  if (!word) return false;
  const w = word.toLowerCase();
  return psycheTokenize(psycheNormalize(text)).some(t => t.t === w);
}

/* =========================================================
   ПОЛ НА СЪНУВАЩИЯ (по глаголни/прилагателни форми)
========================================================= */

function psycheDetectGender(tokens) {
  const STATE = new Set(['чувствах', 'чувствам', 'почувствах', 'бях', 'съм', 'останах', 'станах', 'оставам', 'усещах', 'усетих', 'изглеждах']);
  const SKIP = new Set(['се', 'много', 'някак', 'толкова', 'съвсем', 'доста', 'вече', 'пак', 'така', 'малко']);
  let f = 0, m = 0;
  for (let i = 0; i < tokens.length; i++) {
    if (!STATE.has(tokens[i].t)) continue;
    for (let k = 1; k <= 3 && i + k < tokens.length; k++) {
      const w = tokens[i + k].t;
      if (SKIP.has(w)) continue;
      if (w === 'сама') f++;
      else if (w === 'сам') m++;
      else if (w.length >= 6 && /(на|ла|ва|ща|ча|ша|жа)$/.test(w) && !/(ата|ята|ната)$/.test(w)) f++;
      else if (w.length >= 6 && /(ен|ан|ив|ал|ял|ел|ил|ъл)$/.test(w)) m++;
      break;
    }
  }
  return f > m ? 'female' : (m > f ? 'male' : 'unknown');
}

/* =========================================================
   ТЪРСЕНЕ НА ОСНОВНИ МОДЕЛИ
========================================================= */

function psycheScoreToWeight(score) {
  return Math.max(1, Math.min(10, Math.round(10 * (1 - Math.exp(-score / PSYCHE_WEIGHT_SCALE)))));
}

function psycheFindBasicModels(rawText) {
  const lower = psycheNormalize(rawText);
  const tokens = psycheTokenize(lower);
  if (tokens.length === 0) return [];

  const idx = psycheGetIndex();
  const flags = psycheToneFlags(tokens);
  const globalContext = psycheContextFromTokens(tokens, flags);
  const gender = psycheDetectGender(tokens);
  const found = [];

  for (const entry of idx.entries) {
    const m = entry.model;

    // 1) всички кандидат-съвпадения, най-доброто за всяка начална позиция
    const bestAt = new Map();
    for (let i = 0; i < tokens.length; i++) {
      const c0 = tokens[i].t[0];
      for (const ro of entry.roots) {
        if (ro.parts[0][0] !== c0 && !ro.prefixable) continue;
        const len = psycheRootMatchesAt(tokens, i, ro, idx.endingSet);
        if (!len) continue;
        const cur = bestAt.get(i);
        const better = !cur || len > cur.len ||
          (len === cur.len && !ro.weak && cur.weak) ||
          (len === cur.len && ro.weak === cur.weak && PSYCHE_KIND_RANK[ro.kind] > PSYCHE_KIND_RANK[cur.kind]) ||
          (len === cur.len && ro.weak === cur.weak && ro.kind === cur.kind && ro.root.length > cur.root.length);
        if (better) bestAt.set(i, { i, len, root: ro.root, kind: ro.kind, weak: ro.weak, ro });
      }
    }

    // 2) без застъпване (фразата изяжда вътрешните съвпадения)
    const ordered = [...bestAt.values()].sort((a, b) => a.i - b.i || b.len - a.len);
    const hits = [];
    let lastEnd = -1;
    for (const h of ordered) {
      if (h.i < lastEnd) continue;
      hits.push(h);
      lastEnd = h.i + h.len;
    }

    // 3) филтри: омоними, отрицание, черен списък (по реалното място)
    const kept = [];
    for (const h of hits) {
      const tokText = tokens[h.i].t;
      if (entry.homonyms.has(h.root) || entry.homonyms.has(tokText)) continue;
      if (psycheIsNegated(tokens, h.i, h.ro, idx)) continue;
      if (entry.blacklist.length) {
        const s = Math.max(0, tokens[h.i].start - 30);
        const e = Math.min(lower.length, tokens[h.i + h.len - 1].end + 30);
        const ctx = lower.substring(s, e);
        if (entry.blacklist.some(b => ctx.includes(b))) continue;
      }
      kept.push(h);
    }
    if (kept.length === 0) continue;

    // 4) точки: всяка дума се брои веднъж; повторенията струват по-малко
    let points = 0, strong = 0;
    const lexKeys = [];
    const lexOf = tok => {
      for (const k of lexKeys) {
        const mn = Math.min(k.length, tok.length);
        if (mn >= 4 && (tok.startsWith(k) || k.startsWith(tok))) return k;
      }
      lexKeys.push(tok);
      return tok;
    };
    const display = new Map();
    const seenTok = new Map();
    const weakTokens = new Set();
    const strongTokens = new Set();
    const matchedTokens = [], matchedPhrases = [], matchedWordsList = [], matchedStems = [];
    const hitIdxs = [];
    for (const h of kept) {
      const shown = h.len > 1 ? tokens.slice(h.i, h.i + h.len).map(t => t.t).join(' ') : tokens[h.i].t;
      const key = h.len > 1 ? shown : lexOf(shown);
      if (!display.has(key)) display.set(key, shown);
      const times = (seenTok.get(key) || 0) + 1;
      seenTok.set(key, times);
      let p = PSYCHE_KIND_POINTS[h.kind] * (h.weak ? PSYCHE_WEAK_FACTOR : 1);
      if (times === 2) p *= PSYCHE_REPEAT_FACTOR; else if (times > 2) p *= 0.15; // повторенията не надуват модела
      points += p;
      if (!h.weak) { strong += p; strongTokens.add(key); } else weakTokens.add(key);
      hitIdxs.push(h.i);
      if (times === 1) {
        matchedTokens.push(display.get(key));
        const bucket = h.kind === 'phrase' ? matchedPhrases : h.kind === 'word' ? matchedWordsList : matchedStems;
        if (!bucket.includes(h.root)) bucket.push(h.root);
      }
    }
    const score = m.baseWeight * points;
    if (score < PSYCHE_MIN_SCORE) continue;
    if (strong === 0 && weakTokens.size < (m.role === 'setting' ? 4 : 5)) continue; // само общи думи не стигат

    let weight = psycheScoreToWeight(score);
    // една-единствена опорна дума не може да даде висока сигурност
    if (strongTokens.size + weakTokens.size <= 1 || (strongTokens.size <= 1 && matchedPhrases.length === 0)) weight = Math.min(weight, 4); // една силна дума без фраза не дава висока сигурност
    if (strong === 0) weight = Math.min(weight, 3);
    const polarity = psycheModelPolarity(flags, hitIdxs, globalContext);
    // анимата е за мъже, анимусът — за жени: при другия пол тежат наполовина
    if ((gender === 'female' && m.id.startsWith('anima')) || (gender === 'male' && m.id.startsWith('animus'))) {
      weight = Math.max(1, Math.round(weight * 0.5));
    }

    if (weight < 3) continue; // под 3/10 е шум, не се показва

    found.push({
      model: m,
      id: m.id,
      name: m.name,
      group: m.group,
      category: m.category,
      imageKey: m.imageKey,
      positiveImageKey: m.positiveImageKey,
      school: m.school || '',
      role: m.role || '',
      hits: kept.length,
      lexemes: strongTokens.size + weakTokens.size,
      matchedWords: matchedTokens.slice(0, 5),
      matchedPhrases,
      matchedWordsList,
      matchedStems,
      weight,
      score: Math.round(score * 10) / 10,
      polarity,
      description: m.description || '',
      positiveDescription: m.positiveDescription || '',
      negativeDescription: m.negativeDescription || '',
      advice: m.advice || '',
      positiveAdvice: m.positiveAdvice || '',
      negativeAdvice: m.negativeAdvice || ''
    });
  }

  found.sort((a, b) => b.weight - a.weight || b.score - a.score);
  return found;
}


/* =========================================================
   КОМБИНИРАНИ
========================================================= */

function psycheActivateCombinedModels(basicModels, context) {
  const combined = window.atmosPsycheCombined || [];
  const active = [];
  const foundMap = new Map();
  for (const m of basicModels) foundMap.set(m.id, m);

  for (const combo of combined) {
    const matched = [];
    const weights = [];

    for (const id of combo.condition) {
      if (foundMap.has(id) && foundMap.get(id).weight >= 3) {
        matched.push(id);
        weights.push(foundMap.get(id).weight);
      }
    }

    if (context === 'negative' && combo.category === 'light') continue; // светъл комбиниран модел няма място в тежък сън
    if (combo.required && !combo.required.every(r => matched.includes(r))) continue;
    if (!matched.some(id => foundMap.get(id).weight >= 5)) continue; // поне един силен съставен модел е котва

    if (matched.length >= combo.minRequired) {
      const avgWeight = weights.reduce((a, b) => a + b, 0) / weights.length;
      const bonus = matched.length * 0.5;
      const weight = Math.min(10, Math.round(avgWeight * 0.7 + bonus + combo.baseWeight * 0.5));

            const combImgKey = (window.atmosPsycheGroupToImage || {})[combo.group] || 'base_1';

      active.push({
        id: combo.id,
        name: combo.name,
        nameBg: combo.nameBg,
        group: combo.group,
        category: combo.category,
        school: combo.school || '',
        components: matched.map(id => foundMap.get(id)),
        weight: weight,
        matchedModels: matched,
        description: combo.description,
        advice: combo.advice,
        imageKey: combImgKey,
        positiveImageKey: null,
        type: 'combined'
      });
    }
  }

  active.sort((a, b) => {
    if (b.matchedModels.length !== a.matchedModels.length) {
      return b.matchedModels.length - a.matchedModels.length;
    }
    return b.weight - a.weight;
  });

  const filtered = [];
  const seen = new Set();
  for (const c of active) {
    const sig = [...c.matchedModels].sort().join(",");
    if (seen.has(sig)) continue;
    seen.add(sig);
    filtered.push(c);
  }

    // Маркирай само съставните на ТОП комбиниран (първия)
  const topCombined = filtered[0];
  const subModelIds = new Set();
  if (topCombined) {
    for (const id of topCombined.matchedModels) {
      subModelIds.add(id);
    }
  }

  let standaloneBasic = basicModels.filter(m => !subModelIds.has(m.id));

  // === ФИЛТРИРАЙ ПО ПОЛЯРНОСТ ===
  const OPPOSITE_PAIRS = {
    'terrible_father': 'father_positive',
    'father_positive': 'terrible_father',
    'martyr': 'martyr_positive',
    'martyr_positive': 'martyr',
    'orphan': 'orphan_positive',
    'orphan_positive': 'orphan',
    'inferiority_feeling': 'inferiority_positive',
    'inferiority_positive': 'inferiority_feeling',
    'shadow': 'shadow_positive',
    'shadow_positive': 'shadow',
    'anima': 'anima_positive',
    'anima_positive': 'anima',
    'animus': 'animus_positive',
    'animus_positive': 'animus',
    'persona': 'persona_healthy',
    'persona_healthy': 'persona',
    'great_mother': 'great_mother_positive',
    'great_mother_positive': 'great_mother',
    'mana_persona': 'mana_persona_positive',
    'mana_persona_positive': 'mana_persona',
    'striving_superiority': 'striving_superiority_positive',
    'striving_superiority_positive': 'striving_superiority',
    'intercourse': 'intercourse_positive',
    'intercourse_positive': 'intercourse',
    'nudity': 'nudity_positive',
    'nudity_positive': 'nudity',
    'phallic': 'phallic_positive',
    'phallic_positive': 'phallic',
    'womb': 'womb_positive',
    'womb_positive': 'womb'
  };

  standaloneBasic = standaloneBasic.filter(m => {
    const oppositeId = OPPOSITE_PAIRS[m.id];
    if (!oppositeId) return true;

    const hasOpposite = basicModels.some(x => x.id === oppositeId);
    if (!hasOpposite) return true;

    // поляритетът на самия модел (с резерва — глобалния контекст)
    const pol = (m.polarity && m.polarity !== 'neutral') ? m.polarity : context;
    const isPosVariant = m.id.endsWith('_positive') || m.id === 'father_positive' || m.id === 'persona_healthy';
    if (pol === 'positive') return isPosVariant;
    if (pol === 'negative') return !isPosVariant;
    return !isPosVariant; // неутрален тон: само основният модел
  });

  const _eff = m => m.weight - (m.role === 'setting' ? 1.5 : 0); // водещ = най-силен по тегло; тонът е само за картинката и второто пояснение
  standaloneBasic.sort((a, b) => _eff(b) - _eff(a) || (b.score || 0) - (a.score || 0));

  return {
    combined: filtered,
    standaloneBasic: standaloneBasic
  };
}

/* =========================================================
   ДОСТОВЕРНОСТ
========================================================= */

function psycheCalculateConfidence(text, basicModels, combinedModels) {
  const totalWords = psycheTokenize(psycheNormalize(text)).length;
  if (totalWords === 0 || basicModels.length === 0) return 0;

  // 1) покритие: колко различни думи са уловени спрямо дължината
  const matched = new Set();
  for (const m of basicModels) for (const w of (m.matchedWords || [])) matched.add(w);
  const coverage = Math.min(1, matched.size / Math.max(3, totalWords * 0.12));

  // 2) сила: средно тегло на най-добрите модели
  const top = basicModels.slice(0, 4);
  const strength = top.reduce((s, m) => s + m.weight, 0) / top.length / 10;

  // 3) отчетливост: води ли един модел или са равни
  const gap = basicModels.length > 1
    ? Math.min(1, (basicModels[0].weight - basicModels[1].weight) / 5)
    : 0.6;

  // 4) дълбочина: комбиниран модел със съставни
  let depth = 0;
  if (combinedModels.length > 0) depth = Math.min(1, combinedModels[0].matchedModels.length / 4);

  // 5) кратък текст = по-малко основание
  const lengthFactor = 0.55 + 0.45 * Math.min(1, totalWords / 60);

  const raw = coverage * 35 + strength * 25 + gap * 15 + depth * 15 + Math.min(1, basicModels.length / 4) * 10;
  return Math.max(5, Math.min(80, Math.round(raw * lengthFactor * 0.85)));
}

/* =========================================================
   ИЗБОР НА СЛОЕВЕ
========================================================= */

function psycheToneBonus(m, context) {
  // пропорционално на теглото: слаб шум не изпреварва силен модел само заради тона
  const cat = m.category;
  const w = m.weight || 0;
  if (context === 'negative') return cat === 'shadow' ? 0.3 * w : (cat === 'light' ? -0.3 * w - 1.5 : 0);
  if (context === 'positive') return cat === 'light' ? 0.1 * w : (cat === 'shadow' ? -0.1 * w : 0);
  return 0;
}

function psycheSelectLayers(combined, standaloneBasic, questionText, context) {
  const rules = window.atmosPsycheImageRules || {};
  const sexualIds = rules.sexualModelIds || [];
  const images = window.atmosPsycheImages || {};
  const blendRules = window.atmosPsycheBlendRules || {};
  const tintRules = window.atmosPsycheTintRules || {};

  // Картинката следва тона на съня: при тежък сън светлите модели не водят, и обратно
  const toneBonus = (m) => psycheToneBonus(m, context);
  const allModels = [
    ...combined.map(c => ({ ...c, isCombined: true })),
    ...standaloneBasic.map(b => ({ ...b, isCombined: false }))
  ].map((m, i) => ({ m, i, adj: m.weight + toneBonus(m) }))
    .sort((a, b) => b.adj - a.adj || a.i - b.i)
    .map(x => x.m);

  const totalWeight = allModels.reduce((s, m) => s + m.weight, 0);
  if (totalWeight === 0) return { type: 'none', layers: [] };

  const top = allModels[0];
  const topRatio = totalWeight ? top.weight / totalWeight : 1;

  // Брой слоеве = брой значими модела (до 3). Един силен модел = една ясна картинка;
  // 2–3 значими модела = наслагване, като втората картинка се вижда според теглото си.
  // Картинките идват от самите модели, а не от общата картинка на групата им:
  // комбиниран модел се разгръща на съставните си (така няма „положителна" картинка за цяла група)
  const candidates = [];
  const seenId = new Set();
  for (const m of allModels) {
    const parts = (m.isCombined && Array.isArray(m.components) && m.components.length)
      ? m.components.filter(Boolean).map(c => ({ ...c, isCombined: false }))
      : [m];
    for (const c of parts) {
      if (seenId.has(c.id)) continue;
      seenId.add(c.id);
      candidates.push(c);
    }
  }
  // при отрицателен сън светлите образи не участват в наслагването
  let usable = candidates;
  if (context === 'negative') {
    usable = candidates; // светлите образи не отпадат, но се подреждат след тежките (виж psycheToneBonus)
  }
  usable = usable.map((m, i) => ({ m, i, adj: m.weight + psycheToneBonus(m, context) }))
    .sort((a, b) => b.adj - a.adj || (b.m.score || 0) - (a.m.score || 0) || a.i - b.i).map(x => x.m);
  const lead = usable[0] || top;
  const significant = usable.filter(m => m.weight >= Math.max(3, lead.weight * 0.4));

  // картинката на модела (с тона на съня), за да не се наслагва една и съща два пъти
  const imgKeyOf = (m) => {
    let k = m.imageKey || 'base_1';
    const pol = (m.polarity && m.polarity !== 'neutral') ? m.polarity : context;
    if (pol === 'positive' && context !== 'negative' && m.positiveImageKey) k = m.positiveImageKey;
    return k;
  };

  // до 3 слоя с различни картинки: 1 силен модел = 1 ясна картинка; 2–3 модела = наслагване
  let selectedModels = [];
  const seenImg = new Set();
  for (const m of (significant.length ? significant : [lead])) {
    const k = imgKeyOf(m);
    if (seenImg.has(k)) continue;
    seenImg.add(k);
    selectedModels.push(m);
    if (selectedModels.length === 3) break;
  }
  if (selectedModels.length === 0) selectedModels = [top];

  // Сексуален слой
  const sexualModels = allModels.filter(m => sexualIds.includes(m.id));
  let dominantSexual = null;
  let maxSW = 0;
  for (const m of sexualModels) {
    // сексуален подтекст само при реална опора: сила >=5 или поне 2 думи при >=4
    const sexEvidence = m.weight >= 5 || ((m.lexemes || 0) >= 2 && m.weight >= 4);
    if (sexEvidence && m.imageKey && images[m.imageKey] && m.weight > maxSW) {
      maxSW = m.weight;
      dominantSexual = m;
    }
  }

  const sexualWeight = dominantSexual ? dominantSexual.weight : 0;
  let sexualType = 'none';
  if (sexualWeight >= 8) sexualType = 'sexual_dominant';
  else if (sexualWeight >= 5) sexualType = 'sexual_visible';
  else if (sexualWeight >= 3) sexualType = 'sexual_overlay';

  // Слоеве
  const rawLayers = selectedModels.map((m, i) => {
    let imgKey = m.imageKey || 'base_1';

    const modelPol = (m.polarity && m.polarity !== 'neutral') ? m.polarity : context;
    if (modelPol === 'positive' && context !== 'negative' && m.positiveImageKey) {
      imgKey = m.positiveImageKey;
    }

    const imageUrl = images[imgKey] || images['base_1'];
    const blend = i === 0 ? 'source-over' : (blendRules[m.group] || 'screen');
    const rel = selectedModels[0].weight ? m.weight / selectedModels[0].weight : 0;
    const opacity = i === 0 ? 1.0 : Math.min(0.7, 0.3 + 0.4 * rel) * (i === 1 ? 1 : 0.7);

    return {
      imageUrl: imageUrl,
      opacity: opacity,
      blend: blend,
      group: m.group,
      modelName: m.name,
      weight: m.weight,
      isCombined: m.isCombined
    };
  });

  // една и съща картинка не се наслагва върху себе си
  const layers = [];
  for (const l of rawLayers) {
    if (layers.some(x => x.imageUrl === l.imageUrl)) continue;
    layers.push(l);
  }
  layers.forEach((l, idx) => {
    if (idx === 0) { l.opacity = 1.0; return; }
    const rel = layers[0].weight ? l.weight / layers[0].weight : 0;
    l.opacity = Math.min(0.7, 0.3 + 0.4 * rel) * (idx === 1 ? 1 : 0.7);
  });

  const topGroup = top ? top.group : 'jung_archetypes';
  const tint = tintRules[topGroup] || 'rgba(255, 255, 255, 0.05)';

  if (layers.length === 0) {
    if (combined.length > 0) {
      const topCombined = combined[0];
      const combImgKey = (window.atmosPsycheGroupToImage || {})[topCombined.group];
      if (combImgKey && images[combImgKey]) {
        layers.push({
          imageUrl: images[combImgKey],
          opacity: 1.0,
          blend: 'source-over',
          group: topCombined.group,
          modelName: topCombined.name,
          weight: topCombined.weight,
          isCombined: true
        });
      }
    }
  }

  let sexualImageUrl = null;
  if (dominantSexual) {
    const sexKey = 'sexual_' + dominantSexual.id;
    sexualImageUrl = images[sexKey] || null;
  }

  return {
    type: sexualType === 'sexual_dominant' ? 'sexual_dominant' :
          sexualType === 'sexual_visible' ? 'sexual_visible' :
          sexualType === 'sexual_overlay' ? 'overlay' : 'base',
    layers: layers,
    tint: tint,
    sexualRatio: dominantSexual ? sexualWeight / totalWeight : 0,
    dominantSexual: dominantSexual ? dominantSexual.id : null,
    sexualImageUrl: sexualImageUrl,
    sexualWeight: sexualWeight,
    dominantRatio: topRatio
  };
}

/* =========================================================
   ОБОБЩЕНИЕ И СЪВЕТ
========================================================= */

function psycheModelText(m, context) {
  let pol = (m.polarity && m.polarity !== 'neutral') ? m.polarity : context;
  if (context === 'negative' && pol === 'positive') pol = 'neutral';
  if (pol === 'positive' && m.positiveDescription) {
    return { summary: m.positiveDescription, advice: m.positiveAdvice || m.advice || '' };
  }
  if (pol === 'negative' && m.negativeDescription) {
    return { summary: m.negativeDescription, advice: m.negativeAdvice || m.advice || '' };
  }
  return { summary: m.description || '', advice: m.advice || '' };
}

function psycheFirstSentence(s) {
  const m = (s || '').match(/^[^.!?]*[.!?]/);
  return m ? m[0].trim() : (s || '');
}

function psycheComboMark(c) {
  return c.category === 'shadow' ? '⚠' : (c.category === 'light' ? '✦' : '◈');
}

function psycheModelNames(ids) {
  const all = window.atmosPsycheBasic || [];
  return (ids || []).map(id => { const m = all.find(x => x.id === id); return m ? m.name : id; });
}

function psycheSummaryRank(m, context) {
  // тон + роля: емоционалното ядро тежи повече от декора (път, къща, вода)
  return m.weight + psycheToneBonus(m, context) - (m.role === 'setting' ? 1.5 : 0);
}

function psychePickSummary(combined, standaloneBasic, context) {
  let summaryText = '';
  let adviceText = '';

  if (combined.length > 0) {
    summaryText = combined[0].description || '';
    adviceText = combined[0].advice || '';
    const lead = standaloneBasic
      .filter(m => m.weight >= 7 && m.weight >= combined[0].weight * 0.75)
      .sort((a, b) => psycheSummaryRank(b, context) - psycheSummaryRank(a, context))[0];
    if (lead) {
      const s = psycheModelText(lead, context);
      if (s.summary) summaryText += `\n\n🔸 ${lead.name}: ${psycheFirstSentence(s.summary)}`;
    }
  } else if (standaloneBasic.length > 0) {
    const top = standaloneBasic[0];
    const t = psycheModelText(top, context);
    summaryText = t.summary;
    adviceText = t.advice;
    // тънка опора в текста (1–2 думи): честно предупреждение, не уверено твърдение
    if (top.weight <= 3 || ((top.lexemes || 0) <= 2 && top.weight <= 6)) {
      summaryText = 'Опората в текста е слаба — възможен прочит: ' + summaryText;
    }

    // втори слой от друга група, ако е достатъчно силен
    const second = standaloneBasic
      .filter(m => m.id !== top.id && (m.group !== top.group || m.weight >= top.weight * 0.8) && m.weight >= Math.max(4, top.weight * 0.5))
      .sort((a, b) => psycheSummaryRank(b, context) - psycheSummaryRank(a, context))[0];
    if (second) {
      const s = psycheModelText(second, context);
      if (s.summary) summaryText += `\n\n🔸 ${second.name}: ${psycheFirstSentence(s.summary)}`;
      if (s.advice && s.advice !== adviceText) adviceText += `\n${s.advice}`;
    }
  }
  return { summaryText, adviceText };
}

/* =========================================================
   АНАЛИЗ
========================================================= */

function psycheGenerateAnalysis(question, basicModels, combined, standaloneBasic, layerSelection, context) {
  let out = "";
  out += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  out += `🧠 ATMOS PSYCHE — АНАЛИЗ\n`;
  out += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;

  const shortQ = question.length > 150 ? question.substring(0, 150) + "..." : question;
  out += `📝 Разказ: „${shortQ}"\n\n`;

  const confidence = psycheCalculateConfidence(question, basicModels, combined);
  const confLabel = confidence >= 70 ? 'висока' : confidence >= 40 ? 'средна' : 'ниска';
  out += `📊 Сигурност на анализа: ${confidence}% (${confLabel})\n`;
  out += `🎭 Контекст: ${context === 'positive' ? 'положителен' : context === 'negative' ? 'отрицателен' : 'неутрален'}\n\n`;

  if (combined.length > 0) {
    out += `━━━ ОСНОВЕН ПРОФИЛ ━━━\n`;
    for (const m of combined.slice(0, 2)) {
      out += `${psycheComboMark(m)} ${m.name} (${m.weight}/10)${m.school ? ` · ${m.school}` : ''}\n`;
      out += `   Съставни: ${psycheModelNames(m.matchedModels).join(", ")}\n`;
    }
    out += `\n`;
  }

  if (standaloneBasic.length > 0) {
    out += `━━━ ПОДДЪРЖАЩИ МОДЕЛИ ━━━\n`;
    const topBasic = (() => { const strong = standaloneBasic.filter(x => x.weight >= 4); return (strong.length >= 2 ? strong : standaloneBasic.slice(0, 2)).slice(0, 4); })();
    for (const m of topBasic) {
      const filled = Math.min(5, Math.max(0, Math.round(m.weight / 2)));
      const bar = "█".repeat(filled) + "░".repeat(5 - filled);
      const words = (m.matchedWords || []).slice(0, 2).join(", ");
      out += `${bar} ${m.name} (${m.weight}/10)${m.school ? ` · ${m.school}` : ''}${words ? ` — „${words}"` : ''}\n`;
    }
    out += `\n`;
  }

  out += `━━━ ОБОБЩЕНИЕ ━━━\n`;
  const picked = psychePickSummary(combined, standaloneBasic, context);
  const summaryText = picked.summaryText;
  const adviceText = picked.adviceText;

  out += `${summaryText}\n\n`;

  out += `━━━ СЪВЕТ ━━━\n`;
  out += `${adviceText}\n`;

  if (layerSelection && layerSelection.sexualWeight >= 3) {
    const pct = Math.round(layerSelection.sexualRatio * 100);
    if (layerSelection.type === 'sexual_dominant') {
      out += `\n⚠ Сексуалният подтекст доминира (${pct}%).\n`;
    } else if (layerSelection.type === 'sexual_visible') {
      out += `\n⚠ Сексуален подтекст: ${pct}% от тежестта.\n`;
    } else if (layerSelection.type === 'overlay') {
      out += `\n⚠ Слаб сексуален подтекст: ${pct}%.\n`;
    }
  }

  return out;
}

/* =========================================================
   DISPATCHER
========================================================= */

function psycheMessage(cmd) {
  if (!cmd) return psycheShowHelp();
  const parts = cmd.trim().split(/\s+/).filter(x => x.length > 0);
  if (parts.length === 1) return psycheShowHelp();

  const sub = parts[1].toLowerCase();
  if (sub === "share") { psycheShare(); return ""; }
  if (sub === "help") return psycheShowHelp();
  if (sub === "debug") return psycheDebug(cmd);

  const text = cmd.replace(/^\/psyche\s+/i, "").trim();
  return psycheAnalyze(text);
}

function psycheShowHelp() {
  return `ATMOS PSYCHE v5.0 — Психологически анализ

Базиран на: Фройд, Юнг, Адлер

Команди:
  /psyche <текст>   Анализирай текста
  /psyche share     Картинка с последния анализ

Пример:
  /psyche Сънувах, че влизам в стаята и пронизвам
          гардероба с огромен меч.

Системата разпознава 150+ психологически модела.`;
}

/* =========================================================
   ОСНОВНА
========================================================= */

async function psycheAnalyze(text) {
  if (!text || text.length < 10) {
    return "Error: Текстът трябва да е поне 10 символа.";
  }
  if (text.length > 3000) text = text.substring(0, 3000);

  const original = text.trim();                 // за показване (с оригинални букви)
  text = psycheNormalize(original);             // за анализ
  const basicTokens = psycheTokenize(text);
  const context = psycheContextFromTokens(basicTokens, psycheToneFlags(basicTokens));
  const basicModels = psycheFindBasicModels(text);
  if (basicModels.length === 0) {
    return `Не открих достатъчно ясни психологически модели.

Опитай с по-конкретен разказ — символи, образи, чувства, действия.`;
  }

  const result = psycheActivateCombinedModels(basicModels, context);
  const combined = result.combined;
  const standaloneBasic = result.standaloneBasic;

  const layerSelection = psycheSelectLayers(combined, standaloneBasic, original, context);
  const analysis = psycheGenerateAnalysis(original, basicModels, combined, standaloneBasic, layerSelection, context);

  const dateStr = psycheGetDateStr();
  const id = psycheGenerateId(original);

  const pickedSummary = psychePickSummary(combined, standaloneBasic, context);
  const summaryText = pickedSummary.summaryText;
  const adviceText = pickedSummary.adviceText;

  // ВАЖНО: Записваме САМО примитивни стойности в lastData
  const lastData = {
    type: 'psyche',
    question: original,
    id: id,
    date: dateStr,
    context: context,
    basic: basicModels.map(m => ({
      id: m.id,
      name: m.name,
      group: m.group,
      category: m.category,
      weight: m.weight,
      hits: m.hits,
      imageKey: m.imageKey,
      polarity: m.polarity,
      description: m.description,
      positiveDescription: m.positiveDescription,
      negativeDescription: m.negativeDescription,
      advice: m.advice,
      positiveAdvice: m.positiveAdvice,
      negativeAdvice: m.negativeAdvice
    })),
    combined: combined.map(m => ({
      id: m.id,
      name: m.name,
      group: m.group,
      category: m.category,
      weight: m.weight,
      description: m.description,
      advice: m.advice,
      matchedModels: m.matchedModels
    })),
    standaloneBasic: standaloneBasic.map(m => ({
      id: m.id,
      name: m.name,
      group: m.group,
      category: m.category,
      weight: m.weight,
      polarity: m.polarity,
      description: m.description,
      positiveDescription: m.positiveDescription,
      negativeDescription: m.negativeDescription,
      advice: m.advice,
      positiveAdvice: m.positiveAdvice,
      negativeAdvice: m.negativeAdvice
    })),
    layerSelection: layerSelection,
    summaryText: summaryText,
    adviceText: adviceText
  };

  psycheSaveLast(lastData);
  psychePushToChat(analysis, "psyche");

  const imageBase64 = await psycheRenderCard(lastData);
  if (imageBase64) psycheOutputImage(imageBase64, lastData);

  return analysis;
}

async function psycheShare() {
  const last = psycheLoadLast();
  if (!last) {
    const output = document.getElementById("terminalOutput");
    if (output) {
      output.innerHTML += `\nНяма последен анализ.\n  /psyche <текст>\n`;
      output.scrollTop = output.scrollHeight;
    }
    return;
  }

  const imageBase64 = await psycheRenderCard(last);
  if (!imageBase64) return;
  psycheOutputImage(imageBase64, last);
}

/* =========================================================
   LOAD IMAGE
========================================================= */

function psycheLoadImage(url) {
  return new Promise((resolve, reject) => {
    if (!url) return reject(new Error("no-url"));
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("load-failed"));
    img.src = url;
  });
}

/* =========================================================
   РЕНДЕР
========================================================= */

async function psycheRenderCard(data) {
  const S = PSYCHE_STYLE;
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

  ctx.fillStyle = "rgba(230, 245, 244, 0.06)";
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
  ctx.font = `bold 36px serif`;
  ctx.fillText("✦", 95, 95);
  ctx.fillText("✦", canvas.width - 95, 95);
  ctx.fillText("✦", 95, canvas.height - 95);
  ctx.fillText("✦", canvas.width - 95, canvas.height - 95);

  ctx.fillStyle = S.accent;
  ctx.font = `bold 44px ${S.fontHead}`;
  ctx.fillText("✦ ATMOS PSYCHE ✦", canvas.width / 2, 120);

  ctx.fillStyle = S.textMuted;
  ctx.font = `18px ${S.fontMono}`;
  ctx.fillText(`DREAM ANALYSIS // ${data.date} // ID: ${data.id}`, canvas.width / 2, 165);

  ctx.strokeStyle = S.accentSoft; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(120, 195);
  ctx.lineTo(canvas.width - 120, 195);
  ctx.stroke();

  // ИЗОБРАЖЕНИЕ
  const imgY = 230;
  const imgMaxW = canvas.width - 200;

  const maxModels = 6;

  const displayModels = [];

  if (data.combined && data.combined.length > 0) {
    for (const c of data.combined) {
      displayModels.push({
        name: psycheComboMark(c) + ' ' + c.name,
        weight: c.weight,
        category: c.category
      });
    }
  }

  if (data.standaloneBasic && data.standaloneBasic.length > 0) {
    for (const s of data.standaloneBasic) {
      if (displayModels.length >= maxModels) break;
      const basicModel = (data.basic || []).find(b => b.id === s.id);
      displayModels.push({
        name: s.name,
        weight: s.weight,
        category: basicModel ? basicModel.category : s.category
      });
    }
  }

  const basic = displayModels.slice(0, maxModels);

  /* Разпределение на мястото: първо текстът, останалото е за картинката */
  const bottomLimit = canvas.height - 150;
  const lineH = 42;
  const modelsH = 60 + (basic.length ? 40 + basic.length * lineH : 0);
  let textSize = 27, sumLines = [], advLines = [], textH = 0, room = 0;
  do {
    textSize--;
    ctx.font = `${textSize}px ${S.fontHead}`;
    sumLines = data.summaryText ? psycheWrapText(ctx, data.summaryText, canvas.width - 220) : [];
    ctx.font = `italic ${textSize}px ${S.fontHead}`;
    advLines = data.adviceText ? psycheWrapText(ctx, data.adviceText, canvas.width - 220) : [];
    textH = (sumLines.length ? 135 + sumLines.length * (textSize + 10) : 0) +
            (advLines.length ? 85 + advLines.length * (textSize + 10) : 0);
    room = bottomLimit - imgY - modelsH - textH;
  } while (room < 700 && textSize > 18);
  const imgMaxH = Math.max(420, Math.min(900, room));
  const imgLeftX = (canvas.width - imgMaxW) / 2;

  const sel = data.layerSelection || { type: 'none', layers: [] };
  let actualImgH = 0;
  let actualImgW = imgMaxW;
  let actualImgX = imgLeftX;

  if (sel.layers && sel.layers.length > 0) {
    const images = await Promise.all(
      sel.layers.map(l => psycheLoadImage(l.imageUrl).catch(() => null))
    );

    for (let i = 0; i < sel.layers.length; i++) {
      const layer = sel.layers[i];
      const img = images[i];
      if (!img) continue;

      const ratio = img.width / img.height;
      let dw = imgMaxW;
      let dh = imgMaxW / ratio;
      if (dh > imgMaxH) {
        dh = imgMaxH;
        dw = imgMaxH * ratio;
      }
      const dx = (canvas.width - dw) / 2;

      ctx.globalCompositeOperation = layer.blend || 'source-over';
      ctx.globalAlpha = layer.opacity !== undefined ? layer.opacity : 1.0;
      ctx.drawImage(img, dx, imgY, dw, dh);

      if (actualImgH === 0) {
        actualImgH = dh;
        actualImgW = dw;
        actualImgX = dx;
      }
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1.0;

    if (sel.tint && actualImgH > 0) {
      ctx.fillStyle = sel.tint;
      ctx.fillRect(actualImgX, imgY, actualImgW, actualImgH);
    }
  }

  if (actualImgH === 0) {
    actualImgH = 400;
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(actualImgX, imgY, actualImgW, actualImgH);
    ctx.strokeStyle = S.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(actualImgX, imgY, actualImgW, actualImgH);
    ctx.fillStyle = S.accent;
    ctx.font = `bold 24px ${S.fontMono}`;
    ctx.fillText("[ изображението не е налично ]", canvas.width / 2, imgY + actualImgH / 2);
  }

  // Сексуален овърлей
  if (sel.type === 'overlay' && sel.sexualImageUrl) {
    try {
      const sexImg = await psycheLoadImage(sel.sexualImageUrl);
      const ratio = sexImg.width / sexImg.height;
      let dw = actualImgW;
      let dh = actualImgW / ratio;
      if (dh > actualImgH) {
        dh = actualImgH;
        dw = actualImgH * ratio;
      }
      const dx = actualImgX + (actualImgW - dw) / 2;
      const dy = imgY + (actualImgH - dh) / 2;

      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = dw;
      tempCanvas.height = dh;
      const tempCtx = tempCanvas.getContext("2d");
      tempCtx.drawImage(sexImg, 0, 0, dw, dh);

      const cx = dw / 2;
      const cy = dh / 2;
      const radius = Math.max(dw, dh) * 0.6;
      const maskGrad = tempCtx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius);
      maskGrad.addColorStop(0, "rgba(255,255,255,0.9)");
      maskGrad.addColorStop(0.5, "rgba(255,255,255,0.4)");
      maskGrad.addColorStop(1, "rgba(255,255,255,0)");

      tempCtx.globalCompositeOperation = 'destination-in';
      tempCtx.fillStyle = maskGrad;
      tempCtx.fillRect(0, 0, dw, dh);

      ctx.globalAlpha = 0.65;
      ctx.drawImage(tempCanvas, dx, dy);
      ctx.globalAlpha = 1;
    } catch (e) {
      console.warn("Sexual overlay failed:", e);
    }
  }

  if (actualImgH > 0) {
    ctx.strokeStyle = S.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(actualImgX - 4, imgY - 4, actualImgW + 8, actualImgH + 8);
  }

  // МОДЕЛИ
  const sections = (basic.length ? 1 : 0) + (sumLines.length ? 1 : 0) + (advLines.length ? 1 : 0);
  const spare = bottomLimit - (imgY + actualImgH + modelsH + textH);
  const gap = Math.max(0, Math.min(45, spare / Math.max(1, sections)));

  let yCursor = imgY + actualImgH + 60 + gap / 2;

  const divider = () => {
    ctx.strokeStyle = S.accentSoft; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(120, yCursor);
    ctx.lineTo(canvas.width - 120, yCursor);
    ctx.stroke();
  };

  if (basic.length) {
    ctx.fillStyle = S.accent;
    ctx.font = `bold 22px ${S.fontMono}`;
    ctx.fillText("АКТИВИРАНИ МОДЕЛИ", canvas.width / 2, yCursor);
    yCursor += 40;
  }

  const barMaxW = 720;
  const barX = (canvas.width - barMaxW) / 2;
  const barH = 14;

  for (const m of basic) {
    // дългите имена се смаляват, за да не застъпват оценката
    let nameSize = 22;
    do {
      nameSize--;
      ctx.font = `bold ${nameSize}px ${S.fontHead}`;
    } while (ctx.measureText(m.name).width > barMaxW - 70 && nameSize > 13);
    ctx.fillStyle = S.textPrimary;
    ctx.textAlign = "left";
    ctx.fillText(m.name, barX, yCursor);

    ctx.textAlign = "right";
    ctx.fillStyle = S.textMuted;
    ctx.font = `16px ${S.fontMono}`;
    ctx.fillText(`${m.weight}/10`, barX + barMaxW, yCursor);

    ctx.textAlign = "left";
    const barFillW = Math.min(barMaxW, Math.max(0, (m.weight / 10) * barMaxW));
    ctx.fillStyle = "rgba(78, 205, 196, 0.15)";
    ctx.fillRect(barX, yCursor + 14, barMaxW, barH - 4);

    let barColor = S.accent;
    if (m.category === 'shadow') barColor = S.accentRed;
    else if (m.category === 'light') barColor = S.accentDeep;

    ctx.fillStyle = barColor;
    ctx.fillRect(barX, yCursor + 14, barFillW, barH - 4);

    yCursor += lineH;
  }
  ctx.textAlign = "center";

  const block = (title, lines, color, style) => {
    if (!lines.length) return;
    yCursor += gap;
    divider();
    yCursor += 45;
    ctx.fillStyle = color;
    ctx.font = `bold 22px ${S.fontMono}`;
    ctx.fillText(title, canvas.width / 2, yCursor);
    yCursor += 40;
    ctx.fillStyle = S.textPrimary;
    ctx.font = `${style}${textSize}px ${S.fontHead}`;
    lines.forEach(line => {
      ctx.fillText(line, canvas.width / 2, yCursor);
      yCursor += textSize + 10;
    });
  };

  yCursor += 20 - (basic.length ? 0 : 40);
  block("ОБОБЩЕНИЕ", sumLines, S.accent, "");
  block("СЪВЕТ", advLines, S.accentDeep, "italic ");

  // FOOTER
  ctx.strokeStyle = S.accentSoft; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(120, canvas.height - 130);
  ctx.lineTo(canvas.width - 120, canvas.height - 130);
  ctx.stroke();

  ctx.fillStyle = S.textMuted;
  ctx.font = `18px ${S.fontMono}`;
  ctx.fillText("ATMOS PSYCHE ENGINE // FREUD + JUNG + ADLER", canvas.width / 2, canvas.height - 105);

  ctx.fillStyle = S.accent;
  ctx.font = `bold 22px ${S.fontHead}`;
  ctx.fillText("dodeskaden1991.github.io/atoms/", canvas.width / 2, canvas.height - 76);

  try {
    return canvas.toDataURL("image/png");
  } catch (e) {
    return null;
  }
}

/* =========================================================
   OUTPUT
========================================================= */

function psycheOutputImage(imageBase64, data) {
  const activeDb = window.db || (typeof firebase !== "undefined" ? firebase.database() : null);
  if (activeDb) {
    activeDb.ref("fortune_buffer").set({
      type: 'psyche',
      resolved: data,
      timestamp: Date.now(),
      date: data.date
    }).catch(() => {});
  }

     if (window.__isOraclePage) {
    window.__oracleLastImage = imageBase64;
    return;
  }

  const isModernUI = window.__isModernUI === true;
  const downloadHref = "https://tinyurl.com/3m6mkef4";
  const output = document.getElementById("terminalOutput") || document.body;
  const accentColor = "#4ecdc4";

  if (isModernUI) {
    setTimeout(() => {
      output.innerHTML += `
        <div class="terminal-card-container" style="margin: 20px 0; padding: 15px; border: 1px dashed ${accentColor}; background: #000; font-family: monospace;">
          <p style="color: ${accentColor}; margin-bottom: 10px;">[PSYCHE] Анализът е рендиран:</p>
          <img src="${imageBase64}" style="width: 100%; max-width: 260px; border: 1px solid ${accentColor}; display: block; margin-bottom: 15px;" alt="Atmos Psyche"/>
          <a href="${downloadHref}" target="_blank" rel="noopener noreferrer" style="background: ${accentColor}; color: #000; padding: 10px 18px; font-weight: bold; font-family: monospace; cursor: pointer; display: inline-block; text-transform: uppercase; text-decoration: none; border-radius: 4px;">
            📥 [СВАЛИ КАРТИНКАТА]
          </a>
        </div>
      `;
      output.scrollTop = output.scrollHeight;
    }, 500);
  } else {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const fbShareUrl = isMobile ? "https://m.facebook.com/" : "https://www.facebook.com/";
    const xShareUrl = "https://x.com/intent/tweet";
    const igShareUrl = "https://www.instagram.com/";

    setTimeout(() => {
      output.innerHTML += `
        <div class="terminal-card-container" style="margin: 20px 0; padding: 15px; border: 1px dashed ${accentColor}; background: #000; font-family: monospace;">
          <p style="color: ${accentColor}; margin-bottom: 10px;">[PSYCHE] Анализът е рендиран:</p>
          <img src="${imageBase64}" style="width: 100%; max-width: 260px; border: 1px solid ${accentColor}; display: block; margin-bottom: 15px;" alt="Atmos Psyche"/>
          <a href="${downloadHref}" target="_blank" rel="noopener noreferrer" style="background: ${accentColor}; color: #000; padding: 18px; font-weight: bold; font-family: monospace; cursor: pointer; display: inline-block; margin-bottom: 15px; text-transform: uppercase; text-decoration: none; border-radius: 4px;">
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
      output.scrollTop = output.scrollHeight;
    }, 500);
  }
}

function psycheDebug(cmd) {
  const text = cmd.replace(/^\/psyche\s+debug\s*/i, "").trim();
  if (!text) return "Usage: /psyche debug <текст>";

  const context = psycheDetectContext(text);
  const basicModels = psycheFindBasicModels(text);
  const result = psycheActivateCombinedModels(basicModels, context);

  let out = `━━━ DEBUG: НАМЕРЕНИ МОДЕЛИ ━━━\n`;
  out += `Контекст (глобален): ${context}\n\n`;

  if (basicModels.length === 0) {
    out += `Няма намерени модели.\n`;
  } else {
    for (const m of basicModels.slice(0, 20)) {
      out += `${m.name} (${m.weight}/10, ${m.hits} hits)\n`;
      out += `  Полярност: ${m.polarity}\n`;
      out += `  Думи: ${m.matchedWords.join(", ")}\n`;
      out += `  Изрази: ${m.matchedPhrases.join(", ") || "—"}\n`;
      out += `  Ядра: ${m.matchedStems.join(", ") || "—"}\n`;
      out += `  ImageKey: ${m.imageKey || "—"}\n`;
      out += `  Group: ${m.group}\n\n`;
    }
  }

  if (result.combined.length > 0) {
    out += `━━━ КОМБИНИРАНИ ━━━\n`;
    for (const c of result.combined) {
      out += `${c.name} (${c.weight}/10)\n`;
      out += `  Съставни: ${c.matchedModels.join(", ")}\n\n`;
    }
  }

  if (result.standaloneBasic.length > 0) {
    out += `━━━ STANDALONE ━━━\n`;
    for (const s of result.standaloneBasic) {
      out += `${s.name} (${s.weight}/10, ${s.polarity})\n`;
    }
  }

  return out;
}