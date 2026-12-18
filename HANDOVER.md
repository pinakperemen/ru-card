# 俄语单词卡 · 交接文档

最后更新：2026-12-11  
当前版本：**января 21**（版本号规则见下）  
下一次改动应记为：**января 22**

---

## 0. 一句话现状

App 主体、语法 A1–B2、介词表、阅读页、朗读暂停都已经在 App 里；  
**但 Day 4–10 的阅读文章仍然是旧的“清单式”写法，没有按“场景 + 故事”重写完**。  
Day 1–3 已重写为《Неде́ля у мо́ря》，Day 5 曾改到一半留下半句，已撤回成旧清单版。  
所以：**App 是新版，但阅读内容只完成了一部分。**

---

## 1. 项目位置

- App 源码：`/home/dsh/apps/ru-cards/`
- App 地址：`fishapp://ru-cards/`
- 检查器：
  ```bash
  node /opt/dsh/nodejs-project/skills/mini-apps/scripts/check.mjs ru-cards
  ```
- 当前检查结果：`OK (43 modules checked)`

Mini App 没有 npm / 构建步骤；React 18.3 内置，JSX 由宿主编译。  
不要新增 `package.json`、Vite、webpack。

---

## 2. 当前版本号与规则

文件：

- `version.js` → `VERSION = 'января 21'`
- `VERSION.md`
- `app.json` → `"version": "января 21"`
- `Me.jsx` → “我的 → 关于词库”显示版本

规则（用户明确要求）：

- 版本号看起来像日期，但**不是真实日期**。
- 从 `января 20` 起，**每发布一版 +1 天**：`января 21` → `января 22` → …
- 到 `января 31` 后按日历进入 `февраля 1`。
- 只有**真正完成并发布**的改动才 +1 天；半成品不要改版本号。

当前状态：

- `января 20`：阅读页、朗读暂停、语法 A1–B2、介词表、分级筛选
- `января 21`：重写 Day 1–3 阅读
- `января 22`：**留给 Day 4–10 阅读重写**

---

## 3. 最新备份

- `/home/dsh/Documents/ru-cards-backups/ru-cards-backup.zip`
- 约 1.3 MB
- 已多次导出到手机「文件」
- 备份包含 App 源码，不包含 `.build` / `.build-previous`

重新打包命令：

```bash
cd /home/dsh/apps && python3 - <<'PY'
import zipfile, os
out='/home/dsh/Documents/ru-cards-backups/ru-cards-backup.zip'
os.makedirs(os.path.dirname(out), exist_ok=True)
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
    for root, dirs, files in os.walk('ru-cards'):
        dirs[:] = [d for d in dirs if d not in ('.build','.build-previous')]
        for f in files:
            p=os.path.join(root,f)
            z.write(p, os.path.relpath(p,'.'))
print(out, os.path.getsize(out))
PY
```

导出到「文件」用 `files export` 工具。

---

## 4. App 里现在已经有什么

### 词库

- 3000 词，5 层 × 600：基础 A1、日常 A2、进阶 B1、高级 B2、文学 C1
- 100 天，每天 30 词
- 前三层共 1800 句例句
- `forms-dict.js`：1718 个 A1–B1 词的变形
- `aspect-forms.js`：150 个体对子形式
- `reflexive.js` / `reflexive-forms.js`：293 个前三层合法反身动词
- 单词卡：重音、释义、例句、朗读、变形、体、支配、反身
- 词条补充说明：`word-notes.js`
  - `год / лет`、第二前置格、不规则复数等
- 总忘本：独立练习，不写 SRS
- 句子练习：只用已学词，纯随机
- 学习进度、连续天数、记住率、重置

### 语法

- `grammar.js`：**162 张语法卡**
  - `p01`–`p68`：介词 / 变格
  - `c01`–`c25`：变格
  - `v01`–`v20`：变位 / 体
  - `g01`–`g35`：动词支配
  - `r01`–`r08`：`-ся`
  - `b01`–`b10`：B2 句法
- `prepositions.js`：**81 条 B1–B2 介词表**，按格/级别筛选 + 搜索
- `grammar-levels.js`：A1/A2/B1/B2 分级
- `Grammar.jsx`：语法页顶部级别筛选
- `grammarStore.js`：
  - `dueGrammar(state, now, level)`
  - `grammarNewIds(state, limit, level)`
  - `grammarSeen(state, level)`
