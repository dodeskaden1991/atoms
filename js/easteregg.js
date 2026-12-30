/* ===================================================================
   EASTER EGG COMMANDS CONFIG
=================================================================== */

const easterEggCommands = {
  "/matrix": cmdMatrix,
  "/kick": cmdKick,
  "/ascii": asciiBanner,
  "/fortune": fortuneMessage,
  "/glitch": cmdGlitch,
  "/rainbow": rainbowText,
  "/8ball": eightBall,
  "/roll": rollDice,
  "/coin": flipCoin,
  "/hack": cmdHack,
  "/html": cmdHtml,
  "/tarot": tarotMessage,
};

const forbiddenHtmlPatterns = [
  /on\w+\s*=/i,
  /script/i,
  /javascript:/i,
  /<iframe/i,
  /<embed/i,
  /<object/i,
  /<link/i,
  /<style/i
];

function isDangerousHtml(html) {
  return forbiddenHtmlPatterns.some(r => r.test(html));
}

function sanitizeHtml(text) {
  let safe = text
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const allowed = ["b", "i", "u", "code", "mark", "small", "a", "font", "img"];

  allowed.forEach(tag => {
    const open = new RegExp(`&lt;(${tag})(\\s[^&>]*)?&gt;`, "gi");
    const close = new RegExp(`&lt;\\/(${tag})&gt;`, "gi");
    safe = safe.replace(open, "<$1$2>");
    safe = safe.replace(close, "</$1>");
  });

 safe = safe.replace(/<img(.*?)src=["'](.*?)["'](.*?)>/gi, (m, a, src, b) => {
  let cleanSrc = src.trim();
  if (!cleanSrc.toLowerCase().startsWith("http://") && 
      !cleanSrc.toLowerCase().startsWith("https://") && 
      !cleanSrc.toLowerCase().startsWith("data:")) {
    cleanSrc = "https://" + cleanSrc;
  }

  // ФИКС ЗА ПРОПОРЦИЯТА: max-width/height + width:auto/height:auto + object-fit
  const imgStyle = "max-width:150px;max-height:150px;width:auto;height:auto;object-fit:contain;display:inline-block;vertical-align:middle;cursor:pointer;border:1px solid rgba(0,255,51,0.3);";

  return `<img src="${cleanSrc}" loading="lazy" decoding="async" style="${imgStyle}" onclick="window.openAtmosPopup('${cleanSrc}')" onload="this.parentNode.scrollTop = this.parentNode.scrollHeight;">`;
});

  safe = safe.replace(/<a(.*?)href=["'](.*?)["'](.*?)>/gi, (m, a, href, b) => {
    let cleanHref = href.trim();
    if (cleanHref.toLowerCase().includes("javascript:") || cleanHref.toLowerCase().includes("data:")) {
      return `<a href="#">`;
    }
    if (!cleanHref.toLowerCase().startsWith("http://") && !cleanHref.toLowerCase().startsWith("https://")) {
      cleanHref = "https://" + cleanHref;
    }
    return `<a href="${cleanHref}" target="_blank" rel="noopener noreferrer">`;
  });

  return safe;
}

/* ===================================================================
   COMMAND ENGINE CHECKS
=================================================================== */

function isEasterEggCommand(cmd) {
  const base = cmd.split(" ")[0];
  return easterEggCommands[base] !== undefined;
}

function runEasterEggCommand(cmd) {
  const base = cmd.split(" ")[0];
  return easterEggCommands[base](cmd);
}

/* ===================================================================
   MATRIX EFFECT
=================================================================== */

function cmdMatrix() {
  sendSystemLine(`${getNickname()} пусна Matrix.`);
  sendGlobalEffect("matrix");
}

/* ===================================================================
   KICK POPUP
=================================================================== */

function cmdKick(cmd) {
  const target = cmd.split(" ")[1];
  if (!target) return sendSystemLine("Usage: /kick <nick>");

  sendSystemLine(`${getNickname()} изрита ${target}.`);
  sendGlobalEffect("kick", target);
}

/* ===================================================================
   ASCII BANNER - BOLD & DETAILED (FIGLET STYLE, 7 ROWS)
=================================================================== */

function asciiBanner(cmd) {
  const text = cmd.substring(7).trim();
  if (!text) return "Usage: /ascii <text>";

  const banner = generateAscii(text);
  sendSystemLine("\n" + banner);
  return "ASCII banner sent.";
}

