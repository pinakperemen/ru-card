/**
 * 离线音频数据内联工具（可选步骤，默认不执行）。
 *
 * 背景：speech.js 通过 <script type="application/json" id="ef-audio-*"> 读取
 * audio/*.json。在单文件部署（把整个 App 塞进一个 HTML）时才需要内联；
 * 常规 Vite 构建 + GitHub Pages 不需要，页面里没有这些数据时会退回系统语音。
 *
 * 默认（不带参数）会**恢复** index.html 为空标签，避免把 68MB 数据带进 git。
 * 带 --inline 才会把 audio/*.json 写进 index.html（本地单文件分发用）。
 *
 * 运行：
 *   node scripts/build-audio.mjs            # 还原空标签（安全，默认）
 *   node scripts/build-audio.mjs --inline   # 内联音频数据（生成大 HTML，勿提交）
 */
import { readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const audioDir = path.join(root, 'audio');
const htmlPath = path.join(root, 'index.html');

const AUDIO_FILES = [
  ['ef-audio-index', 'index.json'],
  ['ef-audio-alphabet', 'alphabet.json'],
  ['ef-audio-words', 'words.json'],
  ['ef-audio-grammar', 'grammar.json'],
  ['ef-audio-examples', 'examples.json'],
  ['ef-audio-readings', 'readings.json'],
];

/** 避免 JSON 里的字符串提前闭合 <script> 标签 */
function escapeJsonForScript(json) {
  return json.replace(/</g, '\\u003c');
}

function tagRegex(id) {
  return new RegExp(
    `<script type="application/json" id="${id}"[^>]*>[\\s\\S]*?</script>`,
  );
}

function emptyTag(id, file) {
  return `<script type="application/json" id="${id}" data-audio="${file}"></script>`;
}

async function readAudio(file) {
  const full = path.join(audioDir, file);
  let info;
  try {
    info = await stat(full);
  } catch {
    throw new Error(`缺少音频数据文件: audio/${file}`);
  }
  if (info.size > 64 * 1024 * 1024) {
    throw new Error(`audio/${file} 过大 (${info.size} bytes)，请确认不是误放的文件`);
  }
  const raw = await readFile(full, 'utf8');
  return escapeJsonForScript(JSON.stringify(JSON.parse(raw)));
}

async function main() {
  const inline = process.argv.includes('--inline');
  let html = await readFile(htmlPath, 'utf8');
  for (const [id, file] of AUDIO_FILES) {
    const re = tagRegex(id);
    if (!re.test(html)) {
      throw new Error(`index.html 里找不到 <script id="${id}"> 标签，请先检查 index.html`);
    }
    if (!inline) {
      html = html.replace(re, emptyTag(id, file));
    } else {
      const json = await readAudio(file);
      const tag = emptyTag(id, file).replace('></script>', `>${json}</script>`);
      html = html.replace(re, () => tag);
    }
  }
  await writeFile(htmlPath, html, 'utf8');
  if (inline) {
    console.log(`已内联 ${AUDIO_FILES.length} 个音频数据文件到 index.html`);
    console.log('注意：内联后的 index.html 很大，请勿提交；提交前运行 npm run build:audio 还原。');
  } else {
    console.log('已还原 index.html 为空音频标签（不内联数据）');
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
