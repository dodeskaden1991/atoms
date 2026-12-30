/* ==========================================================
   NICKNAME SYSTEM
========================================================== */

function generateRandomNick() {
  const random = Math.random().toString(36).substring(2, 7).toUpperCase();
  return "Anonymous-" + random;
}

function getNickname() {
  let nick = localStorage.getItem("nickname");

  if (!nick) {
    nick = generateRandomNick();
    localStorage.setItem("nickname", nick);
  }

  return nick;
}

function setNickname(newNick) {
  localStorage.setItem("nickname", newNick);
  updatePrompt();
}

/* ==========================================================
   TERMINAL PROMPT
========================================================== */

function updatePrompt() {
  const nick = getNickname();
  const prompt = document.getElementById("terminalPrompt");
  if (!prompt) return;

  let mode = JSON.parse(localStorage.getItem("atmos_mode")) || { isActive: false, type: "", target: "" };
  let promptText = `${nick}@atmos:~$ `;

  if (mode.isActive) {
    if (mode.type === "chat") promptText = `${nick}@atmos[CHAT]:~$ `;
    if (mode.type === "su") promptText = `${nick}@atmos[SU:${mode.target}]:~$ `;
    if (mode.type === "room") promptText = `${nick}@atmos[ROOM:${mode.target}]:~$ `;
  }

  prompt.textContent = promptText;
}

/* ==========================================================
   THEME SYSTEM
========================================================== */

function applySavedTheme() {
  const saved = localStorage.getItem("theme");

  if (saved === "light") {
    document.body.classList.remove("dark");
    document.body.classList.add("light");
  } else {
    document.body.classList.remove("light");
    document.body.classList.add("dark");
  }
}

function setTheme(mode) {
  if (mode === "light") {
    document.body.classList.remove("dark");
    document.body.classList.add("light");
    localStorage.setItem("theme", "light");
  } else {
    document.body.classList.remove("light");
    document.body.classList.add("dark");
    localStorage.setItem("theme", "dark");
  }
}

/* ==========================================================
   MUSIC BACKEND (NO UI)
========================================================== */

const stations = [
  { name: "Radio Tangra (BG)", url: "https://restreamer.radiotangra.com/Tangra-high" },
  { name: "Power FM (BG)", url: "https://lounge.powerfm.bg:28001/live" },
  { name: "Energy (BG)", url: "http://play.global.audio:443/nrj.opus" },
  { name: "Radio 1 (BG)", url: "http://play.global.audio:8000/radio1.opus" },
  { name: "Psy Trance", url: "https://radio.mugadavanje.rs/listen/mugadavanje/mugadavanje" }
];

function playStation(url) {
  const audio = document.getElementById("audioPlayer");
  if (!audio) return;
  audio.src = url;
  audio.play();
}

function pauseMusic() {
  const audio = document.getElementById("audioPlayer");
  if (audio) audio.pause();
}

/* ==========================================================
   INIT & AUDIO UNLOCK FOR WEBVIEW
========================================================== */

let audioUnlocked = false;

function unlockWebViewAudio() {
  if (audioUnlocked) return;
  
  if (window.speechSynthesis) {
    const dummy = new SpeechSynthesisUtterance("");
    dummy.volume = 0;
    window.speechSynthesis.speak(dummy);
  }
  
  audioUnlocked = true;
  document.removeEventListener("touchstart", unlockWebViewAudio);
  document.removeEventListener("click", unlockWebViewAudio);
}

function initAtmos() {
  applySavedTheme();
  updatePrompt();
  listenForGlobalEffects();
  
  document.addEventListener("touchstart", unlockWebViewAudio);
  document.addEventListener("click", unlockWebViewAudio);
}

document.addEventListener("DOMContentLoaded", initAtmos);

/* ==========================================================
   GLOBAL EFFECTS (FIREBASE)
========================================================== */

function sendGlobalEffect(name, payload = null) {
  if (typeof db === "undefined") return;
  db.ref("atmos_effects").push({
    name: name,
    payload: payload,
    timestamp: Date.now()
  });
}