- `GrammarStudy.jsx`：语法讲解 + 做题
- `GovernmentDrill.jsx`：动词支配练习
- **注意**：语法卡仍按顺序出，没有按“例句动词是否已学”过滤；用户曾抱怨 `звонить / мешать / верить` 等没学过就出现。这个需求**没有实现**。

### 阅读

- 底部 tab：**阅读**
- `reading.js`：8 篇
  - `d1-3`：Day 1–3 合并《Неде́ля у мо́ря》**已重写为场景故事**
  - `d4`：Day 4《Семья́ в го́роде》
  - `d5`：Day 5《Те́ло челове́ка》
  - `d6`：Day 6《У до́ктора》
  - `d7`：Day 7《Пикни́к у мо́ря》
  - `d8`：Day 8《У́жин в но́вом до́ме》
  - `d9`：Day 9《Но́вая кварти́ра》
  - `d10`：Day 10《Прогу́лка по го́роду》
- `Reading.jsx`：
  - 文章列表
  - 文章正文
  - 篇末“生词 / 语法 / 未学语法”
  - 朗读
  - **暂停 / 继续**
- `speech.js`：
  - `speak(text, rate, onEnd)`
  - `pauseSpeech()`
  - `resumeSpeech()`
  - `isSpeechPaused()`
  - `hush()`
- **当前问题**：D4–D10 仍是“把名词、动词排成清单”的旧写法；D5 是旧的身体部位清单。用户明确不喜欢这种写法。

---

## 5. 阅读文章的明确标准（用户要求）

每一篇：

- 当天 30 个词**全部出现**
- 尽量复用之前学过的词
- **生词** = 不在当天 30、也不在之前已学词表里的词
- 生词率 ≤ 3%
- 语法正确、重音正确、搭配自然
- 语句通顺，符合俄语习惯
- 故事有正常逻辑，不写成词表拼接
- 优先 1 篇；实在不自然才拆 2 篇
- 篇末栏目：
  - **生词**：只列没学过的；没有就写“无”
  - **语法**：只列未学语法或本篇难点，不要把六格/介词全部抄一遍
  - 当天新词**不放进“生词”栏**

允许表：

- 基础功能词 / 语法词（`в, на, и, он, не, с, к, у, это, как, что` 等）可以加进“一般来说都会”的允许表
- 正文里不要用没学过的实词；专有名词单独处理

文章词表来源：

- Day 1–10 的 30 词在 `tiers/t1.js`，按 30 个一组
- 第 1 天 = 第 1–30 个
- 第 10 天 = 第 271–300 个
- `words.js` 会生成 `day` 字段

---

## 6. 尚未完成的工作（按优先级）

### P0：重写 Day 5–10 阅读

目标：把旧清单版换成“场景 + 故事”，但不能丢 30 个词。

当前难点：

- Day 5 身体部位 30 个词，天然容易写成清单；要用“母亲查看孩子 / 医生检查”的场景把词放进动作里。
- Day 7 / Day 8 食物词多，容易写成“桌上有……”。
- Day 9 家具、Day 10 衣服/城市设施也容易清单化。

要求：

- 每篇改完后，人工读一遍，确认没有“他读、他写、他听……”连续列举
- 30 个词逐个核对
- 生词率核对
- 篇末“生词”没有就写“无”

### P1：把版本改成 января 22

只有在 Day 4–10 阅读重写完成后：

```bash
# version.js
VERSION = 'января 22'
# VERSION_NOTES 增加一条
# VERSION.md 增加一条
# app.json version = 'января 22'
```

`Me.jsx` 会自动显示新版本。

### P2：复核 Day 4–10 的 3% 生词率

目前没有自动校验脚本。建议写一个：

1. 从 `tiers/t1.js` 取当天 30 词
2. 取之前所有天的词
3. 加上允许的功能词表
4. 把文章按词形还原到 lemma（可用 `forms-dict` / 简单映射）
5. 统计不在允许表的实词
6. 输出：总词数、30 词缺失、陌生词列表、生词率

注意：俄语词形变化多，简单按空格统计会误判；最好用 lemma 或人工复核。

### P3：语法页“没学过的动词”问题

用户曾抱怨：

> 这部分还没学到呢 / 这些动词还没学到

涉及：

- `GrammarStudy` 的语法卡例句
- `GovernmentDrill` 的 35 个支配动词

可选修法：