function generateAscii(text) {
  const upper = text.toUpperCase();
  let rows = ['', '', '', '', '', '', ''];
  
  for (let char of upper) {
    switch(char) {
      case 'A':
        rows[0] += "   ███   ";
        rows[1] += "  █████  ";
        rows[2] += " ██   ██ ";
        rows[3] += " ███████ ";
        rows[4] += " ██   ██ ";
        rows[5] += " ██   ██ ";
        rows[6] += " ██   ██ ";
        break;
      case 'B':
        rows[0] += "██████  ";
        rows[1] += "██   ██ ";
        rows[2] += "██   ██ ";
        rows[3] += "██████  ";
        rows[4] += "██   ██ ";
        rows[5] += "██   ██ ";
        rows[6] += "██████  ";
        break;
      case 'C':
        rows[0] += " ██████ ";
        rows[1] += "██     ";
        rows[2] += "██     ";
        rows[3] += "██     ";
        rows[4] += "██     ";
        rows[5] += "██     ";
        rows[6] += " ██████ ";
        break;
      case 'D':
        rows[0] += "██████  ";
        rows[1] += "██   ██ ";
        rows[2] += "██   ██ ";
        rows[3] += "██   ██ ";
        rows[4] += "██   ██ ";
        rows[5] += "██   ██ ";
        rows[6] += "██████  ";
        break;
      case 'E':
        rows[0] += "███████";
        rows[1] += "██     ";
        rows[2] += "██     ";
        rows[3] += "█████  ";
        rows[4] += "██     ";
        rows[5] += "██     ";
        rows[6] += "███████";
        break;
      case 'F':
        rows[0] += "███████";
        rows[1] += "██     ";
        rows[2] += "██     ";
        rows[3] += "█████  ";
        rows[4] += "██     ";
        rows[5] += "██     ";
        rows[6] += "██     ";
        break;
      case 'G':
        rows[0] += " ██████ ";
        rows[1] += "██      ";
        rows[2] += "██      ";
        rows[3] += "██  ███ ";
        rows[4] += "██   ██ ";
        rows[5] += "██   ██ ";
        rows[6] += " ██████ ";
        break;
      case 'H':
        rows[0] += "██   ██";
        rows[1] += "██   ██";
        rows[2] += "██   ██";
        rows[3] += "███████";
        rows[4] += "██   ██";
        rows[5] += "██   ██";
        rows[6] += "██   ██";
        break;
      case 'I':
        rows[0] += " █████ ";
        rows[1] += "   █   ";
        rows[2] += "   █   ";
        rows[3] += "   █   ";
        rows[4] += "   █   ";
        rows[5] += "   █   ";
        rows[6] += " █████ ";
        break;
      case 'J':
        rows[0] += "    ███";
        rows[1] += "      █";
        rows[2] += "      █";
        rows[3] += "      █";
        rows[4] += "██   █";
        rows[5] += "██   █";
        rows[6] += " █████";
        break;
      case 'K':
        rows[0] += "██   ██";
        rows[1] += "██  ██ ";
        rows[2] += "██ ██  ";
        rows[3] += "█████  ";
        rows[4] += "██ ██  ";
        rows[5] += "██  ██ ";
        rows[6] += "██   ██";
        break;
      case 'L':
        rows[0] += "██     ";
        rows[1] += "██     ";
        rows[2] += "██     ";
        rows[3] += "██     ";
        rows[4] += "██     ";
        rows[5] += "██     ";
        rows[6] += "███████";
        break;
      case 'M':
        rows[0] += "██   ██";
        rows[1] += "███ ███";
        rows[2] += "███████";
        rows[3] += "██ █ ██";
        rows[4] += "██   ██";
        rows[5] += "██   ██";
        rows[6] += "██   ██";
        break;
      case 'N':
        rows[0] += "██   ██";
        rows[1] += "███  ██";
        rows[2] += "████ ██";
        rows[3] += "██ ████";
        rows[4] += "██  ███";
        rows[5] += "██   ██";
        rows[6] += "██   ██";
        break;
      case 'O':
        rows[0] += " ██████ ";
        rows[1] += "██   ██";
        rows[2] += "██   ██";
        rows[3] += "██   ██";
        rows[4] += "██   ██";
        rows[5] += "██   ██";
        rows[6] += " ██████ ";
        break;
      case 'P':
        rows[0] += "██████  ";
        rows[1] += "██   ██ ";
        rows[2] += "██   ██ ";
        rows[3] += "██████  ";
        rows[4] += "██      ";
        rows[5] += "██      ";
        rows[6] += "██      ";
        break;
      case 'Q':
        rows[0] += " ██████ ";
        rows[1] += "██   ██";
        rows[2] += "██   ██";
        rows[3] += "██   ██";
        rows[4] += "██ █ ██";
        rows[5] += "██  ███";
        rows[6] += " █████ █";
        break;
      case 'R':
        rows[0] += "██████  ";
        rows[1] += "██   ██ ";
        rows[2] += "██   ██ ";
        rows[3] += "██████  ";
        rows[4] += "██   ██ ";
        rows[5] += "██   ██ ";
        rows[6] += "██   ██ ";
        break;
      case 'S':
        rows[0] += " ██████ ";
        rows[1] += "██      ";
        rows[2] += "██      ";
        rows[3] += " ██████ ";
        rows[4] += "      ██";
        rows[5] += "      ██";
        rows[6] += " ██████ ";
        break;
      case 'T':
        rows[0] += "████████";
        rows[1] += "    ██  ";
        rows[2] += "    ██  ";
        rows[3] += "    ██  ";
        rows[4] += "    ██  ";
        rows[5] += "    ██  ";
        rows[6] += "    ██  ";
        break;
      case 'U':
        rows[0] += "██   ██";
        rows[1] += "██   ██";
        rows[2] += "██   ██";
        rows[3] += "██   ██";
        rows[4] += "██   ██";
        rows[5] += "██   ██";
        rows[6] += " ██████";
        break;
      case 'V':
        rows[0] += "██   ██";
        rows[1] += "██   ██";
        rows[2] += "██   ██";
        rows[3] += " ██ ██ ";
        rows[4] += " ██ ██ ";
        rows[5] += "  ███  ";
        rows[6] += "  ███  ";
        break;
      case 'W':
        rows[0] += "██   ██";
        rows[1] += "██   ██";
        rows[2] += "██   ██";
        rows[3] += "██ █ ██";
        rows[4] += "███████";
        rows[5] += "██   ██";
        rows[6] += "██   ██";
        break;
      case 'X':
        rows[0] += "██   ██";
        rows[1] += " ██ ██ ";
        rows[2] += "  ███  ";
        rows[3] += "  ███  ";
        rows[4] += "  ███  ";
        rows[5] += " ██ ██ ";
        rows[6] += "██   ██";
        break;
      case 'Y':
        rows[0] += "██   ██";
        rows[1] += " ██ ██ ";
        rows[2] += "  ███  ";
        rows[3] += "  ███  ";
        rows[4] += "   █   ";
        rows[5] += "   █   ";
        rows[6] += "   █   ";
        break;
      case 'Z':
        rows[0] += "███████";
        rows[1] += "    ██ ";
        rows[2] += "   ██  ";
        rows[3] += "  ██   ";
        rows[4] += " ██    ";
        rows[5] += "██     ";
        rows[6] += "███████";
        break;
      case '0':
        rows[0] += " ██████ ";
        rows[1] += "██   ██";
        rows[2] += "██   ██";
        rows[3] += "██   ██";
        rows[4] += "██   ██";
        rows[5] += "██   ██";
        rows[6] += " ██████ ";
        break;
      case '1':
        rows[0] += "   ██   ";
        rows[1] += "  ███   ";
        rows[2] += "    ██  ";
        rows[3] += "    ██  ";
        rows[4] += "    ██  ";
        rows[5] += "    ██  ";
        rows[6] += "  █████ ";
        break;
      case '2':
        rows[0] += " ██████ ";
        rows[1] += "      ██";
        rows[2] += "      ██";
        rows[3] += " ██████ ";
        rows[4] += "██      ";
        rows[5] += "██      ";
        rows[6] += "████████";
        break;
      case '3':
        rows[0] += " ██████ ";
        rows[1] += "      ██";
        rows[2] += "      ██";
        rows[3] += " ██████ ";
        rows[4] += "      ██";
        rows[5] += "      ██";
        rows[6] += " ██████ ";
        break;
      case '4':
        rows[0] += "██   ██";
        rows[1] += "██   ██";
        rows[2] += "██   ██";
        rows[3] += "███████";
        rows[4] += "     ██";
        rows[5] += "     ██";
        rows[6] += "     ██";
        break;
      case '5':
        rows[0] += "███████";
        rows[1] += "██      ";
        rows[2] += "██      ";
        rows[3] += "███████ ";
        rows[4] += "      ██";
        rows[5] += "      ██";
        rows[6] += "███████ ";
        break;
      case '6':
        rows[0] += " ██████ ";
        rows[1] += "██      ";
        rows[2] += "██      ";
        rows[3] += "███████ ";
        rows[4] += "██   ██";
        rows[5] += "██   ██";
        rows[6] += " ██████ ";
        break;
      case '7':
        rows[0] += "████████";
        rows[1] += "      ██";
        rows[2] += "     ██ ";
        rows[3] += "    ██  ";
        rows[4] += "   ██   ";
        rows[5] += "  ██    ";
        rows[6] += " ██     ";
        break;
      case '8':
        rows[0] += " ██████ ";
        rows[1] += "██   ██";
        rows[2] += "██   ██";
        rows[3] += " ██████ ";
        rows[4] += "██   ██";
        rows[5] += "██   ██";
        rows[6] += " ██████ ";
        break;
      case '9':
        rows[0] += " ██████ ";
        rows[1] += "██   ██";
        rows[2] += "██   ██";
        rows[3] += " ███████";
        rows[4] += "      ██";
        rows[5] += "      ██";
        rows[6] += " ██████ ";
        break;
      case ' ':
        rows[0] += "        ";
        rows[1] += "        ";
        rows[2] += "        ";
        rows[3] += "        ";
        rows[4] += "        ";
        rows[5] += "        ";
        rows[6] += "        ";
        break;
      default:
        rows[0] += "  ???   ";
        rows[1] += "  ???   ";
        rows[2] += "  ???   ";
        rows[3] += "  ???   ";
        rows[4] += "  ???   ";
        rows[5] += "  ???   ";
        rows[6] += "  ???   ";
    }
    rows[0] += " ";
    rows[1] += " ";
    rows[2] += " ";
    rows[3] += " ";
    rows[4] += " ";
    rows[5] += " ";
    rows[6] += " ";
  }
  
  return rows.join('\n');
}

