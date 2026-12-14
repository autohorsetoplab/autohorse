# AutoHorse (`autohorse.top`)

> **Stop pulling the cart. Put repetitive work in a script.**  
> **别给算法拉磨，把重复的杂活写成自动脚本。**

[![Live Site](https://img.shields.io/badge/site-autohorse.top-161614?style=flat-square)](https://autohorse.top)
[![AutoHorse Badge Demo](https://autohorse.top/api/badge/torvalds.svg)](https://autohorse.top/u/torvalds)
[![License: MIT](https://img.shields.io/badge/license-MIT-DF3B1A?style=flat-square)](./LICENSE)

**[Live Workbench](https://autohorse.top)** · **[Product Hunt Launch](https://www.producthunt.com/products/autohorse?launch=autohorse)**

**AutoHorse** 是一个瑞士纸媒工业风（Swiss Print Spec-Sheet）的极客效率工作台与 GitHub 动态卡片服务，100% 运行于 **Cloudflare Workers + Static Assets + D1 SQLite**（\$0/月免费额度，零第三方追踪）。

A zero-dependency, Swiss print-inspired developer workbench, **edge-cached GitHub README SVG card service** (1-line drop-in fix for `github-readme-stats.vercel.app` `503 DEPLOYMENT_PAUSED` errors), 13 offline browser utilities, and 36 verified zero-cost automation tools.

---

## 1. GitHub Profile & Repo Spec-Sheet SVG Cards (Zero Rate-Limits, 4 Themes)

内置 Cloudflare 全球边缘缓存 + D1 兜底，免登录、免自建、零 `503` 限流，支持 **4 套工业印刷主题**（`paper` 原浆档案纸 / `dark` 碳黑胶印 / `blueprint` 工程蓝图 / `terminal` 荧光终端），并自动兼容原 `github-readme-stats` 的 `tokyonight`、`dracula`、`nord`、`matrix` 参数：

<p align="center">
  <a href="https://autohorse.top/u/torvalds">
    <img src="https://autohorse.top/api/card/torvalds.svg?theme=paper" width="48%" alt="Paper Theme" />
  </a>
  <a href="https://autohorse.top/u/yyx990803">
    <img src="https://autohorse.top/api/card/yyx990803.svg?theme=dark" width="48%" alt="Dark Theme" />
  </a>
</p>
<p align="center">
  <a href="https://autohorse.top/en/guides/github-readme-stats-alternative">
    <img src="https://autohorse.top/api/card/sindresorhus.svg?theme=blueprint" width="48%" alt="Blueprint Theme" />
  </a>
  <a href="https://autohorse.top/en/guides/github-repo-card-generator">
    <img src="https://autohorse.top/api/repo/autohorsetoplab/autohorse.svg?theme=terminal" width="48%" alt="Terminal Repo Spec Card" />
  </a>
</p>

### 1-Line Drop-In Replacement for `github-readme-stats` (`503 DEPLOYMENT_PAUSED`)

```diff
- ![Stats](https://github-readme-stats.vercel.app/api?username=YOUR_USERNAME&theme=tokyonight)
+ ![Stats](https://autohorse.top/api/card?username=YOUR_USERNAME&theme=tokyonight)

- ![Pin](https://github-readme-stats.vercel.app/api/pin/?username=OWNER&repo=REPO&theme=nord)
+ ![Pin](https://autohorse.top/api/pin?username=OWNER&repo=REPO&theme=blueprint)
```

### Direct Markdown & Auto Light/Dark `<picture>` Embed

```markdown
<!-- Profile Spec-Sheet Card (495×195): ?theme=paper | dark | blueprint | terminal -->
[![GitHub Spec Sheet](https://autohorse.top/api/card/YOUR_GITHUB_USERNAME.svg?theme=blueprint)](https://autohorse.top/u/YOUR_GITHUB_USERNAME)

<!-- Repository Spec-Sheet Card (495×148) -->
[![Repo Spec Card](https://autohorse.top/api/repo/OWNER/REPO.svg?theme=dark)](https://github.com/OWNER/REPO)

<!-- 2026 GitHub Annual Spec-Sheet Receipt (495×236, Zero OAuth) -->
[![2026 GitHub Spec Receipt](https://autohorse.top/api/wrapped/YOUR_USERNAME.svg?theme=dark)](https://autohorse.top/2026/YOUR_USERNAME)

<!-- Compact 24px Badge -->
[![AutoHorse Audit](https://autohorse.top/api/badge/YOUR_GITHUB_USERNAME.svg)](https://autohorse.top/u/YOUR_GITHUB_USERNAME)
```

- **在线实时调色预览器（Profile Card）**：[autohorse.top/guides/github-readme-stats-alternative](https://autohorse.top/guides/github-readme-stats-alternative)（[EN](https://autohorse.top/en/guides/github-readme-stats-alternative)）
- **仓库置顶规格卡生成器（Repo Pin Card）**：[autohorse.top/guides/github-repo-card-generator](https://autohorse.top/guides/github-repo-card-generator)（[EN](https://autohorse.top/en/guides/github-repo-card-generator)）
- **双人 GitHub 战力同屏 PK（VS Mode）**：[autohorse.top/vs/yyx990803/antfu](https://autohorse.top/vs/yyx990803/antfu)

---

## 2. Core Workbench & 13 Offline Developer Utilities

所有在线小工具均在**浏览器本地离线执行（Zero Upload）**，免注册、无弹窗广告：

1. **GitHub README Spec-Sheet & VS Compare** — 495×195 五维油墨雷达履历卡 + 双人同屏对比短链（`/vs/:userA/:userB`）
2. **GitHub Repo Pin Card Generator** — 495×148 仓库星标/语言/协议工业铭牌 SVG 生成器
3. **30-Second Workflow Audit (`年终工时审计`)** — 5 道实操题生成 `1080×1350` 档案纸质工单 PNG
4. **XKCD #1205 Script ROI Calculator (`脚本回本测算`)** — 写脚本前先算清每年净省多少工时与现金价值
5. **Cron Expression & Workers/Actions Schedule Builder** — 实时解析下 5 次触发时间并生成配置代码
6. **Offline cURL to `fetch()` Converter** — 本地解析请求头、JSON 载荷与 Basic Auth
7. **Interactive Linux `chmod` Octal Matrix** — 权限勾选与八进制指令双向速查
8. **Offline JWT Decoder & Expiry Inspector** — 零网络上传解码 Header/Payload 与过期倒计时
9. **JSON Validator, Minifier & TypeScript `interface` Generator** — 本地语法校验与嵌套 TS 类型推导
- **[Live Regex Tester & Capture Inspector](https://autohorse.top/guides/regex-tester-debugger)** — 浏览器本地正则表达式实时匹配、索引定位与捕获组拆解（Zero Upload）
- **[UTF-8 Base64, URL & SHA-256 Codec](https://autohorse.top/guides/base64-url-sha256-encoder)** — 兼容中文/Emoji 的 UTF-8 Base64、URL 编解码与 WebCrypto SHA-256 哈希速算
- **[Unix Epoch (s/ms) ↔ ISO-8601 Converter](https://autohorse.top/guides/unix-timestamp-converter)** — 自动识别 10 位秒级 / 13 位毫秒级时间戳，一键互转 UTC、ISO-8601 与本地时区
- **[2026 GitHub Wrapped Spec Receipt](https://autohorse.top/guides/github-wrapped-2026-receipt)** — 免登录无 OAuth 生成你的 2026 GitHub 年度开源工单（[`autohorse.top/2026/YOUR_USERNAME`](https://autohorse.top/2026/YOUR_USERNAME) + 可嵌入 `495×236` 四主题 SVG 凭条）
10. **36 Zero-Cost Automation Arsenal (`/tools`)** — 严选 36 款开源 CLI、自托管工作流与高额度免费基建（含工程脱水 Prompt 与免登录投票）

---

## 3. Architecture & Self-Hosting (`$0/mo` Stack)

- **Frontend**: Vanilla ES Modules + CSS (zero framework bundle bloat, instant first paint, Swiss print editorial typography)
- **Compute & SSR**: Cloudflare Workers + Workers Static Assets (`135` bilingual `zh-CN` / `en` SSR routes)
- **Database**: Cloudflare D1 (SQLite at the edge — cookie-free SHA-256 daily visitor ledger publicly auditable at [`autohorse.top/#live-board`](https://autohorse.top/#live-board))

```bash
npm install
npx wrangler d1 execute autohorse-db --remote --file=./schema.sql
npm run dev
npm run deploy
```

---

## License

MIT © [AutoHorse Lab](https://github.com/autohorsetoplab/autohorse)
