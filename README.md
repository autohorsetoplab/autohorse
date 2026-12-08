# AutoHorse (`autohorse.top`)

> **Automate the grunt work. Keep your evenings.**  
> **把机械活写成脚本，把下班时间留给自己。**

[![Live Site](https://img.shields.io/badge/site-autohorse.top-161614?style=flat-square)](https://autohorse.top)
[![AutoHorse Badge Demo](https://autohorse.top/api/badge/torvalds.svg)](https://autohorse.top/u/torvalds)
[![License: MIT](https://img.shields.io/badge/license-MIT-DF3B1A?style=flat-square)](./LICENSE)

**AutoHorse** is an open-source, zero-cost developer utility & directory running on **Cloudflare Workers + Static Assets + D1 + Workers AI**.

Built in public as an open **14-Day 0 -> 10,000 Visits Experiment** (\$0 ad spend, newly registered domain, real-time public telemetry at [`autohorse.top/#live-board`](https://autohorse.top/#live-board)).

---

## GitHub Profile README Badge (No Signup)

Embed a flat industrial SVG spec-plate in your GitHub Profile `README.md` by replacing `YOUR_GITHUB_USERNAME`:

```markdown
[![AutoHorse Audit](https://autohorse.top/api/badge/YOUR_GITHUB_USERNAME.svg)](https://autohorse.top/u/YOUR_GITHUB_USERNAME)
```

---

## What's Inside

1. **Workday Leverage Audit (`工作流杠杆体检单`)**
   - 5 practical questions checking how much of your week goes to manual copy-paste, repetitive tickets, and unscripted toil.
   - Outputs an **industrial inspection slip (`1080×1350` PNG)** via HTML5 `<canvas>` and a permanent `/r/:id` comparison link.
2. **GitHub Public Spec Plate (`/u/:username`)**
   - Summarizes public repositories, star distribution, and primary language with edge caching (`caches.default`) and a clean flat-square SVG badge.
3. **XKCD #1205 Payback Calculator (`脚本回本计算器`)**
   - Calculates annual hours, 8-hour workdays, and dollar value saved before you spend an afternoon automating a recurring task.
4. **Zero-Cost Automation Index (`零成本自动化工具索引`)**
   - 24 open-source CLI tools, self-hosted workflows, free-tier infra, and copyable prompts with signup-free upvoting backed by Cloudflare D1.
5. **Open Traffic Ledger (`14天破万公开账本`)**
   - Cookie-free SHA-256 daily visitor counting (zero PII stored) tracking live PV, UV, referrers, and audit distribution.

---

## Stack & Local Setup

- **Frontend**: Vanilla ES Modules + CSS (`~86 KB` uncompressed, zero runtime dependencies, print-inspired editorial layout)
- **Compute & Static Hosting**: Cloudflare Workers + Workers Static Assets
- **Database**: Cloudflare D1 (SQLite)
- **Optional Commentary**: Cloudflare Workers AI (`@cf/meta/llama-3.1-8b-instruct` with deterministic fallback)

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

## Submit a Tool

Know an open-source CLI, script, or genuinely usable free-tier tool that eliminates repetitive work?
- Submit directly at **[autohorse.top/#arsenal](https://autohorse.top/#arsenal)**
- Or open a pull request editing [`public/data.js`](./public/data.js).