/* ===================================================================
   GLITCH EFFECT
=================================================================== */

function cmdGlitch() {
  sendSystemLine(`${getNickname()} предизвика glitch.`);
  sendGlobalEffect("glitch");
}

/* ===================================================================
   RAINBOW TEXT
=================================================================== */

function rainbowText(cmd) {
  let text = cmd.substring(8).trim();
  if (!text) return "Usage: /rainbow <text>";

  text = text.replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const colors = ["red", "orange", "yellow", "green", "cyan", "blue", "purple"];
  let out = "";

  for (let i = 0; i < text.length; i++) {
    const c = colors[i % colors.length];
    // Използваме <font> вместо <span>
    out += `<font color="${c}">${text[i]}</font>`;
  }

  sendSystemLine(out);
  return `🌈 ${out}`;
}

/* ===================================================================
   8BALL
=================================================================== */

function eightBall(cmd) {
  const question = cmd.substring(6).trim() || "Без въпрос";

  const answers = [
    "Със сигурност.",
    "Определено е така.",
    "Без съмнение.",
    "Да, абсолютно.",
    "Можеш да разчиташ на това.",
    "Както го виждам, да.",
    "Най-вероятно.",
    "Изглежда добре.",
    "Да.",
    "Знаците сочат към да.",
    "Опитай пак.",
    "Попитай отново по-късно.",
    "По-добре да не ти казвам сега.",
    "Не мога да предвидя сега.",
    "Концентрирай се и попитай пак.",
    "Не разчитай на това.",
    "Моят отговор е не.",
    "Моите източници казват не.",
    "Изглежда зле.",
    "Много малко вероятно."
  ];

  const answer = answers[Math.floor(Math.random() * answers.length)];

  sendSystemLine(`[8BALL]\nВъпрос: "${question}"\nОтговор: ${answer}`);
  return "8ball answered.";
}