function listenForGlobalEffects() {
  if (typeof db === "undefined") return;
  db.ref("atmos_effects")
    .limitToLast(1)
    .on("child_added", snapshot => {
      const effect = snapshot.val();
      if (!effect) return;

      triggerEffect(effect.name, effect.payload);
      snapshot.ref.remove();
    });
}

function triggerEffect(name, payload) {
  switch (name) {
    case "matrix":
      triggerMatrixRain();
      break;
    case "glitch":
      triggerGlitchOverlay();
      break;
    case "kick":
      triggerKickPopup(payload);
      break;
    case "hack":
      triggerHackPopup(payload);
      break;
    case "marvin":
      triggerMarvinDepression(payload);
      break;
    case "radio_greeting":
      triggerRadioGreetingPopup(payload);
      break;
  }
}

/* ==========================================================
 pop up radio        *
 ========================================================== */

function triggerRadioGreetingPopup(payload) {
  if (!payload) return;
  const box = document.createElement("div");
  box.style.cssText = `
  position: fixed; top: 20px; right: 20px; z-index: 99999;
  background: #0d1117; border: 1px solid #00ff88; border-radius: 10px;
  padding: 16px 20px; max-width: 340px; color: #e6edf3;
  box-shadow: 0 0 25px rgba(0, 255, 136, 0.35);
  font-family: monospace; animation: fadeIn 0.3s ease;
  `;
  box.innerHTML = `
  <div style="color:#00ff88; font-weight:bold; font-size:13px; margin-bottom:6px;">
  📻 ПОЗДРАВ В ЕФИРА НА ATMOS RADIO
  </div>
  <div style="font-size:14px; margin-bottom:4px;">
  <b>От:</b> ${payload.sender || "Слушател"}
  </div>
  <div style="font-size:13px; color:#00ff88; margin-bottom:6px;">
  🎵 ${payload.track || ""}
  </div>
  ${payload.message ? `<div style="font-size:13px; font-style:italic; color:#8b949e;">"${payload.message}"</div>` : ""}
  `;
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 12000);
}

/* ==========================================================
   MARVIN DEPRESSION & VOICE ENGINE (WEBVIEW HYBRID)
========================================================== */

let lastProcessedQuote = "";
let lastProcessedTime = 0;

function triggerMarvinDepression(quote) {
    const now = Date.now();
    if (quote === lastProcessedQuote && (now - lastProcessedTime < 1500)) {
        return;
    }
    lastProcessedQuote = quote;
    lastProcessedTime = now;

    if (typeof appendMessage === "function") {
        appendMessage(`\n<span style="color: #8c8c8c; font-weight: bold;">[MARVIN AI]: ${quote}</span>\n`, false, false);
    }

    speakMarvinQuote(quote);

    document.body.classList.add("marvin-depression");
    setTimeout(function() {
        document.body.classList.remove("marvin-depression");
    }, 5000);
}

async function speakMarvinQuote(quote) {
    try {
        if (window.speechSynthesis) {
            window.speechSynthesis.cancel();
            let voices = window.speechSynthesis.getVoices();
            
            if (!voices || voices.length === 0) {
                await new Promise((resolve) => {
                    let attempts = 0;
                    const interval = setInterval(() => {
                        voices = window.speechSynthesis.getVoices();
                        attempts++;
                        if ((voices && voices.length > 0) || attempts > 10) {
                            clearInterval(interval);
                            resolve();
                        }
                    }, 100);
                });
            }
            
            if (voices && voices.length > 0) {
                const utterance = new SpeechSynthesisUtterance(quote);
                utterance.lang = 'en-US';
                utterance.pitch = 0.3;
                utterance.rate = 0.7;
                utterance.volume = 1;
                
                const googleVoice = voices.find(v => 
                    v.name && (v.name.toLowerCase().includes('google') || v.lang.startsWith('en'))
                );
                if (googleVoice) utterance.voice = googleVoice;
                
                window.speechSynthesis.speak(utterance);
                return;
            }
        }
        
        if (typeof responsiveVoice === 'undefined') {
            await loadResponsiveVoice(quote);
        }
        
        if (typeof responsiveVoice !== 'undefined') {
            responsiveVoice.speak(quote, "UK English Male", { rate: 0.8, pitch: 0.5, volume: 1 });
        } else {
            loadFallbackVoice(quote);
        }
        
    } catch(e) {
        console.log("[MARVIN] Voice Error:", e);
        loadFallbackVoice(quote);
    }
}

