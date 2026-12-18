# AutoHorse (`autohorse.top`)

> Stop pulling the cart. Put repetitive work in a script.  
> 别给算法拉磨，把重复的杂活写成自动脚本。

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-autohorsetoplab-autohorse-a94af0b6/badge.svg)](https://www.tensorblock.co/mcp/servers/github-autohorsetoplab-autohorse-a94af0b6)

[![Live Site](https://img.shields.io/badge/site-autohorse.top-161614?style=flat-square)](https://autohorse.top/en)
[![AutoHorse Badge Demo](https://autohorse.top/api/badge/torvalds.svg)](https://autohorse.top/u/torvalds)
[![Listed on Awesome WebMCP Sites](https://img.shields.io/badge/Listed_on-Awesome_WebMCP_Sites-0b6e4f?style=flat-square)](https://github.com/LF3551/awesome-webmcp-sites)
[![License: MIT](https://img.shields.io/badge/license-MIT-DF3B1A?style=flat-square)](./LICENSE)

**[Live Workbench](https://autohorse.top/en)** · **[2026 GitHub Receipt](https://autohorse.top/en/2026/torvalds)** · **[Remote MCP Spec](https://autohorse.top/en/mcp)** · **[Product Hunt](https://www.producthunt.com/products/autohorse?launch=autohorse)** · **[Peerlist](https://peerlist.io/autohorsetop/project/autohorse)**

**AutoHorse** is an open-source developer utility workbench and edge-cached GitHub SVG service running on **Cloudflare Workers + Static Assets + D1 SQLite** with plain ES modules and zero npm runtime dependencies.

**AutoHorse** 是一个瑞士纸媒排版风格的开源开发者工具工作台与边缘缓存 GitHub 动态卡片服务，基于 **Cloudflare Workers + Static Assets + D1 SQLite** 与原生 ES Modules 构建（零第三方追踪、零运行时依赖）。

---

## 1. No-OAuth 2026 GitHub Receipt & 4-Theme README SVG Cards

Reads strictly from public GitHub REST endpoints at the Cloudflare edge with D1 SQLite fallback (zero GitHub OAuth login, zero `503 DEPLOYMENT_PAUSED` timeouts). Supports **4 themes**: `paper`, `dark`, `blueprint`, and `terminal` (also compatible with legacy `github-readme-stats` theme parameters such as `tokyonight`, `dracula`, `nord`, and `matrix`).

<p align="center">
  <a href="https://autohorse.top/en/2026/yyx990803">
    <img src="https://autohorse.top/api/wrapped/yyx990803.svg?theme=dark" width="48%" alt="2026 GitHub Annual Spec Receipt" />
  </a>
  <a href="https://autohorse.top/u/torvalds">
    <img src="https://autohorse.top/api/card/torvalds.svg?theme=paper" width="48%" alt="Paper Theme Profile Card" />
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

### 1-Line Drop-In Replacement for `github-readme-stats`

```diff
- ![Stats](https://github-readme-stats.vercel.app/api?username=YOUR_USERNAME&theme=tokyonight)
+ ![Stats](https://autohorse.top/api/card?username=YOUR_USERNAME&theme=tokyonight)

- ![Pin](https://github-readme-stats.vercel.app/api/pin/?username=OWNER&repo=REPO&theme=nord)
+ ![Pin](https://autohorse.top/api/pin?username=OWNER&repo=REPO&theme=blueprint)
```

### Markdown Embed Snippets

```markdown
<!-- 2026 GitHub Annual Spec-Sheet Receipt (495x236) -->
[![2026 GitHub Receipt](https://autohorse.top/api/wrapped/YOUR_GITHUB_USERNAME.svg?theme=dark)](https://autohorse.top/en/2026/YOUR_GITHUB_USERNAME)

<!-- Profile Spec-Sheet Card (495x195): ?theme=paper | dark | blueprint | terminal -->
[![GitHub Spec Sheet](https://autohorse.top/api/card/YOUR_GITHUB_USERNAME.svg?theme=blueprint)](https://autohorse.top/u/YOUR_GITHUB_USERNAME)

<!-- Repository Spec-Sheet Card (495x148) -->
[![Repo Spec Card](https://autohorse.top/api/repo/OWNER/REPO.svg?theme=dark)](https://github.com/OWNER/REPO)
```

- **2026 GitHub Annual Receipt**: [autohorse.top/en/2026/torvalds](https://autohorse.top/en/2026/torvalds) ([中文](https://autohorse.top/2026/yyx990803))
- **Profile SVG Card Builder**: [autohorse.top/en/guides/github-readme-stats-alternative](https://autohorse.top/en/guides/github-readme-stats-alternative)
- **Repository Pin Card Builder**: [autohorse.top/en/guides/github-repo-card-generator](https://autohorse.top/en/guides/github-repo-card-generator)
- **Side-by-Side GitHub Comparison**: [autohorse.top/vs/yyx990803/antfu](https://autohorse.top/vs/yyx990803/antfu)

---

## 2. 11 Pure Browser-Local Utilities (Zero Network Upload)

All 11 formatting, encoding, and calculation utilities run strictly inside the browser via standard Web APIs and `crypto.subtle` / `crypto.getRandomValues`. Pasted tokens and URLs never leave your device:

1. **[UUIDv7, UUIDv4 & ULID Generator + Timestamp Decoder](https://autohorse.top/en/guides/uuid-v7-ulid-generator)**: Batch-generate RFC 9562 time-ordered UUIDv7, UUIDv4, and 26-char Crockford Base32 ULIDs, or decode embedded UTC millisecond timestamps.
2. **[URL Query Parser & UTM Tracker Cleaner](https://autohorse.top/en/guides/url-query-parser-builder)**: Parse OAuth callbacks and webhooks into decoded JSON and strip `utm_*`, `fbclid`, `gclid`, and `spm` parameters in one click.
3. **[JSON Validator, Minifier & TypeScript Interface Generator](https://autohorse.top/en/guides/json-to-typescript-formatter)**: Validate syntax, format or minify JSON, and derive recursive TypeScript `interface` definitions locally.
4. **[Offline JWT Decoder & Expiration Inspector](https://autohorse.top/en/guides/jwt-decoder-inspector)**: Inspect Base64URL headers, payloads, and `iat` / `exp` TTL status without uploading credentials.
5. **[5-Field Cron Expression Builder](https://autohorse.top/en/guides/cron-expression-generator)**: Translate cron schedules and generate Cloudflare Workers or GitHub Actions cron config snippets.
6. **[Offline Regex Tester & Capture Group Inspector](https://autohorse.top/en/guides/regex-tester-debugger)**: Test ECMAScript regular expressions with indexed capture-group breakdowns.
7. **[UTF-8 Base64, URL Codec & WebCrypto SHA-256](https://autohorse.top/en/guides/base64-url-sha256-encoder)**: Encode/decode UTF-8 text and compute native SHA-256 and SHA-1 hex digests.
8. **[Unix Epoch & ISO-8601 Converter](https://autohorse.top/en/guides/unix-timestamp-converter)**: Auto-detect 10-digit second and 13-digit millisecond epochs and convert across UTC and local time.
9. **[Offline cURL to `fetch()` Converter](https://autohorse.top/en/guides/curl-to-fetch-converter)**: Parse headers, HTTP methods, and JSON bodies from DevTools cURL commands into clean `fetch()` calls.
10. **[Interactive Linux `chmod` Calculator](https://autohorse.top/en/guides/chmod-octal-calculator)**: Toggle Owner/Group/Public bits between octal (`755`, `644`, `600`) and symbolic strings (`-rwxr-xr-x`).
11. **[XKCD 1205 Automation ROI Calculator](https://autohorse.top/en/guides/xkcd-1205-automation-roi-calculator)**: Compute 5-year net hours saved and break-even days before writing an automation script, alongside a **[36-tool open-source automation directory](https://autohorse.top/en/tools)**.

---

## 3. Remote MCP Server (`/mcp`) & Browser WebMCP

AutoHorse exposes 5 stateless developer tools over **anonymous Streamable HTTP MCP** (`https://autohorse.top/mcp`, protocol `2025-06-18` / `2025-03-26`, implemented in [`src/worker.js`](./src/worker.js)) and registers the same 5 tools in the browser on page load via `modelContext.registerTool` ([spec sheet](https://autohorse.top/en/mcp)):

```bash
claude mcp add --transport http autohorse https://autohorse.top/mcp
```

```json
{
  "mcpServers": {
    "autohorse": {
      "url": "https://autohorse.top/mcp"
    }
  }
}
```

| Tool Name | Capability |
| :--- | :--- |
| `generate_uuidv7_ulid` | Generate RFC 9562 UUIDv7, UUIDv4, or Crockford Base32 ULIDs, or decode embedded UTC millisecond timestamps |
| `clean_tracking_url` | Parse URL query parameters to JSON and strip `utm_*`, `fbclid`, `gclid`, `msclkid`, and `spm` trackers |
| `decode_jwt_payload` | Decode JWT headers and payloads via Base64URL and inspect `iat` / `exp` expiration timestamps |
| `calculate_automation_roi` | Compute 5-year saved hours, net gain, and break-even days (XKCD 1205 model) |
| `get_github_2026_receipt` | Fetch public 2026 GitHub receipt stats, top languages, flagship repo, and SVG card URLs without OAuth |

---

## 4. Architecture & Self-Hosting

- **Frontend**: Plain ES Modules + CSS (`public/`), zero build-step frameworks
- **Edge Runtime & SSR**: Cloudflare Workers + Workers Static Assets (`src/worker.js`, `159` bilingual `zh-CN` / `en` canonical routes + scheduled IndexNow cron)
- **Database**: Cloudflare D1 SQLite (`schema.sql`)

```bash
npm install
npx wrangler d1 execute autohorse-db --remote --file=./schema.sql
npm run dev
npm run deploy
```

---

## License

MIT © [AutoHorse Lab](https://github.com/autohorsetoplab/autohorse)
