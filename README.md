# AutoHorse (`autohorse.top`)

> **Stop pulling the cart. Put repetitive work in a script.**  
> **别给算法拉磨，把重复的杂活写成自动脚本。**

[![Live Site](https://img.shields.io/badge/site-autohorse.top-161614?style=flat-square)](https://autohorse.top)
[![AutoHorse Badge Demo](https://autohorse.top/api/badge/torvalds.svg)](https://autohorse.top/u/torvalds)
[![License: MIT](https://img.shields.io/badge/license-MIT-DF3B1A?style=flat-square)](./LICENSE)

**AutoHorse** is a zero-dependency, Swiss print-inspired developer utility & automation index running entirely on **Cloudflare Workers + Static Assets + D1** (\$0/mo free tier).

Built in public as an open **14-Day 0 -> 10,000 Visits Experiment** — live first-party telemetry (PV, UV, referrers, and sample distribution) is publicly auditable at [`autohorse.top/#live-board`](https://autohorse.top/#live-board).

<p align="center">
  <a href="https://autohorse.top">
    <img src="./docs/preview-slip.png" width="460" alt="AutoHorse Workflow Inspection Slip Preview" />
  </a>
</p>

---

## Live GitHub Profile Spec-Plate Badge (Zero Signup)

Embed a flat industrial SVG spec-plate in your GitHub Profile `README.md` by replacing `YOUR_GITHUB_USERNAME`:

```markdown
[![AutoHorse Audit](https://autohorse.top/api/badge/YOUR_GITHUB_USERNAME.svg)](https://autohorse.top/u/YOUR_GITHUB_USERNAME)
```

---

## Core Modules

1. **30-Second Workflow Audit (`年终工时审计`)**
   - 5 practical questions auditing how much of your week goes to manual copy-paste, repetitive spreadsheets, and unscripted toil.
   - Renders a **paper inspection slip (`1080×1350` PNG)** locally via HTML5 `<canvas>` and mints a permanent `/r/:id` comparison link.
2. **GitHub Public Spec Plate (`/u/:username`)**
   - Summarizes public repositories, star totals, and primary language with Cloudflare edge caching (`caches.default`) and a flat-square SVG badge.
3. **XKCD #1205 Script Payback Calculator (`脚本回本测算`)**
   - Calculates net annual hours, 8-hour workdays, and cash value saved before you spend an afternoon scripting a recurring task.
4. **Zero-Cost Automation Index (`24 款零成本自动化清单`, `/tools/:id`)**
   - Curated open-source CLIs, self-hosted workflows, generous free-tier cloud infra, and raw prompts with signup-free D1 upvoting.
5. **Open Traffic Ledger (`14天破万公开账本`)**
   - Cookie-free SHA-256 daily visitor counting (zero PII, zero third-party trackers).

---

## Architecture & Self-Hosting

- **Frontend**: Vanilla ES Modules + CSS (`~88 KB` uncompressed code, zero build step required, instant first paint)
- **Compute & Static Hosting**: Cloudflare Workers + Workers Static Assets
- **Database**: Cloudflare D1 (SQLite at the edge)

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

## Submit a Free / Open-Source Tool

Know an open-source CLI, script, or genuinely usable free-tier tool that eliminates repetitive work?
- Submit directly at **[autohorse.top/#arsenal](https://autohorse.top/#arsenal)**
- Or open a pull request editing [`public/data.js`](./public/data.js).
