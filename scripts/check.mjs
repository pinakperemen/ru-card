/**
 * 轻量静态检查：
 *  - 所有相对 import 的本地模块文件都存在
 *  - audio/ 下音频数据文件齐全
 *  - index.html 里 6 个 ef-audio-* 标签都存在
 *  - 不扫描 node_modules / dist
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git']);

async function walk(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      await walk(path.join(dir, entry.name), out);
    } else if (/\.(?:js|jsx|mjs|css)$/.test(entry.name)) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

const errors = [];

// 1) 相对 import 都能解析到文件
const importRe = /from\s+['"](\.{1,2}\/[^'"]+)['"]/g;
for (const file of await walk(root)) {
  if (!/\.(?:js|jsx|mjs)$/.test(file)) continue;
  const text = await readFile(file, 'utf8');
  for (const match of text.matchAll(importRe)) {
    const target = path.resolve(path.dirname(file), match[1]);
    if (!(await exists(target)) && !(await exists(`${target}.js`)) && !(await exists(`${target}.jsx`))) {
      errors.push(`${path.relative(root, file)}: 找不到 import 目标 ${match[1]}`);
    }
  }
}

// 2) 音频数据文件
const AUDIO_FILES = [
  'index.json',
  'alphabet.json',
  'words.json',
  'grammar.json',
  'examples.json',
  'readings.json',
];
for (const file of AUDIO_FILES) {
  if (!(await exists(path.join(root, 'audio', file)))) {
    errors.push(`缺少 audio/${file}`);
  }
}

// 3) index.html 的 ef-audio-* 标签
const html = await readFile(path.join(root, 'index.html'), 'utf8');
for (const [id] of [
  ['ef-audio-index'],
  ['ef-audio-alphabet'],
  ['ef-audio-words'],
  ['ef-audio-grammar'],
  ['ef-audio-examples'],
  ['ef-audio-readings'],
]) {
  if (!html.includes(`id="${id}"`)) errors.push(`index.html 缺少标签 id="${id}"`);
}

if (errors.length) {
  console.error(`检查失败 (${errors.length} 项):`);
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}
console.log('检查通过：相对 import、音频数据、index.html 标签均正常');
