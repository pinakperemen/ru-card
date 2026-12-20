# ru-card

俄语单词卡 —— 一个可以离线使用的俄语学习 Web 应用，包含 3001 个俄语词、170 张语法卡，以及阅读、朗读、变形、造句等练习。

## 主要功能

- **单词卡**：3001 个俄语词，5 层 × 600 词，100 天、每天 30 词，带重音、释义、例句、变形、体、支配、反身信息。
- **语法**：170 张语法卡（A1–B2），含介词表、变格、变位、动词支配、`-ся`、B2 句法。
- **阅读**：8 篇俄语阅读，正文标出生词，篇末「生词 / 语法」栏目，支持朗读与暂停。
- **练习**：变形、句子、造句、听力、独立小测、错题本、记忆曲线。
- **进度**：学习进度、连续天数、记住率、进度导出 / 导入。
- **离线朗读**：内置音频数据（`audio/*.json`），无系统语音时也可朗读。

## 技术栈

| 类别 | 技术 |
| --- | --- |
| 界面 | React 18（JSX，JSX 组件在根目录） |
| 构建 | Vite 7 + @vitejs/plugin-react |
| 样式 | 手写 CSS（`style.css`） |
| 数据 | 纯 JS 模块（`tiers/`、`audio/`） |
| 部署 | GitHub Pages（GitHub Actions 自动构建） |

## 目录结构

```
ru-card/
├── index.html            # Vite 入口
├── src/main.jsx          # React 挂载入口
├── App.jsx               # 主界面 / tab / 主题
├── Study.jsx  Browse.jsx  Grammar.jsx  Reading.jsx  ...
├── style.css             # 全部样式
├── version.js / VERSION.md
├── app.json              # 应用配置与版本
├── words.js  tiers/      # 词库（3001 词）
├── grammar.js  prepositions.js  grammar-levels.js ...
├── forms.js  aspect-forms.js  reflexive.js ...
├── audio/*.json          # 离线音频数据
├── scripts/              # 构建 / 检查脚本
├── vite.config.js
└── .github/workflows/    # GitHub Actions
```

## 环境要求

- Node.js **>= 22.12.0**
- npm（随 Node 提供）

## 本地开发

```bash
npm install
npm run dev
```

默认地址：`http://localhost:5173/ru-card/`（本地开发时 `base` 为 `/ru-card/`；如需根路径可用 `BASE=/` 启动）。

## 检查与构建

```bash
npm run check     # 静态检查：import 解析、音频数据、index.html 标签
npm run build     # 生产构建，输出到 dist/
npm run preview   # 本地预览构建产物
```

## 部署（GitHub Pages）

`main` 分支每次推送（以及 Actions 页面手动触发）都会：

1. `npm ci` 按 `package-lock.json` 精确安装依赖；
2. `npm run check` 静态检查；
3. `npm run build` 构建静态站；
4. 上传 artifact 并部署到 GitHub Pages。

站点地址：`https://pinakperemen.github.io/ru-card/`

`vite.config.js` 的 `base` 已设为 `/ru-card/`，与 Pages 子路径一致，避免资源 404。首次启用需要在仓库 Settings → Pages 里把 **Source 设为 GitHub Actions**。

## 版本号规则

版本号是「日期样式」的版本号，不是真实日期：每发布一版 +1 天（`fevralya 19` → 下一版）。当前版本为 **fevralya 19**，见 `version.js` 与 `VERSION.md`。

## 许可证

**尚未确定。** 仓库目前没有 `LICENSE` 文件。许可证的选择需要仓库所有者决定，添加前请先确认。

## 参考

- [HANDOVER.md](HANDOVER.md) — 交接说明
- [VERSION.md](VERSION.md) — 版本规则与记录
