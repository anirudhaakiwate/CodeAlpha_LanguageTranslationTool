const sourceText     = document.getElementById("sourceText");
const outputArea     = document.getElementById("outputArea");
const sourceLang     = document.getElementById("sourceLang");
const targetLang     = document.getElementById("targetLang");
const translateBtn   = document.getElementById("translateBtn");
const swapBtn        = document.getElementById("swapBtn");
const clearBtn       = document.getElementById("clearBtn");
const copyBtn        = document.getElementById("copyBtn");
const speakSrcBtn    = document.getElementById("speakSourceBtn");
const speakTgtBtn    = document.getElementById("speakTargetBtn");
const charCount      = document.getElementById("charCount");
const loadingBar     = document.getElementById("loadingBar");
const errorBox       = document.getElementById("errorBox");
const targetFooter   = document.getElementById("targetFooter");
const translationMeta= document.getElementById("translationMeta");
const exampleChips   = document.querySelectorAll(".example-chip");

let lastTranslation  = "";

sourceText.addEventListener("input", () => {
  const len = sourceText.value.length;
  charCount.textContent = `${len} / 5000`;
  charCount.style.color = len > 4500 ? "#ff6b6b" : "var(--muted)";
});

translateBtn.addEventListener("click", runTranslation);
sourceText.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.key === "Enter") runTranslation();
});

async function runTranslation() {
  const text = sourceText.value.trim();
  if (!text) { showError("Please enter some text to translate."); return; }

  hideError();
  setLoading(true);
  outputArea.innerHTML = `<span class="placeholder-msg">Translating…</span>`;
  copyBtn.disabled = true;
  speakTgtBtn.disabled = true;
  targetFooter.style.display = "none";

  try {
    const res = await fetch("/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        source_lang: sourceLang.value,
        target_lang: targetLang.value,
      }),
    });
    const data = await res.json();

    if (!res.ok || data.error) {
      showError(data.error || "Translation failed. Please try again.");
      outputArea.innerHTML = `<span class="placeholder-msg">Translation failed.</span>`;
      return;
    }

    lastTranslation = data.translated_text;
    outputArea.innerHTML = `<span class="translated-result">${escapeHtml(data.translated_text)}</span>`;
    copyBtn.disabled = false;
    speakTgtBtn.disabled = false;

    const srcName = sourceLang.options[sourceLang.selectedIndex].text;
    const tgtName = targetLang.options[targetLang.selectedIndex].text;
    translationMeta.textContent = `${srcName} → ${tgtName} · ${data.char_count} characters`;
    targetFooter.style.display = "flex";

  } catch (err) {
    showError("Network error. Make sure the app is running.");
    outputArea.innerHTML = `<span class="placeholder-msg">Could not reach server.</span>`;
  } finally {
    setLoading(false);
  }
}

swapBtn.addEventListener("click", () => {
  const srcVal = sourceLang.value;
  const tgtVal = targetLang.value;

  if (srcVal === "auto") {
    showError("Cannot swap when source is Auto Detect. Please select a specific language first.");
    return;
  }

  for (let opt of sourceLang.options) {
    if (opt.value === tgtVal) { opt.selected = true; break; }
  }
  for (let opt of targetLang.options) {
    if (opt.value === srcVal) { opt.selected = true; break; }
  }

  if (lastTranslation) {
    sourceText.value = lastTranslation;
    sourceText.dispatchEvent(new Event("input"));
    outputArea.innerHTML = `<span class="placeholder-msg">Click Translate to continue…</span>`;
    lastTranslation = "";
    copyBtn.disabled = true;
    speakTgtBtn.disabled = true;
  }
});

clearBtn.addEventListener("click", () => {
  sourceText.value = "";
  outputArea.innerHTML = `<span class="placeholder-msg">Your translation will appear here…</span>`;
  lastTranslation = "";
  charCount.textContent = "0 / 5000";
  charCount.style.color = "var(--muted)";
  copyBtn.disabled = true;
  speakTgtBtn.disabled = true;
  targetFooter.style.display = "none";
  hideError();
  sourceText.focus();
});

copyBtn.addEventListener("click", async () => {
  if (!lastTranslation) return;
  try {
    await navigator.clipboard.writeText(lastTranslation);
    const original = copyBtn.textContent;
    copyBtn.textContent = "✅ Copied!";
    copyBtn.style.borderColor = "var(--teal)";
    copyBtn.style.color = "var(--teal)";
    setTimeout(() => {
      copyBtn.textContent = original;
      copyBtn.style.borderColor = "";
      copyBtn.style.color = "";
    }, 2000);
  } catch {
    showError("Could not copy to clipboard.");
  }
});

speakSrcBtn.addEventListener("click", () => {
  speak(sourceText.value, sourceLang.value === "auto" ? "en" : sourceLang.value);
});
speakTgtBtn.addEventListener("click", () => {
  speak(lastTranslation, targetLang.value);
});

function speak(text, langCode) {
  if (!text || !window.speechSynthesis) {
    showError("Text-to-speech is not supported in your browser.");
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = langCode;
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

exampleChips.forEach(chip => {
  chip.addEventListener("click", () => {
    const text = chip.dataset.text;
    const src  = chip.dataset.src;
    const tgt  = chip.dataset.tgt;

    sourceText.value = text;
    sourceText.dispatchEvent(new Event("input"));

    for (let opt of sourceLang.options) {
      if (opt.value === src) { opt.selected = true; break; }
    }
    for (let opt of targetLang.options) {
      if (opt.value === tgt) { opt.selected = true; break; }
    }

    runTranslation();
  });
});

function setLoading(on) {
  loadingBar.classList.toggle("active", on);
  translateBtn.disabled = on;
  if (!on) {
    translateBtn.innerHTML = `<span class="btn-icon">⚡</span> Translate`;
  } else {
    translateBtn.textContent = "Translating…";
  }
}

function showError(msg) {
  errorBox.textContent = "⚠️ " + msg;
  errorBox.style.display = "block";
}

function hideError() {
  errorBox.style.display = "none";
  errorBox.textContent = "";
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}