- 给语法卡加 `target word`
- `grammarNewIds` / `Grammar` / `GrammarStudy` 只出 target word 已学的卡
- 没有可讲的卡就显示“先学这些词”
- `GovernmentDrill` 同样按已学动词过滤

**未实现。**

### P4：同步 HTML / 网站版

- `/home/dsh/Documents/ru-cards-web/`
  - `ru-cards.html`
  - `index.html`
  - `ru-cards-web.zip`
- 这些是**旧版**，不包含：
  - 阅读页
  - 朗读暂停
  - A1–B2 语法分级
  - 81 条介词表
  - 最新词条补充说明

网站版是单文件，之前用 Babel Standalone + React UMD + 自定义 CommonJS 打包器生成；没有 npm。  
要同步，需要重新打包，或用一个能跑 React 的构建流程重新生成。

百度网盘文件：

- 链接：`https://pan.baidu.com/s/1_M8N5Xk66kKFrZ4w9crQEw?pwd=7G3H`
- 提取码：`7G3H`
- 文件名：`ru-cards.html`
- 状态：**旧版**，不包含阅读和最新语法

### P5：Gitee Pages / 国内链接

- Gitee 账号：`misha_pere`（用户本人）
- 之前创建公开仓库被拦：
  > 账号安全评级较低，发布公开内容前需完成 2FA 或绑定可靠第三方账号
- 当前没有创建仓库，也没有 Pages 链接
- 已准备：
  - `/home/dsh/Documents/ru-cards-gitee/`
  - `/home/dsh/Documents/ru-cards-gitee-Yanvarya-12.zip`
- 目标链接（如果之后完成）：
  `https://misha_pere.gitee.io/ru-cards/`
- 需要用户本人完成 Gitee 登录 + 2FA/第三方绑定；不要替用户输入密码/验证码
- Netlify Dashboard 在当前浏览器卡在 `Loading Netlify dashboard…`；GitHub 用户没有账号

### P6：内网版

- `/home/dsh/Documents/ru-cards-intranet/`
- `/home/dsh/Documents/ru-cards-intranet-Yanvarya-12.zip`
- 含 `index.html`、`server.mjs`、启动脚本、README
- 这是**局域网**版本，不是“国内公网”
- HTML 也是旧版；阅读页未同步

### P7：宣传片

- `/home/dsh/Documents/ru-cards-promo/`
- `ru-cards-promo.mp4`：89.5 秒，1080×1920，41MB，无音轨
- `poster.jpg`
- `script.txt`
- `slides/01.png` … `15.png`
- `shots/`：14 张 App 截图
- `icon.png`：B 站公开图标，用户确认仅非商业使用
- `baidu-qr.png`、`qr-end-card.png`：后来用户说不用二维码
- 宣传片是旧版 App 画面，不含阅读页/暂停/A1–B2 分级

B 站发布建议（用户之前问过）：

- 简介 + 置顶评论放百度网盘链接和提取码
- 普通评论直接放外链容易被折叠
- 可以用 B 站专栏放链接，评论区放专栏站内链接
- 二维码方案用户最后说不用

---

## 7. 关键文件

```
/home/dsh/apps/ru-cards/
  App.jsx                 主界面 / tab / 主题
  Study.jsx               单词卡
  Browse.jsx              词库 / 词条详情
  FormsView.jsx           变形表
  Grammar.jsx             语法页（A1–B2 筛选、介词表）
  GrammarStudy.jsx        语法讲解 + 做题
  grammar.js              162 张语法卡
  grammar-levels.js       A1/A2/B1/B2 分级
  grammarStore.js         语法 SRS / 级别过滤
  prepositions.js         81 条介词表
  GovernmentDrill.jsx     动词支配
  AspectDrill.jsx         体配对
  Sentences.jsx           句子练习入口
  SentenceDrill.jsx       中译俄 / 改写
  Reading.jsx             阅读页
  reading.js              8 篇阅读
  Me.jsx                  我的 / 版本号
  version.js              版本号 + 版本记录
  VERSION.md              版本规则
  word-notes.js           词条补充说明
  words.js                3000 词 / 天 / 层
  tiers/t1.js … t5.js     每层 600 词
  forms-dict.js           1718 个变形
  aspect-forms.js         150 个体对子
  reflexive.js            293 个反身映射
  reflexive-forms.js      293 个反身变位
  speech.js               朗读 / 暂停 / 继续
  store.js                SRS / 总忘本 / 数据
  style.css               全部样式
  app.json                App 配置 + 版本
```

