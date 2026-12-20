/**
 * 把仓库里的 audio/*.json 离线音频数据内联进 index.html。
 *
 * 背景：speech.js 通过 <script type="application/json" id="ef-audio-*"> 读取这些 JSON，
 * 这样单文件部署（GitHub Pages）也能离线朗读，不依赖系统语音。
 *
 * 运行：node scripts/build-audio.mjs
 * 生成：index.html 中 6 个 script 标签的 JSON 内容（由 manifest 追踪）。
 */
import { readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const audioDir = path.join(root, 'audio');
const htmlPath = path.join(root, 'index.html');

/** 标签 id -> 音频文件名（顺序无关） */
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

async function readJson(file) {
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
  return { raw: escapeJsonForScript(JSON.stringify(JSON.parse(raw))), size: info.size };
}

function replaceTag(html, id, json) {
  const tagRe = new RegExp(
    `<script type="application/json" id="${id}"[^>]*>[\\s\\S]*?</script>`,
  );
  if (!tagRe.test(html)) {
    throw new Error(`index.html 里找不到 <script id="${id}"> 标签，请先检查 index.html`);
  }
  return html.replace(
    tagRe,
    `<script type="application/json" id="${id}" data-audio="${id}">${json}</script>`,
  );
}

async function main() {
  let html = await readFile(htmlPath, 'utf8');
  let total = 0;
  for (const [id, file] of AUDIO_FILES) {
    const { raw, size } = await readJson(file);
    total += size;
    html = replaceTag(html, id, raw);
  }
  await writeFile(htmlPath, html, 'utf8');
  console.log(`已内联 ${AUDIO_FILES.length} 个音频数据文件，共 ${(total / 1024 / 1024).toFixed(1)} MB`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
