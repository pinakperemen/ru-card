// 现场合成的轻提示音：不加载音频文件，离线可用，跟着静音开关走。
let ctx;
let out;

function wake() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createGain();
      out.gain.value = 0.7;
      const comp = ctx.createDynamicsCompressor();
      out.connect(comp).connect(ctx.destination);
    }
    if (ctx.state !== 'running') {
      const resumed = ctx.resume();
      if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
    }
  } catch {}
}
for (const type of ['pointerdown', 'touchend', 'click']) {
  addEventListener(type, wake, { capture: true, passive: true });
}

function tone(freq, at, len, vol = 0.14, type = 'sine') {
  const start = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + len);
  osc.connect(gain).connect(out);
  osc.start(start);
  osc.stop(start + len + 0.03);
}

const cues = {
  flip() {
    tone(760, 0, 0.05, 0.06, 'triangle');
  },
  good() {
    tone(659.3, 0, 0.3, 0.1);
    tone(987.8, 0.07, 0.42, 0.09);
  },
  hard() {
    tone(523.3, 0, 0.24, 0.08);
  },
  again() {
    tone(233.1, 0, 0.24, 0.1, 'triangle');
    tone(196, 0.06, 0.3, 0.07, 'triangle');
  },
  finish() {
    [523.3, 659.3, 784, 1046.5].forEach((f, n) => tone(f, n * 0.085, 0.5, 0.09));
  },
};

export function play(name) {
  try {
    if (!ctx || ctx.state !== 'running') return;
    cues[name]?.();
  } catch {}
}