备份：

```
/home/dsh/Documents/ru-cards-backups/ru-cards-backup.zip
```

宣传片：

```
/home/dsh/Documents/ru-cards-promo/
```

旧网站：

```
/home/dsh/Documents/ru-cards-web/
```

内网包：

```
/home/dsh/Documents/ru-cards-intranet/
/home/dsh/Documents/ru-cards-intranet-Yanvarya-12.zip
```

Gitee 包：

```
/home/dsh/Documents/ru-cards-gitee/
/home/dsh/Documents/ru-cards-gitee-Yanvarya-12.zip
```

---

## 8. 测试方式

1. 改完后运行检查器：

```bash
cd /home/dsh/apps/ru-cards
node /opt/dsh/nodejs-project/skills/mini-apps/scripts/check.mjs ru-cards
```

2. 用浏览器打开：

```
fishapp://ru-cards/
```

重点看：

- 底部 **阅读**
- Day 1–3 是否是《Неде́ля у мо́ря》
- Day 5 是否还是旧清单
- 朗读 / 暂停
- 语法页 A1/A2/B1/B2 筛选
- 语法 → 介词表
- 我的 → 版本号

注意：浏览器里的学习记录是测试数据，不会同步到用户手机上的 App。

3. 改完备份、导出：

```bash
# 备份 zip（见上）
# files export → 最新 zip
```

---

## 9. 用户偏好 / 不要踩的坑

- 用户说中文，读俄语；不要用拉丁转写。
- 俄语要准确：重音、格、体、搭配。
- 不要只给计划；**要做完再发**。这一点已经被用户强烈批评过。
- 不要在文章里把名词、动词排成清单；要故事、场景、动作。
- 篇末生词栏只列“没学过的”；当天 30 词不算生词。
- 语法栏只列未学语法/本篇难点，不要把六格全部抄一遍。
- 版本号是日期样式，不是真实日期；每完成一版 +1 天。
- 半成品不要改版本号，也不要告诉用户“改完了”。
- 不要替用户输入密码、短信验证码、2FA；Gitee 的登录/实名只能用户本人做。
- 图标来自 B 站公开素材，用户只做非商业使用；商用要换图/确认授权。

---

## 10. 建议的下一步（直接照做）

1. 打开 `Reading.jsx` / `reading.js`
2. 重写 Day 5：
   - 用“母亲发现孩子不舒服、查看身体”的场景
   - 30 个身体词全部放进动作/对话
   - 篇末：生词“无”；语法列 `у + 属格`、`боли́т` 等难点
3. 重写 Day 6–10，逐篇：
   - Day 6：诊所场景
   - Day 7：野餐场景
   - Day 8：晚餐/厨房场景
   - Day 9：搬家/新家场景
   - Day 10：出门/城市散步场景
4. 每篇核对 30 词、3% 生词、篇末栏目
5. 全部完成后：
   - 版本改 `января 22`
   - `VERSION.md` 加记录
   - `app.json` 版本
   - 检查器
   - 备份 + 导出
6. 再考虑：
   - 语法页“只出已学动词”
   - 最新 HTML / 百度网盘
   - Gitee Pages / 国内链接
   - 宣传片是否要重录

---

## 11. 现在的准确状态（避免误判）

- App：能开，能学，能读，能暂停，语法能分级，介词表能查
- Day 1–3 阅读：**已重写**，自然故事，无清单
- Day 4–10 阅读：**未重写**，仍是旧的清单式
- Day 5：旧的“身体部位清单”，不是半句；半句已撤回
- 版本：`января 21`
- 下一次：`января 22`，对应 Day 4–10 阅读重写
- 最新备份：已导出到手机「文件」
- 网站 / 百度网盘 HTML：旧版
- Gitee Pages：未完成（账号安全验证/2FA 被拦）
- 宣传片：旧版 App 画面，无音乐

---

## 12. 交接结论

这个 App 的主体是完整的，剩下的是**内容质量**问题，不是功能不能跑。  
最需要接手的人做的只有一件事：

> 把 Day 4–10 的阅读从“词表清单”改成“场景故事”，每篇 30 个词不漏，篇末按用户格式写生词和语法。

做完这一件事，版本升到 `января 22`，再同步 HTML/百度网盘，就可以交给用户用了。