function loadResponsiveVoice(quote) {
    return new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = 'https://code.responsivevoice.org/responsivevoice.js?key=7VrJN4OW';
        script.onload = () => setTimeout(resolve, 500);
        script.onerror = () => {
            if (quote) loadFallbackVoice(quote);
            resolve();
        };
        document.head.appendChild(script);
    });
}

function loadFallbackVoice(quote) {
    try {
        const audio = document.createElement('audio');
        audio.style.display = 'none';
        document.body.appendChild(audio);
        
        const encodedText = encodeURIComponent(quote);
        audio.src = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodedText}&tl=en&client=tw-ob`;
        
        audio.play().catch(() => tryFallbackSpeech(quote));
        audio.onended = () => audio.remove();
    } catch(e) {
        tryFallbackSpeech(quote);
    }
}

function tryFallbackSpeech(quote) {
    if (window.speechSynthesis) {
        try {
            const utterance = new SpeechSynthesisUtterance(quote);
            utterance.lang = 'en-US';
            utterance.pitch = 0.3;
            utterance.rate = 0.7;
            window.speechSynthesis.speak(utterance);
        } catch(e) {}
    }
}

if (window.speechSynthesis) {
  window.speechSynthesis.getVoices();
  if (window.speechSynthesis.addEventListener) {
    window.speechSynthesis.addEventListener("voiceschanged", () => {
      window.speechSynthesis.getVoices();
    });
  }
}

/* ==========================================================
   WEBVIEW LAYER REPAIR — форсира пре-композиране
   ========================================================== */
function forceAtmosRepaint() {
  void document.body.offsetHeight;

  const targets = [
    document.getElementById('messages'),
    document.getElementById('chatArea'),
    document.getElementById('appLayout'),
    document.getElementById('sidebar')     // ← ДОБАВЕНО
  ];

  targets.forEach(function(el) {
    if (!el) return;
    const prevTransform = el.style.transform;
    const prevWillChange = el.style.willChange;
    el.style.willChange = 'transform';
    el.style.transform = 'translateZ(0)';
    void el.offsetHeight;
    el.style.transform = prevTransform;
    el.style.willChange = prevWillChange;
  });

  const messages = document.getElementById('messages');
  if (messages) {
    const st = messages.scrollTop;
    messages.scrollTop = st + 1;
    messages.scrollTop = st;
  }

  // ✅ НОВО: форсирай пълно пре-композиране на целия viewport
  const root = document.documentElement;
  const prevRootTransform = root.style.transform;
  root.style.transform = 'translateZ(0)';
  void root.offsetHeight;
  root.style.transform = prevRootTransform;

  requestAnimationFrame(function() {
    void document.body.offsetHeight;
  });
}


/* ==========================================================
   MATRIX RAIN
========================================================= */

function triggerMatrixRain() {
  if (document.getElementById("matrixCanvas")) return;

  const canvas = document.createElement("canvas");
  canvas.id = "matrixCanvas";
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const letters = "ｱｧｶｻﾀﾅﾊﾏﾔﾗﾜ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const size = 16;
  const columns = canvas.width / size;
  const drops = Array(Math.floor(columns)).fill(1);

  let active = true;

  function draw() {
    if (!active) return;

    ctx.fillStyle = "rgba(0, 0, 0, 0.05)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#0F0";
    ctx.font = size + "px monospace";

    for (let i = 0; i < drops.length; i++) {
      const char = letters[Math.floor(Math.random() * letters.length)];
      ctx.fillText(char, i * size, drops[i] * size);

      if (drops[i] * size > canvas.height && Math.random() > 0.95) {
        drops[i] = 0;
      }
      drops[i]++;
    }

    requestAnimationFrame(draw);
  }

  draw();

  setTimeout(() => {
    active = false;
    canvas.remove();
    forceAtmosRepaint();
  }, 5000);
}

/* ==========================================================
   GLITCH & POPUPS
========================================================== */

/* ==========================================================
   GLITCH & POPUPS (ФИКС ЗА МОДЕРЕН UI)
========================================================== */

function triggerGlitchOverlay() {
  // Премахваме стар overlay ако има
  const old = document.querySelector('.glitchOverlay');
  if (old) old.remove();
  
  const overlay = document.createElement("div");
  overlay.className = "glitchOverlay";
  overlay.style.position = "fixed";
  overlay.style.top = "0";
  overlay.style.left = "0";
  overlay.style.width = "100vw";
  overlay.style.height = "100vh";
  overlay.style.zIndex = "999999";
  overlay.style.pointerEvents = "none";
  overlay.style.animation = "glitchFlash 0.6s ease-out";
  document.body.appendChild(overlay);

  setTimeout(() => {
    if (overlay && overlay.parentNode) overlay.remove();
    forceAtmosRepaint();
  }, 700);
}

function triggerKickPopup(target) {
  const myNick = typeof getNickname === 'function' ? getNickname() : '';
  if (myNick.toLowerCase() !== target.toLowerCase()) {
    // Ако не сме ние, показваме системно съобщение в чата
    if (typeof appendMessage === 'function') {
      appendMessage(`[SYSTEM] ${target} беше изритнат! 👢`, false, false);
    }
    return;
  }

  // Премахваме стар popup ако има
  const old = document.querySelector('.kickPopup');
  if (old) old.remove();

  const popup = document.createElement("div");
  popup.className = "kickPopup";
  popup.textContent = "👢 YOU WERE KICKED!";
  popup.style.position = "fixed";
  popup.style.top = "50%";
  popup.style.left = "50%";
  popup.style.transform = "translate(-50%, -50%) scale(0)";
  popup.style.zIndex = "999999";
  popup.style.fontSize = "clamp(2rem, 6vw, 4rem)";
  popup.style.fontWeight = "900";
  popup.style.textAlign = "center";
  popup.style.padding = "30px 50px";
  popup.style.borderRadius = "16px";
  popup.style.color = "#ff4444";
  popup.style.background = "rgba(0,0,0,0.85)";
  popup.style.border = "4px solid #ff4444";
  popup.style.boxShadow = "0 0 60px rgba(255,68,68,0.5)";
  popup.style.animation = "popupBoom 2.5s ease-out forwards";
  popup.style.pointerEvents = "none";
  document.body.appendChild(popup);

  setTimeout(() => {
    if (popup && popup.parentNode) popup.remove();
    forceAtmosRepaint();
  }, 2600);
}

function triggerHackPopup(target) {
  const myNick = typeof getNickname === 'function' ? getNickname() : '';
  if (myNick.toLowerCase() !== target.toLowerCase()) {
    if (typeof appendMessage === 'function') {
      appendMessage(`[SYSTEM] ${target} беше хакнат! 💻`, false, false);
    }
    return;
  }

  const old = document.querySelector('.hackPopup');
  if (old) old.remove();

  const popup = document.createElement("div");
  popup.className = "hackPopup";
  popup.textContent = "💻 HACKED!";
  popup.style.position = "fixed";
  popup.style.top = "50%";
  popup.style.left = "50%";
  popup.style.transform = "translate(-50%, -50%) scale(0)";
  popup.style.zIndex = "999999";
  popup.style.fontSize = "clamp(2rem, 6vw, 4rem)";
  popup.style.fontWeight = "900";
  popup.style.textAlign = "center";
  popup.style.padding = "30px 50px";
  popup.style.borderRadius = "16px";
  popup.style.color = "#00ff44";
  popup.style.background = "rgba(0,0,0,0.85)";
  popup.style.border = "4px solid #00ff44";
  popup.style.boxShadow = "0 0 60px rgba(0,255,68,0.5)";
  popup.style.animation = "popupBoom 2.5s ease-out forwards";
  popup.style.pointerEvents = "none";
  document.body.appendChild(popup);

  setTimeout(() => {
    if (popup && popup.parentNode) popup.remove();
    forceAtmosRepaint();
  }, 2600);
}

// Добавяме и анимацията динамично, ако липсва в CSS
(function ensurePopupAnimations() {
  if (!document.getElementById('popupAnimations')) {
    const style = document.createElement('style');
    style.id = 'popupAnimations';
    style.textContent = `
      @keyframes popupBoom {
        0% { transform: translate(-50%, -50%) scale(0); opacity: 0; }
        15% { transform: translate(-50%, -50%) scale(1.5); opacity: 1; }
        30% { transform: translate(-50%, -50%) scale(0.85); opacity: 1; }
        45% { transform: translate(-50%, -50%) scale(1.15); opacity: 1; }
        60% { transform: translate(-50%, -50%) scale(0.95); opacity: 1; }
        75% { transform: translate(-50%, -50%) scale(1.05); opacity: 1; }
        90% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
        100% { transform: translate(-50%, -50%) scale(1); opacity: 0; }
      }
      @keyframes glitchFlash {
        0% { background: rgba(0, 255, 0, 0.9); }
        8% { background: rgba(255, 0, 0, 0.9); }
        16% { background: rgba(0, 0, 255, 0.9); }
        25% { background: rgba(255, 255, 0, 0.9); }
        33% { background: rgba(0, 0, 0, 0.95); }
        41% { background: rgba(255, 0, 255, 0.9); }
        50% { background: rgba(0, 0, 0, 0.95); }
        58% { background: rgba(0, 255, 0, 0.6); }
        66% { background: rgba(255, 0, 0, 0.6); }
        75% { background: rgba(0, 0, 0, 0.95); }
        85% { background: rgba(0, 255, 255, 0.3); }
        100% { background: rgba(0, 0, 0, 0); }
      }
    `;
    document.head.appendChild(style);
  }
})();

/* ==========================================================
   КРИПТИРАНЕ БЕЗ РАЗДУВАНЕ (XOR 1:1)
========================================================== */

function atmosXorEncode(text, key) {
  if (!text || !key) return text;
  let result = "";

  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i);
    const keyChar = key.charCodeAt(i % key.length);
    let xorValue = charCode ^ keyChar;

    if (xorValue < 32) {
      xorValue += 0xE000;
    }

    result += String.fromCharCode(xorValue);
  }

  return result;
}

function atmosXorDecode(cipherText, key) {
  if (!cipherText || !key) return cipherText;
  let result = "";

  for (let i = 0; i < cipherText.length; i++) {
    let charCode = cipherText.charCodeAt(i);
    const keyChar = key.charCodeAt(i % key.length);

    if (charCode >= 0xE000 && charCode < 0xE020) {
      charCode -= 0xE000;
    }

    const originalCharCode = charCode ^ keyChar;
    result += String.fromCharCode(originalCharCode);
  }

  return result;
}

/* ==========================================================
   CRYPTO SECURITY LAYER (AUTOLOCK & TAB CLOSE)
========================================================== */

window.addEventListener("beforeunload", function () {
  localStorage.removeItem("crypto_key");
});

let inactivityTimer = null;
const INACTIVITY_LIMIT = 5 * 60 * 1000;

function resetInactivityTimer() {
  if (inactivityTimer) clearTimeout(inactivityTimer);
  
  inactivityTimer = setTimeout(function() {
    if (window.cryptoModeActive) {
      localStorage.removeItem("crypto_key");
      window.cryptoModeActive = false;
      document.body.classList.remove("crypto-mode");
      
      const msgElem = document.getElementById("messages");
      if (msgElem) msgElem.innerHTML = "";
      if (typeof reloadChatMessages === "function") reloadChatMessages();
      if (typeof updatePrompt === "function") updatePrompt();
      
      const termOutput = document.getElementById("terminalOutput");
      if (termOutput) {
        termOutput.innerHTML += "<br><span style='color: #ff3333;'>[SECURITY ALERT] Session expired due to 5 minutes of inactivity. Crypto key wiped.</span>";
      }
    }
  }, INACTIVITY_LIMIT);
}

window.addEventListener("mousemove", resetInactivityTimer);
window.addEventListener("keydown", resetInactivityTimer);
window.addEventListener("click", resetInactivityTimer);
window.addEventListener("touchstart", resetInactivityTimer);

resetInactivityTimer();

document.addEventListener("visibilitychange", function () {
  if (document.hidden && window.cryptoModeActive) {
    localStorage.removeItem("crypto_key");
    window.cryptoModeActive = false;
    document.body.classList.remove("crypto-mode");
    const msgElem = document.getElementById("messages");
    if (msgElem) msgElem.innerHTML = "";
    
    if (typeof reloadChatMessages === "function") reloadChatMessages();
    if (typeof updatePrompt === "function") updatePrompt();
    
    console.log("[SECURITY] Screen locked or tab hidden. Session wiped.");
  }
});

/* ==========================================================
   LINK OPENER FOR WEBVIEW
========================================================== */

window.openAtmosLink = function(url, download = false) {
  if (download) {
    const a = document.createElement('a');
    a.href = url;
    a.download = url.split('/').pop() || 'atmos_image.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } else {
    if (window.Capacitor && window.Capacitor.isNativePlatform()) {
      try {
        window.open(url, '_system');
      } catch(e) {
        window.open(url, '_blank');
      }
    } else {
      window.open(url, '_blank');
    }
  }
};

/* ==========================================================
   KEYBOARD RESIZE HANDLER — "popup simulation" fix
   ========================================================== */
(function() {
  let repaintTimer = null;
  let lastVisualHeight = window.visualViewport 
    ? window.visualViewport.height 
    : window.innerHeight;

  function simulatePopupRefresh() {
    // Ако истински popup е отворен — не правим нищо (той вече пре-композира)
    const term = document.getElementById('terminalPopup');
    const games = document.getElementById('gamesPopup');
    if ((term && term.style.display === 'flex') || 
        (games && games.style.display === 'flex')) {
      return;
    }

    // Създаваме ghost ПОП ЪП — със СЪЩАТА структура като истинските
    const ghost = document.createElement('div');
    ghost.id = 'atmosPopupGhost';
    ghost.style.cssText = [
      'position: fixed',
      'top: 0', 'left: 0',
      'width: 100%', 'height: 100%',
      'z-index: 999999',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'background: rgba(0,0,0,0.001)',
      'backdrop-filter: blur(0.5px)',
      '-webkit-backdrop-filter: blur(0.5px)',
      'pointer-events: none'
    ].join(';');

    // ВАЖНО: реално съдържание вътре. Празен ghost → WebView оптимизира.
    const inner = document.createElement('div');
    inner.style.cssText = [
      'background: rgba(0,0,0,0.001)',
      'border: 1px solid rgba(255,255,255,0.001)',
      'width: 10px',
      'height: 10px',
      'padding: 10px'
    ].join(';');
    inner.textContent = '·';   // реален текстов възел — прави слоя "истински"
    ghost.appendChild(inner);

    document.body.appendChild(ghost);
    void ghost.offsetHeight;   // force paint на ghost слоя

    // Премахваме след 2 frame-а
    requestAnimationFrame(function() {
      requestAnimationFrame(function() {
        const g = document.getElementById('atmosPopupGhost');
        if (g && g.parentNode) g.parentNode.removeChild(g);
      });
    });
  }

  function scheduleFix(delay) {
    if (repaintTimer) clearTimeout(repaintTimer);
    repaintTimer = setTimeout(simulatePopupRefresh, delay || 300);
  }
  // Експорт за външно извикване
window.atmosScheduleFix = scheduleFix;
  // Тригер 1: viewport-ът порасна → клавиатурата се затваря
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', function() {
      const h = window.visualViewport.height;
      if (h > lastVisualHeight + 80) {
        scheduleFix(250);
      }
      lastVisualHeight = h;
    });
  } else {
    window.addEventListener('resize', function() {
      const h = window.innerHeight;
      if (h > lastVisualHeight + 80) {
        scheduleFix(250);
      }
      lastVisualHeight = h;
    });
  }

  // Тригер 2: focusout (по-ранен, по-надежден)
  document.addEventListener('focusout', function(e) {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) {
      scheduleFix(400);
    }
  });
})();