/* ===================================================================
   ROLL DICE
=================================================================== */

function rollDice() {
  const n = Math.floor(Math.random() * 6) + 1;
  sendSystemLine(`${getNickname()} хвърли зара → ${n}`);
  return "Dice rolled.";
}

/* ===================================================================
   COIN FLIP
=================================================================== */

function flipCoin() {
  const result = Math.random() < 0.5 ? "Ези" : "Тура";
  sendSystemLine(`${getNickname()} хвърли монета → ${result}`);
  return "Coin flipped.";
}

/* ===================================================================
   HACK POPUP
=================================================================== */

function cmdHack(cmd) {
  const target = cmd.split(" ")[1];
  if (!target) return sendSystemLine("Usage: /hack <nick>");

  sendSystemLine(`${getNickname()} хакна ${target}.`);
  sendGlobalEffect("hack", target);
}

/* ===================================================================
   HTML INJECTION COMMAND
=================================================================== */

function cmdHtml(cmd) {
  const raw = cmd.substring(5).trim();
  if (!raw) return "Usage: /html <html code>";

  if (isDangerousHtml(raw)) {
    sendSystemLine("Добър опит.");
    return "HTML blocked.";
  }

  const safe = sanitizeHtml(raw);
  sendSystemLine(`&lt;${getNickname()}&gt; HTML inject: ${safe}`);
  return "HTML inject payload parsed and sent.";
}