// 朗读：单文件 HTML 里用内置离线音频（audio/*.json 被 build_html 塞进页面），
// mini app 里没有内置音频时继续用系统 speechSynthesis 俄语语音。
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
let cached;

function pickVoice() {
  try {
    const voices = synth.getVoices() || [];
    cached = voices.find((v) => /^ru([-_]|$)/i.test(v.lang)) || null;
  } catch {
    cached = null;
  }
  return cached;
}

if (synth && typeof synth.addEventListener === 'function') {
  synth.addEventListener('voiceschanged', () => {
    cached = undefined;
  });
}

export const canSpeak = Boolean(synth) || (typeof document !== 'undefined' && Boolean(document.getElementById('ef-audio-index')));

function normalize(text) {
  return String(text || '')
    .normalize('NFD').replace(/\u0301/g, '').normalize('NFC')
    .replace(/\s+/g, ' ').trim();
}

/* ---------- 内置离线音频 ---------- */

let indexMap = null;
const catMaps = {};
let currentAudio = null;
let currentEnd = null;
let sharedAudio = null;
let unlocked = false;
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAABErAAABAAgAZGF0YQAAAAA=';

function getAudio() {
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = 'auto';
  }
  return sharedAudio;
}

/// iOS 上先在同一次点击里播放一个空音频，解锁同一个 audio 元素，
/// 之后 setTimeout 里的自动朗读也能播。
function unlockAudio() {
  if (unlocked || typeof document === 'undefined') return;
  unlocked = true;
  try {
    const a = getAudio();
    a.src = SILENT;
    const p = a.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch {}
}
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', unlockAudio, { capture: true, once: true });
}

function offlineIndex() {
  if (indexMap) return indexMap;
  if (typeof document === 'undefined') return null;
  const tag = document.getElementById('ef-audio-index');
  if (!tag) return null;
  try {
    indexMap = JSON.parse(tag.textContent || '{}');
  } catch {
    indexMap = {};
  }
  return indexMap;
}

function categoryMap(cat) {
  if (catMaps[cat]) return catMaps[cat];
  const tag = typeof document !== 'undefined' ? document.getElementById(`ef-audio-${cat}`) : null;
  if (!tag) { catMaps[cat] = {}; return catMaps[cat]; }
  try {
    catMaps[cat] = JSON.parse(tag.textContent || '{}');
  } catch {
    catMaps[cat] = {};
  }
  return catMaps[cat];
}

function stopAudio() {
  if (!currentAudio) return;
  try {
    currentAudio.onended = null;
    currentAudio.onerror = null;
    currentAudio.pause();
    currentAudio.removeAttribute('src');
    currentAudio.load();
  } catch {}
  currentAudio = null;
  currentEnd = null;
}

function playOffline(b64, onEnd) {
  stopAudio();
  try {
    const audio = getAudio();
    audio.src = 'data:audio/mp4;base64,' + b64;
    currentAudio = audio;
    currentEnd = typeof onEnd === 'function' ? onEnd : null;
    audio.onended = () => {
      if (currentAudio !== audio) return;
      const cb = currentEnd;
      currentAudio = null;
      currentEnd = null;
      if (cb) cb();
    };
    audio.onerror = () => {
      if (currentAudio !== audio) return;
      const cb = currentEnd;
      currentAudio = null;
      currentEnd = null;
      if (cb) cb();
    };
    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        if (currentAudio === audio) stopAudio();
      });
    }
    return true;
  } catch {
    return false;
  }
}

/* ---------- 系统语音（mini app 没有内置音频时） ---------- */

function speakSystem(text, rate = 0.85, onEnd) {
  if (!synth) return false;
  try {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ru-RU';
    u.rate = rate;
    u.pitch = 1;
    const voice = cached === undefined || cached === null ? pickVoice() : cached;
    if (voice) u.voice = voice;
    if (typeof onEnd === 'function') {
      u.onend = onEnd;
      u.onerror = onEnd;
    }
    synth.speak(u);
    return true;
  } catch {
    return false;
  }
}

/* ---------- 对外接口 ---------- */

export function speak(text, rate = 0.85, onEnd) {
  const idx = offlineIndex();
  if (idx) {
    const key = normalize(text);
    const cat = idx[key];
    if (cat) {
      const map = categoryMap(cat);
      if (map && map[key]) return playOffline(map[key], onEnd);
    }
  }
  stopAudio();
  return speakSystem(text, rate, onEnd);
}

export function pauseSpeech() {
  try {
    if (currentAudio) {
      if (currentAudio.paused) return false;
      currentAudio.pause();
      return true;
    }
    if (!synth || !synth.speaking) return false;
    synth.pause();
    return true;
  } catch {
    return false;
  }
}

export function resumeSpeech() {
  try {
    if (currentAudio) {
      if (!currentAudio.paused) return false;
      currentAudio.play();
      return true;
    }
    if (!synth || !synth.paused) return false;
    synth.resume();
    return true;
  } catch {
    return false;
  }
}

export function isSpeechPaused() {
  try {
    if (currentAudio) return Boolean(currentAudio.paused);
    return Boolean(synth?.paused);
  } catch {
    return false;
  }
}

export function hush() {
  stopAudio();
  try {
    synth?.cancel();
  } catch {}
}
