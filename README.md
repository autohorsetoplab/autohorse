# 🐴 AutoHorse (`autohorse.top`)

> **Let AI pull the cart. Don't be the workhorse.**  
> **让 AI 当牛马，你只管骑马看花。**

[![Live Site](https://img.shields.io/badge/Live-autohorse.top-f59e0b?style=flat-square)](https://autohorse.top)
[![AutoHorse 2026 Badge Demo](https://autohorse.top/api/badge/torvalds.svg)](https://autohorse.top/u/torvalds)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=flat-square)](./LICENSE)

**AutoHorse** is an open-source, zero-cost full-stack web app running on **Cloudflare Workers + Static Assets + D1 + Workers AI**.

Built as part of a transparent **14-Day 0 → 10,000 Visits Build-in-Public Experiment** ($0 budget, fresh domain, 100% open telemetry at [`autohorse.top/#live-board`](https://autohorse.top/#live-board)).

---

## ✨ Instant GitHub Profile README Badge (Zero Signup)

Drop a live 2026 Developer Leverage SVG badge into your GitHub Profile `README.md` by replacing `YOUR_GITHUB_USERNAME`:

```markdown
[![AutoHorse 2026](https://autohorse.top/api/badge/YOUR_GITHUB_USERNAME.svg)](https://autohorse.top/u/YOUR_GITHUB_USERNAME)
```

---

## 🚀 Features / 核心功能

1. **⚡ 30-Second 2026 AI Workhorse Diagnostic (`30秒赛博牛马年终鉴定`)**
   - 5 punchy bilingual questions auditing whether you rode AI in 2026—or got buried under 3x ticket inflation.
   - Generates a **5-axis SVG Radar Chart**, **Workers AI witty roast**, shareable `/r/:id` PK link, and **1080×1350 HD PNG Poster** rendered locally via HTML5 `<canvas>`.
2. **🐙 GitHub 2026 Card & Dynamic README SVG Badge (`/u/:username`)**
   - Audits public repositories, star velocity, and top language with edge caching (`caches.default`) and renders dynamic SVG badges.
3. **🧮 Automation ROI Calculator (XKCD 1205 Inspired)**
   - Calculates annual hours, full 8-hour workdays, and cash value reclaimed before you spend time writing a script.
4. **🛠️ Curated Zero-Cost AI & Automation Arsenal (`不当牛马武器库`)**
   - 24 battle-tested open-source tools, generous free-tier infra, and 1-click copyable Mega-Prompts with signup-free community upvoting stored in Cloudflare D1.
5. **📊 Transparent Live 10K Challenge Telemetry**
   - Privacy-first SHA-256 daily visitor hashing (zero cookies, zero PII stored) tracking live PV, UV, referrers, and global rank breakdown.

---

## 🏗️ Zero-Cost Architecture

- **Frontend**: Vanilla ES Modules + Modern CSS (`~87 KB` total uncompressed, zero framework bloat, instant load)
- **Compute & Hosting**: Cloudflare Workers + Workers Static Assets
- **Database**: Cloudflare D1 (SQLite at the edge)
- **Inference**: Cloudflare Workers AI (`@cf/meta/llama-3.1-8b-instruct` with 2.2s timeout fallback)

```bash
# 1. Install Wrangler
npm install

# 2. Initialize D1 schema
npx wrangler d1 execute autohorse-db --remote --file=./schema.sql

# 3. Local dev / Deploy
npm run dev
npm run deploy
```

---

## 🤝 Contribute a Free Automation Tool

Have a free or open-source script, CLI, or workflow that saves humans from repetitive work?
- Submit directly on **[autohorse.top](https://autohorse.top/#arsenal)** (`+ Submit Free Tool`)
- Or open a PR editing [`public/data.js`](./public/data.js)!
