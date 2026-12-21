// AutoHorse (autohorse.top) — Cloudflare Worker Entrypoint
// Bindings: env.DB (D1), env.AI (Workers AI), env.ASSETS (Static Assets)
import { ARSENAL_TOOLS } from "../public/data.js";

const INDEXNOW_KEY = "4f8b92c1e7a64d3091b5c8e2f7a13d64";

const TIER_META = {
  SSR_ARCHITECT: { badge: "CLASS S+", color: "#DF3B1A", zh: "自动化主理人", en: "Systems Automator" },
  A_RANCHER: { badge: "CLASS A", color: "#155E3B", zh: "准点下班段位", en: "Pragmatist Operator" },
  B_WRANGLER: { badge: "CLASS B", color: "#1D4ED8", zh: "半自动协作者", en: "Semi-Auto Builder" },
  C_WORKHORSE: { badge: "CLASS C", color: "#9A3412", zh: "超负荷熟练工", en: "Overloaded Specialist" },
  D_MANUAL: { badge: "CLASS D", color: "#57534E", zh: "古法手工匠人", en: "Artisanal Hand-Crafter" }
};

const GH_PRESETS = {
  torvalds: { login: "torvalds", name: "Linus Torvalds", avatar_url: "https://avatars.githubusercontent.com/u/1024025?v=4", public_repos: 8, followers: 232000, total_stars: 196000, total_forks: 59900, active_2026_repos: 5, top_lang: "C", top_langs: [{ lang: "C", pct: 86 }, { lang: "Shell", pct: 9 }, { lang: "Makefile", pct: 5 }], flagship_repo: { name: "linux", stars: 195000 }, created_year: 2011 },
  yyx990803: { login: "yyx990803", name: "Evan You", avatar_url: "https://avatars.githubusercontent.com/u/499550?v=4", public_repos: 198, followers: 111800, total_stars: 268000, total_forks: 38200, active_2026_repos: 24, top_lang: "TypeScript", top_langs: [{ lang: "TypeScript", pct: 62 }, { lang: "JavaScript", pct: 28 }, { lang: "Vue", pct: 10 }], flagship_repo: { name: "vue", stars: 208000 }, created_year: 2010 },
  sindresorhus: { login: "sindresorhus", name: "Sindre Sorhus", avatar_url: "https://avatars.githubusercontent.com/u/170270?v=4", public_repos: 1120, followers: 71500, total_stars: 540000, total_forks: 46500, active_2026_repos: 92, top_lang: "TypeScript", top_langs: [{ lang: "TypeScript", pct: 64 }, { lang: "Swift", pct: 21 }, { lang: "JavaScript", pct: 15 }], flagship_repo: { name: "awesome", stars: 345000 }, created_year: 2009 },
  karpathy: { login: "karpathy", name: "Andrej Karpathy", avatar_url: "https://avatars.githubusercontent.com/u/241138?v=4", public_repos: 62, followers: 138000, total_stars: 185000, total_forks: 29400, active_2026_repos: 11, top_lang: "Python", top_langs: [{ lang: "Python", pct: 72 }, { lang: "C", pct: 18 }, { lang: "Jupyter", pct: 10 }], flagship_repo: { name: "nanoGPT", stars: 41000 }, created_year: 2010 },
  antfu: { login: "antfu", name: "Anthony Fu", avatar_url: "https://avatars.githubusercontent.com/u/11247099?v=4", public_repos: 340, followers: 44000, total_stars: 145000, total_forks: 11200, active_2026_repos: 68, top_lang: "TypeScript", top_langs: [{ lang: "TypeScript", pct: 78 }, { lang: "Vue", pct: 15 }, { lang: "JavaScript", pct: 7 }], flagship_repo: { name: "slidev", stars: 35000 }, created_year: 2015 },
  shadcn: { login: "shadcn", name: "shadcn", avatar_url: "https://avatars.githubusercontent.com/u/124599?v=4", public_repos: 48, followers: 39000, total_stars: 112000, total_forks: 8400, active_2026_repos: 9, top_lang: "TypeScript", top_langs: [{ lang: "TypeScript", pct: 84 }, { lang: "MDX", pct: 10 }, { lang: "CSS", pct: 6 }], flagship_repo: { name: "ui", stars: 82000 }, created_year: 2009 },
  gaearon: { login: "gaearon", name: "Dan Abramov", avatar_url: "https://avatars.githubusercontent.com/u/810438?v=4", public_repos: 270, followers: 89000, total_stars: 162000, total_forks: 22100, active_2026_repos: 14, top_lang: "JavaScript", top_langs: [{ lang: "JavaScript", pct: 69 }, { lang: "TypeScript", pct: 23 }, { lang: "HTML", pct: 8 }], flagship_repo: { name: "redux", stars: 61000 }, created_year: 2011 },
  tj: { login: "tj", name: "TJ Holowaychuk", avatar_url: "https://avatars.githubusercontent.com/u/25254?v=4", public_repos: 298, followers: 51000, total_stars: 198000, total_forks: 21800, active_2026_repos: 8, top_lang: "Go", top_langs: [{ lang: "Go", pct: 54 }, { lang: "JavaScript", pct: 36 }, { lang: "Shell", pct: 10 }], flagship_repo: { name: "commander.js", stars: 27000 }, created_year: 2008 }
};

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders
    }
  });
}

function escapeXml(str) {
  return String(str ?? "").replace(/[&<>"']/g, (ch) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[ch]
  ));
}

function classifyReferrer(refRaw) {
  const r = String(refRaw || "").toLowerCase();
  if (!r || r === "direct" || r.includes("autohorse.top")) return "direct";
  if (r.includes("github.com")) return "github";
  if (r.includes("ycombinator.com") || r.includes("hn")) return "hackernews";
  if (r.includes("xiaohongshu.com") || r.includes("xhslink") || r.includes("xhs")) return "xiaohongshu";
  if (r.includes("reddit.com")) return "reddit";
  if (r.includes("v2ex.com")) return "v2ex";
  if (r.includes("linux.do")) return "linux.do";
  if (r.includes("producthunt.com")) return "producthunt";
  if (r.includes("juejin.cn")) return "juejin";
  if (r.includes("dev.to")) return "dev.to";
  if (r.includes("ruanyifeng") || r.includes("weekly") || r.includes("ruanyf")) return "ruanyf-weekly";
  if (r.includes("hellogithub")) return "hellogithub";
  if (r.includes("t.co") || r.includes("x.com") || r.includes("twitter.com")) return "x-twitter";
  if (r.includes("google.")) return "google";
  if (r.includes("bing.")) return "bing";
  if (r.includes("duckduckgo.")) return "duckduckgo";
  if (r.includes("perplexity.ai")) return "perplexity";
  if (r.includes("chatgpt.com")) return "chatgpt";
  try {
    const u = new URL(r);
    return u.hostname.replace(/^www\./, "").slice(0, 28);
  } catch {
    return r.slice(0, 24);
  }
}

async function sha256Short(input) {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const arr = Array.from(new Uint8Array(digest));
  return arr.slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function scoreToTier(score) {
  if (score >= 88) return "SSR_ARCHITECT";
  if (score >= 74) return "A_RANCHER";
  if (score >= 56) return "B_WRANGLER";
  if (score >= 38) return "C_WORKHORSE";
  return "D_MANUAL";
}

function buildFallbackRoast(tierCode, handle) {
  const map = {
    SSR_ARCHITECT: {
      zh: `审定意见：${handle} 已将大部分机械劳动关进定时脚本。别人还在对齐表格边框，你的流水线已经跑完验收并准点休眠。`,
      en: `Audit note: ${handle} has locked nearly all repetitive chores inside cron jobs and scripts. Clean pipelines, minimal manual toil.`
    },
    A_RANCHER: {
      zh: `审定意见：分得清“什么活该写脚本、什么活临时跑一下就行”。不盲目追新概念，但实打实每天替自己赎回一小时。`,
      en: `Audit note: Strong sense of automation ROI. You skip the hype, script the bottlenecks, and log off on schedule.`
    },
    B_WRANGLER: {
      zh: `审定意见：日常写稿查资料已经顺手，但每周仍有不少固定搬砖动作靠人工硬抗。挑两件高频杂活脚本化即可升档。`,
      en: `Audit note: Solid daily copilot habits, though recurring weekly chores still rely on manual copy-paste. Script your top two bottlenecks.`
    },
    C_WORKHORSE: {
      zh: `审定意见：工具用上了，但省下来的时间全被新塞进来的杂事填满。建议把周报、导表与格式清洗优先改成自动批处理。`,
      en: `Audit note: Tools made you faster, and your reward was twice as many tickets. Start batch-scripting recurring reporting tasks.`
    },
    D_MANUAL: {
      zh: `审定意见：地道纯手工流派，每一行表格都留着鼠标微操的余温。好消息是：随便挑一个下方工具接入，回本速度都极快。`,
      en: `Audit note: 100% hand-crafted manual workflow. Good news: automating even one weekly spreadsheet task will pay back immediately.`
    }
  };
  return map[tierCode] || map.B_WRANGLER;
}

async function fetchGithubSummary(username, env) {
  const clean = username.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 39);
  if (!clean) return null;
  const lower = clean.toLowerCase();
  if (GH_PRESETS[lower]) return GH_PRESETS[lower];

  const cacheKey = new Request(`https://autohorse.top/_internal_gh_cache_v4/${lower}`);
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return cached.json();

  const headers = {
    "User-Agent": "AutoHorse-SpecBadge/4.1 (+https://autohorse.top)",
    "Accept": "application/vnd.github+json"
  };
  if (env?.GITHUB_API_TOKEN) {
    headers.Authorization = `Bearer ${env.GITHUB_API_TOKEN}`;
  }

  const [userRes, reposRes] = await Promise.all([
    fetch(`https://api.github.com/users/${encodeURIComponent(clean)}`, { headers }),
    fetch(`https://api.github.com/users/${encodeURIComponent(clean)}/repos?per_page=100&sort=pushed`, { headers })
  ]);

  if (!userRes.ok) return null;
  const user = await userRes.json();
  const repos = reposRes.ok ? await reposRes.json() : [];

  let totalStars = 0;
  let totalForks = 0;
  let active2026 = 0;
  let flagship = null;
  const langCount = {};
  if (Array.isArray(repos)) {
    for (const r of repos) {
      const st = Number(r.stargazers_count || 0);
      totalStars += st;
      totalForks += Number(r.forks_count || 0);
      if (String(r.pushed_at || "").startsWith("2026-")) active2026++;
      if (r.language) langCount[r.language] = (langCount[r.language] || 0) + 1;
      if (!flagship || (!r.fork && flagship.isFork) || (Boolean(r.fork) === flagship.isFork && st > flagship.stars)) {
        flagship = { name: r.name || "repository", stars: st, isFork: Boolean(r.fork) };
      }
    }
  }
  const sortedLangs = Object.entries(langCount).sort((a, b) => b[1] - a[1]);
  const topLang = sortedLangs[0]?.[0] || "N/A";
  const top3Raw = sortedLangs.slice(0, 3);
  const top3Sum = top3Raw.reduce((acc, [, c]) => acc + c, 0) || 1;
  const topLangs = top3Raw.map(([lang, c], idx) => ({
    lang,
    pct: idx === top3Raw.length - 1
      ? Math.max(1, 100 - top3Raw.slice(0, -1).reduce((s, [, x]) => s + Math.round((x / top3Sum) * 100), 0))
      : Math.max(1, Math.round((c / top3Sum) * 100))
  }));

  const summary = {
    login: user.login,
    name: user.name || user.login,
    avatar_url: user.avatar_url || "",
    public_repos: Number(user.public_repos || 0),
    followers: Number(user.followers || 0),
    total_stars: totalStars,
    total_forks: totalForks,
    active_2026_repos: active2026,
    top_lang: topLang,
    top_langs: topLangs.length ? topLangs : [{ lang: topLang, pct: 100 }],
    flagship_repo: flagship ? { name: flagship.name, stars: flagship.stars } : { name: "open-source", stars: totalStars },
    created_year: user.created_at ? new Date(user.created_at).getUTCFullYear() : 2024
  };

  const cacheResp = new Response(JSON.stringify(summary), {
    headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" }
  });
  await cache.put(cacheKey, cacheResp.clone());
  return summary;
}

function computeGithubAudit(gh) {
  const repoPts = Math.min(30, gh.public_repos * 0.9);
  const starPts = Math.min(38, Math.log10(gh.total_stars + 1) * 14);
  const followerPts = Math.min(20, Math.log10(gh.followers + 1) * 9);
  const seniorityPts = Math.min(11, Math.max(2, 2027 - (gh.created_year || 2024)));
  const score = Math.max(32, Math.min(99, Math.round(repoPts + starPts + followerPts + seniorityPts)));
  const tierCode = scoreToTier(score);
  const axes = [
    Math.min(99, Math.round(45 + starPts * 1.3)),
    Math.min(98, Math.round(48 + repoPts * 1.5)),
    Math.min(99, score),
    Math.min(96, Math.round(42 + followerPts * 2.4)),
    Math.min(99, Math.round(50 + seniorityPts * 4))
  ];
  return { score, tierCode, axes };
}

function formatCompactNum(n) {
  const num = Number(n || 0);
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 10000) return `${(num / 1000).toFixed(0)}k`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
  return String(num);
}

function renderGithubBadgeSvg(handle, tierCode, score, stars) {
  const tier = TIER_META[tierCode] || TIER_META.B_WRANGLER;
  const starStr = stars >= 1000 ? `${(stars / 1000).toFixed(1)}k` : String(stars);
  const rightText = `${tier.badge} · ${score}/100${stars ? ` · ★ ${starStr}` : ""}`;
  const leftW = 104;
  const rightW = Math.max(158, rightText.length * 7.2 + 22);
  const totalW = Math.round(leftW + rightW);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="24" role="img" aria-label="AutoHorse: ${escapeXml(rightText)}">
  <rect width="${totalW}" height="24" fill="#F5F2EB"/>
  <rect width="${leftW}" height="24" fill="#161614"/>
  <rect x="8" y="8" width="8" height="8" fill="#DF3B1A"/>
  <rect x="0.5" y="0.5" width="${totalW - 1}" height="23" fill="none" stroke="#161614" stroke-width="1"/>
  <text x="22" y="16" fill="#F5F2EB" font-family="Menlo,Consolas,monospace" font-size="10.5" font-weight="bold">AUTOHORSE</text>
  <text x="${leftW + 10}" y="16" fill="#161614" font-family="Menlo,Consolas,monospace" font-size="10.5" font-weight="bold">${escapeXml(rightText)}</text>
</svg>`;
}

const CARD_THEMES = {
  paper: {
    bg: "#F5F2EB",
    ink: "#161614",
    muted: "#57534E",
    ruleLight: "#C8C1B4",
    cellBg: "#EFECE3",
    accent: "#DF3B1A",
    radarFill: "rgba(223,59,26,0.16)"
  },
  dark: {
    bg: "#141413",
    ink: "#F5F2EB",
    muted: "#A8A29E",
    ruleLight: "#383632",
    cellBg: "#1E1D1B",
    accent: "#EA4C2B",
    radarFill: "rgba(234,76,43,0.22)"
  },
  blueprint: {
    bg: "#0E2439",
    ink: "#EEF6FF",
    muted: "#93B4D4",
    ruleLight: "#2A4E6E",
    cellBg: "#14304B",
    accent: "#F59E0B",
    radarFill: "rgba(245,158,11,0.24)"
  },
  terminal: {
    bg: "#0D1110",
    ink: "#E6ECE8",
    muted: "#879B8F",
    ruleLight: "#26362E",
    cellBg: "#141B18",
    accent: "#22C55E",
    radarFill: "rgba(34,197,94,0.22)"
  }
};

function normalizeCardTheme(raw) {
  const t = String(raw || "paper").toLowerCase().trim();
  if (CARD_THEMES[t]) return t;
  if (/dark|tokyo|dracula|radical|onedark|midnight|slate|night|aura/.test(t)) return "dark";
  if (/blue|nord|cobalt|ocean|cyan|indigo/.test(t)) return "blueprint";
  if (/term|matrix|gruv|green|hacker|mono|console/.test(t)) return "terminal";
  return "paper";
}

const REPO_PRESETS = {
  "autohorsetoplab/autohorse": {
    full_name: "autohorsetoplab/autohorse",
    description: "Swiss spec-sheet GitHub README SVG cards, 9 offline dev utilities & 36 zero-cost tools on Cloudflare Workers + D1.",
    stargazers_count: 0,
    forks_count: 0,
    open_issues_count: 0,
    language: "JavaScript",
    license: "MIT"
  },
  "torvalds/linux": {
    full_name: "torvalds/linux",
    description: "Linux kernel source tree",
    stargazers_count: 215000,
    forks_count: 59800,
    open_issues_count: 0,
    language: "C",
    license: "GPL-2.0"
  },
  "vuejs/core": {
    full_name: "vuejs/core",
    description: "Progressive JavaScript framework for building modern web user interfaces.",
    stargazers_count: 51200,
    forks_count: 8900,
    open_issues_count: 610,
    language: "TypeScript",
    license: "MIT"
  },
  "cloudflare/workers-sdk": {
    full_name: "cloudflare/workers-sdk",
    description: "Home to Wrangler, the CLI for Cloudflare Workers.",
    stargazers_count: 3400,
    forks_count: 840,
    open_issues_count: 420,
    language: "TypeScript",
    license: "Apache-2.0"
  }
};

async function fetchRepoSummary(owner, repo, env) {
  const cleanOwner = String(owner || "").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 39);
  const cleanRepo = String(repo || "").replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 80);
  if (!cleanOwner || !cleanRepo) return null;
  const key = `${cleanOwner}/${cleanRepo}`.toLowerCase();
  if (key !== "autohorsetoplab/autohorse" && REPO_PRESETS[key]) return REPO_PRESETS[key];

  const cacheKey = new Request(`https://autohorse.top/_internal_repo_cache_v2/${key}`);
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return cached.json();

  const headers = {
    "User-Agent": "AutoHorse-SpecBadge/3.9 (+https://autohorse.top)",
    "Accept": "application/vnd.github+json"
  };
  if (env?.GITHUB_API_TOKEN) {
    headers.Authorization = `Bearer ${env.GITHUB_API_TOKEN}`;
  }

  const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(cleanOwner)}/${encodeURIComponent(cleanRepo)}`, { headers }).catch(() => null);
  if (!res || !res.ok) return REPO_PRESETS[key] || null;
  const r = await res.json();
  const summary = {
    full_name: r.full_name || `${cleanOwner}/${cleanRepo}`,
    description: String(r.description || "Open-source GitHub repository").slice(0, 96),
    stargazers_count: Number(r.stargazers_count || 0),
    forks_count: Number(r.forks_count || 0),
    open_issues_count: Number(r.open_issues_count || 0),
    language: r.language || "N/A",
    license: r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION" ? r.license.spdx_id : "OSS"
  };

  const cacheResp = new Response(JSON.stringify(summary), {
    headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" }
  });
  await cache.put(cacheKey, cacheResp.clone());
  return summary;
}

function renderRepoCardSvg(repoData, themeRaw = "paper") {
  const theme = normalizeCardTheme(themeRaw);
  const { bg, ink, muted, ruleLight, cellBg, accent } = CARD_THEMES[theme];
  const fullName = String(repoData.full_name || "owner/repo");
  const desc = String(repoData.description || "Open-source repository").slice(0, 68);
  const license = String(repoData.license || "OSS").slice(0, 14);
  const cells = [
    { k: "STARS", v: formatCompactNum(repoData.stargazers_count) },
    { k: "FORKS", v: formatCompactNum(repoData.forks_count) },
    { k: "ISSUES", v: formatCompactNum(repoData.open_issues_count) },
    { k: "LANGUAGE", v: String(repoData.language || "N/A").slice(0, 12) }
  ].map((c, idx) => {
    const cx = 18 + idx * 116;
    const valSize = c.v.length >= 9 ? "11" : "13.5";
    return `<g>
      <rect x="${cx}" y="78" width="110" height="40" fill="${cellBg}" stroke="${ruleLight}" stroke-width="0.75"/>
      <text x="${cx + 7}" y="91" fill="${muted}" font-family="Menlo,Consolas,monospace" font-size="7.4" font-weight="bold">${c.k}</text>
      <text x="${cx + 7}" y="110" fill="${ink}" font-family="Menlo,Consolas,monospace" font-size="${valSize}" font-weight="bold">${escapeXml(c.v)}</text>
    </g>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="148" viewBox="0 0 495 148" role="img" aria-label="AutoHorse Repo Spec Sheet: ${escapeXml(fullName)}">
  <rect width="495" height="148" fill="${bg}"/>
  <rect x="5" y="5" width="485" height="138" fill="none" stroke="${ink}" stroke-width="2"/>
  <rect x="9" y="9" width="477" height="130" fill="none" stroke="${ink}" stroke-width="0.75"/>
  <rect x="18" y="16" width="8" height="8" fill="${accent}"/>
  <text x="31" y="23.5" fill="${ink}" font-family="Menlo,Consolas,monospace" font-size="9" font-weight="bold" letter-spacing="0.4">AUTOHORSE.TOP // REPO SPEC-SHEET</text>
  <rect x="408" y="13.5" width="69" height="14" fill="none" stroke="${accent}" stroke-width="1"/>
  <text x="442.5" y="23" text-anchor="middle" fill="${accent}" font-family="Menlo,Consolas,monospace" font-size="7.8" font-weight="bold">${escapeXml(license)}</text>
  <line x1="9" y1="32" x2="486" y2="32" stroke="${ink}" stroke-width="1.1"/>
  <text x="18" y="52" fill="${ink}" font-family="Georgia,'Times New Roman',serif" font-size="16" font-weight="bold">${escapeXml(fullName.slice(0, 38))}</text>
  <text x="18" y="67" fill="${muted}" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" font-size="9.8">${escapeXml(desc)}</text>
  ${cells}
  <line x1="9" y1="124" x2="486" y2="124" stroke="${ruleLight}" stroke-width="0.75"/>
  <text x="18" y="134.5" fill="${muted}" font-family="Menlo,Consolas,monospace" font-size="7.6">CLOUDFLARE EDGE CACHED · ZERO 503</text>
  <text x="476" y="134.5" text-anchor="end" fill="${ink}" font-family="Menlo,Consolas,monospace" font-size="7.8" font-weight="bold">autohorse.top</text>
</svg>`;
}

function renderGithubCardSvg(gh, tierCode, score, axes, themeRaw = "paper") {
  const tier = TIER_META[tierCode] || TIER_META.B_WRANGLER;
  const theme = normalizeCardTheme(themeRaw);
  const { bg, ink, muted, ruleLight, cellBg, accent, radarFill } = CARD_THEMES[theme];

  const login = String(gh.login || "developer");
  const displayName = String(gh.name || login);
  const safeAxes = Array.isArray(axes) && axes.length === 5 ? axes : [78, 74, 82, 70, 80];

  const rcx = 409, rcy = 104, rad = 37;
  const ringPolys = [0.35, 0.7, 1].map((scale) => {
    const pts = [];
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      pts.push(`${(rcx + Math.cos(a) * rad * scale).toFixed(1)},${(rcy + Math.sin(a) * rad * scale).toFixed(1)}`);
    }
    return `<polygon points="${pts.join(" ")}" fill="none" stroke="${ruleLight}" stroke-width="0.75"/>`;
  }).join("");

  const axisSpokes = [0, 1, 2, 3, 4].map((i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return `<line x1="${rcx}" y1="${rcy}" x2="${(rcx + Math.cos(a) * rad).toFixed(1)}" y2="${(rcy + Math.sin(a) * rad).toFixed(1)}" stroke="${ruleLight}" stroke-width="0.65"/>`;
  }).join("");

  const valPts = safeAxes.map((v, i) => {
    const s = Math.max(0.16, Math.min(1, Number(v || 60) / 100));
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return {
      x: (rcx + Math.cos(a) * rad * s).toFixed(1),
      y: (rcy + Math.sin(a) * rad * s).toFixed(1)
    };
  });
  const dataPoly = `<polygon points="${valPts.map((p) => `${p.x},${p.y}`).join(" ")}" fill="${radarFill}" stroke="${ink}" stroke-width="1.6"/>`;
  const dataDots = valPts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="2" fill="${accent}"/>`).join("");

  const radarLabels = ["STARS", "REPOS", "INDEX", "REACH", "TENURE"].map((lbl, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    const lx = (rcx + Math.cos(a) * (rad + 12)).toFixed(1);
    const ly = (rcy + Math.sin(a) * (rad + 11) + 2.5).toFixed(1);
    return `<text x="${lx}" y="${ly}" text-anchor="middle" fill="${muted}" font-family="Menlo,Consolas,monospace" font-size="6.8" font-weight="bold">${lbl}</text>`;
  }).join("");

  const cells = [
    { k: "REPOS", v: formatCompactNum(gh.public_repos) },
    { k: "STARS", v: formatCompactNum(gh.total_stars) },
    { k: "FOLLOWERS", v: formatCompactNum(gh.followers) },
    { k: "TOP LANG", v: String(gh.top_lang || "N/A").slice(0, 11) }
  ].map((c, idx) => {
    const cx = 18 + idx * 77;
    const valSize = c.v.length >= 9 ? "10.8" : "13";
    return `<g>
      <rect x="${cx}" y="88" width="73" height="48" fill="${cellBg}" stroke="${ruleLight}" stroke-width="0.75"/>
      <text x="${cx + 6}" y="101" fill="${muted}" font-family="Menlo,Consolas,monospace" font-size="7.4" font-weight="bold">${c.k}</text>
      <text x="${cx + 6}" y="124" fill="${ink}" font-family="Menlo,Consolas,monospace" font-size="${valSize}" font-weight="bold">${escapeXml(c.v)}</text>
    </g>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="195" viewBox="0 0 495 195" role="img" aria-label="AutoHorse GitHub Spec Sheet: @${escapeXml(login)} (${score}/100)">
  <rect width="495" height="195" fill="${bg}"/>
  <rect x="6" y="6" width="483" height="183" fill="none" stroke="${ink}" stroke-width="2"/>
  <rect x="10" y="10" width="475" height="175" fill="none" stroke="${ink}" stroke-width="0.75"/>
  <rect x="18" y="17.5" width="8" height="8" fill="${accent}"/>
  <text x="31" y="25" fill="${ink}" font-family="Menlo,Consolas,monospace" font-size="9.5" font-weight="bold" letter-spacing="0.4">AUTOHORSE.TOP // GITHUB SPEC-SHEET</text>
  <text x="476" y="25" text-anchor="end" fill="${muted}" font-family="Menlo,Consolas,monospace" font-size="8.4">SN-2026-${escapeXml(login.slice(0, 12).toUpperCase())}</text>
  <line x1="10" y1="35" x2="485" y2="35" stroke="${ink}" stroke-width="1.2"/>
  <line x1="334" y1="35" x2="334" y2="167" stroke="${ruleLight}" stroke-width="0.75" stroke-dasharray="3,2"/>
  <text x="18" y="58" fill="${ink}" font-family="Georgia,'Times New Roman',serif" font-size="18" font-weight="bold">@${escapeXml(login.slice(0, 17))}</text>
  <text x="18" y="74" fill="${muted}" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" font-size="10.2">${escapeXml(displayName.slice(0, 22))} · ${escapeXml(tier.en)}</text>
  <g transform="translate(271, 56) rotate(-3)">
    <rect x="-51" y="-13" width="102" height="24" fill="none" stroke="${accent}" stroke-width="1.6"/>
    <text x="0" y="3" text-anchor="middle" fill="${accent}" font-family="Menlo,Consolas,monospace" font-size="9.8" font-weight="bold">${escapeXml(tier.badge)} · ${score}</text>
  </g>
  ${cells}
  <text x="18" y="154" fill="${muted}" font-family="Menlo,Consolas,monospace" font-size="7.8">EST. ${escapeXml(gh.created_year || 2024)} · INDEX ${score}/100 · RECLAIMED +${Math.round(score * 4.1)}H/YR</text>
  ${ringPolys}
  ${axisSpokes}
  ${dataPoly}
  ${dataDots}
  ${radarLabels}
  <line x1="10" y1="167" x2="485" y2="167" stroke="${ruleLight}" stroke-width="0.75"/>
  <text x="18" y="179" fill="${muted}" font-family="Menlo,Consolas,monospace" font-size="8">CLOUDFLARE EDGE · ZERO RATE-LIMIT</text>
  <text x="476" y="179" text-anchor="end" fill="${ink}" font-family="Menlo,Consolas,monospace" font-size="8.2" font-weight="bold">autohorse.top/u/${escapeXml(login.slice(0, 18))}</text>
</svg>`;
}

function renderWrappedSvg(gh, tierCode, score, themeRaw = "paper") {
  const tier = TIER_META[tierCode] || TIER_META.B_WRANGLER;
  const theme = normalizeCardTheme(themeRaw);
  const { bg, ink, muted, ruleLight, cellBg, accent } = CARD_THEMES[theme];
  const login = String(gh.login || "developer");
  const displayName = String(gh.name || login);
  const tenureYrs = Math.max(1, 2027 - Number(gh.created_year || 2024));
  const active26 = gh.active_2026_repos ?? Math.min(gh.public_repos || 1, 12);
  const flagName = gh.flagship_repo?.name || "repositories";
  const flagStars = formatCompactNum(gh.flagship_repo?.stars ?? gh.total_stars ?? 0);
  const langs = Array.isArray(gh.top_langs) && gh.top_langs.length
    ? gh.top_langs
    : [{ lang: gh.top_lang || "Code", pct: 100 }];

  const barColors = [accent, ink, muted];
  let curX = 18;
  const barTotalW = 459;
  const barRects = langs.map((item, idx) => {
    const w = idx === langs.length - 1 ? Math.max(4, 18 + barTotalW - curX) : Math.max(8, Math.round((item.pct / 100) * barTotalW));
    const rect = `<rect x="${curX}" y="148" width="${w}" height="9" fill="${barColors[idx % barColors.length]}"/>`;
    curX += w;
    return rect;
  }).join("");
  const langLegend = langs.map((item) => `${item.lang} ${item.pct}%`).join("  ·  ");

  const cells = [
    { k: "2026 ACTIVE", v: `${active26} REPOS` },
    { k: "TOTAL STARS", v: formatCompactNum(gh.total_stars) },
    { k: "PUBLIC REPOS", v: formatCompactNum(gh.public_repos) },
    { k: "FOLLOWERS", v: formatCompactNum(gh.followers) }
  ].map((c, idx) => {
    const cx = 18 + idx * 116;
    const valSize = c.v.length >= 9 ? "11" : "13";
    return `<g>
      <rect x="${cx}" y="86" width="111" height="44" fill="${cellBg}" stroke="${ruleLight}" stroke-width="0.75"/>
      <text x="${cx + 7}" y="99" fill="${muted}" font-family="Menlo,Consolas,monospace" font-size="7.3" font-weight="bold">${c.k}</text>
      <text x="${cx + 7}" y="120" fill="${ink}" font-family="Menlo,Consolas,monospace" font-size="${valSize}" font-weight="bold">${escapeXml(c.v)}</text>
    </g>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="236" viewBox="0 0 495 236" role="img" aria-label="2026 GitHub Spec Receipt: @${escapeXml(login)}">
  <rect width="495" height="236" fill="${bg}"/>
  <rect x="6" y="6" width="483" height="224" fill="none" stroke="${ink}" stroke-width="2"/>
  <rect x="10" y="10" width="475" height="216" fill="none" stroke="${ink}" stroke-width="0.75"/>
  <rect x="18" y="17.5" width="8" height="8" fill="${accent}"/>
  <text x="31" y="25" fill="${ink}" font-family="Menlo,Consolas,monospace" font-size="9.2" font-weight="bold" letter-spacing="0.4">AUTOHORSE.TOP // 2026 GITHUB ANNUAL RECEIPT</text>
  <text x="476" y="25" text-anchor="end" fill="${muted}" font-family="Menlo,Consolas,monospace" font-size="8.2">DOC-2026-${escapeXml(login.slice(0, 12).toUpperCase())}</text>
  <line x1="10" y1="35" x2="485" y2="35" stroke="${ink}" stroke-width="1.2"/>
  <text x="18" y="58" fill="${ink}" font-family="Georgia,'Times New Roman',serif" font-size="18.5" font-weight="bold">@${escapeXml(login.slice(0, 20))}</text>
  <text x="18" y="74" fill="${muted}" font-family="Menlo,Consolas,monospace" font-size="8.8">${escapeXml(displayName.slice(0, 22))} · EST. ${escapeXml(gh.created_year || 2024)} (${tenureYrs}Y) · ${escapeXml(tier.en.toUpperCase())}</text>
  <g transform="translate(418, 56) rotate(-2.5)">
    <rect x="-54" y="-13" width="108" height="24" fill="none" stroke="${accent}" stroke-width="1.6"/>
    <text x="0" y="3" text-anchor="middle" fill="${accent}" font-family="Menlo,Consolas,monospace" font-size="9.6" font-weight="bold">${escapeXml(tier.badge)} · ${score}</text>
  </g>
  ${cells}
  <text x="18" y="143" fill="${muted}" font-family="Menlo,Consolas,monospace" font-size="7.4" font-weight="bold">PRIMARY STACK DISTRIBUTION · ${escapeXml(langLegend.slice(0, 56))}</text>
  ${barRects}
  <rect x="18" y="148" width="${barTotalW}" height="9" fill="none" stroke="${ink}" stroke-width="0.6"/>
  <text x="18" y="176" fill="${ink}" font-family="Menlo,Consolas,monospace" font-size="8.3" font-weight="bold">FLAGSHIP REPO: ${escapeXml(flagName.slice(0, 24))} (★ ${escapeXml(flagStars)}) · EST. +${Math.round(score * 4.1)}H RECLAIMED</text>
  <text x="18" y="191" fill="${muted}" font-family="Menlo,Consolas,monospace" font-size="7.8">VERIFIED PUBLIC OPEN-SOURCE LEDGER · ZERO OAUTH REQUIRED</text>
  <line x1="10" y1="203" x2="485" y2="203" stroke="${ruleLight}" stroke-width="0.75" stroke-dasharray="3,2"/>
  <text x="18" y="216" fill="${muted}" font-family="Menlo,Consolas,monospace" font-size="7.8">MINT YOUR 2026 RECEIPT →</text>
  <text x="476" y="216" text-anchor="end" fill="${ink}" font-family="Menlo,Consolas,monospace" font-size="8.2" font-weight="bold">autohorse.top/2026/${escapeXml(login.slice(0, 16))}</text>
</svg>`;
}

function renderOgSvg(title, subtitle, badge, score, handle) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#F5F2EB"/>
  <rect x="36" y="36" width="1128" height="558" fill="none" stroke="#161614" stroke-width="4"/>
  <rect x="46" y="46" width="1108" height="538" fill="none" stroke="#161614" stroke-width="1"/>
  <rect x="84" y="88" width="18" height="18" fill="#DF3B1A"/>
  <text x="114" y="106" fill="#161614" font-family="monospace" font-size="24" font-weight="bold">AUTOHORSE.TOP // 2026 WORKFLOW INSPECTION SLIP</text>
  <line x1="84" y1="130" x2="1116" y2="130" stroke="#161614" stroke-width="2"/>
  <rect x="84" y="168" width="210" height="52" fill="none" stroke="#DF3B1A" stroke-width="3"/>
  <text x="189" y="203" fill="#DF3B1A" font-family="monospace" font-size="28" font-weight="bold" text-anchor="middle">${escapeXml(badge)}</text>
  <text x="84" y="300" fill="#161614" font-family="Georgia,serif" font-size="60" font-weight="bold">${escapeXml(title)}</text>
  <text x="84" y="356" fill="#4A4843" font-family="monospace" font-size="26" font-weight="bold">@${escapeXml(handle)} · INDEX: ${escapeXml(score)}/100</text>
  <text x="84" y="438" fill="#161614" font-family="sans-serif" font-size="28">${escapeXml(subtitle.slice(0, 72))}</text>
  <text x="84" y="534" fill="#57534E" font-family="monospace" font-size="22">Stop pulling the cart. Put repetitive work in a script. → autohorse.top</text>
</svg>`;
}

function renderCostCtaStrip(isEn = false) {
  const p = isEn ? "/en" : "";
  return `
    <div style="margin-top:24px;padding:16px 18px;background:#F5F2EB;border:1.5px solid #161614;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
        <strong style="font-family:var(--mono);font-size:0.78rem;color:#DF3B1A;">${isEn ? "[COMMERCIAL COST BENCHMARKS · 2026 PRICING]" : "[2026 商业选型与真实月费账单计算器]"}</strong>
        <a href="${p}/calc" class="nav-btn">${isEn ? "ALL 24 CALCULATORS →" : "全部 24 款计算器 →"}</a>
      </div>
      <p style="font-size:0.88rem;color:#3A3834;margin-bottom:10px;">${isEn
        ? "Estimate real monthly spend before committing to an API, coding seat, vector DB, GPU cloud, or serverless host:"
        : "接入生产前先算清真实月账单，支持 URL 参数分享与一键导出 Markdown 选型对比表："}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;font-family:var(--mono);font-size:0.74rem;">
        <a href="${p}/calc/llm-api-cost" class="nav-btn">LLM API</a>
        <a href="${p}/calc/coding-agent-cost" class="nav-btn">Cursor vs Windsurf</a>
        <a href="${p}/calc/hosting-cost" class="nav-btn">Cloudflare vs Vercel</a>
        <a href="${p}/calc/rag-vector-cost" class="nav-btn">Vector DB</a>
        <a href="${p}/calc/voice-ai-cost" class="nav-btn">Voice AI</a>
        <a href="${p}/calc/browser-scraping-cost" class="nav-btn">Scraping API</a>
        <a href="${p}/calc/postgres-db-cost" class="nav-btn">Postgres DB</a>
        <a href="${p}/calc/media-gen-cost" class="nav-btn">Image/Video AI</a>
        <a href="${p}/calc/email-api-cost" class="nav-btn">Email API</a>
        <a href="${p}/calc/auth-billing-cost" class="nav-btn">Auth / MAU</a>
        <a href="${p}/calc/workflow-queue-cost" class="nav-btn">Workflows</a>
        <a href="${p}/calc/cicd-runner-cost" class="nav-btn">CI/CD Runners</a>
        <a href="${p}/calc/object-storage-cost" class="nav-btn">Storage / R2</a>
        <a href="${p}/calc/payment-billing-cost" class="nav-btn">Payments / MoR</a>
        <a href="${p}/calc/realtime-ws-cost" class="nav-btn">Realtime WS</a>
        <a href="${p}/calc/feature-flag-cost" class="nav-btn">Feature Flags</a>
        <a href="${p}/calc/error-monitoring-cost" class="nav-btn">Error / APM</a>
        <a href="${p}/calc/ai-search-api-cost" class="nav-btn">AI Search API</a>
        <a href="${p}/calc/cloud-sandbox-cost" class="nav-btn">Cloud Sandbox</a>
        <a href="${p}/calc/ai-gateway-cost" class="nav-btn">AI Gateway</a>
        <a href="${p}/calc/serverless-redis-cost" class="nav-btn">Redis / KV</a>
        <a href="${p}/calc/cdn-waf-cost" class="nav-btn">CDN / WAF</a>
        <a href="${p}/vs" class="nav-btn">All 24 Comparisons →</a>
        <a href="${p}/calc#sponsor" class="nav-btn" style="border-color:#DF3B1A;color:#DF3B1A;">${isEn ? "Sponsor ($49/mo) →" : "推荐位赞助 ($49/月) →"}</a>
      </div>
    </div>`;
}

const COMMERCIAL_VS_PAGES = [
  {
    slug: "cursor-vs-windsurf",
    calcSlug: "coding-agent-cost",
    zhTitle: "2026 Cursor vs Windsurf vs Copilot 团队月费与超额对比",
    enTitle: "Cursor vs Windsurf vs Copilot (2026 Pricing & Team Cost Breakdown)",
    zhDesc: "实测对比 Cursor Pro/Business（$20/$40）、Windsurf Pro（$15）、GitHub Copilot（$19）与 BYOK DeepSeek 的团队月费与重度请求超额陷阱。",
    enDesc: "Side-by-side 2026 cost comparison of Cursor Pro/Business ($20/$40), Windsurf Pro ($15), GitHub Copilot ($19), and BYOK Cline/Roo + DeepSeek.",
    rows: [
      ["Cursor Pro", "$20 / seat / mo", "500 fast premium reqs (+$0.04/req overage)", "cursor"],
      ["Cursor Business", "$40 / seat / mo", "500 fast reqs + org privacy & SSO", "cursor"],
      ["Windsurf Pro", "$15 / seat / mo", "500 prompt credits (+$10/300 credits)", "windsurf"],
      ["GitHub Copilot Business", "$19 / seat / mo", "Unlimited inline + 300 premium reqs", "copilot"],
      ["BYOK (Cline / Roo + DeepSeek)", "$0 seat + ~$3-6 API", "Pay-as-you-go token billing", "deepseek"]
    ],
    zhVerdict: "10 人以下追求极限性价比可选 Windsurf Pro（$15/席）或 BYOK DeepSeek；重度重构团队若每日超额，Cursor Business 需预留额外请求预算。",
    enVerdict: "Windsurf Pro ($15/seat) or BYOK Cline + DeepSeek V3 cuts team spend by 25%-70%, while Cursor remains strongest for heavy multi-file Composer workflows."
  },
  {
    slug: "deepseek-vs-openai",
    calcSlug: "llm-api-cost",
    zhTitle: "DeepSeek V3/R1 vs OpenAI GPT-4.1/4o API 真实月费与缓存省钱对比",
    enTitle: "DeepSeek V3/R1 vs OpenAI GPT-4.1/4o: 2026 API Cost & Cache Math",
    zhDesc: "按百万 Token 输入输出量与 Prompt 缓存命中率，直观对比 DeepSeek V3/R1、GPT-4.1、GPT-4o 与 Claude Sonnet 4 的每月 API 账单差距。",
    enDesc: "Compare per-1M token pricing, prompt-cache discounts, and real monthly API bills across DeepSeek V3/R1, GPT-4.1, GPT-4o, and Claude Sonnet 4.",
    rows: [
      ["DeepSeek V3", "$0.27 / 1M in", "$1.10 / 1M out (75%+ cache hit discount)", "deepseek"],
      ["DeepSeek R1", "$0.55 / 1M in", "$2.19 / 1M out (reasoning)", "deepseek"],
      ["OpenAI GPT-4.1", "$2.00 / 1M in", "$8.00 / 1M out (75% cache discount)", "openai"],
      ["OpenAI GPT-4o", "$2.50 / 1M in", "$10.00 / 1M out (50% cache discount)", "openai"],
      ["OpenRouter Multi-Model", "Unified API", "Zero lock-in routing across 200+ models", "openrouter"]
    ],
    zhVerdict: "在 25M 输入 + 5M 输出规模下，DeepSeek V3 月费约 $10-12，而 GPT-4o 高达 $110+，通过 OpenRouter 路由可在保留容灾的同时节省 80%+ 账单。",
    enVerdict: "At 25M input + 5M output tokens/mo, DeepSeek V3 runs ~$10-$12/mo vs $110+ on GPT-4o. Routing non-critical tasks via OpenRouter cuts spend 80%+."
  },
  {
    slug: "cloudflare-vs-vercel",
    calcSlug: "hosting-cost",
    zhTitle: "Cloudflare Workers vs Vercel Pro 真实账单与出站流量超额对比",
    enTitle: "Cloudflare Workers vs Vercel Pro (2026 Egress & Seat Cost Comparison)",
    zhDesc: "拆解 Cloudflare Workers（$5 零流量费）与 Vercel Pro（$20/席 + $0.15/GB 超额流量）在中高流量 SaaS 与 API 场景下的真实月费差距。",
    enDesc: "Compare Cloudflare Workers Paid ($5 flat + $0 egress) against Vercel Pro ($20/seat + $0.15/GB egress overage) and Railway/Render/Fly.io.",
    rows: [
      ["Cloudflare Workers Paid", "$5 / mo flat", "$0.30 / M extra reqs · $0 egress", "cloudflare"],
      ["Fly.io", "~$10 / mo (2x shared)", "$0.02 / GB egress after 100 GB", "flyio"],
      ["Railway Pro", "$20 / seat / mo", "$0.05 / GB egress + usage", "railway"],
      ["Render Team", "$19 / seat + $7", "$0.10 / GB egress after 500 GB", "render"],
      ["Vercel Pro", "$20 / seat / mo", "$0.15 / GB egress after 1 TB + $0.60/M reqs", "vercel"]
    ],
    zhVerdict: "对于高频 API、动态 SVG 或高流量站点，Cloudflare Workers 的 $0 出站流量费可避免 Vercel Pro 在突发流量下的天价超额账单。",
    enVerdict: "Cloudflare Workers' $0 egress policy eliminates bandwidth shock on media/API workloads, saving 70%-95% vs seat-plus-egress PaaS plans."
  },
  {
    slug: "pinecone-vs-pgvector",
    calcSlug: "rag-vector-cost",
    zhTitle: "Pinecone Serverless vs Supabase pgvector vs Cloudflare Vectorize 成本对比",
    enTitle: "Pinecone Serverless vs Supabase pgvector vs Cloudflare Vectorize (2026)",
    zhDesc: "对比百万级 1536 维向量的存储费与百万次检索费，帮你选出最省钱的 RAG 向量数据库方案。",
    enDesc: "Compare monthly storage and query costs for 1M-10M 1536-dim vectors across Cloudflare Vectorize, Supabase pgvector, Qdrant Cloud, and Pinecone.",
    rows: [
      ["Cloudflare Vectorize", "$5 base + $0.04/M dims", "$0.01 / 1M queried dims", "cloudflare"],
      ["Supabase Pro + pgvector", "$25 / mo base", "Included 8 GB Postgres + $0.125/GB", "supabase"],
      ["Qdrant Cloud", "~$25 / mo cluster", "Predictable RAM/disk node pricing", "qdrant"],
      ["Pinecone Serverless", "$0.33 / GB / mo", "$8.25 / 1M read units + $2/1M writes", "pinecone"]
    ],
    zhVerdict: "中小规模 RAG（<500 万条）用 Cloudflare Vectorize 或已有的 Supabase pgvector 最省钱；高 QPS 隔离检索可上 Qdrant 或 Pinecone。",
    enVerdict: "Cloudflare Vectorize and Supabase pgvector win for <5M vectors by bundling compute/DB; Qdrant and Pinecone shine at high-throughput isolated workloads."
  },
  {
    slug: "runpod-vs-vastai",
    calcSlug: "gpu-cloud-cost",
    zhTitle: "RunPod vs Vast.ai vs Lambda Labs vs Modal GPU 算力月费对比",
    enTitle: "RunPod vs Vast.ai vs Lambda Labs vs Modal (2026 GPU Cloud Pricing)",
    zhDesc: "按 H100、A100、L40S 与 RTX 4090 每小时单价，对比主流 GPU 云平台与 AWS EC2 的月度/年度算力预算。",
    enDesc: "Compare hourly and monthly H100, A100, L40S, and RTX 4090 costs across Vast.ai, RunPod, Lambda Labs, Modal Serverless, and AWS EC2.",
    rows: [
      ["Vast.ai (Verified)", "$1.85/hr H100 · $0.99/hr A100", "Lowest spot/marketplace rates", "vastai"],
      ["RunPod Secure Cloud", "$2.69/hr H100 · $1.64/hr A100", "Fast pod startup + serverless GPUs", "runpod"],
      ["Lambda Labs", "$2.99/hr H100 · $1.29/hr A100", "Dedicated bare-metal clusters", "lambda"],
      ["Modal Serverless", "$3.95/hr H100 · $2.50/hr A100", "Pay-per-second autoscaling to zero", "modal"],
      ["AWS EC2 (p5/p4de)", "$6.88/hr H100 · $5.12/hr A100", "Enterprise VPC & compliance", "aws"]
    ],
    zhVerdict: "间歇性推理用 Modal 按秒计费最省；长时微调用 Vast.ai 或 RunPod 可比 AWS EC2 直接省下 60%-75% 算力费。",
    enVerdict: "Modal wins for bursty inference with scale-to-zero; RunPod and Vast.ai cut long-running training & fine-tuning bills 60%-75% vs AWS EC2."
  },
  {
    slug: "elevenlabs-vs-openai-realtime",
    calcSlug: "voice-ai-cost",
    zhTitle: "2026 ElevenLabs vs OpenAI Realtime API vs Vapi 语音 Agent 月费对比",
    enTitle: "ElevenLabs vs OpenAI Realtime API vs Vapi (2026 Voice AI Pricing)",
    zhDesc: "按每月通话分钟数拆解 OpenAI Realtime、ElevenLabs Conversational、Vapi 与 Deepgram + Cartesia BYOK 语音 Agent 的真实每分钟成本。",
    enDesc: "Compare per-minute and monthly costs for Voice AI agents across OpenAI Realtime API, ElevenLabs, Vapi, Gemini Live, and Deepgram + Cartesia BYOK.",
    rows: [
      ["Deepgram + Cartesia BYOK", "~$0.032 / min", "STT + LLM + Sonic TTS modular stack", "deepgram"],
      ["Gemini Live API", "~$0.045 / min", "Native multimodal audio-in/audio-out", "gemini"],
      ["ElevenLabs Conversational", "$0.08 / min", "Turnkey voice + turn detection + studio TTS", "elevenlabs"],
      ["Vapi Managed Platform", "$0.05 + model/TTS (~$0.13/min)", "Orchestration + telephony + analytics", "vapi"],
      ["OpenAI Realtime API (gpt-4o)", "~$0.22 / min", "Native speech-to-speech (~$0.06 in + $0.16 out)", "openai"]
    ],
    zhVerdict: "10,000 分钟/月以下用 ElevenLabs 或 Vapi 上线最快；超过 30,000 分钟/月切到 Deepgram + Cartesia BYOK 可省 65%-80% 账单。",
    enVerdict: "ElevenLabs or Vapi ships fastest under 10k mins/mo; above 30k mins/mo, switching to Deepgram + Cartesia BYOK saves 65%-80%."
  },
  {
    slug: "firecrawl-vs-apify",
    calcSlug: "browser-scraping-cost",
    zhTitle: "2026 Firecrawl vs Apify vs Browserless vs Cloudflare 网页抓取月费对比",
    enTitle: "Firecrawl vs Apify vs Browserless vs Cloudflare (2026 Scraping Cost)",
    zhDesc: "按每月抓取网页数与无头浏览器渲染比例，对比 Firecrawl、Apify、Browserless、Bright Data 与 Cloudflare Browser Rendering 的真实月费。",
    enDesc: "Compare monthly web scraping & headless browser costs across Cloudflare Browser Rendering, Browserless, Apify, Firecrawl, and Bright Data.",
    rows: [
      ["Cloudflare Browser Rendering", "$5/mo Workers + $0.09/browser hr", "Lowest cost for custom Playwright/Puppeteer", "cloudflare"],
      ["Browserless.io", "$50/mo (40k units) · $0.00125/page", "Managed Chrome fleet + stealth", "browserless"],
      ["Apify Platform", "$49/mo Starter + ~$0.002/page", "1,500+ ready-made actors + proxy pool", "apify"],
      ["Firecrawl API", "$16/mo (3k) · $83/mo (100k pages)", "Clean LLM-ready Markdown + /crawl", "firecrawl"],
      ["Bright Data Web Unlocker", "~$1.50 / 1k reqs ($0.0015/page)", "Residential proxies + CAPTCHA-heavy sites", "brightdata"]
    ],
    zhVerdict: "自写 Playwright 跑在 Cloudflare Browser Rendering 成本最低；要省掉解析清洗直接喂给 RAG/LLM，10 万页级别用 Firecrawl 最省人效。",
    enVerdict: "Cloudflare Browser Rendering wins on raw compute cost for custom Playwright; Firecrawl saves the most engineering time for LLM-ready Markdown."
  },
  {
    slug: "neon-vs-supabase",
    calcSlug: "postgres-db-cost",
    zhTitle: "2026 Neon vs Supabase vs Cloudflare D1 Serverless 数据库月费对比",
    enTitle: "Neon vs Supabase vs Cloudflare D1 (2026 Serverless DB Pricing)",
    zhDesc: "按数据库体积（GB）、每月活跃计算小时数与出站流量，对比 Neon、Supabase、Cloudflare D1、Turso 与 AWS RDS Postgres 的真实月费。",
    enDesc: "Compare monthly serverless database costs across Cloudflare D1, Neon Postgres, Supabase Pro, Turso, and AWS RDS Postgres.",
    rows: [
      ["Cloudflare D1", "$5/mo Workers + $0.75/M writes", "Zero egress · ideal for edge reads", "cloudflare"],
      ["Neon Launch", "$19/mo + $0.16/CU-hr compute", "Scale-to-zero + instant DB branching", "neon"],
      ["Supabase Pro", "$25/mo + $0.125/GB storage", "Auth + Storage + Realtime + pgvector bundled", "supabase"],
      ["Turso Scaler", "$29/mo (24 GB included)", "Embedded replicas + multi-tenant SQLite", "turso"],
      ["AWS RDS (db.t4g.medium)", "~$55/mo + $0.09/GB egress", "Dedicated VPC + enterprise compliance", "aws"]
    ],
    zhVerdict: "读多写少的边缘应用选 Cloudflare D1 最省；需要完整 Postgres + Auth/Storage 全家桶选 Supabase Pro；多分支预览环境选 Neon。",
    enVerdict: "Cloudflare D1 wins on edge read-heavy apps; Supabase Pro bundles Auth/Storage/pgvector cleanly; Neon shines for scale-to-zero and preview branching."
  },
  {
    slug: "fal-vs-replicate",
    calcSlug: "media-gen-cost",
    zhTitle: "2026 Fal.ai vs Replicate vs Runware AI 生图与视频 API 成本对比",
    enTitle: "Fal.ai vs Replicate vs Runware (2026 AI Image & Video API Pricing)",
    zhDesc: "按每月 Flux/SDXL 生图张数与 AI 视频生成秒数，对比 Runware、Fal.ai、Replicate、OpenAI GPT-Image-1 与 Runway 的真实月费。",
    enDesc: "Compare monthly AI image & video API costs across Runware, Fal.ai, Replicate, OpenAI GPT-Image-1, and Runway Gen-4.",
    rows: [
      ["Runware (Flux Dev/Schnell)", "~$0.002 - $0.006 / img", "Lowest per-image inference via custom hardware", "runware"],
      ["Fal.ai (Flux Pro / Kling)", "$0.04/MP img · $0.07/sec vid", "Fastest serverless media endpoints + queues", "fal"],
      ["Replicate (Flux / SDXL)", "~$0.05/img · $0.09/sec vid", "1000s of community & fine-tuned LoRA models", "replicate"],
      ["OpenAI GPT-Image-1", "$0.04 - $0.17 / img", "Best text rendering & instruction following", "openai"],
      ["Runway API (Gen-4 Turbo)", "$0.05 / sec video", "Production-grade commercial video generation", "runway"]
    ],
    zhVerdict: "大批量 Flux 生图选 Runware 或 Fal.ai 成本最低；跑自定义 LoRA 选 Replicate；商业视频生成直接上 Runway Gen-4 或 Fal。",
    enVerdict: "Runware and Fal.ai minimize bulk Flux image costs; Replicate wins for custom LoRAs; Runway Gen-4 leads commercial video APIs."
  },
  {
    slug: "resend-vs-postmark",
    calcSlug: "email-api-cost",
    zhTitle: "2026 Resend vs Postmark vs AWS SES 事务邮件 API 月费对比",
    enTitle: "Resend vs Postmark vs AWS SES (2026 Transactional Email Pricing)",
    zhDesc: "按每月发送邮件量（万封）对比 Resend、Postmark、SendGrid、Loops 与 AWS SES 的真实月度账单与送达率定位。",
    enDesc: "Compare monthly transactional email API spend across AWS SES, Resend, Postmark, SendGrid, and Loops by monthly email volume.",
    rows: [
      ["AWS SES", "$0.10 / 1,000 emails", "Lowest raw cost · requires own DKIM/bounce setup", "aws"],
      ["Resend Pro", "$20/mo (50k) · $90/mo (100k+)", "Best React Email DX + webhooks", "resend"],
      ["Postmark", "$15/mo (10k) · $55/mo (50k)", "Industry-best transactional inbox deliverability", "postmark"],
      ["SendGrid Essentials", "$19.95/mo (50k) · $89.95/mo (100k)", "Legacy enterprise scale + marketing campaigns", "sendgrid"],
      ["Loops.so", "$49/mo+ (audience-based)", "Built for SaaS onboarding & product emails", "loops"]
    ],
    zhVerdict: "注重 React Email 开发体验选 Resend；关键验证码与高送达率选 Postmark；百万封以上大流量直接接 AWS SES 最省。",
    enVerdict: "Resend wins on React Email DX; Postmark leads transactional deliverability; AWS SES cuts costs 90%+ above 500k emails/mo."
  },
  {
    slug: "langsmith-vs-langfuse",
    calcSlug: "llm-observability-cost",
    zhTitle: "2026 LangSmith vs Langfuse vs Helicone LLM 可观测性与 Tracing 月费对比",
    enTitle: "LangSmith vs Langfuse vs Helicone (2026 LLM Observability Pricing)",
    zhDesc: "按每月 Trace 条数（十万级）与团队席位对比 Langfuse、Helicone、LangSmith、Braintrust 与 Datadog 的真实月度账单。",
    enDesc: "Compare monthly LLM tracing & eval costs across Langfuse, Helicone, LangSmith, Braintrust, and Datadog by monthly trace volume.",
    rows: [
      ["Helicone Pro", "$20/seat (100k+ reqs · $0.25/10k)", "1-line proxy gateway + prompt caching analytics", "helicone"],
      ["Langfuse Cloud", "$59/mo Core + $8/100k units", "MIT open-source + self-hostable Tracing & Evals", "langfuse"],
      ["LangSmith Plus", "$39/seat + $0.50/1k base traces", "Tightest LangChain/LangGraph debugging integration", "langsmith"],
      ["Braintrust Pro", "$249/mo (unlimited seats · usage)", "Best CI/CD offline evals & prompt playground", "braintrust"],
      ["Datadog LLM Obs", "~$15/host + $2.50/10k spans", "Unified APM + infra + LLM compliance", "datadog"]
    ],
    zhVerdict: "想开源可控兼顾成本选 Langfuse 或 Helicone；深度绑定 LangGraph 选 LangSmith；重离线 CI Evals 团队选 Braintrust。",
    enVerdict: "Langfuse and Helicone win on open-source value; LangSmith fits LangGraph shops; Braintrust excels at CI/CD prompt evals."
  },
  {
    slug: "clerk-vs-better-auth",
    calcSlug: "auth-billing-cost",
    zhTitle: "2026 Clerk vs Better Auth vs Supabase Auth 10万 MAU 月费对比",
    enTitle: "Clerk vs Better Auth vs Supabase Auth (2026 MAU Pricing Breakdown)",
    zhDesc: "按月活用户数（MAU）与企业 SSO 连接数，对比 Better Auth（Workers 自部署）、Supabase Auth、WorkOS、Clerk 与 Auth0 的真实账单曲线。",
    enDesc: "Compare monthly SaaS authentication costs from 10k to 250k MAUs across Better Auth, Supabase Auth, WorkOS, Clerk, and Auth0.",
    rows: [
      ["Better Auth (Workers + D1)", "$5 / mo flat", "MIT open-source · $0 per-MAU tax", "betterauth"],
      ["Supabase Auth (Pro)", "$25 / mo (100k MAU incl.)", "$0.00325 / MAU over 100k", "supabase"],
      ["WorkOS AuthKit", "$0 up to 1M MAU", "$125 / mo per Enterprise SSO connection", "workos"],
      ["Clerk Pro", "$25 / mo (10k MAU) + $0.02/MAU", "Fastest React/Next.js drop-in UI · steep at 100k+", "clerk"],
      ["Auth0 Essentials", "$35 / mo → $240+/mo", "Enterprise compliance · steep MAU tiers", "auth0"]
    ],
    zhVerdict: "1 万 MAU 内 Clerk 上手最快；突破 5 万-10 万 MAU 后，Better Auth 或 WorkOS（1M 免费 MAU）每年可省下 $10,000+ 认证税。",
    enVerdict: "Clerk ships fastest under 10k MAUs; above 50k MAUs, Better Auth or WorkOS (1M free MAUs) saves $10,000+/yr in per-user tax."
  },
  {
    slug: "inngest-vs-trigger-dev",
    calcSlug: "workflow-queue-cost",
    zhTitle: "2026 Inngest vs Trigger.dev vs Cloudflare Workflows 后台任务月费对比",
    enTitle: "Inngest vs Trigger.dev vs Cloudflare Workflows (2026 Pricing Breakdown)",
    zhDesc: "按每月 Agent 工作流运行次数（百万次）与平均执行时长，对比 Cloudflare Workflows/Queues、Upstash QStash、Inngest、Trigger.dev 与 Temporal Cloud 的月度成本。",
    enDesc: "Compare monthly durable workflow and background queue bills across Cloudflare Workflows, Upstash QStash, Inngest, Trigger.dev, and Temporal Cloud.",
    rows: [
      ["Cloudflare Workflows + Queues", "$5 / mo Paid base", "$0.30/M queue ops + $0.02/M CPU ms · Zero egress", "cloudflare"],
      ["Upstash QStash", "$0 (1k/day) → $1 / 100k msgs", "HTTP push queue · $180/mo fixed Pro option", "qstash"],
      ["Inngest Pro", "$75 / mo (5M steps incl.)", "$5 / M additional steps · 100 concurrent steps", "inngest"],
      ["Trigger.dev Pro", "$50 / mo ($50 compute credit)", "Long-running Node/AI jobs · billed per compute-sec", "triggerdev"],
      ["Temporal Cloud", "$100 / mo min", "$25 / M actions + active storage · Enterprise SLA", "temporal"]
    ],
    zhVerdict: "纯边缘调度与轻量队列首选 Cloudflare Workflows（$5 起几乎无溢价）；需要完整 Node/Python 长时间运行 AI Agent 任务时 Trigger.dev 与 Inngest 最省运维。",
    enVerdict: "Cloudflare Workflows + Queues wins on raw cost ($5/mo base); Trigger.dev and Inngest lead when running long Node/Python AI agent tasks without managing workers."
  },
  {
    slug: "github-actions-vs-depot",
    calcSlug: "cicd-runner-cost",
    zhTitle: "2026 GitHub Actions vs Depot vs Blacksmith CI/CD 构建分钟成本对比",
    enTitle: "GitHub Actions vs Depot vs Blacksmith (2026 CI/CD Runner Pricing)",
    zhDesc: "按每月 CI 构建分钟数与 vCPU 规格（4/8/16 核），对比 GitHub Actions、GitLab SaaS、Depot、Blacksmith 与 BuildJet 的真实月账单。",
    enDesc: "Compare monthly CI/CD runner bills by build minutes and vCPU tier across GitHub Actions, GitLab SaaS, Depot, Blacksmith, and BuildJet.",
    rows: [
      ["BuildJet (4/8 vCPU)", "$0.004 – $0.008 / min", "50% cheaper than GitHub Larger Runners · NVMe cache", "buildjet"],
      ["Blacksmith (Gaming-grade CPU)", "$0.004 / min (2 vCPU) · $0.008 (4 vCPU)", "Up to 2x faster Docker & Jest builds · 3k free min", "blacksmith"],
      ["Depot Managed Runners", "$0.004 / min (2 vCPU) + Remote Docker", "Ultra-fast Docker layer cache · $20/mo starter", "depot"],
      ["GitHub Actions Larger Runners", "$0.008 (2-core) → $0.032 (8-core) / min", "Native default · 2,000 free min/mo (2-core only)", "githubactions"],
      ["GitLab SaaS Runners", "$10 per 1,000 compute mins (Premium)", "Integrated GitLab CI · $29/seat/mo base", "gitlab"]
    ],
    zhVerdict: "中小团队用 GitHub Actions 免费额度够用；一旦 Docker 镜像或测试超时突破 10,000 分钟/月，切到 Depot、Blacksmith 或 BuildJet 可省 50% 费用并提速 2 倍。",
    enVerdict: "GitHub Actions free tier works early on; past 10k build mins/mo, Depot, Blacksmith, or BuildJet cut CI bills by ~50% while running ~2x faster."
  },
  {
    slug: "aws-s3-vs-cloudflare-r2",
    calcSlug: "object-storage-cost",
    zhTitle: "2026 AWS S3 vs Cloudflare R2 vs Backblaze B2 出站流量与存储月费对比",
    enTitle: "AWS S3 vs Cloudflare R2 vs Backblaze B2 (2026 Storage & Egress Pricing)",
    zhDesc: "按存储 TB 数、每月公网出站流量（TB）与 Class A/B 请求量，对比 Cloudflare R2、Backblaze B2、Bunny Storage、Wasabi 与 AWS S3 的真实月费。",
    enDesc: "Compare monthly object storage and egress bills across Cloudflare R2, Backblaze B2, Bunny Storage, Wasabi, and AWS S3.",
    rows: [
      ["Cloudflare R2", "$0.015 / GB-mo (10 GB free)", "$0.00 / GB egress · Zero bandwidth tax", "r2"],
      ["Backblaze B2", "$0.006 / GB-mo", "Free egress up to 3x stored data (then $0.01/GB)", "b2"],
      ["Bunny Storage + CDN", "$0.01 / GB-mo (Standard)", "$0.01 / GB CDN egress (EU/NA)", "bunny"],
      ["Wasabi Hot Cloud", "$0.00699 / GB-mo ($6.99/TB min)", "$0 egress (capped at 1x active storage/mo)", "wasabi"],
      ["AWS S3 Standard", "$0.023 / GB-mo", "$0.09 / GB internet egress ($90/TB bandwidth tax)", "s3"]
    ],
    zhVerdict: "只要每月公网出站流量超过存储量的 1 倍（视频、静态资源、AI 生图分发），Cloudflare R2 的零出站费相比 AWS S3 可直接省下 70%-90% 账单。",
    enVerdict: "Whenever monthly egress exceeds 1x your stored data (media, AI assets, downloads), Cloudflare R2's $0 egress cuts AWS S3 bills by 70%-90%."
  },
  {
    slug: "stripe-vs-paddle-vs-polar",
    calcSlug: "payment-billing-cost",
    zhTitle: "2026 Stripe vs Paddle vs Lemon Squeezy vs Polar.sh 全球收款费率对比",
    enTitle: "Stripe vs Paddle vs Lemon Squeezy vs Polar.sh (2026 MoR Fee Breakdown)",
    zhDesc: "按月营收（MRR）与客单价（AOV），对比 Stripe Billing、Polar.sh、Creem、Paddle 与 Lemon Squeezy 的手续费、MoR 税务代缴与真实到手净额。",
    enDesc: "Compare monthly payment processing and Merchant of Record fees across Stripe, Polar.sh, Creem, Paddle, and Lemon Squeezy.",
    rows: [
      ["Stripe + Billing", "2.9% + $0.30 (+0.7% Billing)", "Lowest base rate · You handle global VAT/GST filings", "stripe"],
      ["Polar.sh (MoR)", "4.0% + $0.40", "Developer-first MoR · Built-in license keys & usage billing", "polar"],
      ["Creem.io (MoR)", "3.9% + $0.40", "Global MoR for indie SaaS & AI apps · fast payouts", "creem"],
      ["Paddle Billing (MoR)", "5.0% + $0.50", "Mature B2B SaaS MoR · global sales tax compliance", "paddle"],
      ["Lemon Squeezy (MoR)", "5.0% + $0.50 (+1.5% intl/PayPal)", "Stripe-owned MoR · easy digital product checkout", "lemonsqueezy"]
    ],
    zhVerdict: "已有欧美主体且客单价高选 Stripe；独立开发者想免去全球 VAT/GST 税务合规烦恼，Polar.sh（4%+$0.40）比 Paddle/Lemon Squeezy 省 1% 费率。",
    enVerdict: "Use Stripe if you already manage global tax entities; for solo founders needing Merchant of Record tax handling, Polar.sh (4%+$0.40) saves 1% over Paddle/Lemon Squeezy."
  },
  {
    slug: "pusher-vs-ably-vs-cloudflare",
    calcSlug: "realtime-ws-cost",
    zhTitle: "2026 Pusher vs Ably vs Cloudflare Durable Objects 实时 WebSocket 月费对比",
    enTitle: "Pusher vs Ably vs Cloudflare Durable Objects (2026 Realtime Pricing)",
    zhDesc: "按峰值并发连接数与每月消息总量（百万条），对比 Cloudflare Durable Objects WebSockets、Supabase Realtime、Pusher Channels、Ably 与 Liveblocks 的真实月账单。",
    enDesc: "Compare monthly WebSocket and realtime pub/sub bills by peak connections and message volume across Cloudflare, Supabase, Pusher, Ably, and Liveblocks.",
    rows: [
      ["Cloudflare Durable Objects (Hibernation)", "$5 / mo base", "$0.15 / M requests · WebSocket hibernation = $0 idle", "cloudflare"],
      ["Supabase Realtime (Pro)", "$25 / mo (500 peak conn)", "$10 / 1,000 peak conn + $2.50 / M messages", "supabase"],
      ["Pusher Channels", "$49 / mo (500 conn) → $499/mo", "Steep jumps at 2k / 10k / 30k concurrent connections", "pusher"],
      ["Ably Realtime", "$29 / mo + $2.50 / M msgs", "$1.00 / M channel minutes · enterprise global mesh", "ably"],
      ["Liveblocks (Multiplayer)", "$0 (250 MAU) → $99+/mo", "CRDT + presence + comments · priced per room/MAU", "liveblocks"]
    ],
    zhVerdict: "并发连接数超过 2,000 后 Pusher 与 Ably 账单会呈阶梯暴涨；用 Cloudflare Durable Objects WebSocket 休眠模式，静态等待几乎零成本，月费可降 80%+。",
    enVerdict: "Past 2,000 concurrent connections, Pusher and Ably spike sharply; Cloudflare Durable Objects with WebSocket hibernation eliminates idle costs and cuts bills by 80%+."
  },
  {
    slug: "launchdarkly-vs-posthog",
    calcSlug: "feature-flag-cost",
    zhTitle: "2026 LaunchDarkly vs PostHog vs Statsig 特性开关与 A/B 实验月费对比",
    enTitle: "LaunchDarkly vs PostHog vs Statsig (2026 Feature Flag Pricing)",
    zhDesc: "按每月特性开关请求量（MAU/百万次）与团队席位数，对比 GrowthBook、PostHog、Statsig、Flagsmith 与 LaunchDarkly 的真实月账单。",
    enDesc: "Compare monthly feature flag and A/B experimentation bills by MAUs and team seats across GrowthBook, PostHog, Statsig, Flagsmith, and LaunchDarkly.",
    rows: [
      ["GrowthBook (Open-Source / Cloud)", "$0 (self-host) · $20/seat Cloud", "Warehouse-native A/B testing · no per-MAU tax", "growthbook"],
      ["PostHog Feature Flags", "$0 (1M req/mo free) + $0.0001/req", "All-in-one analytics + flags + session replay", "posthog"],
      ["Statsig Pro", "$0 (2M events free) → $150/mo base", "Generous free experimentation · usage-based above 2M", "statsig"],
      ["Flagsmith Scale-Up", "$45 / mo (1M req) → $250/mo", "Predictable request tiers · self-hostable", "flagsmith"],
      ["LaunchDarkly Foundation", "$12 / seat + $10 / 1k client MAU", "Enterprise governance · steep client-side MAU fees", "launchdarkly"]
    ],
    zhVerdict: "中小研发团队选 PostHog（100 万次免费）或 GrowthBook 可省下 70%-90% 费用；LaunchDarkly 仅在大型合规团队需要复杂审批流时才具性价比。",
    enVerdict: "PostHog (1M free requests/mo) or GrowthBook saves 70%-90% for product teams; LaunchDarkly mainly makes sense for large enterprises needing strict approval workflows."
  },
  {
    slug: "sentry-vs-logbrew",
    calcSlug: "error-monitoring-cost",
    zhTitle: "2026 Sentry vs LogBrew vs Better Stack 错误追踪与日志监控月费对比",
    enTitle: "Sentry vs LogBrew vs Better Stack (2026 Error & Log Pricing)",
    zhDesc: "按每月错误事件数（万条）与日志/Span 采集量（GB），对比 GlitchTip、LogBrew、Better Stack、Sentry Team 与 Datadog APM 的真实月账单。",
    enDesc: "Compare monthly error tracking, logs, and APM bills by error events and GB ingested across GlitchTip, LogBrew, Better Stack, Sentry, and Datadog.",
    rows: [
      ["GlitchTip (Hosted / Self-Host)", "$0 (self-host) · $15/mo (100k events)", "Sentry-SDK compatible · predictable flat event tiers", "glitchtip"],
      ["LogBrew (EU + Hosted MCP)", "$0 generous free · $19/mo Pro", "Errors, logs, traces & AI agent MCP/CLI · no card needed", "logbrew"],
      ["Better Stack Logs + Errors", "$25 / mo base + $0.10 / GB", "Fast SQL-like log search + uptime status pages", "betterstack"],
      ["Sentry Team", "$26 / mo (50k errors) + overages", "Best-in-class stack traces · replay & spans add up fast", "sentry"],
      ["Datadog APM + Logs", "$31 / host + $0.10/GB + $1.70/M logs", "Full enterprise observability · notorious surprise bills", "datadog"]
    ],
    zhVerdict: "需要极致性价比与 AI Coding Agent 原生 MCP 排查可选 LogBrew 或 GlitchTip；Sentry Team 适合深度前端 Replay，但要注意关闭非核心 Span 采样。",
    enVerdict: "LogBrew and GlitchTip win on predictable pricing (plus hosted MCP for AI agents); Sentry excels at frontend replays if you cap span/replay sampling."
  },
  {
    slug: "tavily-vs-exa-vs-serper",
    calcSlug: "ai-search-api-cost",
    zhTitle: "2026 Tavily vs Exa vs Serper vs Brave AI 搜索 API 月费对比",
    enTitle: "Tavily vs Exa vs Serper vs Brave Search (2026 AI Search API Pricing)",
    zhDesc: "按每月 Agent 联网检索次数（千次），对比 Serper.dev、Brave Search API、Tavily、Exa.ai 与 Perplexity Sonar API 的单次成本与真实月账单。",
    enDesc: "Compare monthly AI web search and RAG grounding API bills by query volume across Serper.dev, Brave Search, Tavily, Exa.ai, and Perplexity Sonar.",
    rows: [
      ["Serper.dev (Google SERP JSON)", "$0.30 – $1.00 / 1k queries", "Fastest raw Google SERP results · lowest unit cost", "serper"],
      ["Brave Search API", "$3 / 1k queries (Pro)", "Independent web index · 2k free queries/mo", "bravesearch"],
      ["Exa.ai (Neural + Content)", "$5 / 1k neural searches", "Semantic web index + clean Markdown highlights", "exa"],
      ["Tavily Search API", "$8 / 1k credits (Pay-as-you-go)", "Built for LangChain/AI Agents · 1k free credits/mo", "tavily"],
      ["Perplexity Sonar API", "$5 / 1k requests + token fees", "Search + LLM synthesis in one call", "perplexity"]
    ],
    zhVerdict: "只需快速拿 Google SERP 链接再用自有爬虫抓取，Serper.dev 成本最低（$1/千次以内）；要免清洗直接喂给 Agent 上下文，Exa 与 Tavily 最省开发时间。",
    enVerdict: "Use Serper.dev ($0.30-$1/1k) if you just need raw SERP links; choose Exa or Tavily when you want clean, LLM-ready Markdown snippets out of the box."
  },
  {
    slug: "e2b-vs-daytona-vs-modal",
    calcSlug: "cloud-sandbox-cost",
    zhTitle: "2026 E2B vs Daytona vs Modal vs Cloudflare Sandbox 云沙盒月费对比",
    enTitle: "E2B vs Daytona vs Modal vs Cloudflare Sandbox (2026 Agent Sandbox Pricing)",
    zhDesc: "按每月 AI Agent 代码执行沙盒运行次数与平均运行时长（秒），对比 E2B、Daytona、Modal Sandboxes、Cloudflare Sandbox 与 Vercel Sandbox 真实月账单。",
    enDesc: "Compare monthly AI coding agent sandbox bills by runs/month and runtime seconds across E2B, Daytona, Modal Sandboxes, Cloudflare Sandbox, and Vercel Sandbox.",
    rows: [
      ["Cloudflare Sandbox (Container)", "~$0.00002 / vCPU-sec + Workers", "Edge-native isolation · generous free Workers tier", "cloudflare"],
      ["Modal Sandboxes", "$0.000039 / vCPU-sec (2 vCPU + RAM)", "Fast Python/GPU containers · $30/mo free credits", "modal"],
      ["Daytona Sandboxes", "$0.000046 / vCPU-sec", "Sub-90ms cold start · stateful dev workspaces", "daytona"],
      ["E2B Cloud Sandboxes", "$0.00005 / vCPU-sec + $150 Pro", "Open-source Code Interpreter SDK · $100 free credit", "e2b"],
      ["Vercel Sandbox (MicroVM)", "$0.128 / vCPU-hr + $0.01/GB-hr", "Native Next.js / AI SDK Firecracker microVMs", "vercel"]
    ],
    zhVerdict: "已在 Cloudflare Workers 技术栈且偏轻量代码执行，Cloudflare Sandbox 综合成本最低；重度 Python/GPU Agent 首选 Modal（自带 $30 免费额度），标准化 Code Interpreter SDK 选 E2B 或 Daytona。",
    enVerdict: "Cloudflare Sandbox wins on edge cost if you already run on Workers; Modal ($30 free credit) excels for Python/GPU agents, while E2B and Daytona offer fastest turnkey Code Interpreter SDKs."
  },
  {
    slug: "openrouter-vs-portkey-vs-cloudflare",
    calcSlug: "ai-gateway-cost",
    zhTitle: "2026 OpenRouter vs Portkey vs Cloudflare AI Gateway vs ai-panel 网关月费对比",
    enTitle: "OpenRouter vs Portkey vs Cloudflare AI Gateway vs ai-panel (2026 LLM Gateway Pricing)",
    zhDesc: "按每月 LLM 网关转发请求量（百万次）与月度 Token 采购预算，对比 OpenRouter 5.5% 充值费率、Portkey、Helicone Gateway、Cloudflare AI Gateway 与开源自托管 ai-panel 真实月成本。",
    enDesc: "Compare monthly LLM API gateway & proxy bills by request volume and AI spend across OpenRouter, Portkey, Helicone Gateway, Cloudflare AI Gateway, and self-hosted ai-panel.",
    rows: [
      ["ai-panel (Self-Hosted MIT)", "$0 platform fee (Go + Docker)", "OpenAI/Anthropic relay + multi-key pool failover", "aipanel"],
      ["Cloudflare AI Gateway", "$0 core proxy + Workers tier", "Edge caching, rate limiting & BYOK analytics", "cloudflare"],
      ["Helicone AI Gateway", "$0–$20/mo + $0.05/10k req", "Open-source proxy + tracing & prompt cache", "helicone"],
      ["Portkey AI Gateway", "$49/mo Pro + usage tiers", "Enterprise guardrails, virtual keys & fallbacks", "portkey"],
      ["OpenRouter", "5.5% credit fee (min $0.80)", "Zero-ops 300+ models unified API + auto fallback", "openrouter"]
    ],
    zhVerdict: "想零运维一站式调用 300+ 模型选 OpenRouter；已有自有 Key 仅需边缘缓存与限流选 Cloudflare AI Gateway；需要国内/私有化多 Key 池与双协议中转，开源免费的 ai-panel 零抽成最划算。",
    enVerdict: "Pick OpenRouter for 300+ unified models with zero key management; use Cloudflare AI Gateway for free edge caching/rate-limits on BYOK; choose open-source ai-panel for zero-markup self-hosted relay."
  },
  {
    slug: "upstash-vs-redis-cloud-vs-dragonfly",
    calcSlug: "serverless-redis-cost",
    zhTitle: "2026 Upstash vs Redis Cloud vs Dragonfly vs Cloudflare KV 月费对比",
    enTitle: "Upstash vs Redis Cloud vs Dragonfly vs Cloudflare KV (2026 Serverless Redis Pricing)",
    zhDesc: "按每月 Redis/KV 命令数（百万次）与内存存储容量（GB），对比 Upstash Redis、Redis Cloud、Dragonfly Cloud、Momento Cache 与 Cloudflare Workers KV 真实月账单。",
    enDesc: "Compare monthly serverless Redis and KV bills by commands/month and RAM GB across Upstash Redis, Redis Cloud, Dragonfly Cloud, Momento Cache, and Cloudflare KV.",
    rows: [
      ["Cloudflare Workers KV", "$0.50/M reads · $5/M writes", "Edge-replicated KV · $5/mo Workers Paid base", "cloudflare"],
      ["Upstash Redis (Pay-as-you-go)", "$0.20 / 100k commands + $0.25/GB", "HTTP/REST serverless Redis · zero idle cost", "upstash"],
      ["Momento Cache", "$0.50 / GB transferred", "Serverless Valkey/Redis cache · 50GB free/mo", "momento"],
      ["Redis Cloud (Essentials/Pro)", "From $0–$7/mo + RAM GB tiers", "Predictable flat-rate managed Redis · no per-cmd fee", "rediscloud"],
      ["Dragonfly Cloud", "From ~$49/mo (multi-threaded)", "High-throughput vertical scaling · Redis drop-in", "dragonfly"]
    ],
    zhVerdict: "低频突发或边缘 Serverless 限流选 Upstash Redis 或 Cloudflare KV（无闲置费）；一旦每月命令数突破 5,000 万次，按内存计费不按命令计费的 Redis Cloud 或 Dragonfly 反而便宜 70%+。",
    enVerdict: "Use Upstash or Cloudflare KV for bursty serverless rate-limiting (zero idle cost); once you cross 50M+ commands/mo, flat RAM-based Redis Cloud or Dragonfly Cloud saves 70%+."
  },
  {
    slug: "cloudflare-vs-bunny-cdn-vs-cloudfront",
    calcSlug: "cdn-waf-cost",
    zhTitle: "2026 Cloudflare vs Bunny CDN vs CloudFront vs Fastly 流量月费对比",
    enTitle: "Cloudflare vs Bunny CDN vs AWS CloudFront vs Fastly (2026 CDN & WAF Pricing)",
    zhDesc: "按每月边缘出站流量（TB）与 HTTP 请求量（百万次），对比 Cloudflare Free/Pro、Bunny CDN、Vercel Edge、Fastly 与 AWS CloudFront 的真实带宽与 WAF 月账单。",
    enDesc: "Compare monthly CDN bandwidth & WAF bills by egress TB and HTTP requests across Cloudflare, Bunny CDN, Vercel Edge, Fastly, and AWS CloudFront.",
    rows: [
      ["Cloudflare (Free / Pro $20)", "$0 bandwidth · $0–$20/mo WAF", "Unmetered DDoS & CDN egress on Free/Pro plans", "cloudflare"],
      ["Bunny CDN (Standard / Volume)", "$0.01/GB (EU/NA) · $0.005/GB Volume", "Ultra-cheap video/asset delivery + Perma-Cache", "bunny"],
      ["AWS CloudFront", "$0.085/GB + $0.01/10k HTTPS req", "1TB free/mo · steep egress & WAF rule fees above", "cloudfront"],
      ["Fastly", "$0.12/GB + $0.0075/10k req ($50 min)", "Instant purge & VCL edge compute · enterprise", "fastly"],
      ["Vercel Edge Network", "$0.15/GB overage (1TB included)", "Included on Pro ($20/seat) · costly media egress", "vercel"]
    ],
    zhVerdict: "Web 应用与 API 安全加速首选 Cloudflare（不按流量计费）；大体积视频/安装包分发选 Bunny CDN（$0.005–$0.01/GB）比 AWS CloudFront 与 Vercel 省 85%+。",
    enVerdict: "Use Cloudflare for unmetered web/API CDN + WAF; offload heavy media/downloads to Bunny CDN ($0.005-$0.01/GB) to save 85%+ vs CloudFront or Vercel."
  }
];

function renderVsHubSsrPage(isEn = false) {
  const zhUrl = "https://autohorse.top/vs";
  const enUrl = "https://autohorse.top/en/vs";
  const canonical = isEn ? enUrl : zhUrl;
  const title = isEn
    ? `${COMMERCIAL_VS_PAGES.length} AI & Cloud Pricing Comparisons (2026 Side-by-Side Breakdowns) | AutoHorse`
    : `${COMMERCIAL_VS_PAGES.length} 组 2026 AI 与云服务商业选型横评对比 | AutoHorse`;
  const desc = isEn
    ? "Side-by-side 2026 cost breakdowns for Cursor vs Windsurf, DeepSeek vs OpenAI, Cloudflare vs Vercel, Neon vs Supabase, Stripe vs Polar, and more."
    : `覆盖大模型 API、AI 编程席位、Serverless 托管、向量库、GPU 算力、语音、存储与 SaaS 收款的 ${COMMERCIAL_VS_PAGES.length} 组真实账单横评对比。`;
  const cards = COMMERCIAL_VS_PAGES.map((x, i) => {
    const num = String(i + 1).padStart(2, "0");
    const href = `${isEn ? "/en" : ""}/vs/${x.slug}`;
    return `<a href="${href}" class="tool-card" style="text-decoration:none;color:inherit;"><div><div class="tool-top"><div><span class="tool-index">#${num}</span><span class="tool-name">${escapeXml(isEn ? x.enTitle : x.zhTitle)}</span></div><span class="tool-badge">2026 VS</span></div><p class="tool-desc">${escapeXml(isEn ? x.enDesc : x.zhDesc)}</p></div><div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">PRICING BENCHMARK</span><span class="tool-link">${isEn ? "Read Breakdown →" : "查看横评 →"}</span></div></a>`;
  }).join("");
  return `<!DOCTYPE html>
<html lang="${isEn ? "en" : "zh-CN"}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeXml(title)}</title>
  <meta name="description" content="${escapeXml(desc)}" />
  <link rel="canonical" href="${canonical}" />
  <link rel="alternate" hreflang="zh-CN" href="${zhUrl}" />
  <link rel="alternate" hreflang="en" href="${enUrl}" />
  <link rel="alternate" hreflang="x-default" href="${enUrl}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="stylesheet" href="/styles.css" />
</head>
<body>
  <header class="masthead">
    <div class="container masthead-inner">
      <div class="brand-lockup">
        <a href="${isEn ? "/en" : "/"}" class="brand-wordmark"><span class="brand-mark-dot"></span>AUTOHORSE.TOP</a>
        <span class="issue-meta">COMMERCIAL COMPARISONS · 2026</span>
      </div>
      <div class="masthead-right">
        <a href="${isEn ? zhUrl : enUrl}" class="nav-btn">${isEn ? "中文" : "EN"}</a>
        <a href="${isEn ? "/en/calc" : "/calc"}" class="nav-btn">ALL 10 CALCS</a>
        <a href="${isEn ? "/en/guides" : "/guides"}" class="nav-btn">UTILITIES</a>
      </div>
    </div>
  </header>
  <main class="container" style="padding-top:36px;padding-bottom:48px;">
    <div style="margin-bottom:24px;">
      <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[2026 COMMERCIAL COMPARISONS · SIDE-BY-SIDE]</div>
      <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3vw,2.3rem);margin-bottom:10px;">${escapeXml(isEn ? "10 AI & Cloud Pricing Comparisons" : "10 组 AI 与云服务商业选型横评")}</h1>
      <p style="font-size:0.98rem;color:#3A3834;max-width:760px;">${escapeXml(desc)}</p>
    </div>
    <div class="tools-grid">${cards}</div>
  </main>
  <footer class="container">
    <div><strong>AUTOHORSE.TOP</strong> · MIT Open Source · Cloudflare Workers + D1 SQLite</div>
    <div><a href="${isEn ? "/en/calc" : "/calc"}" style="text-decoration:underline;">Cost Calculators (10)</a> · <a href="/sitemap.xml" style="text-decoration:underline;">Sitemap</a></div>
  </footer>
  <script>
    fetch("/api/pulse",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({path:location.pathname,ref:document.referrer||"direct"})}).catch(()=>{});
  </script>
</body>
</html>`;
}

function renderCommercialVsPage(entry, isEn = false) {
  const zhUrl = `https://autohorse.top/vs/${entry.slug}`;
  const enUrl = `https://autohorse.top/en/vs/${entry.slug}`;
  const canonical = isEn ? enUrl : zhUrl;
  const title = `${isEn ? entry.enTitle : entry.zhTitle} | AutoHorse`;
  const desc = isEn ? entry.enDesc : entry.zhDesc;
  const verdict = isEn ? entry.enVerdict : entry.zhVerdict;
  const calcHref = `${isEn ? "/en" : ""}/calc/${entry.calcSlug}`;
  const rowsHtml = entry.rows.map(([name, col1, col2, go]) => `
    <tr style="border-bottom:1px solid #C8C1B4;">
      <td style="padding:10px 8px;font-weight:700;">${escapeXml(name)}</td>
      <td style="padding:10px 8px;">${escapeXml(col1)}</td>
      <td style="padding:10px 8px;">${escapeXml(col2)}</td>
      <td style="padding:10px 8px;"><a href="/go/${escapeXml(go)}" target="_blank" rel="noopener" class="nav-btn">Pricing ↗</a></td>
    </tr>`).join("");
  const otherLinks = COMMERCIAL_VS_PAGES.filter((x) => x.slug !== entry.slug)
    .map((x) => `<a href="${isEn ? "/en" : ""}/vs/${x.slug}" class="nav-btn">${escapeXml(x.slug.replace(/-/g, " "))}</a>`)
    .join("");
  const jsonLd = JSON.stringify([
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: title,
      description: desc,
      url: canonical
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: isEn ? `Which option is cheaper in ${entry.enTitle}?` : `${entry.zhTitle} 中哪个方案更省钱？`,
          acceptedAnswer: { "@type": "Answer", text: verdict }
        },
        {
          "@type": "Question",
          name: isEn ? "How can I estimate my exact monthly bill?" : "如何按实际用量测算每月账单？",
          acceptedAnswer: {
            "@type": "Answer",
            text: isEn
              ? `Use the interactive calculator at https://autohorse.top/en/calc/${entry.calcSlug} to enter your team seats, tokens, or volume and export a Markdown budget.`
              : `打开 https://autohorse.top/calc/${entry.calcSlug} 输入团队规模或月调用量，即可实时对比并导出 Markdown 选型预算表。`
          }
        }
      ]
    }
  ]);
  return `<!DOCTYPE html>
<html lang="${isEn ? "en" : "zh-CN"}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeXml(title)}</title>
  <meta name="description" content="${escapeXml(desc)}" />
  <link rel="canonical" href="${canonical}" />
  <link rel="alternate" hreflang="zh-CN" href="${zhUrl}" />
  <link rel="alternate" hreflang="en" href="${enUrl}" />
  <link rel="alternate" hreflang="x-default" href="${enUrl}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="stylesheet" href="/styles.css" />
  <script type="application/ld+json">${jsonLd}</script>
</head>
<body>
  <header class="masthead">
    <div class="container masthead-inner">
      <div class="brand-lockup">
        <a href="${isEn ? "/en" : "/"}" class="brand-wordmark"><span class="brand-mark-dot"></span>AUTOHORSE.TOP</a>
        <span class="issue-meta">COMMERCIAL COMPARISON · 2026</span>
      </div>
      <div class="masthead-right">
        <a href="${isEn ? zhUrl : enUrl}" class="nav-btn">${isEn ? "中文" : "EN"}</a>
        <a href="${calcHref}" class="nav-btn">OPEN CALCULATOR →</a>
        <a href="${isEn ? "/en/calc" : "/calc"}" class="nav-btn">ALL 24 CALCS</a>
      </div>
    </div>
  </header>
  <main class="container" style="padding-top:32px;padding-bottom:48px;">
    <article class="workbench" style="padding:28px;max-width:900px;">
      <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:8px;">[2026 PRICING BENCHMARK · SIDE-BY-SIDE]</div>
      <h1 style="font-family:var(--serif);font-size:clamp(1.65rem,3.1vw,2.3rem);margin-bottom:10px;">${escapeXml(isEn ? entry.enTitle : entry.zhTitle)}</h1>
      <p style="font-size:0.96rem;color:#3A3834;margin-bottom:18px;">${escapeXml(desc)}</p>
      <div style="overflow-x:auto;margin-bottom:18px;">
        <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
          <thead>
            <tr style="border-bottom:2px solid #161614;text-align:left;">
              <th style="padding:8px;">PROVIDER / PLAN</th>
              <th style="padding:8px;">BASE RATE</th>
              <th style="padding:8px;">LIMITS / OVERAGES</th>
              <th style="padding:8px;">OFFICIAL</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      <div style="padding:14px 16px;background:#EBE6DB;border-left:4px solid #DF3B1A;margin-bottom:18px;">
        <strong style="font-family:var(--mono);font-size:0.76rem;color:#DF3B1A;">${isEn ? "ENGINEERING VERDICT" : "工程选型结论"}</strong>
        <p style="font-size:0.92rem;margin-top:4px;color:#161614;">${escapeXml(verdict)}</p>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:20px;">
        <a href="${calcHref}" class="primary-btn">${isEn ? "Run Interactive Cost Calculator →" : "打开交互式月费计算器 →"}</a>
      </div>
      <section style="padding:18px;background:#F5F2EB;border:1.5px solid #161614;margin-bottom:20px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;font-family:var(--mono);font-size:0.75rem;">
          <strong>${isEn ? "SPONSOR SLOT & CUSTOM COST AUDIT" : "工具推荐位赞助 / 定制成本审计"}</strong>
          <span style="color:#DF3B1A;font-weight:700;">$49/MO OR CUSTOM</span>
        </div>
        <p style="font-size:0.88rem;color:#3A3834;margin-bottom:10px;">${isEn
          ? "Feature your developer tool on AutoHorse or request a custom cloud/LLM cost audit:"
          : "希望在 AutoHorse 投放工具推荐位或预约云原生/AI 降本审计？留下工作邮箱与网址："}</p>
        <form onsubmit="return window._submitVsLead(event, this)" style="display:flex;gap:8px;flex-wrap:wrap;">
          <select name="lead_type" class="text-input" style="max-width:170px;">
            <option value="sponsor">${isEn ? "Sponsor Slot ($49/mo)" : "工具推荐位赞助"}</option>
            <option value="audit">${isEn ? "Custom Cost Audit" : "定制成本审计"}</option>
          </select>
          <input name="email" type="email" required placeholder="founder@company.com" class="text-input" style="flex:1;min-width:170px;" />
          <input name="url" type="url" placeholder="https://yourtool.dev" class="text-input" style="flex:1;min-width:170px;" />
          <button type="submit" class="primary-btn">${isEn ? "Send →" : "提交 →"}</button>
        </form>
        <div id="vs-lead-status" style="margin-top:8px;font-family:var(--mono);font-size:0.75rem;color:#3A3834;"></div>
      </section>
      <div style="padding-top:14px;border-top:1px dashed #C8C1B4;display:flex;gap:8px;flex-wrap:wrap;font-family:var(--mono);font-size:0.74rem;">
        ${otherLinks}
      </div>
    </article>
  </main>
  <footer class="container">
    <div><strong>AUTOHORSE.TOP</strong> · MIT Open Source · Cloudflare Workers + D1 SQLite</div>
    <div><a href="${isEn ? "/en/calc" : "/calc"}" style="text-decoration:underline;">Cost Calculators</a> · <a href="/sitemap.xml" style="text-decoration:underline;">Sitemap</a></div>
  </footer>
  <script>
    window._submitVsLead = function(e, form) {
      e.preventDefault();
      var st = document.getElementById('vs-lead-status');
      st.textContent = 'Submitting...';
      fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead_type: form.elements.lead_type.value, email: form.elements.email.value, url: form.elements.url.value })
      }).then(function(r){ return r.json(); }).then(function(d){
        st.textContent = d.ok ? ${JSON.stringify(isEn ? "Received ✓ We will follow up via email." : "已收到 ✓ 我们会尽快通过邮件联系你。")} : ('Error: ' + (d.error || 'failed'));
        if (d.ok) form.reset();
      }).catch(function(){ st.textContent = 'Network error'; });
      return false;
    };
    fetch("/api/pulse",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({path:location.pathname,ref:document.referrer||"direct"})}).catch(()=>{});
  </script>
</body>
</html>`;
}

function renderToolSsrPage(tool, idx, votes, related, isEn = false) {
  const num = String(idx + 1).padStart(2, "0");
  const catLabel = {
    agents: isEn ? "CODE & CONTEXT" : "CODE & CONTEXT / 代码与上下文",
    workflow: isEn ? "DOCS & DESKTOP AUTOMATION" : "DOCS & DESKTOP / 文档与桌面自动化",
    infra: isEn ? "FREE CLOUD INFRA" : "FREE INFRA / 免费云端基建",
    prompts: isEn ? "RAW WORKFLOW PROMPT" : "RAW PROMPT / 实用脱水指令"
  }[tool.cat] || tool.cat.toUpperCase();

  const pageTitle = isEn
    ? `${tool.name} — Free Open-Source Automation Guide & Workflow | AutoHorse`
    : `${tool.name} — 零成本自动化指南与实战用法 | AutoHorse`;
  const pageDesc = isEn ? `${tool.en} (${tool.zh})` : `${tool.zh} (${tool.en})`;
  const zhUrl = `https://autohorse.top/tools/${encodeURIComponent(tool.id)}`;
  const enUrl = `https://autohorse.top/en/tools/${encodeURIComponent(tool.id)}`;
  const canonical = isEn ? enUrl : zhUrl;

  const promptSection = tool.prompt ? `
    <div style="margin:22px 0;background:#fff;border:1.5px solid #161614;padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;padding-bottom:8px;border-bottom:1px dashed #d4cec2;font-family:var(--mono);font-size:0.78rem;">
        <strong>${isEn ? "COPYABLE PROMPT TEMPLATE" : "COPYABLE PROMPT TEMPLATE · 可直接复制指令模板"}</strong>
        <button type="button" class="primary-btn" style="padding:6px 12px;font-size:0.76rem;" onclick="navigator.clipboard.writeText(document.getElementById('raw-prompt').textContent).then(()=>{this.textContent='COPIED ✓'})">${isEn ? "COPY PROMPT" : "复制指令 COPY"}</button>
      </div>
      <pre id="raw-prompt" style="white-space:pre-wrap;font-family:var(--mono);font-size:0.86rem;line-height:1.65;color:#161614;">${escapeXml(tool.prompt)}</pre>
    </div>
  ` : `
    <div style="margin:22px 0;display:flex;gap:12px;flex-wrap:wrap;">
      <a href="${escapeXml(tool.url)}" target="_blank" rel="noopener" class="primary-btn">${isEn ? `Open Official Repo / Docs (${escapeXml(tool.name)}) ↗` : `访问官方仓库 / 文档 (${escapeXml(tool.name)}) ↗`}</a>
      <a href="${isEn ? "/en/tools" : "/tools"}" class="sec-btn">${isEn ? "Browse All 36 Free Automation Tools →" : "浏览全部 36 款免费自动化工具 →"}</a>
    </div>
  `;

  const relPrefix = isEn ? "/en/tools/" : "/tools/";
  const relHtml = related.map((r) => `
    <a href="${relPrefix}${encodeURIComponent(r.id)}" class="prescribed-item">
      <strong style="display:block;font-family:var(--mono);font-size:0.8rem;margin-bottom:4px;">${escapeXml(r.name)} · [${escapeXml(r.badge)}]</strong>
      <span style="color:var(--ink-soft);">${escapeXml(isEn ? r.en : r.zh)}</span>
    </a>
  `).join("");

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: tool.name,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Cross-platform, Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    description: isEn ? tool.en : tool.zh,
    url: tool.url || canonical
  });

  return `<!DOCTYPE html>
<html lang="${isEn ? "en" : "zh-CN"}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeXml(pageTitle)}</title>
  <meta name="description" content="${escapeXml(pageDesc)}" />
  <link rel="canonical" href="${escapeXml(canonical)}" />
  <link rel="alternate" hreflang="zh-CN" href="${escapeXml(zhUrl)}" />
  <link rel="alternate" hreflang="en" href="${escapeXml(enUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${escapeXml(enUrl)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${escapeXml(pageTitle)}" />
  <meta property="og:description" content="${escapeXml(pageDesc)}" />
  <meta property="og:url" content="${escapeXml(canonical)}" />
  <meta property="og:image" content="https://autohorse.top/api/og/default.svg" />
  <link rel="stylesheet" href="/styles.css" />
  <script type="application/ld+json">${jsonLd}</script>
</head>
<body>
  <header class="masthead">
    <div class="container masthead-inner">
      <div class="brand-lockup">
        <a href="${isEn ? "/en" : "/"}" class="brand-wordmark"><span class="brand-mark-dot"></span>AUTOHORSE.TOP</a>
        <span class="issue-meta">INDEX ENTRY #${num} · ZERO-COST AUTOMATION DIRECTORY</span>
      </div>
      <div class="masthead-right">
        <a href="${isEn ? zhUrl : enUrl}" class="nav-btn">${isEn ? "中文" : "EN"}</a>
        <a href="${isEn ? "/en/tools" : "/tools"}" class="nav-btn">← ALL 36</a>
        <a href="${isEn ? "/en/calc" : "/calc"}" class="nav-btn">COST CALC</a>
        <a href="${isEn ? "/en/guides" : "/guides"}" class="nav-btn">${GUIDE_PAGES.length} UTILITIES</a>
        <a href="${isEn ? "/en" : "/"}" class="nav-btn">GITHUB BADGE</a>
      </div>
    </div>
  </header>

  <main class="container" style="padding-top:36px;padding-bottom:48px;">
    <div style="font-family:var(--mono);font-size:0.76rem;color:var(--ink-muted);margin-bottom:14px;">
      <a href="${isEn ? "/en" : "/"}" style="text-decoration:underline;">AUTOHORSE.TOP</a> / <a href="${isEn ? "/en/tools" : "/tools"}" style="text-decoration:underline;">TOOLS (36)</a> / ENTRY #${num}
    </div>

    <article class="workbench" style="padding:28px;max-width:860px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding-bottom:12px;margin-bottom:18px;border-bottom:1.5px solid #161614;font-family:var(--mono);font-size:0.76rem;">
        <span>CATEGORY: ${escapeXml(catLabel)}</span>
        <span>LICENSE / TIER: <strong>${escapeXml(tool.badge)}</strong> · ▲ ${votes} VOTES</span>
      </div>

      <h1 style="font-family:var(--serif);font-size:clamp(1.75rem,3vw,2.35rem);margin-bottom:14px;">${escapeXml(tool.name)}</h1>

      <p style="font-size:1.05rem;line-height:1.75;margin-bottom:12px;color:#161614;">${escapeXml(isEn ? tool.en : tool.zh)}</p>
      <p style="font-size:0.95rem;line-height:1.65;color:#4A4843;margin-bottom:18px;">${escapeXml(isEn ? tool.zh : tool.en)}</p>

      ${promptSection}

      <div style="margin-top:26px;padding:18px;background:#EBE6DB;border-left:4px solid #DF3B1A;">
        <div style="font-family:var(--mono);font-size:0.76rem;font-weight:700;color:#DF3B1A;margin-bottom:6px;">${isEn ? "ZERO-OAUTH 2026 GITHUB ANNUAL RECEIPT & 4-THEME README SVG CARD" : "免登录零授权 · 2026 GITHUB 年度开源凭条 & 4 主题主页动态卡片"}</div>
        <p style="font-size:0.9rem;margin-bottom:12px;">${isEn ? "Enter any GitHub username to mint a 2026 Annual Open-Source Spec Receipt (active repos, top-3 language bar, flagship repo) or a 495×195 README SVG card:" : "输入任意 GitHub ID 秒级生成 2026 年度开源履历凭条（活跃仓库、主语言占比条、最高星代表作）或 495×195 主页动态卡片："}</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px;align-items:center;">
          <div>
            <form onsubmit="event.preventDefault();const u=this.elements.u.value.trim().replace(/^@/,'')||'yyx990803';location.href='${isEn ? "/en/2026/" : "/2026/"}'+encodeURIComponent(u);" style="display:flex;flex-direction:column;gap:8px;">
              <input id="t-gh-u" name="u" type="text" class="text-input" maxlength="39" placeholder="${isEn ? "GitHub username (e.g. yyx990803)" : "输入 GitHub 用户名（例：yyx990803）"}" />
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="submit" class="primary-btn">${isEn ? "★ Mint 2026 Receipt →" : "★ 生成 2026 年度凭条 →"}</button>
                <button type="button" class="sec-btn" onclick="const u=(document.getElementById('t-gh-u').value.trim().replace(/^@/,'')||'torvalds');location.href='/u/'+encodeURIComponent(u);">${isEn ? "README Card →" : "主页 SVG 卡片 →"}</button>
              </div>
            </form>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;font-family:var(--mono);font-size:0.72rem;">
              <a href="${isEn ? "/en/2026/yyx990803" : "/2026/yyx990803"}" class="nav-btn">@yyx990803</a>
              <a href="${isEn ? "/en/2026/torvalds" : "/2026/torvalds"}" class="nav-btn">@torvalds</a>
              <a href="${isEn ? "/en/2026/karpathy" : "/2026/karpathy"}" class="nav-btn">@karpathy</a>
              <a href="/vs/torvalds/yyx990803" class="nav-btn">VS PK →</a>
            </div>
          </div>
          <a href="${isEn ? "/en/2026/yyx990803" : "/2026/yyx990803"}"><img src="/api/wrapped/yyx990803.svg?theme=dark" alt="2026 GitHub Annual Spec Receipt" style="width:100%;max-width:400px;height:auto;border:1px solid #161614;display:block;" loading="lazy" /></a>
        </div>
      </div>

      ${renderCostCtaStrip(isEn)}

      <div class="prescribed-box" style="margin-top:26px;">
        <strong style="font-family:var(--mono);font-size:0.78rem;">${isEn ? "RELATED ZERO-COST TOOLS:" : "同类免登录 / 开源工具："}</strong>
        <div class="prescribed-list" style="margin-top:10px;">${relHtml}</div>
      </div>

      <div style="margin-top:20px;padding-top:14px;border-top:1px dashed #C8C1B4;display:flex;gap:12px;flex-wrap:wrap;font-family:var(--mono);font-size:0.75rem;">
        <a href="${isEn ? "/en/guides/github-wrapped-2026-receipt" : "/guides/github-wrapped-2026-receipt"}" style="text-decoration:underline;color:#DF3B1A;font-weight:700;">${isEn ? "★ 2026 GitHub Wrapped" : "★ 2026 GitHub 年度凭条"}</a>
        <a href="${isEn ? "/en/guides/uuid-v7-ulid-generator" : "/guides/uuid-v7-ulid-generator"}" style="text-decoration:underline;">${isEn ? "→ UUIDv7 & ULID" : "→ UUIDv7 / ULID 生成"}</a>
        <a href="${isEn ? "/en/guides/url-query-parser-builder" : "/guides/url-query-parser-builder"}" style="text-decoration:underline;">${isEn ? "→ URL & UTM Cleaner" : "→ URL 拆解与去追踪"}</a>
        <a href="${isEn ? "/en/guides/github-readme-stats-alternative" : "/guides/github-readme-stats-alternative"}" style="text-decoration:underline;">${isEn ? "→ GitHub README Card" : "→ GitHub 动态卡片"}</a>
        <a href="${isEn ? "/en/guides/github-repo-card-generator" : "/guides/github-repo-card-generator"}" style="text-decoration:underline;">${isEn ? "→ Repo Pin Card" : "→ 仓库规格卡"}</a>
        <a href="${isEn ? "/en/guides/regex-tester-debugger" : "/guides/regex-tester-debugger"}" style="text-decoration:underline;">${isEn ? "→ Regex Tester" : "→ 正则实时测试"}</a>
        <a href="${isEn ? "/en/guides/base64-url-sha256-encoder" : "/guides/base64-url-sha256-encoder"}" style="text-decoration:underline;">${isEn ? "→ Base64 & SHA-256" : "→ Base64 / SHA-256"}</a>
        <a href="${isEn ? "/en/guides/unix-timestamp-converter" : "/guides/unix-timestamp-converter"}" style="text-decoration:underline;">${isEn ? "→ Unix Epoch Converter" : "→ Unix 时间戳转换"}</a>
        <a href="${isEn ? "/en/guides/cron-expression-generator" : "/guides/cron-expression-generator"}" style="text-decoration:underline;">${isEn ? "→ Cron Schedule Builder" : "→ Cron 表达式生成器"}</a>
        <a href="${isEn ? "/en/guides/curl-to-fetch-converter" : "/guides/curl-to-fetch-converter"}" style="text-decoration:underline;">${isEn ? "→ cURL to fetch()" : "→ cURL 转 fetch 代码"}</a>
        <a href="${isEn ? "/en/guides/jwt-decoder-inspector" : "/guides/jwt-decoder-inspector"}" style="text-decoration:underline;">${isEn ? "→ Offline JWT Decoder" : "→ JWT 离线解码器"}</a>
        <a href="${isEn ? "/en/guides/json-to-typescript-formatter" : "/guides/json-to-typescript-formatter"}" style="text-decoration:underline;">${isEn ? "→ JSON to TypeScript" : "→ JSON 转 TS 接口"}</a>
      </div>
    </article>
  </main>

  <footer class="container">
    <div><strong>AUTOHORSE.TOP</strong> · MIT Open Source · Cloudflare Workers + D1 SQLite</div>
    <div><a href="https://github.com/autohorsetoplab/autohorse" style="text-decoration:underline;">GitHub</a> · <a href="/sitemap.xml" style="text-decoration:underline;">Sitemap</a></div>
  </footer>
  <script>
      fetch("/api/pulse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: location.pathname, ref: document.referrer || new URLSearchParams(location.search).get("utm_source") || "direct" })
    }).catch(() => {});
  </script>${renderWebMcpInitScript()}
</body>
</html>`;
}

const GUIDE_PAGES = [
  {
    slug: "github-readme-stats-alternative",
    badge: "FIX 503 · ZERO RATE-LIMIT",
    zhTitle: "解决 github-readme-stats 503 报错与限流：免部署 GitHub 主页 & 仓库 SVG 动态卡片（4 主题）",
    enTitle: "Fix github-readme-stats.vercel.app 503 Error (2026) — Zero Rate-Limit SVG Profile & Repo Card",
    zhDesc: "公共 Vercel 实例停止维护频繁 503 裂图？一行链接平滑迁移至 AutoHorse：基于 Cloudflare Workers 边缘缓存 + D1 兜底，提供 4 套瑞士工单风主题（Paper/Dark/Blueprint/Terminal）及开源仓库卡片。",
    enDesc: "github-readme-stats.vercel.app returning HTTP 503? Swap in a 1-line edge-cached 495×195 Swiss spec-sheet SVG profile or repo card on Cloudflare Workers + D1 — 4 themes (paper, dark, blueprint, terminal), zero self-hosting.",
    kind: "card"
  },
  {
    slug: "github-repo-card-generator",
    badge: "REPO PIN SVG CARD",
    zhTitle: "GitHub 开源仓库动态展示卡片生成器（/api/repo/owner/repo.svg · 替代 /api/pin）",
    enTitle: "GitHub Repository Pin Card SVG Generator — Drop-In /api/pin Replacement (Zero 503)",
    zhDesc: "为你的开源项目 README 或个人主页生成 495×148 瑞士工单风仓库动态卡片，实时展示 Star、Fork、Issues、主语言与开源协议，支持 4 套主题与 Cloudflare 边缘缓存。",
    enDesc: "Generate crisp 495×148 Swiss spec-sheet SVG cards for any GitHub repository (stars, forks, issues, language, license) with 4 themes and drop-in `/api/pin?username=OWNER&repo=REPO` compatibility.",
    kind: "repo"
  },
  {
    slug: "github-wrapped-2026-receipt",
    badge: "2026 ANNUAL RECEIPT",
    zhTitle: "2026 GitHub 年度总结开源工单生成器（免登录无 OAuth · 4 主题 SVG 凭条）",
    enTitle: "GitHub Wrapped 2026 Annual Spec-Sheet Receipt (Zero OAuth · 4-Theme SVG & Permalink)",
    zhDesc: "无需授权隐私权限、输入 GitHub ID 即刻生成瑞士档案风 2026 年度开源履历凭条（含 2026 活跃仓库数、Top 3 编程语言占比条、最高星代表作与可嵌入 README 的 495×236 年度 SVG）。",
    enDesc: "Generate your 2026 GitHub Wrapped archival spec-sheet receipt in 2 seconds with zero OAuth login: 2026 active repos, top-3 language distribution bar, flagship repo, and embeddable 495×236 SVG.",
    kind: "wrapped"
  },
  {
    slug: "xkcd-1205-automation-calculator",
    badge: "XKCD #1205 MATRIX",
    zhTitle: "XKCD 1205 自动化脚本回本周期速查表与在线计算器",
    enTitle: "Interactive XKCD #1205 Calculator — Is It Worth the Time to Automate?",
    zhDesc: "写脚本省时间还是浪费时间？对照经典 XKCD 1205 频次矩阵，输入每周重复次数与单次手工耗时，精确测算年净省工时、折合 8 小时工作日数与回本周期。",
    enDesc: "Before spending an afternoon scripting a recurring chore, check the exact break-even week, annual net hours saved, and 8-hour workdays reclaimed based on XKCD #1205.",
    kind: "roi"
  },
  {
    slug: "github-profile-vs-compare",
    badge: "HEAD-TO-HEAD PK",
    zhTitle: "GitHub 开发者开源履历双人同屏对比工具 (@userA vs @userB)",
    enTitle: "Compare Two GitHub Profiles Side-by-Side (@userA vs @userB Spec Sheet)",
    zhDesc: "输入任意两个 GitHub 用户名，同屏核验公开仓库数、累计 Star 总数、关注者与常用编程语言，生成永久可分享的双人 PK 短链。",
    enDesc: "Compare any two GitHub developers head-to-head across public repositories, total stars, followers, primary language, and leverage index with a shareable /vs/A/B permalink.",
    kind: "vs"
  },
  {
    slug: "cron-expression-generator",
    badge: "CRON SPEC-SHEET",
    zhTitle: "Cron 定时表达式在线生成器（含 GitHub Actions 与 Cloudflare Workers 配置模板）",
    enTitle: "Interactive Cron Expression Generator — GitHub Actions & Cloudflare Workers Cheat Sheet",
    zhDesc: "免查手册在线拼接 5 位 Cron 定时任务表达式，一键导出 GitHub Actions schedule YAML 与 Cloudflare Workers wrangler.jsonc 定时触发器配置。",
    enDesc: "Build and verify 5-field cron expressions interactively with instant copy-ready YAML for GitHub Actions workflows and Cloudflare Workers Cron Triggers.",
    kind: "cron"
  },
  {
    slug: "curl-to-fetch-converter",
    badge: "CURL → FETCH()",
    zhTitle: "cURL 命令在线转 JavaScript fetch() 代码工具（纯本地解析零上传）",
    enTitle: "Instant cURL to JavaScript fetch() Converter — Clean ES Module & Workers Code",
    zhDesc: "粘贴浏览器 DevTools 或接口文档中的 cURL 命令，纯浏览器本地毫秒级解析请求头、Method 与 JSON 请求体，生成干净无依赖的 JavaScript fetch 代码。",
    enDesc: "Paste any cURL command from browser DevTools or API docs to generate clean, zero-dependency JavaScript fetch() code locally in your browser with zero telemetry.",
    kind: "curl"
  },
  {
    slug: "chmod-octal-calculator",
    badge: "CHMOD MATRIX",
    zhTitle: "Linux chmod 权限数字在线计算器（755 / 644 / 600 勾选矩阵速查）",
    enTitle: "Interactive Linux chmod Calculator — Octal (755, 644, 600) & Symbolic rwx Matrix",
    zhDesc: "通过 Owner / Group / Public 三维读写执行勾选矩阵实时计算 Linux 八进制权限码（如 755、644、600）与符号串（-rwxr-xr-x），附带高危 777 权限告警。",
    enDesc: "Toggle Owner, Group, and Public read/write/execute bits to compute octal chmod permissions (755, 644, 600) and symbolic strings (-rwxr-xr-x) with production safety notes.",
    kind: "chmod"
  },
  {
    slug: "jwt-decoder-inspector",
    badge: "OFFLINE JWT INSPECTOR",
    zhTitle: "JWT Token 在线解码与过期时间核验器（纯浏览器离线解析 · 零上传）",
    enTitle: "Offline JWT Token Decoder & Expiration Inspector — 100% Client-Side, Zero Upload",
    zhDesc: "拒绝把生产凭证粘贴到带分析脚本的黑盒网站：纯浏览器本地 Base64URL 解码 JWT Header 与 Payload，自动换算 iat/exp 本地时间与剩余有效期。",
    enDesc: "Inspect JSON Web Tokens (JWT) safely without sending credentials over the network: instant local Base64URL Header & Payload decoding with human-readable iat/exp TTL verification.",
    kind: "jwt"
  },
  {
    slug: "json-to-typescript-formatter",
    badge: "JSON → TYPESCRIPT",
    zhTitle: "JSON 在线格式化校验、压缩与 TypeScript Interface 自动推导工具",
    enTitle: "Instant JSON Formatter, Validator & TypeScript Interface Generator (Offline)",
    zhDesc: "粘贴任意 API 响应或配置 JSON，毫秒级校验语法错误、美化缩进或单行压缩，并同步递归推导出可直接粘贴的 TypeScript interface 类型定义。",
    enDesc: "Paste raw API JSON to validate syntax, format or minify in 1ms, and automatically generate clean recursive TypeScript `interface` definitions locally in your browser.",
    kind: "json"
  },
  {
    slug: "regex-tester-debugger",
    badge: "OFFLINE REGEX",
    zhTitle: "正则表达式实时匹配测试与捕获组拆解器（纯浏览器本地执行）",
    enTitle: "Offline Regex Tester, Match Highlighter & Capture Group Inspector",
    zhDesc: "毫秒级验证 JavaScript/ECMAScript 正则表达式：实时统计命中次数、逐条拆解捕获组索引与常用边界预设，生产日志文本零上传。",
    enDesc: "Test regular expressions locally in your browser with instant match counts, indexed capture-group inspection, and common production presets — zero log data leaves your device.",
    kind: "regex"
  },
  {
    slug: "base64-url-sha256-encoder",
    badge: "BASE64 & SHA-256",
    zhTitle: "UTF-8 Base64 / URL 编解码与 WebCrypto SHA-256 哈希速算器",
    enTitle: "Offline UTF-8 Base64, URL Encoder/Decoder & WebCrypto SHA-256 Generator",
    zhDesc: "完美兼容中文与 Emoji 的 UTF-8 Base64 双向转换、URL 参数编解码及浏览器原生 WebCrypto SHA-256 / SHA-1 摘要计算，零网络外发。",
    enDesc: "UTF-8 safe Base64 encode/decode, URL parameter escaping, and native browser WebCrypto SHA-256 / SHA-1 hex digest computation with zero server round-trips.",
    kind: "codec"
  },
  {
    slug: "unix-timestamp-converter",
    badge: "EPOCH & ISO-8601",
    zhTitle: "Unix 时间戳（秒 / 毫秒）与 UTC / 本地 / ISO-8601 双向转换器",
    enTitle: "Unix Epoch Timestamp (s / ms) to ISO-8601, UTC & Local Time Converter",
    zhDesc: "自动识别 10 位秒级与 13 位毫秒级 Unix 时间戳，一键互转 ISO-8601、UTC 与本地时区，并附 SQL / JavaScript / Python 获取当前时间戳代码。",
    enDesc: "Auto-detect 10-digit second and 13-digit millisecond Unix epochs, convert two-way with ISO-8601 / UTC / Local time, and copy one-liner epoch snippets.",
    kind: "epoch"
  },
  {
    slug: "uuid-v7-ulid-generator",
    badge: "UUIDv7 & ULID",
    zhTitle: "UUID v7 / v4 与 ULID 在线批量生成器及时间戳反向解码器（RFC 9562 本地生成）",
    enTitle: "Online UUIDv7, UUIDv4 & ULID Generator + Timestamp Decoder (RFC 9562 Client-Side)",
    zhDesc: "基于浏览器原生 crypto.getRandomValues 本地生成数据库索引友好的时间有序主键 UUIDv7、标准 UUIDv4 与 26 位 ULID，支持粘贴任意 UUIDv7/ULID 反向提取毫秒级创建时间。",
    enDesc: "Generate database-friendly time-ordered RFC 9562 UUIDv7, UUIDv4, and Crockford Base32 ULIDs locally via WebCrypto CSPRNG, or paste an existing ID to decode its embedded UTC millisecond timestamp.",
    kind: "uuid"
  },
  {
    slug: "url-query-parser-builder",
    badge: "URL & UTM PARSER",
    zhTitle: "URL 查询字符串在线拆解、JSON 转换与追踪参数（utm / spm / fbclid）清理工具",
    enTitle: "Offline URL Query String Parser, JSON Inspector & UTM Tracker Cleaner",
    zhDesc: "纯浏览器本地解析复杂的 OAuth 回调地址、Webhook 或推广长链：自动拆解协议、域名、路径与解码后的查询参数 JSON，一键清除 utm_*、fbclid、gclid、spm 等追踪后缀。",
    enDesc: "Inspect OAuth redirect URLs, webhooks, and deep links 100% locally: decode query parameters into clean JSON and strip utm_*, fbclid, gclid, and spm tracking tags in one click.",
    kind: "urlparse"
  }
];

function renderGuideSsrPage(guide, isEn = false) {
  const zhUrl = `https://autohorse.top/guides/${guide.slug}`;
  const enUrl = `https://autohorse.top/en/guides/${guide.slug}`;
  const canonical = isEn ? enUrl : zhUrl;
  const title = `${isEn ? guide.enTitle : guide.zhTitle} | AutoHorse`;
  const desc = isEn ? guide.enDesc : guide.zhDesc;

  let interactiveWidget = "";
  if (guide.kind === "card") {
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;">
        <div style="font-family:var(--mono);font-size:0.78rem;font-weight:700;margin-bottom:10px;">
          ${isEn ? "INSTANT 4-THEME SVG CARD GENERATOR · TYPE YOUR GITHUB USERNAME" : "在线实时生成（4 套主题）· 输入 GitHub 用户名即时预览"}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <input id="g-user" type="text" class="text-input" value="torvalds" maxlength="39" style="max-width:240px;" placeholder="GitHub username" />
          <select id="g-theme" class="text-input" style="max-width:160px;" onchange="window._uCard()">
            <option value="paper">Paper (Light)</option>
            <option value="dark">Carbon Dark</option>
            <option value="blueprint">Blueprint</option>
            <option value="terminal">Terminal</option>
          </select>
          <button type="button" class="primary-btn" onclick="window._uCard()">${isEn ? "Preview Card →" : "生成预览 →"}</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-bottom:14px;">
          <div>
            <div style="font-family:var(--mono);font-size:0.7rem;color:#57534E;margin-bottom:4px;">PAPER (DEFAULT)</div>
            <img id="g-p" src="/api/card/torvalds.svg" alt="Paper GitHub Spec-Sheet Card" style="width:100%;height:auto;border:1px solid #C8C1B4;" />
          </div>
          <div>
            <div style="font-family:var(--mono);font-size:0.7rem;color:#57534E;margin-bottom:4px;">CARBON DARK (?theme=dark)</div>
            <img id="g-d" src="/api/card/torvalds.svg?theme=dark" alt="Dark GitHub Spec-Sheet Card" style="width:100%;height:auto;border:1px solid #161614;" />
          </div>
          <div>
            <div style="font-family:var(--mono);font-size:0.7rem;color:#57534E;margin-bottom:4px;">BLUEPRINT (?theme=blueprint)</div>
            <img id="g-b" src="/api/card/torvalds.svg?theme=blueprint" alt="Blueprint GitHub Spec-Sheet Card" style="width:100%;height:auto;border:1px solid #0E2439;" />
          </div>
          <div>
            <div style="font-family:var(--mono);font-size:0.7rem;color:#57534E;margin-bottom:4px;">TERMINAL (?theme=terminal)</div>
            <img id="g-t" src="/api/card/torvalds.svg?theme=terminal" alt="Terminal GitHub Spec-Sheet Card" style="width:100%;height:auto;border:1px solid #0D1110;" />
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-family:var(--mono);font-size:0.74rem;">
          <strong>COPY-READY MARKDOWN (SELECTED THEME)</strong>
          <button type="button" class="nav-btn" onclick="navigator.clipboard.writeText(document.getElementById('g-md').textContent).then(()=>{this.textContent='COPIED ✓'})">${isEn ? "COPY MARKDOWN" : "复制 Markdown"}</button>
        </div>
        <pre id="g-md" style="padding:10px;background:#F5F2EB;border:1px solid #C8C1B4;font-family:var(--mono);font-size:0.79rem;overflow-x:auto;">[![AutoHorse Spec Sheet](https://autohorse.top/api/card/torvalds.svg)](https://autohorse.top/u/torvalds)</pre>
        <script>
          window._uCard = function() {
            const u = (document.getElementById('g-user').value.trim().replace(/^@/, '') || 'torvalds');
            const th = document.getElementById('g-theme').value || 'paper';
            const enc = encodeURIComponent(u);
            document.getElementById('g-p').src = '/api/card/' + enc + '.svg';
            document.getElementById('g-d').src = '/api/card/' + enc + '.svg?theme=dark';
            document.getElementById('g-b').src = '/api/card/' + enc + '.svg?theme=blueprint';
            document.getElementById('g-t').src = '/api/card/' + enc + '.svg?theme=terminal';
            const q = th === 'paper' ? '' : ('?theme=' + th);
            document.getElementById('g-md').textContent = '[![AutoHorse Spec Sheet](https://autohorse.top/api/card/' + u + '.svg' + q + ')](https://autohorse.top/u/' + u + ')';
          };
        </script>
      </div>
      <div style="margin:22px 0;padding:18px;background:#F5F2EB;border:1px solid #C8C1B4;">
        <h2 style="font-family:var(--serif);font-size:1.22rem;margin-bottom:8px;">${isEn ? "1-Line Migration from github-readme-stats.vercel.app (503 Fix)" : "从 github-readme-stats.vercel.app 503 报错一行平滑迁移"}</h2>
        <p style="font-size:0.92rem;line-height:1.65;color:#3A3834;margin-bottom:10px;">${isEn
          ? "The original shared Vercel endpoint frequently returns HTTP 503 / 403 rate-limit errors. Swap the host URL in 5 seconds — legacy query params like ?username=YOU&theme=tokyonight are automatically mapped:"
          : "原公共 Vercel 实例已停止维护并频繁返回 503/403 限流裂图。只需替换域名即可兼容原 ?username= 与常见暗色主题参数，无需自行部署："}</p>
        <pre style="padding:12px;background:#161614;color:#F5F2EB;font-family:var(--mono);font-size:0.78rem;line-height:1.6;overflow-x:auto;">- ![](https://github-readme-stats.vercel.app/api?username=torvalds&amp;theme=tokyonight)
+ ![](https://autohorse.top/api/card?username=torvalds&amp;theme=dark)

# Repository Pin Card (/api/pin replacement):
+ ![](https://autohorse.top/api/repo/torvalds/linux.svg?theme=blueprint)</pre>
        <div style="margin-top:12px;">
          <a href="${isEn ? "/en/guides/github-repo-card-generator" : "/guides/github-repo-card-generator"}" class="nav-btn">${isEn ? "Open Repository Pin Card Builder →" : "打开开源仓库卡片生成器 (/api/repo) →"}</a>
        </div>
      </div>
      <div style="margin:22px 0;">
        <h2 style="font-family:var(--serif);font-size:1.22rem;margin-bottom:10px;">${isEn ? "Why Edge-Cached Spec Cards Avoid 503 & 403 Outages" : "为什么 Cloudflare 边缘缓存架构不会 503/403 裂图？"}</h2>
        <p style="font-size:0.95rem;line-height:1.7;color:#333;">${isEn
          ? "Unmaintained serverless stats hosts burn through GitHub's shared API quota on cold starts and collapse under Vercel invocation caps. AutoHorse caches verified GitHub summaries at Cloudflare's global edge (caches.default) and persists computed snapshots in Cloudflare D1 SQLite — serving crisp 495×195 inline SVGs in under 25ms globally with zero third-party fonts."
          : "传统公共统计节点每次冷启动直接透传 GitHub API，高峰期迅速耗尽额度并返回 503/403 裂图。AutoHorse 基于 Cloudflare 全球边缘缓存（caches.default）叠加 D1 SQLite 持久化兜底，25ms 内稳定输出零外链字体的矢量工单卡片。"}</p>
      </div>
    `;
  } else if (guide.kind === "repo") {
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;">
        <div style="font-family:var(--mono);font-size:0.78rem;font-weight:700;margin-bottom:10px;">
          ${isEn ? "REPOSITORY SPEC-SHEET CARD BUILDER (/api/repo/owner/repo.svg)" : "开源仓库动态工单卡片生成器（/api/repo/owner/repo.svg）"}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
          <input id="rp-in" type="text" class="text-input" value="autohorsetoplab/autohorse" maxlength="100" style="max-width:260px;" placeholder="owner/repo (e.g. vuejs/core)" />
          <select id="rp-th" class="text-input" style="max-width:150px;" onchange="window._uRepo()">
            <option value="paper">Paper</option>
            <option value="dark">Carbon Dark</option>
            <option value="blueprint">Blueprint</option>
            <option value="terminal">Terminal</option>
          </select>
          <button type="button" class="primary-btn" onclick="window._uRepo()">${isEn ? "Preview Repo Card →" : "生成仓库卡片 →"}</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">
          <button type="button" class="nav-btn" onclick="document.getElementById('rp-in').value='torvalds/linux';window._uRepo()">torvalds/linux</button>
          <button type="button" class="nav-btn" onclick="document.getElementById('rp-in').value='vuejs/core';window._uRepo()">vuejs/core</button>
          <button type="button" class="nav-btn" onclick="document.getElementById('rp-in').value='cloudflare/workers-sdk';window._uRepo()">cloudflare/workers-sdk</button>
        </div>
        <div style="max-width:495px;margin-bottom:14px;">
          <img id="rp-img" src="/api/repo/autohorsetoplab/autohorse.svg" alt="GitHub Repo Spec-Sheet Card" style="width:100%;height:auto;border:1px solid #C8C1B4;display:block;" />
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-family:var(--mono);font-size:0.74rem;">
          <strong>README MARKDOWN</strong>
          <button type="button" class="nav-btn" onclick="navigator.clipboard.writeText(document.getElementById('rp-md').textContent).then(()=>{this.textContent='COPIED ✓'})">${isEn ? "COPY MARKDOWN" : "复制 Markdown"}</button>
        </div>
        <pre id="rp-md" style="padding:10px;background:#F5F2EB;border:1px solid #C8C1B4;font-family:var(--mono);font-size:0.79rem;overflow-x:auto;">[![Repo Spec Sheet](https://autohorse.top/api/repo/autohorsetoplab/autohorse.svg)](https://github.com/autohorsetoplab/autohorse)</pre>
        <script>
          window._uRepo = function() {
            const raw = document.getElementById('rp-in').value.trim().replace(/^https?:\\/\\/github\\.com\\//i, '').replace(/^\\/|\\/$/g, '');
            const parts = raw.split('/').filter(Boolean);
            const slug = parts.length >= 2 ? (parts[0] + '/' + parts[1]) : 'autohorsetoplab/autohorse';
            const th = document.getElementById('rp-th').value || 'paper';
            const q = th === 'paper' ? '' : ('?theme=' + th);
            document.getElementById('rp-img').src = '/api/repo/' + slug + '.svg' + q;
            document.getElementById('rp-md').textContent = '[![Repo Spec Sheet](https://autohorse.top/api/repo/' + slug + '.svg' + q + ')](https://github.com/' + slug + ')';
          };
        </script>
      </div>
    `;
  } else if (guide.kind === "wrapped") {
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;">
        <div style="font-family:var(--mono);font-size:0.78rem;font-weight:700;margin-bottom:10px;">
          ${isEn ? "2026 GITHUB ANNUAL SPEC-SHEET BUILDER (ZERO OAUTH)" : "2026 GITHUB 年度开源履历凭条生成器（免登录无 OAuth）"}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <input id="wr-u" type="text" class="text-input" value="yyx990803" maxlength="39" style="max-width:220px;" placeholder="GitHub username" />
          <select id="wr-th" class="text-input" style="max-width:155px;" onchange="window._uWrap()">
            <option value="paper">Paper (Archival)</option>
            <option value="dark">Carbon Dark</option>
            <option value="blueprint">Blueprint</option>
            <option value="terminal">Terminal</option>
          </select>
          <button type="button" class="primary-btn" onclick="window._uWrap()">${isEn ? "Preview SVG →" : "预览年度凭条 →"}</button>
          <button type="button" class="sec-btn" onclick="location.href='${isEn ? "/en/2026/" : "/2026/"}'+encodeURIComponent(document.getElementById('wr-u').value.trim().replace(/^@/,'')||'yyx990803')">${isEn ? "Open Full Dossier Page ↗" : "打开独立年度档案页 ↗"}</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">
          <button type="button" class="nav-btn" onclick="document.getElementById('wr-u').value='torvalds';window._uWrap()">@torvalds</button>
          <button type="button" class="nav-btn" onclick="document.getElementById('wr-u').value='yyx990803';window._uWrap()">@yyx990803</button>
          <button type="button" class="nav-btn" onclick="document.getElementById('wr-u').value='sindresorhus';window._uWrap()">@sindresorhus</button>
          <button type="button" class="nav-btn" onclick="document.getElementById('wr-u').value='karpathy';window._uWrap()">@karpathy</button>
          <button type="button" class="nav-btn" onclick="document.getElementById('wr-u').value='antfu';window._uWrap()">@antfu</button>
        </div>
        <div style="max-width:495px;margin-bottom:14px;">
          <img id="wr-img" src="/api/wrapped/yyx990803.svg" alt="2026 GitHub Annual Spec Receipt" style="width:100%;height:auto;border:1px solid #C8C1B4;display:block;" />
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-family:var(--mono);font-size:0.74rem;">
          <strong>2026 RECEIPT MARKDOWN</strong>
          <button type="button" class="nav-btn" onclick="navigator.clipboard.writeText(document.getElementById('wr-md').textContent).then(()=>{this.textContent='COPIED ✓'})">${isEn ? "COPY MARKDOWN" : "复制 Markdown"}</button>
        </div>
        <pre id="wr-md" style="padding:10px;background:#F5F2EB;border:1px solid #C8C1B4;font-family:var(--mono);font-size:0.79rem;overflow-x:auto;">[![2026 GitHub Spec Receipt](https://autohorse.top/api/wrapped/yyx990803.svg)](https://autohorse.top/2026/yyx990803)</pre>
        <script>
          window._uWrap = function() {
            const u = (document.getElementById('wr-u').value.trim().replace(/^@/, '') || 'yyx990803');
            const th = document.getElementById('wr-th').value || 'paper';
            const q = th === 'paper' ? '' : ('?theme=' + th);
            document.getElementById('wr-img').src = '/api/wrapped/' + encodeURIComponent(u) + '.svg' + q;
            document.getElementById('wr-md').textContent = '[![2026 GitHub Spec Receipt](https://autohorse.top/api/wrapped/' + u + '.svg' + q + ')](https://autohorse.top/2026/' + u + ')';
          };
        </script>
      </div>
    `;
  } else if (guide.kind === "roi") {
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;overflow-x:auto;">
        <div style="font-family:var(--mono);font-size:0.78rem;font-weight:700;margin-bottom:10px;">
          ${isEn ? "ANNUAL HOURS RECLAIMED MATRIX (1 YEAR · 52 WEEKS)" : "年度累计节省工时速查矩阵（按 1 年 52 周实算）"}
        </div>
        <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;text-align:left;">
          <thead>
            <tr style="border-bottom:2px solid #161614;background:#F5F2EB;">
              <th style="padding:8px;">${isEn ? "Frequency \\ Time Saved" : "发生频次 \\ 单次省时"}</th>
              <th style="padding:8px;">5 min</th>
              <th style="padding:8px;">15 min</th>
              <th style="padding:8px;">30 min</th>
              <th style="padding:8px;">60 min</th>
            </tr>
          </thead>
          <tbody>
            <tr style="border-bottom:1px solid #E2DDD2;"><td style="padding:8px;font-weight:700;">5x / day (Workdays)</td><td style="padding:8px;">108 h/yr (13.5d)</td><td style="padding:8px;">325 h/yr (40.6d)</td><td style="padding:8px;">650 h/yr (81.2d)</td><td style="padding:8px;">1,300 h/yr</td></tr>
            <tr style="border-bottom:1px solid #E2DDD2;"><td style="padding:8px;font-weight:700;">Daily (5x / wk)</td><td style="padding:8px;">21.7 h/yr (2.7d)</td><td style="padding:8px;">65 h/yr (8.1d)</td><td style="padding:8px;">130 h/yr (16.2d)</td><td style="padding:8px;">260 h/yr (32.5d)</td></tr>
            <tr style="border-bottom:1px solid #E2DDD2;"><td style="padding:8px;font-weight:700;">2x / week</td><td style="padding:8px;">8.7 h/yr (1.1d)</td><td style="padding:8px;">26 h/yr (3.2d)</td><td style="padding:8px;">52 h/yr (6.5d)</td><td style="padding:8px;">104 h/yr (13d)</td></tr>
            <tr><td style="padding:8px;font-weight:700;">Weekly (1x / wk)</td><td style="padding:8px;">4.3 h/yr</td><td style="padding:8px;">13 h/yr (1.6d)</td><td style="padding:8px;">26 h/yr (3.2d)</td><td style="padding:8px;">52 h/yr (6.5d)</td></tr>
          </tbody>
        </table>
        <div style="margin-top:16px;">
          <a href="${isEn ? "/en" : "/"}" class="primary-btn">${isEn ? "Open Interactive Slider Calculator →" : "打开交互式滑块计算器测算回本周期 →"}</a>
        </div>
      </div>
    `;
  } else if (guide.kind === "vs") {
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;">
        <div style="font-family:var(--mono);font-size:0.78rem;font-weight:700;margin-bottom:10px;">
          ${isEn ? "LAUNCH HEAD-TO-HEAD COMPARISON" : "输入双人 GitHub ID 生成同屏对比单"}
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:16px;">
          <input id="v-a" type="text" class="text-input" value="yyx990803" style="max-width:180px;" />
          <strong style="font-family:var(--mono);color:#DF3B1A;">VS</strong>
          <input id="v-b" type="text" class="text-input" value="antfu" style="max-width:180px;" />
          <button type="button" class="primary-btn" onclick="location.href='/vs/'+encodeURIComponent(document.getElementById('v-a').value.trim()||'yyx990803')+'/'+encodeURIComponent(document.getElementById('v-b').value.trim()||'antfu')">${isEn ? "Compare Profiles →" : "生成同屏对比单 →"}</button>
        </div>
        <div style="font-family:var(--mono);font-size:0.76rem;color:#57534E;margin-bottom:8px;">${isEn ? "SAMPLE MATCHUPS:" : "热门样本直达："}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="/vs/torvalds/yyx990803" class="nav-btn">@torvalds vs @yyx990803</a>
          <a href="/vs/sindresorhus/antfu" class="nav-btn">@sindresorhus vs @antfu</a>
          <a href="/vs/karpathy/shadcn" class="nav-btn">@karpathy vs @shadcn</a>
          <a href="/vs/gaearon/tj" class="nav-btn">@gaearon vs @tj</a>
        </div>
      </div>
    `;
  } else if (guide.kind === "cron") {
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;">
        <div style="font-family:var(--mono);font-size:0.78rem;font-weight:700;margin-bottom:10px;">
          ${isEn ? "5-FIELD CRON BUILDER (MIN · HOUR · DAY · MONTH · WEEKDAY)" : "5 位 CRON 表达式实时拼接器（分 · 时 · 日 · 月 · 周）"}
        </div>
        <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-bottom:12px;">
          <div><label style="font-family:var(--mono);font-size:0.7rem;color:#57534E;">MIN (0-59)</label><input id="cr-m" class="text-input" style="min-width:0;width:100%;" value="0" oninput="window._uCron()" /></div>
          <div><label style="font-family:var(--mono);font-size:0.7rem;color:#57534E;">HOUR (0-23)</label><input id="cr-h" class="text-input" style="min-width:0;width:100%;" value="9" oninput="window._uCron()" /></div>
          <div><label style="font-family:var(--mono);font-size:0.7rem;color:#57534E;">DOM (1-31)</label><input id="cr-dom" class="text-input" style="min-width:0;width:100%;" value="*" oninput="window._uCron()" /></div>
          <div><label style="font-family:var(--mono);font-size:0.7rem;color:#57534E;">MON (1-12)</label><input id="cr-mon" class="text-input" style="min-width:0;width:100%;" value="*" oninput="window._uCron()" /></div>
          <div><label style="font-family:var(--mono);font-size:0.7rem;color:#57534E;">DOW (0-6)</label><input id="cr-dow" class="text-input" style="min-width:0;width:100%;" value="1-5" oninput="window._uCron()" /></div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
          <button type="button" class="nav-btn" onclick="window._setCron('0','*','*','*','*')">Hourly (0 * * * *)</button>
          <button type="button" class="nav-btn" onclick="window._setCron('*/15','*','*','*','*')">Every 15m (*/15 * * * *)</button>
          <button type="button" class="nav-btn" onclick="window._setCron('0','9','*','*','1-5')">Weekdays 09:00 (0 9 * * 1-5)</button>
          <button type="button" class="nav-btn" onclick="window._setCron('0','0','*','*','0')">Weekly Sun (0 0 * * 0)</button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-family:var(--mono);font-size:0.74rem;">
          <strong id="cr-raw">0 9 * * 1-5</strong>
          <button type="button" class="nav-btn" onclick="navigator.clipboard.writeText(document.getElementById('cr-out').textContent).then(()=>{this.textContent='COPIED ✓'})">${isEn ? "COPY CONFIG" : "复制配置"}</button>
        </div>
        <pre id="cr-out" style="padding:12px;background:#F5F2EB;border:1px solid #C8C1B4;font-family:var(--mono);font-size:0.79rem;line-height:1.55;overflow-x:auto;"></pre>
        <script>
          window._uCron = function() {
            const exp = [document.getElementById('cr-m').value.trim()||'*', document.getElementById('cr-h').value.trim()||'*', document.getElementById('cr-dom').value.trim()||'*', document.getElementById('cr-mon').value.trim()||'*', document.getElementById('cr-dow').value.trim()||'*'].join(' ');
            document.getElementById('cr-raw').textContent = 'CRON: ' + exp;
            document.getElementById('cr-out').textContent = '# GitHub Actions (.github/workflows/cron.yml)\\non:\\n  schedule:\\n    - cron: "' + exp + '"\\n\\n// Cloudflare Workers (wrangler.jsonc)\\n"triggers": { "crons": ["' + exp + '"] }';
          };
          window._setCron = function(a,b,c,d,e) {
            document.getElementById('cr-m').value=a; document.getElementById('cr-h').value=b; document.getElementById('cr-dom').value=c; document.getElementById('cr-mon').value=d; document.getElementById('cr-dow').value=e; window._uCron();
          };
          window._uCron();
        </script>
      </div>
    `;
  } else if (guide.kind === "curl") {
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;">
        <div style="font-family:var(--mono);font-size:0.78rem;font-weight:700;margin-bottom:8px;">
          ${isEn ? "PASTE CURL COMMAND (100% CLIENT-SIDE PARSER)" : "粘贴 CURL 命令（纯浏览器本地转换，零数据上传）"}
        </div>
        <textarea id="cu-in" rows="4" class="text-input" style="width:100%;font-family:var(--mono);font-size:0.8rem;margin-bottom:12px;" oninput="window._uCurl()">curl -X POST https://api.example.com/v1/items -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"name":"autohorse","free":true}'</textarea>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-family:var(--mono);font-size:0.74rem;">
          <strong>JAVASCRIPT FETCH() OUTPUT</strong>
          <button type="button" class="nav-btn" onclick="navigator.clipboard.writeText(document.getElementById('cu-out').textContent).then(()=>{this.textContent='COPIED ✓'})">${isEn ? "COPY FETCH()" : "复制 fetch 代码"}</button>
        </div>
        <pre id="cu-out" style="padding:12px;background:#F5F2EB;border:1px solid #C8C1B4;font-family:var(--mono);font-size:0.8rem;line-height:1.55;overflow-x:auto;"></pre>
        <script>
          window._uCurl = function() {
            const raw = document.getElementById('cu-in').value.replace(/\\\\\\n/g, ' ').trim();
            const urlM = raw.match(/https?:\\/\\/[^\\s'"]+/);
            const url = urlM ? urlM[0] : 'https://api.example.com';
            const methM = raw.match(/(?:-X|--request)\\s+([A-Z]+)/i);
            const dataM = raw.match(/(?:-d|--data|--data-raw|--json)\\s+(?:'([^']*)'|"([^"]*)")/);
            const bodyVal = dataM ? (dataM[1] ?? dataM[2]) : null;
            const method = methM ? methM[1].toUpperCase() : (bodyVal ? 'POST' : 'GET');
            const headers = {};
            const hRe = /(?:-H|--header)\\s+(?:'([^']*)'|"([^"]*)")/g;
            let hm;
            while ((hm = hRe.exec(raw)) !== null) {
              const kv = (hm[1] || hm[2] || '').split(':');
              if (kv.length >= 2) headers[kv[0].trim()] = kv.slice(1).join(':').trim();
            }
            const opts = { method };
            if (Object.keys(headers).length) opts.headers = headers;
            if (bodyVal !== null) opts.body = bodyVal;
            document.getElementById('cu-out').textContent = 'const res = await fetch(' + JSON.stringify(url) + ', ' + JSON.stringify(opts, null, 2) + ');\\nconst data = await res.json();';
          };
          window._uCurl();
        </script>
      </div>
    `;
  } else if (guide.kind === "jwt") {
    const sampleJwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhdXRvaG9yc2UtdXNlciIsInJvbGUiOiJvcGVyYXRvciIsImlhdCI6MTc5Njg4MDAwMCwiZXhwIjoxODk2ODgwMDAwfQ.signature_not_transmitted";
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;">
        <div style="font-family:var(--mono);font-size:0.78rem;font-weight:700;margin-bottom:8px;">
          ${isEn ? "PASTE JWT TOKEN (100% LOCAL BASE64URL DECODER · ZERO NETWORK CALLS)" : "粘贴 JWT 令牌（纯浏览器离线解码 · 零网络传输）"}
        </div>
        <textarea id="jw-in" rows="3" class="text-input" style="width:100%;min-width:0;font-family:var(--mono);font-size:0.8rem;margin-bottom:10px;" oninput="window._uJwt()">${sampleJwt}</textarea>
        <div id="jw-status" style="font-family:var(--mono);font-size:0.76rem;font-weight:700;padding:7px 10px;border:1px solid #C8C1B4;background:#F5F2EB;margin-bottom:12px;"></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;">
          <div>
            <div style="font-family:var(--mono);font-size:0.73rem;font-weight:700;margin-bottom:4px;">HEADER (ALGORITHM &amp; TYPE)</div>
            <pre id="jw-head" style="padding:12px;background:#F5F2EB;border:1px solid #C8C1B4;font-family:var(--mono);font-size:0.79rem;overflow-x:auto;min-height:92px;"></pre>
          </div>
          <div>
            <div style="font-family:var(--mono);font-size:0.73rem;font-weight:700;margin-bottom:4px;">PAYLOAD (CLAIMS &amp; TIMESTAMPS)</div>
            <pre id="jw-pay" style="padding:12px;background:#F5F2EB;border:1px solid #C8C1B4;font-family:var(--mono);font-size:0.79rem;overflow-x:auto;min-height:92px;"></pre>
          </div>
        </div>
        <script>
          window._b64u = function(seg) {
            const b64 = seg.replace(/-/g, '+').replace(/_/g, '/');
            const pad = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
            const bin = atob(pad);
            const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
            return new TextDecoder().decode(bytes);
          };
          window._uJwt = function() {
            const raw = document.getElementById('jw-in').value.trim().replace(/^Bearer\\s+/i, '');
            const parts = raw.split('.');
            const st = document.getElementById('jw-status');
            if (parts.length < 2) {
              st.textContent = 'STATUS: INVALID FORMAT (expected header.payload.signature)';
              st.style.color = '#DF3B1A';
              return;
            }
            try {
              const h = JSON.parse(window._b64u(parts[0]));
              const p = JSON.parse(window._b64u(parts[1]));
              document.getElementById('jw-head').textContent = JSON.stringify(h, null, 2);
              document.getElementById('jw-pay').textContent = JSON.stringify(p, null, 2);
              if (typeof p.exp === 'number') {
                const diffSec = Math.round(p.exp - Date.now() / 1000);
                const expIso = new Date(p.exp * 1000).toISOString();
                if (diffSec > 0) {
                  st.textContent = 'STATUS: VALID (UNEXPIRED) · EXP: ' + expIso + ' (in ' + Math.round(diffSec / 3600) + 'h)';
                  st.style.color = '#155E3B';
                } else {
                  st.textContent = 'STATUS: EXPIRED · EXP: ' + expIso + ' (' + Math.abs(Math.round(diffSec / 3600)) + 'h ago)';
                  st.style.color = '#DF3B1A';
                }
              } else {
                st.textContent = 'STATUS: DECODED OK · NO exp CLAIM PRESENT';
                st.style.color = '#161614';
              }
            } catch (e) {
              st.textContent = 'STATUS: BASE64URL / JSON PARSE ERROR — ' + e.message;
              st.style.color = '#DF3B1A';
            }
          };
          window._uJwt();
        </script>
      </div>
    `;
  } else if (guide.kind === "json") {
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
          <strong style="font-family:var(--mono);font-size:0.78rem;">${isEn ? "RAW JSON INPUT (LOCAL VALIDATOR &amp; TS GENERATOR)" : "输入原始 JSON（本地语法校验 + TS 接口自动推导）"}</strong>
          <div style="display:flex;gap:6px;">
            <button type="button" class="nav-btn" onclick="window._fmtJson(2)">FORMAT (2 SP)</button>
            <button type="button" class="nav-btn" onclick="window._fmtJson(0)">MINIFY</button>
          </div>
        </div>
        <textarea id="js-in" rows="5" class="text-input" style="width:100%;min-width:0;font-family:var(--mono);font-size:0.8rem;margin-bottom:10px;" oninput="window._uJson()">{"id":"gh-torvalds","score":96,"verified":true,"tags":["linux","git"],"metrics":{"repos":8,"stars":196000}}</textarea>
        <div id="js-err" style="font-family:var(--mono);font-size:0.75rem;margin-bottom:8px;color:#155E3B;"></div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-family:var(--mono);font-size:0.74rem;">
          <strong>TYPESCRIPT INTERFACE OUTPUT</strong>
          <button type="button" class="nav-btn" onclick="navigator.clipboard.writeText(document.getElementById('js-ts').textContent).then(()=>{this.textContent='COPIED ✓'})">${isEn ? "COPY TYPESCRIPT" : "复制 TS 接口"}</button>
        </div>
        <pre id="js-ts" style="padding:12px;background:#F5F2EB;border:1px solid #C8C1B4;font-family:var(--mono);font-size:0.79rem;line-height:1.55;overflow-x:auto;"></pre>
        <script>
          window._inferTs = function(val, indent) {
            if (val === null) return 'null';
            if (Array.isArray(val)) {
              if (!val.length) return 'unknown[]';
              return '(' + window._inferTs(val[0], indent) + ')[]';
            }
            if (typeof val === 'object') {
              const pad = '  '.repeat(indent + 1);
              const closePad = '  '.repeat(indent);
              const lines = Object.entries(val).map(([k, v]) => {
                const safeK = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
                return pad + safeK + ': ' + window._inferTs(v, indent + 1) + ';';
              });
              return '{\\n' + lines.join('\\n') + '\\n' + closePad + '}';
            }
            return typeof val;
          };
          window._uJson = function() {
            const errEl = document.getElementById('js-err');
            try {
              const parsed = JSON.parse(document.getElementById('js-in').value);
              errEl.textContent = 'VALID JSON ✓ (' + JSON.stringify(parsed).length + ' bytes minified)';
              errEl.style.color = '#155E3B';
              const body = window._inferTs(parsed, 0);
              document.getElementById('js-ts').textContent = (body.startsWith('{') ? 'export interface RootPayload ' + body : 'export type RootPayload = ' + body + ';');
            } catch (e) {
              errEl.textContent = 'SYNTAX ERROR: ' + e.message;
              errEl.style.color = '#DF3B1A';
            }
          };
          window._fmtJson = function(spaces) {
            try {
              const p = JSON.parse(document.getElementById('js-in').value);
              document.getElementById('js-in').value = JSON.stringify(p, null, spaces);
              window._uJson();
            } catch {}
          };
          window._uJson();
        </script>
      </div>
    `;
  } else if (guide.kind === "regex") {
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;">
        <div style="font-family:var(--mono);font-size:0.78rem;font-weight:700;margin-bottom:10px;">
          ${isEn ? "LIVE REGEX MATCH & CAPTURE GROUP INSPECTOR" : "正则表达式实时匹配与捕获组拆解"}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <input id="rx-pat" type="text" class="text-input" value="([a-zA-Z0-9._+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})" oninput="window._uRx()" style="flex:1;min-width:220px;font-family:var(--mono);" placeholder="Pattern" />
          <input id="rx-flg" type="text" class="text-input" value="gm" maxlength="6" oninput="window._uRx()" style="max-width:80px;font-family:var(--mono);" placeholder="Flags" />
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
          <button type="button" class="nav-btn" onclick="document.getElementById('rx-pat').value='\\\\b(?:\\\\d{1,3}\\\\.){3}\\\\d{1,3}\\\\b';window._uRx()">IPv4</button>
          <button type="button" class="nav-btn" onclick="document.getElementById('rx-pat').value='https?:\\\\/\\\\/[^\\\\s/$.?#].[^\\\\s]*';window._uRx()">URL</button>
          <button type="button" class="nav-btn" onclick="document.getElementById('rx-pat').value='(\\\\d{4})-(\\\\d{2})-(\\\\d{2})';window._uRx()">YYYY-MM-DD</button>
        </div>
        <textarea id="rx-txt" rows="4" class="text-input" oninput="window._uRx()" style="width:100%;font-family:var(--mono);font-size:0.82rem;margin-bottom:10px;">ops@autohorse.top deployed 2026-12-12 from 192.168.1.42 (backup: dev+ci@cloudflare.com)</textarea>
        <pre id="rx-out" style="padding:12px;background:#161614;color:#F5F2EB;font-family:var(--mono);font-size:0.8rem;line-height:1.55;overflow-x:auto;"></pre>
        <script>
          window._uRx = function() {
            const pat = document.getElementById('rx-pat').value;
            const flg = document.getElementById('rx-flg').value;
            const txt = document.getElementById('rx-txt').value;
            const out = document.getElementById('rx-out');
            try {
              const rx = new RegExp(pat, flg.includes('g') ? flg : flg + 'g');
              const matches = [...txt.matchAll(rx)];
              if (!matches.length) { out.textContent = '0 matches.'; return; }
              out.textContent = matches.length + ' match(es):\\n' + matches.slice(0, 25).map((m, i) => {
                const grps = m.slice(1).map((g, gi) => '  $' + (gi + 1) + ': ' + JSON.stringify(g ?? null)).join('\\n');
                return '#' + (i + 1) + ' @ index ' + m.index + ': ' + JSON.stringify(m[0]) + (grps ? '\\n' + grps : '');
              }).join('\\n');
            } catch (e) { out.textContent = 'Syntax Error: ' + e.message; }
          };
          window._uRx();
        </script>
      </div>
    `;
  } else if (guide.kind === "codec") {
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;">
        <div style="font-family:var(--mono);font-size:0.78rem;font-weight:700;margin-bottom:10px;">
          ${isEn ? "UTF-8 BASE64 · URL ESCAPE · WEBCRYPTO SHA-256" : "UTF-8 BASE64 / URL 编解码与 SHA-256 摘要速算"}
        </div>
        <textarea id="cd-in" rows="3" class="text-input" oninput="window._uCd()" style="width:100%;font-family:var(--mono);font-size:0.82rem;margin-bottom:10px;">https://autohorse.top/api/card?username=torvalds&theme=blueprint</textarea>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
          <button type="button" class="nav-btn" onclick="window._cdDecB64()">Decode Input as Base64 →</button>
          <button type="button" class="nav-btn" onclick="window._cdDecUrl()">Decode Input as URL →</button>
        </div>
        <pre id="cd-out" style="padding:12px;background:#161614;color:#F5F2EB;font-family:var(--mono);font-size:0.79rem;line-height:1.6;overflow-x:auto;"></pre>
        <script>
          window._uCd = async function() {
            const v = document.getElementById('cd-in').value;
            const bytes = new TextEncoder().encode(v);
            let bin = ''; for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
            const b64 = btoa(bin);
            const urlEnc = encodeURIComponent(v);
            const hashBuf = await crypto.subtle.digest('SHA-256', bytes);
            const sha256 = [...new Uint8Array(hashBuf)].map(b => b.toString(16).padStart(2, '0')).join('');
            document.getElementById('cd-out').textContent = 'Base64 (UTF-8):\\n' + b64 + '\\n\\nURL Encoded:\\n' + urlEnc + '\\n\\nSHA-256 Hex (' + bytes.length + ' bytes):\\n' + sha256;
          };
          window._cdDecB64 = function() {
            try {
              const bin = atob(document.getElementById('cd-in').value.trim());
              const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
              document.getElementById('cd-in').value = new TextDecoder().decode(bytes);
              window._uCd();
            } catch (e) { document.getElementById('cd-out').textContent = 'Invalid Base64: ' + e.message; }
          };
          window._cdDecUrl = function() {
            try { document.getElementById('cd-in').value = decodeURIComponent(document.getElementById('cd-in').value.trim()); window._uCd(); } catch {}
          };
          window._uCd();
        </script>
      </div>
    `;
  } else if (guide.kind === "epoch") {
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;">
        <div style="font-family:var(--mono);font-size:0.78rem;font-weight:700;margin-bottom:10px;">
          ${isEn ? "UNIX EPOCH (SECONDS / MS) ↔ ISO-8601 & LOCAL TIME" : "UNIX 时间戳（秒 / 毫秒）与标准时间互转"}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <input id="ep-in" type="text" class="text-input" oninput="window._uEp()" style="flex:1;min-width:220px;font-family:var(--mono);" placeholder="Epoch (e.g. 1797072000) or ISO date" />
          <button type="button" class="nav-btn" onclick="document.getElementById('ep-in').value=Math.floor(Date.now()/1000);window._uEp()">Now (s)</button>
          <button type="button" class="nav-btn" onclick="document.getElementById('ep-in').value=Date.now();window._uEp()">Now (ms)</button>
        </div>
        <pre id="ep-out" style="padding:12px;background:#161614;color:#F5F2EB;font-family:var(--mono);font-size:0.81rem;line-height:1.65;overflow-x:auto;"></pre>
        <script>
          document.getElementById('ep-in').value = Math.floor(Date.now() / 1000);
          window._uEp = function() {
            const raw = document.getElementById('ep-in').value.trim();
            let d;
            if (/^-?\\d+$/.test(raw)) {
              const n = Number(raw);
              d = new Date(Math.abs(n) < 1e11 ? n * 1000 : n);
            } else {
              d = new Date(raw);
            }
            if (isNaN(d.getTime())) { document.getElementById('ep-out').textContent = 'Invalid timestamp or date string.'; return; }
            const sec = Math.floor(d.getTime() / 1000);
            document.getElementById('ep-out').textContent =
              'Unix Seconds : ' + sec + '\\n' +
              'Unix Millis  : ' + d.getTime() + '\\n' +
              'ISO-8601 UTC : ' + d.toISOString() + '\\n' +
              'UTC String   : ' + d.toUTCString() + '\\n' +
              'Local Time   : ' + d.toString();
          };
          window._uEp();
        </script>
      </div>
    `;
  } else if (guide.kind === "uuid") {
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;">
        <div style="font-family:var(--mono);font-size:0.78rem;font-weight:700;margin-bottom:10px;">
          ${isEn ? "LOCAL CSPRNG GENERATOR (RFC 9562 UUIDv7 · UUIDv4 · ULID)" : "本地加密随机数生成器（RFC 9562 UUIDv7 · UUIDv4 · ULID）"}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <select id="id-fmt" class="text-input" style="max-width:170px;" onchange="window._genIds()">
            <option value="v7">UUID v7 (Time-Ordered)</option>
            <option value="ulid">ULID (26-char Base32)</option>
            <option value="v4">UUID v4 (Random)</option>
          </select>
          <select id="id-cnt" class="text-input" style="max-width:110px;" onchange="window._genIds()">
            <option value="5">Batch: 5</option>
            <option value="1">Batch: 1</option>
            <option value="10">Batch: 10</option>
          </select>
          <button type="button" class="primary-btn" onclick="window._genIds()">${isEn ? "Regenerate →" : "重新生成 →"}</button>
          <button type="button" class="sec-btn" onclick="navigator.clipboard.writeText(document.getElementById('id-out').textContent).then(()=>{this.textContent='COPIED ✓'})">${isEn ? "COPY ALL" : "复制全部"}</button>
        </div>
        <pre id="id-out" style="padding:12px;background:#161614;color:#F5F2EB;font-family:var(--mono);font-size:0.82rem;line-height:1.65;overflow-x:auto;margin-bottom:16px;"></pre>
        <div style="padding-top:12px;border-top:1px dashed #C8C1B4;">
          <div style="font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:6px;">${isEn ? "REVERSE TIMESTAMP DECODER (PASTE UUIDv7 OR ULID)" : "反向时间戳提取（粘贴任意 UUIDv7 或 ULID 提取创建时间）"}</div>
          <input id="id-dec" type="text" class="text-input" style="width:100%;font-family:var(--mono);font-size:0.8rem;margin-bottom:8px;" placeholder="019b... or 01J..." oninput="window._decId()" />
          <div id="id-dec-out" style="font-family:var(--mono);font-size:0.78rem;padding:8px 10px;background:#F5F2EB;border:1px solid #C8C1B4;"></div>
        </div>
        <script>
          const _B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
          window._makeV7 = function(ms) {
            const b = new Uint8Array(16);
            crypto.getRandomValues(b);
            let t = BigInt(ms);
            for (let i = 5; i >= 0; i--) { b[i] = Number(t & 255n); t >>= 8n; }
            b[6] = (b[6] & 0x0f) | 0x70;
            b[8] = (b[8] & 0x3f) | 0x80;
            const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
            return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
          };
          window._makeUlid = function(ms) {
            let t = ms, ts = '';
            for (let i = 0; i < 10; i++) { ts = _B32[t % 32] + ts; t = Math.floor(t / 32); }
            const r = new Uint8Array(16);
            crypto.getRandomValues(r);
            let rs = '';
            for (let i = 0; i < 16; i++) rs += _B32[r[i] & 31];
            return ts + rs;
          };
          window._genIds = function() {
            const fmt = document.getElementById('id-fmt').value;
            const n = Number(document.getElementById('id-cnt').value) || 5;
            const now = Date.now();
            const list = [];
            for (let i = 0; i < n; i++) {
              if (fmt === 'v7') list.push(window._makeV7(now + i));
              else if (fmt === 'ulid') list.push(window._makeUlid(now + i));
              else list.push(crypto.randomUUID());
            }
            document.getElementById('id-out').textContent = list.join('\\n');
            if (fmt !== 'v4') { document.getElementById('id-dec').value = list[0]; window._decId(); }
          };
          window._decId = function() {
            const raw = document.getElementById('id-dec').value.trim();
            const el = document.getElementById('id-dec-out');
            const hex = raw.replace(/-/g, '');
            if (/^[0-9a-f]{32}$/i.test(hex) && hex[12] === '7') {
              const ms = Number(BigInt('0x' + hex.slice(0, 12)));
              el.textContent = 'UUIDv7 UTC: ' + new Date(ms).toISOString() + '  (epoch ms: ' + ms + ')';
              return;
            }
            if (/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(raw)) {
              let ms = 0;
              for (let i = 0; i < 10; i++) ms = ms * 32 + _B32.indexOf(raw[i].toUpperCase());
              el.textContent = 'ULID UTC: ' + new Date(ms).toISOString() + '  (epoch ms: ' + ms + ')';
              return;
            }
            el.textContent = 'Paste a valid 36-char UUIDv7 or 26-char ULID to extract timestamp.';
          };
          window._genIds();
        </script>
      </div>
    `;
  } else if (guide.kind === "urlparse") {
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
          <strong style="font-family:var(--mono);font-size:0.78rem;">${isEn ? "PASTE URL OR QUERY STRING (ZERO SERVER UPLOAD)" : "粘贴完整 URL 或查询串（纯本地拆解，零数据上传）"}</strong>
          <div style="display:flex;gap:6px;">
            <button type="button" class="nav-btn" onclick="window._stripUtm()">${isEn ? "STRIP UTM / TRACKERS" : "一键清理追踪参数"}</button>
            <button type="button" class="nav-btn" onclick="navigator.clipboard.writeText(document.getElementById('up-clean').textContent).then(()=>{this.textContent='COPIED ✓'})">${isEn ? "COPY CLEAN URL" : "复制干净链接"}</button>
          </div>
        </div>
        <textarea id="up-in" rows="3" class="text-input" style="width:100%;min-width:0;font-family:var(--mono);font-size:0.8rem;margin-bottom:10px;" oninput="window._uUrl()">https://autohorse.top/2026/torvalds?theme=dark&amp;utm_source=newsletter&amp;utm_medium=email&amp;fbclid=IwAR123#ledger</textarea>
        <div style="font-family:var(--mono);font-size:0.73rem;font-weight:700;margin-bottom:4px;">CLEAN URL</div>
        <pre id="up-clean" style="padding:10px;background:#F5F2EB;border:1px solid #C8C1B4;font-family:var(--mono);font-size:0.79rem;overflow-x:auto;margin-bottom:10px;"></pre>
        <div style="font-family:var(--mono);font-size:0.73rem;font-weight:700;margin-bottom:4px;">DECODED COMPONENTS &amp; QUERY PARAMS (JSON)</div>
        <pre id="up-out" style="padding:12px;background:#161614;color:#F5F2EB;font-family:var(--mono);font-size:0.79rem;line-height:1.55;overflow-x:auto;"></pre>
        <script>
          const _TRK = /^(utm_|fbclid$|gclid$|msclkid$|spm$|_hs|mc_)/i;
          window._uUrl = function() {
            const raw = document.getElementById('up-in').value.trim();
            try {
              const u = new URL(raw.startsWith('http') ? raw : ('https://example.com/' + raw.replace(/^\\?/, '?')));
              const params = {};
              u.searchParams.forEach((v, k) => { params[k] = v; });
              const clean = new URL(u.toString());
              [...clean.searchParams.keys()].forEach((k) => { if (_TRK.test(k)) clean.searchParams.delete(k); });
              document.getElementById('up-clean').textContent = clean.toString();
              document.getElementById('up-out').textContent = JSON.stringify({
                origin: u.origin,
                pathname: u.pathname,
                hash: u.hash || null,
                paramCount: Object.keys(params).length,
                query: params
              }, null, 2);
            } catch (e) {
              document.getElementById('up-clean').textContent = 'Invalid URL';
              document.getElementById('up-out').textContent = e.message;
            }
          };
          window._stripUtm = function() {
            window._uUrl();
            const c = document.getElementById('up-clean').textContent;
            if (c.startsWith('http')) { document.getElementById('up-in').value = c; window._uUrl(); }
          };
          window._uUrl();
        </script>
      </div>
    `;
  } else {
    interactiveWidget = `
      <div style="margin:22px 0;padding:20px;background:#fff;border:1.5px solid #161614;">
        <div style="font-family:var(--mono);font-size:0.78rem;font-weight:700;margin-bottom:10px;">
          ${isEn ? "CHMOD OCTAL & SYMBOLIC MATRIX" : "LINUX CHMOD 权限勾选速算矩阵"}
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;">
          <div style="padding:10px;background:#F5F2EB;border:1px solid #C8C1B4;"><strong>OWNER (U)</strong><br/><label><input type="checkbox" id="ch-ur" checked onchange="window._uCh()"/> Read (4)</label><br/><label><input type="checkbox" id="ch-uw" checked onchange="window._uCh()"/> Write (2)</label><br/><label><input type="checkbox" id="ch-ux" checked onchange="window._uCh()"/> Exec (1)</label></div>
          <div style="padding:10px;background:#F5F2EB;border:1px solid #C8C1B4;"><strong>GROUP (G)</strong><br/><label><input type="checkbox" id="ch-gr" checked onchange="window._uCh()"/> Read (4)</label><br/><label><input type="checkbox" id="ch-gw" onchange="window._uCh()"/> Write (2)</label><br/><label><input type="checkbox" id="ch-gx" checked onchange="window._uCh()"/> Exec (1)</label></div>
          <div style="padding:10px;background:#F5F2EB;border:1px solid #C8C1B4;"><strong>PUBLIC (O)</strong><br/><label><input type="checkbox" id="ch-or" checked onchange="window._uCh()"/> Read (4)</label><br/><label><input type="checkbox" id="ch-ow" onchange="window._uCh()"/> Write (2)</label><br/><label><input type="checkbox" id="ch-ox" checked onchange="window._uCh()"/> Exec (1)</label></div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <button type="button" class="nav-btn" onclick="window._setCh(7,5,5)">755 (Scripts / Dirs)</button>
          <button type="button" class="nav-btn" onclick="window._setCh(6,4,4)">644 (Config / HTML)</button>
          <button type="button" class="nav-btn" onclick="window._setCh(6,0,0)">600 (SSH id_ed25519)</button>
        </div>
        <pre id="ch-out" style="padding:12px;background:#161614;color:#F5F2EB;font-family:var(--mono);font-size:0.86rem;"></pre>
        <script>
          window._uCh = function() {
            const b = (id, v) => document.getElementById(id).checked ? v : 0;
            const u = b('ch-ur',4)+b('ch-uw',2)+b('ch-ux',1), g = b('ch-gr',4)+b('ch-gw',2)+b('ch-gx',1), o = b('ch-or',4)+b('ch-ow',2)+b('ch-ox',1);
            const sym = (n) => ((n&4)?'r':'-')+((n&2)?'w':'-')+((n&1)?'x':'-');
            const warn = (u===7 && g===7 && o===7) ? '  # WARNING: world-writable (777)!' : '';
            document.getElementById('ch-out').textContent = 'chmod ' + u + g + o + ' deploy.sh   # -' + sym(u) + sym(g) + sym(o) + warn;
          };
          window._setCh = function(u,g,o) {
            [['u',u],['g',g],['o',o]].forEach(([p,n]) => { document.getElementById('ch-'+p+'r').checked=!!(n&4); document.getElementById('ch-'+p+'w').checked=!!(n&2); document.getElementById('ch-'+p+'x').checked=!!(n&1); });
            window._uCh();
          };
          window._uCh();
        </script>
      </div>
    `;
  }

  if (guide.kind !== "card" && guide.kind !== "wrapped") {
    interactiveWidget += `
      <div style="margin-top:22px;padding:16px;background:#EBE6DB;border-left:4px solid #DF3B1A;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <strong style="font-family:var(--mono);font-size:0.76rem;color:#DF3B1A;display:block;">${isEn ? "BONUS · 2026 GITHUB ANNUAL SPEC RECEIPT & 4-THEME README CARD" : "顺手生成 · 2026 GITHUB 年度开源履历凭条 & 4 主题动态卡片"}</strong>
          <span style="font-size:0.88rem;color:#161614;">${isEn ? "Zero OAuth login — inspect any developer's 2026 active repos, stack bar & README SVG card:" : "免登录零授权：输入任意 GitHub ID 一键生成 2026 年度开源凭条或 495×195 主页动态卡片："}</span>
        </div>
        <form onsubmit="event.preventDefault();const u=this.elements.u.value.trim().replace(/^@/,'')||'yyx990803';location.href='${isEn ? "/en/2026/" : "/2026/"}'+encodeURIComponent(u);" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input id="g-b-u" name="u" type="text" class="text-input" maxlength="39" placeholder="GitHub username" style="max-width:175px;" />
          <button type="submit" class="primary-btn">${isEn ? "★ 2026 Receipt →" : "★ 2026 年度凭条 →"}</button>
          <button type="button" class="sec-btn" onclick="const u=(document.getElementById('g-b-u').value.trim().replace(/^@/,'')||'torvalds');location.href='/u/'+encodeURIComponent(u);">${isEn ? "README Card →" : "主页卡 →"}</button>
        </form>
      </div>
    `;
  }

  const quickSwitchTabs = GUIDE_PAGES.map((g) => {
    const active = g.slug === guide.slug;
    const isWrapped = g.slug === "github-wrapped-2026-receipt";
    const href = isEn ? `/en/guides/${g.slug}` : `/guides/${g.slug}`;
    const style = active
      ? "padding:4px 8px;background:#161614;color:#F5F2EB;border:1px solid #161614;text-decoration:none;font-weight:700;"
      : isWrapped
        ? "padding:4px 8px;background:#FFF7F4;color:#DF3B1A;border:1px solid #DF3B1A;text-decoration:none;font-weight:700;"
        : "padding:4px 8px;background:#F5F2EB;color:#161614;border:1px solid #C8C1B4;text-decoration:none;";
    return `<a href="${href}" style="${style}">${escapeXml(g.badge)}</a>`;
  }).join("");

  const otherGuides = GUIDE_PAGES.filter((g) => g.slug !== guide.slug).map((g) => `
    <a href="${isEn ? `/en/guides/${g.slug}` : `/guides/${g.slug}`}" class="prescribed-item">
      <strong style="display:block;font-family:var(--mono);font-size:0.78rem;margin-bottom:4px;">[${escapeXml(g.badge)}]</strong>
      <span style="color:var(--ink);">${escapeXml(isEn ? g.enTitle : g.zhTitle)}</span>
    </a>
  `).join("");

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: isEn ? guide.enTitle : guide.zhTitle,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "All",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    description: desc,
    url: canonical
  });
  const faqJsonLd = guide.kind === "card" ? `\n  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Why is github-readme-stats.vercel.app returning HTTP 503 or broken images?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The original public Vercel deployment of github-readme-stats is no longer maintained and regularly hits Vercel invocation limits or GitHub API rate-limits. Switching to an edge-cached SVG endpoint like AutoHorse (autohorse.top/api/card/USERNAME.svg) resolves 503 and 403 broken cards without self-hosting."
        }
      },
      {
        "@type": "Question",
        name: "How do I migrate from github-readme-stats to AutoHorse in one line?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Replace https://github-readme-stats.vercel.app/api?username=YOUR_USER with https://autohorse.top/api/card?username=YOUR_USER&theme=dark (or /api/card/YOUR_USER.svg). Themes include paper, dark, blueprint, and terminal."
        }
      },
      {
        "@type": "Question",
        name: "Does AutoHorse support GitHub repository pin cards (/api/pin)?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. Embed https://autohorse.top/api/repo/OWNER/REPO.svg or https://autohorse.top/api/pin?username=OWNER&repo=REPO&theme=blueprint for an edge-cached 495x148 repository spec-sheet card."
        }
      }
    ]
  })}</script>` : "";

  return `<!DOCTYPE html>
<html lang="${isEn ? "en" : "zh-CN"}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeXml(title)}</title>
  <meta name="description" content="${escapeXml(desc)}" />
  <link rel="canonical" href="${escapeXml(canonical)}" />
  <link rel="alternate" hreflang="zh-CN" href="${escapeXml(zhUrl)}" />
  <link rel="alternate" hreflang="en" href="${escapeXml(enUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${escapeXml(enUrl)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeXml(title)}" />
  <meta property="og:description" content="${escapeXml(desc)}" />
  <meta property="og:url" content="${escapeXml(canonical)}" />
  <meta property="og:image" content="https://autohorse.top/api/og/default.svg" />
  <link rel="stylesheet" href="/styles.css" />
  <script type="application/ld+json">${jsonLd}</script>${faqJsonLd}
</head>
<body>
  <header class="masthead">
    <div class="container masthead-inner">
      <div class="brand-lockup">
        <a href="${isEn ? "/en" : "/"}" class="brand-wordmark"><span class="brand-mark-dot"></span>AUTOHORSE.TOP</a>
        <span class="issue-meta">FIELD GUIDE · ${escapeXml(guide.badge)}</span>
      </div>
      <div class="masthead-right">
        <a href="${isEn ? zhUrl : enUrl}" class="nav-btn">${isEn ? "中文" : "EN"}</a>
        <a href="${isEn ? "/en/guides" : "/guides"}" class="nav-btn">ALL ${GUIDE_PAGES.length} UTILITIES</a>
        <a href="${isEn ? "/en/calc" : "/calc"}" class="nav-btn">COST CALC</a>
        <a href="${isEn ? "/en/tools" : "/tools"}" class="nav-btn">36 TOOLS</a>
        <a href="${isEn ? "/en" : "/"}" class="nav-btn">WORKBENCH →</a>
      </div>
    </div>
  </header>
  <main class="container" style="padding-top:24px;padding-bottom:48px;">
    <nav aria-label="Developer utilities" style="max-width:880px;margin-bottom:14px;display:flex;gap:6px;flex-wrap:wrap;font-family:var(--mono);font-size:0.7rem;">
      ${quickSwitchTabs}
    </nav>
    <article class="workbench" style="padding:28px;max-width:880px;">
      <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:8px;">[${escapeXml(guide.badge)}] · MIT OPEN SOURCE</div>
      <h1 style="font-family:var(--serif);font-size:clamp(1.65rem,3vw,2.25rem);margin-bottom:12px;">${escapeXml(isEn ? guide.enTitle : guide.zhTitle)}</h1>
      <p style="font-size:1rem;line-height:1.7;color:#3A3834;">${escapeXml(desc)}</p>
      ${interactiveWidget}
      ${renderCostCtaStrip(isEn)}
      <div class="prescribed-box" style="margin-top:24px;">
        <strong style="font-family:var(--mono);font-size:0.78rem;">${isEn ? "MORE DEVELOPER UTILITIES:" : "更多开发者实用工具："}</strong>
        <div class="prescribed-list" style="margin-top:10px;">${otherGuides}</div>
      </div>
    </article>
  </main>
  <footer class="container">
    <div><strong>AUTOHORSE.TOP</strong> · MIT Open Source · Cloudflare Workers + D1 SQLite</div>
    <div><a href="https://github.com/autohorsetoplab/autohorse" style="text-decoration:underline;">GitHub</a> · <a href="/sitemap.xml" style="text-decoration:underline;">Sitemap</a></div>
  </footer>
  <script>
      fetch("/api/pulse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: location.pathname, ref: document.referrer || new URLSearchParams(location.search).get("utm_source") || "direct" })
    }).catch(() => {});
  </script>${renderWebMcpInitScript()}
</body>
</html>`;
}

function renderArsenalSsrCards(isEn = false) {
  const prefix = isEn ? "/en/tools/" : "/tools/";
  const openLbl = isEn ? "Open ↗" : "访问 ↗";
  const promptLbl = isEn ? "Prompt →" : "查看指令 →";
  const sorted = [...ARSENAL_TOOLS].sort((a, b) => b.baseVotes - a.baseVotes);
  return sorted.map((item, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    const desc = isEn ? item.en : item.zh;
    const detailHref = `${prefix}${encodeURIComponent(item.id)}`;
    const actionHtml = item.prompt
      ? `<a href="${detailHref}" class="tool-link">${promptLbl}</a>`
      : `<a href="${escapeXml(item.url)}" target="_blank" rel="noopener" class="tool-link">${openLbl}</a>`;
    return `<article class="tool-card"><div><div class="tool-top"><div><span class="tool-index">#${num}</span><a href="${detailHref}" class="tool-name" style="border-bottom:1px dotted var(--rule-light);">${escapeXml(item.name)}</a></div><span class="tool-badge">${escapeXml(item.badge)}</span></div><p class="tool-desc">${escapeXml(desc)}</p></div><div class="tool-footer"><span class="upvote-btn">▲ ${item.baseVotes}</span>${actionHtml}</div></article>`;
  }).join("");
}

function renderToolsHubSsrPage(isEn = false, approvedTools = []) {
  const zhUrl = "https://autohorse.top/tools";
  const enUrl = "https://autohorse.top/en/tools";
  const canonical = isEn ? enUrl : zhUrl;
  const title = isEn
    ? "36 Free Open-Source Developer & Workflow Automation Tools (2026 Index) | AutoHorse"
    : "36 款零成本开源自动化工具与脱水指令大全（2026 实战索引）| AutoHorse";
  const desc = isEn
    ? "Curated directory of 36 zero-cost open-source CLI utilities, self-hosted workflow engines, free cloud tiers, and raw engineering prompts — zero affiliate links."
    : "不收广告、不列套壳付费站：严选 36 款真正免登录或支持自部署的开源效率工具、免费云端额度与工程脱水指令。";
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: title,
    description: desc,
    numberOfItems: ARSENAL_TOOLS.length,
    itemListElement: ARSENAL_TOOLS.map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: t.name,
      url: `https://autohorse.top${isEn ? "/en/tools/" : "/tools/"}${encodeURIComponent(t.id)}`
    }))
  });
  return `<!DOCTYPE html>
<html lang="${isEn ? "en" : "zh-CN"}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeXml(title)}</title>
  <meta name="description" content="${escapeXml(desc)}" />
  <link rel="canonical" href="${canonical}" />
  <link rel="alternate" hreflang="zh-CN" href="${zhUrl}" />
  <link rel="alternate" hreflang="en" href="${enUrl}" />
  <link rel="alternate" hreflang="x-default" href="${enUrl}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeXml(title)}" />
  <meta property="og:description" content="${escapeXml(desc)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="https://autohorse.top/api/og/default.svg" />
  <link rel="stylesheet" href="/styles.css" />
  <script type="application/ld+json">${jsonLd}</script>
</head>
<body>
  <header class="masthead">
    <div class="container masthead-inner">
      <div class="brand-lockup">
        <a href="${isEn ? "/en" : "/"}" class="brand-wordmark"><span class="brand-mark-dot"></span>AUTOHORSE.TOP</a>
        <span class="issue-meta">DIRECTORY · 36 ZERO-COST AUTOMATION TOOLS</span>
      </div>
      <div class="masthead-right">
        <a href="${isEn ? zhUrl : enUrl}" class="nav-btn">${isEn ? "中文" : "EN"}</a>
        <a href="${isEn ? "/en/calc" : "/calc"}" class="nav-btn">COST CALC</a>
        <a href="${isEn ? "/en/guides" : "/guides"}" class="nav-btn">${GUIDE_PAGES.length} UTILITIES</a>
        <a href="${isEn ? "/en" : "/"}" class="nav-btn">GITHUB CARD →</a>
      </div>
    </div>
  </header>
  <main class="container" style="padding-top:36px;padding-bottom:48px;">
    <div style="margin-bottom:24px;">
      <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CURATED OPEN-SOURCE INDEX · ZERO AFFILIATE LINKS]</div>
      <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3vw,2.3rem);margin-bottom:10px;">${escapeXml(isEn ? "36 Zero-Cost Automation Tools & Raw Engineering Prompts" : "36 款零成本自动化工具与工程脱水指令目录")}</h1>
      <p style="font-size:0.98rem;color:#3A3834;max-width:760px;">${escapeXml(desc)}</p>
    </div>
    <div class="tools-grid">${renderArsenalSsrCards(isEn)}</div>
    ${approvedTools.length > 0 ? `<section style="margin-top:26px;">
      <div style="font-family:var(--mono);font-size:0.76rem;color:#DF3B1A;font-weight:700;margin-bottom:10px;">[COMMUNITY SUBMISSIONS · VERIFIED &amp; APPROVED (${approvedTools.length})]</div>
      <div class="tools-grid">
        ${approvedTools.map((t, i) => `<a href="${escapeXml(t.url)}" target="_blank" rel="noopener" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">+${String(i + 1).padStart(2, "0")}</span><span class="tool-name">${escapeXml(t.name)}</span></div><span class="tool-badge">${escapeXml((t.category || "community").toUpperCase())}</span></div>
            <p class="tool-desc">${escapeXml(isEn ? (t.desc_en || t.desc_zh || "") : (t.desc_zh || t.desc_en || ""))}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">COMMUNITY PICK</span><span class="tool-link">${isEn ? "Visit Tool ↗" : "访问官网 ↗"}</span></div>
        </a>`).join("")}
      </div>
    </section>` : ""}
    ${renderCostCtaStrip(isEn)}
  </main>
  <footer class="container">
    <div><strong>AUTOHORSE.TOP</strong> · MIT Open Source · Cloudflare Workers + D1 SQLite</div>
    <div><a href="${isEn ? "/en/guides" : "/guides"}" style="text-decoration:underline;">Utilities (${GUIDE_PAGES.length})</a> · <a href="https://github.com/autohorsetoplab/autohorse" style="text-decoration:underline;">GitHub</a> · <a href="/sitemap.xml" style="text-decoration:underline;">Sitemap</a></div>
  </footer>
  <script>
    fetch("/api/pulse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: location.pathname, ref: document.referrer || "direct" }) }).catch(() => {});
  </script>
</body>
</html>`;
}

function renderGuidesHubSsrPage(isEn = false) {
  const zhUrl = "https://autohorse.top/guides";
  const enUrl = "https://autohorse.top/en/guides";
  const canonical = isEn ? enUrl : zhUrl;
  const title = isEn
    ? "15 Developer Utilities (11 Browser-Local Tools + 4 GitHub SVG & 2026 Wrapped Cards) | AutoHorse"
    : "15 款免安装开发者速查工具（11 款纯浏览器本地工具 + 4 款 GitHub 动态卡片与 2026 凭条）| AutoHorse";
  const desc = isEn
    ? "Zero-signup developer micro-utilities: 11 browser-local tools (UUIDv7/ULID, URL query parser, Regex, Base64/SHA-256, Unix epoch, XKCD 1205 ROI, Cron, cURL to fetch, chmod, JWT, JSON to TypeScript) plus 4 edge-cached GitHub SVG & 2026 Wrapped tools."
    : "免登录开发者速查工作台：11 款纯浏览器本地工具（UUIDv7/ULID 生成解码、URL 参数清理、正则、Base64/SHA-256、Unix 时间戳、XKCD 1205 矩阵、Cron、cURL 转 fetch、chmod、JWT 解码、JSON 转 TS）及 4 款 GitHub 边缘缓存卡片与 2026 年度凭条。";
  const cards = GUIDE_PAGES.map((g, i) => {
    const num = String(i + 1).padStart(2, "0");
    const href = `${isEn ? "/en/guides/" : "/guides/"}${g.slug}`;
    return `<a href="${href}" class="tool-card" style="text-decoration:none;color:inherit;"><div><div class="tool-top"><div><span class="tool-index">#${num}</span><span class="tool-name">${escapeXml(isEn ? g.enTitle : g.zhTitle)}</span></div><span class="tool-badge">${escapeXml(g.badge)}</span></div><p class="tool-desc">${escapeXml(isEn ? g.enDesc : g.zhDesc)}</p></div><div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">ZERO UPLOAD</span><span class="tool-link">${isEn ? "Open Utility →" : "打开工具 →"}</span></div></a>`;
  }).join("");
  return `<!DOCTYPE html>
<html lang="${isEn ? "en" : "zh-CN"}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeXml(title)}</title>
  <meta name="description" content="${escapeXml(desc)}" />
  <link rel="canonical" href="${canonical}" />
  <link rel="alternate" hreflang="zh-CN" href="${zhUrl}" />
  <link rel="alternate" hreflang="en" href="${enUrl}" />
  <link rel="alternate" hreflang="x-default" href="${enUrl}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeXml(title)}" />
  <meta property="og:description" content="${escapeXml(desc)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="https://autohorse.top/api/og/default.svg" />
  <link rel="stylesheet" href="/styles.css" />
</head>
<body>
  <header class="masthead">
    <div class="container masthead-inner">
      <div class="brand-lockup">
        <a href="${isEn ? "/en" : "/"}" class="brand-wordmark"><span class="brand-mark-dot"></span>AUTOHORSE.TOP</a>
        <span class="issue-meta">WORKBENCH · ${GUIDE_PAGES.length} OFFLINE DEVELOPER UTILITIES</span>
      </div>
      <div class="masthead-right">
        <a href="${isEn ? zhUrl : enUrl}" class="nav-btn">${isEn ? "中文" : "EN"}</a>
        <a href="${isEn ? "/en/calc" : "/calc"}" class="nav-btn">COST CALC</a>
        <a href="${isEn ? "/en/tools" : "/tools"}" class="nav-btn">36 TOOLS</a>
        <a href="${isEn ? "/en" : "/"}" class="nav-btn">WORKBENCH →</a>
      </div>
    </div>
  </header>
  <main class="container" style="padding-top:36px;padding-bottom:48px;">
    <div style="margin-bottom:24px;">
      <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CLIENT-SIDE FIELD UTILITIES · ZERO TELEMETRY]</div>
      <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3vw,2.3rem);margin-bottom:10px;">${escapeXml(isEn ? `${GUIDE_PAGES.length} Zero-Install Developer Utilities` : `${GUIDE_PAGES.length} 款免安装极客速查小工具`)}</h1>
      <p style="font-size:0.98rem;color:#3A3834;max-width:760px;">${escapeXml(desc)}</p>
    </div>
    <div class="tools-grid">${cards}</div>
    ${renderCostCtaStrip(isEn)}
  </main>
  <footer class="container">
    <div><strong>AUTOHORSE.TOP</strong> · MIT Open Source · Cloudflare Workers + D1 SQLite</div>
    <div><a href="${isEn ? "/en/tools" : "/tools"}" style="text-decoration:underline;">Tools (36)</a> · <a href="https://github.com/autohorsetoplab/autohorse" style="text-decoration:underline;">GitHub</a> · <a href="/sitemap.xml" style="text-decoration:underline;">Sitemap</a></div>
  </footer>
  <script>
    fetch("/api/pulse", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: location.pathname, ref: document.referrer || "direct" }) }).catch(() => {});
  </script>
</body>
</html>`;
}

function renderWrappedSsrPage(gh, audit, isEn = false) {
  const login = String(gh.login || "developer");
  const displayName = String(gh.name || login);
  const tier = TIER_META[audit.tierCode] || TIER_META.B_WRANGLER;
  const zhUrl = `https://autohorse.top/2026/${encodeURIComponent(login)}`;
  const enUrl = `https://autohorse.top/en/2026/${encodeURIComponent(login)}`;
  const canonical = isEn ? enUrl : zhUrl;
  const tenureYrs = Math.max(1, 2027 - Number(gh.created_year || 2024));
  const active26 = gh.active_2026_repos ?? Math.min(gh.public_repos || 1, 12);
  const flagName = gh.flagship_repo?.name || "open-source";
  const flagStars = (gh.flagship_repo?.stars ?? gh.total_stars ?? 0).toLocaleString();
  const langs = Array.isArray(gh.top_langs) && gh.top_langs.length
    ? gh.top_langs
    : [{ lang: gh.top_lang || "Code", pct: 100 }];

  const title = isEn
    ? `@${login} — 2026 GitHub Wrapped & Annual Open-Source Spec Receipt (${audit.score}/100) | AutoHorse`
    : `@${login} 的 2026 GitHub 年度开源履历工单（免登录年终总结 · ${audit.score}/100）| AutoHorse`;
  const desc = isEn
    ? `Verified 2026 GitHub Annual Spec-Sheet for @${login} (${displayName}): ${active26} active repos in 2026, ${gh.total_stars.toLocaleString()} stars across ${gh.public_repos} repos, primary stack ${langs.map((l) => `${l.lang} ${l.pct}%`).join("/")}, flagship ${flagName}. Zero OAuth required.`
    : `@${login} (${displayName}) 的 2026 GitHub 年度开源档案核验单：2026 活跃推进 ${active26} 个仓库，累计维护 ${gh.public_repos} 仓获 ${gh.total_stars.toLocaleString()} 星标，主力技术栈 ${langs.map((l) => `${l.lang} ${l.pct}%`).join("/")}，代表作 ${flagName}。免登录一键生成本人年度凭条。`;

  const barColors = ["#DF3B1A", "#161614", "#6B665E"];
  const stackBarSegments = langs.map((l, i) => `<div style="width:${l.pct}%;background:${barColors[i % barColors.length]};height:12px;" title="${escapeXml(l.lang)} ${l.pct}%"></div>`).join("");
  const stackLegend = langs.map((l, i) => `<span style="display:inline-flex;align-items:center;gap:5px;"><span style="width:9px;height:9px;background:${barColors[i % barColors.length]};display:inline-block;"></span><strong>${escapeXml(l.lang)}</strong> ${l.pct}%</span>`).join("");

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    name: title,
    description: desc,
    url: canonical,
    mainEntity: { "@type": "Person", name: displayName, identifier: login, sameAs: `https://github.com/${login}` }
  });

  const specimenList = ["torvalds", "yyx990803", "karpathy", "antfu", "sindresorhus", "shadcn", "gaearon", "tj"];
  const curIdx = specimenList.indexOf(login.toLowerCase());
  const nextSpecimen = specimenList[(curIdx + 1) % specimenList.length];
  const sampleLinks = specimenList.map((u) => (
    `<a href="${isEn ? "/en/2026/" : "/2026/"}${u}" class="nav-btn" style="${u === login.toLowerCase() ? "background:#161614;color:#F5F2EB;" : ""}">@${u}</a>`
  )).join("");

  return `<!DOCTYPE html>
<html lang="${isEn ? "en" : "zh-CN"}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeXml(title)}</title>
  <meta name="description" content="${escapeXml(desc)}" />
  <link rel="canonical" href="${escapeXml(canonical)}" />
  <link rel="alternate" hreflang="zh-CN" href="${escapeXml(zhUrl)}" />
  <link rel="alternate" hreflang="en" href="${escapeXml(enUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${escapeXml(enUrl)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <meta property="og:type" content="profile" />
  <meta property="og:title" content="${escapeXml(title)}" />
  <meta property="og:description" content="${escapeXml(desc)}" />
  <meta property="og:url" content="${escapeXml(canonical)}" />
  <meta property="og:image" content="https://autohorse.top/api/wrapped/${encodeURIComponent(login)}.svg" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="stylesheet" href="/styles.css" />
  <script type="application/ld+json">${jsonLd}</script>
</head>
<body>
  <header class="masthead">
    <div class="container masthead-inner">
      <div class="brand-lockup">
        <a href="${isEn ? "/en" : "/"}" class="brand-wordmark"><span class="brand-mark-dot"></span>AUTOHORSE.TOP</a>
        <span class="issue-meta">2026 ANNUAL DOSSIER · ZERO OAUTH SPEC-SHEET</span>
      </div>
      <div class="masthead-right">
        <a href="${isEn ? zhUrl : enUrl}" class="nav-btn">${isEn ? "中文" : "EN"}</a>
        <a href="${isEn ? "/en/guides" : "/guides"}" class="nav-btn">${GUIDE_PAGES.length} UTILITIES</a>
        <a href="${isEn ? "/en/calc" : "/calc"}" class="nav-btn">COST CALC</a>
        <a href="${isEn ? "/en/tools" : "/tools"}" class="nav-btn">36 TOOLS</a>
        <a href="${isEn ? "/en" : "/"}" class="nav-btn">WORKBENCH →</a>
      </div>
    </div>
  </header>

  <main class="container" style="padding-top:32px;padding-bottom:48px;">
    <div style="max-width:860px;margin:0 auto;">
      <!-- Top Instant Mint Bar + 1-Click Specimen Strip (Viral & Multi-Page Multiplier) -->
      <div style="margin-bottom:20px;padding:14px 18px;background:#EBE6DB;border:1.5px solid #161614;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;padding-bottom:12px;border-bottom:1px solid #C8C1B4;">
          <div>
            <strong style="font-family:var(--mono);font-size:0.76rem;color:#DF3B1A;display:block;">${isEn ? "MINT YOUR OWN 2026 GITHUB SPEC RECEIPT (ZERO LOGIN)" : "生成你自己的 2026 GITHUB 年度开源凭条（免登录零授权）"}</strong>
            <span style="font-size:0.86rem;color:#161614;">${isEn ? "Enter any GitHub username to inspect 2026 active repos, stack share & flagship project:" : "输入任意 GitHub ID 即刻调取 2026 活跃仓库、技术栈占比与最高星代表作："}</span>
          </div>
          <form onsubmit="event.preventDefault();const u=this.elements.u.value.trim().replace(/^@/,'')||'torvalds';location.href='${isEn ? "/en/2026/" : "/2026/"}'+encodeURIComponent(u);" style="display:flex;gap:8px;flex-wrap:wrap;">
            <input name="u" type="text" class="text-input" maxlength="39" placeholder="${isEn ? "Your GitHub ID" : "输入你的 GitHub ID"}" style="max-width:190px;" />
            <button type="submit" class="primary-btn">${isEn ? "Mint 2026 Receipt →" : "生成我的 2026 凭条 →"}</button>
          </form>
        </div>
        <div style="padding-top:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-family:var(--mono);font-size:0.74rem;">
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <span style="color:#57534E;font-weight:700;">${isEn ? "SPECIMENS:" : "一键切换样本："}</span>
            ${sampleLinks}
          </div>
          <a href="${isEn ? "/en/2026/" : "/2026/"}${nextSpecimen}" class="sec-btn" style="padding:5px 10px;font-size:0.74rem;">${isEn ? `NEXT: @${nextSpecimen} →` : `下一份样本：@${nextSpecimen} →`}</a>
        </div>
      </div>

      <!-- Archival Inspection Receipt -->
      <article class="workbench" style="padding:28px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding-bottom:12px;margin-bottom:18px;border-bottom:2px solid #161614;font-family:var(--mono);font-size:0.76rem;">
          <span><strong style="color:#DF3B1A;">■</strong> DOC-2026-${escapeXml(login.toUpperCase())} · ARCHIVAL OPEN-SOURCE LEDGER</span>
          <span>ISSUED: 2026.12 · VERIFIED PUBLIC API</span>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:16px;margin-bottom:20px;">
          <div>
            <h1 style="font-family:var(--serif);font-size:clamp(1.8rem,3.2vw,2.45rem);margin-bottom:6px;">@${escapeXml(login)}</h1>
            <p style="font-family:var(--mono);font-size:0.84rem;color:#4A4843;">${escapeXml(displayName)} · EST. ${escapeXml(gh.created_year || 2024)} (${tenureYrs} ${isEn ? "YRS ON GITHUB" : "年开源资历"}) · <a href="https://github.com/${encodeURIComponent(login)}" target="_blank" rel="noopener" style="text-decoration:underline;">github.com/${escapeXml(login)} ↗</a></p>
          </div>
          <div style="border:2px solid #DF3B1A;padding:6px 14px;font-family:var(--mono);font-weight:800;color:#DF3B1A;transform:rotate(-2deg);">
            ${escapeXml(tier.badge)} · ${audit.score}/100 (${escapeXml(isEn ? tier.en : tier.zh)})
          </div>
        </div>

        <div class="spec-ledger" style="margin-bottom:20px;">
          <div class="spec-cell">
            <span>${isEn ? "2026 ACTIVE REPOS" : "2026 活跃推进仓库"}</span>
            <strong>${active26} REPOS</strong>
          </div>
          <div class="spec-cell">
            <span>${isEn ? "TOTAL STARS" : "累计获得星标"}</span>
            <strong>★ ${gh.total_stars.toLocaleString()}</strong>
          </div>
          <div class="spec-cell">
            <span>${isEn ? "PUBLIC REPOS / FORKS" : "公开仓库 / 被复刻"}</span>
            <strong>${gh.public_repos} / ${(gh.total_forks || 0).toLocaleString()}</strong>
          </div>
          <div class="spec-cell">
            <span>${isEn ? "FOLLOWERS" : "社区关注者"}</span>
            <strong>${gh.followers.toLocaleString()}</strong>
          </div>
        </div>

        <div style="padding:16px;background:#fff;border:1px solid #C8C1B4;margin-bottom:20px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;font-family:var(--mono);font-size:0.76rem;">
            <strong>${isEn ? "PRIMARY LANGUAGE DISTRIBUTION" : "主力编程语言构成"}</strong>
            <span>${isEn ? "FLAGSHIP:" : "最高星代表作："} <a href="https://github.com/${encodeURIComponent(login)}/${encodeURIComponent(flagName)}" target="_blank" rel="noopener" style="text-decoration:underline;font-weight:700;">${escapeXml(flagName)}</a> (★ ${flagStars})</span>
          </div>
          <div style="display:flex;width:100%;border:1px solid #161614;overflow:hidden;margin-bottom:10px;">${stackBarSegments}</div>
          <div style="display:flex;gap:16px;flex-wrap:wrap;font-family:var(--mono);font-size:0.78rem;">${stackLegend}</div>
        </div>

        <!-- Embeddable 495x236 SVG Receipt + 4-Theme Switcher -->
        <div style="padding:18px;background:#fff;border:1.5px solid #161614;margin-bottom:20px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <strong style="font-family:var(--mono);font-size:0.78rem;">${isEn ? "EMBEDDABLE 2026 ANNUAL SVG CARD (495×236 · 4 THEMES)" : "可嵌入 README / 博客的 2026 年度 SVG 凭条（4 套主题切换）"}</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="nav-btn" onclick="window._setWTh('paper')">PAPER</button>
              <button type="button" class="nav-btn" onclick="window._setWTh('dark')">DARK</button>
              <button type="button" class="nav-btn" onclick="window._setWTh('blueprint')">BLUEPRINT</button>
              <button type="button" class="nav-btn" onclick="window._setWTh('terminal')">TERMINAL</button>
            </div>
          </div>
          <div style="max-width:495px;margin-bottom:14px;">
            <img id="w26-svg" src="/api/wrapped/${encodeURIComponent(login)}.svg?theme=dark" alt="@${escapeXml(login)} 2026 GitHub Wrapped SVG" width="495" height="236" style="width:100%;height:auto;display:block;border:1px solid #161614;" />
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;font-family:var(--mono);font-size:0.74rem;">
            <strong>README / BLOG MARKDOWN</strong>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="primary-btn" style="padding:5px 12px;font-size:0.75rem;" onclick="navigator.clipboard.writeText(document.getElementById('w26-md').textContent).then(()=>{this.textContent='COPIED ✓'})">${isEn ? "COPY MARKDOWN" : "复制 Markdown 嵌入代码"}</button>
              <button type="button" class="sec-btn" style="padding:5px 12px;font-size:0.75rem;" onclick="navigator.clipboard.writeText(location.href).then(()=>{this.textContent='LINK COPIED ✓'})">${isEn ? "COPY SHARE LINK" : "复制分享短链"}</button>
              <button type="button" class="sec-btn" style="padding:5px 12px;font-size:0.75rem;" onclick="window._copyW26Post(this)">${isEn ? "COPY SOCIAL POST" : "复制晒单配文"}</button>
              <a id="w26-x-share" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(isEn ? `My 2026 GitHub Receipt (@${login}): ${active26} active repos, ${gh.total_stars.toLocaleString()} stars, primary stack ${gh.top_lang || "Code"}. Zero OAuth required:` : `我的 2026 GitHub 年度收据 (@${login})：${active26} 个活跃仓库，${gh.total_stars.toLocaleString()} ★，主力语言 ${gh.top_lang || "Code"}。免授权直接生成：`)}" target="_blank" rel="noopener" class="nav-btn" style="padding:5px 12px;font-size:0.75rem;">${isEn ? "SHARE ON X ↗" : "发 X 晒单 ↗"}</a>
            </div>
          </div>
          <pre id="w26-md" style="padding:10px;background:#F5F2EB;border:1px solid #C8C1B4;font-family:var(--mono);font-size:0.78rem;overflow-x:auto;">[![2026 GitHub Spec Receipt](https://autohorse.top/api/wrapped/${escapeXml(login)}.svg?theme=dark)](https://autohorse.top/2026/${escapeXml(login)})</pre>
        </div>

        <!-- Teammate Head-to-Head Challenge -->
        <div style="padding:16px;background:#F5F2EB;border:1px dashed #161614;display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
            <div style="font-family:var(--mono);font-size:0.78rem;">
              <strong>${isEn ? `HEAD-TO-HEAD PK · COMPARE @${escapeXml(login)} AGAINST A TEAMMATE:` : `双人同屏切磋 · 用 @${escapeXml(login)} 对比好友或同事的 GitHub 履历：`}</strong>
            </div>
            <form onsubmit="event.preventDefault();const b=this.elements.b.value.trim().replace(/^@/,'')||'torvalds';location.href='/vs/${encodeURIComponent(login)}/'+encodeURIComponent(b);" style="display:flex;gap:8px;flex-wrap:wrap;">
              <input name="b" type="text" class="text-input" maxlength="39" placeholder="${isEn ? "Teammate GitHub ID" : "输入对方 GitHub ID"}" style="max-width:185px;" />
              <button type="submit" class="sec-btn">${isEn ? "Compare Side-by-Side →" : "发起双人同屏 PK →"}</button>
            </form>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-family:var(--mono);font-size:0.73rem;">
            <span style="color:#57534E;">${isEn ? "1-CLICK BENCHMARK:" : "一键跨界对比："}</span>
            ${["torvalds", "yyx990803", "karpathy", "antfu"].filter((x) => x !== login.toLowerCase()).map((x) => `<a href="/vs/${encodeURIComponent(login)}/${x}" class="nav-btn">VS @${x} →</a>`).join("")}
          </div>
        </div>

        <div style="margin-top:18px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-family:var(--mono);font-size:0.75rem;">
          <span style="color:var(--ink-muted);">${isEn ? "2026 SAMPLE DOSSIERS:" : "2026 年度档案样本："}</span>
          ${sampleLinks}
          <a href="/u/${encodeURIComponent(login)}" class="nav-btn">${isEn ? "Standard 495×195 Card →" : "标准 495×195 主页卡 →"}</a>
        </div>
        ${renderCostCtaStrip(isEn)}
      </article>
    </div>
  </main>

  <footer class="container">
    <div><strong>AUTOHORSE.TOP</strong> · MIT Open Source · Cloudflare Workers + D1 SQLite</div>
    <div><a href="${isEn ? "/en/guides" : "/guides"}" style="text-decoration:underline;">Utilities (${GUIDE_PAGES.length})</a> · <a href="${isEn ? "/en/tools" : "/tools"}" style="text-decoration:underline;">Tools (36)</a> · <a href="https://github.com/autohorsetoplab/autohorse" style="text-decoration:underline;">GitHub</a></div>
  </footer>
  <script>
    window._setWTh = function(th) {
      const u = ${JSON.stringify(login)};
      const q = th === 'paper' ? '' : ('?theme=' + th);
      document.getElementById('w26-svg').src = '/api/wrapped/' + encodeURIComponent(u) + '.svg' + q;
      document.getElementById('w26-md').textContent = '[![2026 GitHub Spec Receipt](https://autohorse.top/api/wrapped/' + u + '.svg' + q + ')](https://autohorse.top/2026/' + u + ')';
    };
    (function(){
      var xBtn = document.getElementById('w26-x-share');
      if (xBtn) xBtn.href += '&url=' + encodeURIComponent(location.href);
    })();
    window._copyW26Post = function(btn) {
      var txt = ${JSON.stringify(isEn
        ? `2026 GitHub Receipt for @${login}: ${active26} active repos, ${gh.total_stars.toLocaleString()} stars, top stack ${gh.top_lang || "Code"}.\nGenerated without OAuth -> `
        : `我的 2026 GitHub 年度收据 (@${login})：${active26} 个活跃仓库，${gh.total_stars.toLocaleString()} 星标，主力语言 ${gh.top_lang || "Code"}。\n免 OAuth 授权直接生成 -> `)} + location.href;
      navigator.clipboard.writeText(txt).then(function(){ btn.textContent = ${JSON.stringify(isEn ? "POST COPIED ✓" : "配文已复制 ✓")}; });
    };
      fetch("/api/pulse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: location.pathname, ref: document.referrer || new URLSearchParams(location.search).get("utm_source") || "direct" })
    }).catch(() => {});
  </script>${renderWebMcpInitScript()}
</body>
</html>`;
}

function getAllCanonicalUrls(recentRows = []) {
  const urls = [
    "https://autohorse.top/",
    "https://autohorse.top/en",
    "https://autohorse.top/en/mcp",
    "https://autohorse.top/tools",
    "https://autohorse.top/en/tools",
    "https://autohorse.top/guides",
    "https://autohorse.top/en/guides",
    "https://autohorse.top/calc",
    "https://autohorse.top/en/calc",
    "https://autohorse.top/calc/llm-api-cost",
    "https://autohorse.top/en/calc/llm-api-cost",
    "https://autohorse.top/calc/hosting-cost",
    "https://autohorse.top/en/calc/hosting-cost",
    "https://autohorse.top/calc/coding-agent-cost",
    "https://autohorse.top/en/calc/coding-agent-cost",
    "https://autohorse.top/calc/rag-vector-cost",
    "https://autohorse.top/en/calc/rag-vector-cost",
    "https://autohorse.top/calc/gpu-cloud-cost",
    "https://autohorse.top/en/calc/gpu-cloud-cost",
    "https://autohorse.top/calc/voice-ai-cost",
    "https://autohorse.top/en/calc/voice-ai-cost",
    "https://autohorse.top/calc/browser-scraping-cost",
    "https://autohorse.top/en/calc/browser-scraping-cost",
    "https://autohorse.top/calc/postgres-db-cost",
    "https://autohorse.top/en/calc/postgres-db-cost",
    "https://autohorse.top/calc/media-gen-cost",
    "https://autohorse.top/en/calc/media-gen-cost",
    "https://autohorse.top/calc/email-api-cost",
    "https://autohorse.top/en/calc/email-api-cost",
    "https://autohorse.top/calc/llm-observability-cost",
    "https://autohorse.top/en/calc/llm-observability-cost",
    "https://autohorse.top/calc/auth-billing-cost",
    "https://autohorse.top/en/calc/auth-billing-cost",
    "https://autohorse.top/calc/workflow-queue-cost",
    "https://autohorse.top/en/calc/workflow-queue-cost",
    "https://autohorse.top/calc/cicd-runner-cost",
    "https://autohorse.top/en/calc/cicd-runner-cost",
    "https://autohorse.top/calc/object-storage-cost",
    "https://autohorse.top/en/calc/object-storage-cost",
    "https://autohorse.top/calc/payment-billing-cost",
    "https://autohorse.top/en/calc/payment-billing-cost",
    "https://autohorse.top/calc/realtime-ws-cost",
    "https://autohorse.top/en/calc/realtime-ws-cost",
    "https://autohorse.top/calc/feature-flag-cost",
    "https://autohorse.top/en/calc/feature-flag-cost",
    "https://autohorse.top/calc/error-monitoring-cost",
    "https://autohorse.top/en/calc/error-monitoring-cost",
    "https://autohorse.top/calc/ai-search-api-cost",
    "https://autohorse.top/en/calc/ai-search-api-cost",
    "https://autohorse.top/calc/cloud-sandbox-cost",
    "https://autohorse.top/en/calc/cloud-sandbox-cost",
    "https://autohorse.top/calc/ai-gateway-cost",
    "https://autohorse.top/en/calc/ai-gateway-cost",
    "https://autohorse.top/calc/serverless-redis-cost",
    "https://autohorse.top/en/calc/serverless-redis-cost",
    "https://autohorse.top/calc/cdn-waf-cost",
    "https://autohorse.top/en/calc/cdn-waf-cost",
    "https://autohorse.top/vs",
    "https://autohorse.top/en/vs"
  ];
  for (const g of GUIDE_PAGES) {
    urls.push(`https://autohorse.top/guides/${g.slug}`);
    urls.push(`https://autohorse.top/en/guides/${g.slug}`);
  }
  for (const t of ARSENAL_TOOLS) {
    urls.push(`https://autohorse.top/tools/${encodeURIComponent(t.id)}`);
    urls.push(`https://autohorse.top/en/tools/${encodeURIComponent(t.id)}`);
  }
  for (const ghUser of Object.keys(GH_PRESETS)) {
    urls.push(`https://autohorse.top/u/${encodeURIComponent(ghUser)}`);
    urls.push(`https://autohorse.top/2026/${encodeURIComponent(ghUser)}`);
    urls.push(`https://autohorse.top/en/2026/${encodeURIComponent(ghUser)}`);
  }
  const vsPresets = [
    ["torvalds", "yyx990803"],
    ["sindresorhus", "antfu"],
    ["karpathy", "shadcn"],
    ["gaearon", "tj"],
    ["yyx990803", "antfu"],
    ["torvalds", "karpathy"],
    ["sindresorhus", "shadcn"],
    ["gaearon", "yyx990803"]
  ];
  for (const [a, b] of vsPresets) {
    urls.push(`https://autohorse.top/vs/${a}/${b}`);
  }
  for (const cv of COMMERCIAL_VS_PAGES) {
    urls.push(`https://autohorse.top/vs/${cv.slug}`);
    urls.push(`https://autohorse.top/en/vs/${cv.slug}`);
  }
  for (const r of recentRows) {
    if (String(r.id || "").startsWith("ghr-")) continue;
    if (r.mode === "github") {
      const uLoc = `https://autohorse.top/u/${encodeURIComponent(r.handle)}`;
      const wZh = `https://autohorse.top/2026/${encodeURIComponent(r.handle)}`;
      const wEn = `https://autohorse.top/en/2026/${encodeURIComponent(r.handle)}`;
      if (!urls.includes(uLoc)) urls.push(uLoc);
      if (!urls.includes(wZh)) urls.push(wZh);
      if (!urls.includes(wEn)) urls.push(wEn);
    } else {
      const loc = `https://autohorse.top/r/${encodeURIComponent(r.id)}`;
      if (!urls.includes(loc)) urls.push(loc);
    }
  }
  return urls;
}

const AFFILIATE_TARGETS = {
  cloudflare: "https://www.cloudflare.com/developer-platform/products/workers/",
  vercel: "https://vercel.com/pricing",
  railway: "https://railway.com/pricing",
  render: "https://render.com/pricing",
  flyio: "https://fly.io/pricing",
  openai: "https://platform.openai.com/pricing",
  anthropic: "https://www.anthropic.com/pricing#api",
  gemini: "https://ai.google.dev/gemini-api/docs/pricing",
  deepseek: "https://api-docs.deepseek.com/quick_start/pricing",
  openrouter: "https://openrouter.ai/models",
  cursor: "https://www.cursor.com/pricing",
  windsurf: "https://windsurf.com/pricing",
  copilot: "https://github.com/features/copilot/plans",
  pinecone: "https://www.pinecone.io/pricing/",
  qdrant: "https://qdrant.tech/pricing/",
  supabase: "https://supabase.com/pricing",
  runpod: "https://www.runpod.io/pricing",
  vastai: "https://vast.ai/pricing",
  modal: "https://modal.com/pricing",
  lambda: "https://lambda.ai/pricing",
  aws: "https://aws.amazon.com/ec2/pricing/on-demand/",
  elevenlabs: "https://elevenlabs.io/pricing",
  deepgram: "https://deepgram.com/pricing",
  vapi: "https://vapi.ai/pricing",
  cartesia: "https://cartesia.ai/pricing",
  firecrawl: "https://www.firecrawl.dev/pricing",
  apify: "https://apify.com/pricing",
  browserless: "https://www.browserless.io/pricing",
  brightdata: "https://brightdata.com/pricing",
  neon: "https://neon.tech/pricing",
  turso: "https://turso.tech/pricing",
  fal: "https://fal.ai/pricing",
  replicate: "https://replicate.com/pricing",
  runware: "https://runware.ai/pricing",
  runway: "https://docs.dev.runwayml.com/guides/pricing/",
  resend: "https://resend.com/pricing",
  postmark: "https://postmarkapp.com/pricing",
  sendgrid: "https://sendgrid.com/en-us/pricing",
  loops: "https://loops.so/pricing",
  langfuse: "https://langfuse.com/pricing",
  langsmith: "https://www.langchain.com/pricing",
  helicone: "https://www.helicone.ai/pricing",
  braintrust: "https://www.braintrust.dev/pricing",
  datadog: "https://www.datadoghq.com/pricing/",
  clerk: "https://clerk.com/pricing",
  auth0: "https://auth0.com/pricing",
  workos: "https://workos.com/pricing",
  betterauth: "https://www.better-auth.com/",
  inngest: "https://www.inngest.com/pricing",
  triggerdev: "https://trigger.dev/pricing",
  qstash: "https://upstash.com/pricing/qstash",
  temporal: "https://temporal.io/pricing",
  githubactions: "https://docs.github.com/en/billing/managing-billing-for-products/managing-billing-for-github-actions/about-billing-for-github-actions",
  depot: "https://depot.dev/pricing",
  blacksmith: "https://www.blacksmith.sh/pricing",
  buildjet: "https://buildjet.com/for-github-actions/pricing",
  gitlab: "https://about.gitlab.com/pricing/",
  r2: "https://developers.cloudflare.com/r2/pricing/",
  s3: "https://aws.amazon.com/s3/pricing/",
  b2: "https://www.backblaze.com/cloud-storage/pricing",
  wasabi: "https://wasabi.com/pricing",
  bunny: "https://bunny.net/pricing/",
  stripe: "https://stripe.com/pricing",
  paddle: "https://www.paddle.com/pricing",
  lemonsqueezy: "https://www.lemonsqueezy.com/pricing",
  polar: "https://polar.sh/",
  creem: "https://www.creem.io/pricing",
  pusher: "https://pusher.com/channels/pricing/",
  ably: "https://ably.com/pricing",
  liveblocks: "https://liveblocks.io/pricing",
  posthog: "https://posthog.com/pricing",
  launchdarkly: "https://launchdarkly.com/pricing/",
  statsig: "https://www.statsig.com/pricing",
  growthbook: "https://www.growthbook.io/pricing",
  flagsmith: "https://www.flagsmith.com/pricing",
  sentry: "https://sentry.io/pricing/",
  glitchtip: "https://glitchtip.com/pricing",
  betterstack: "https://betterstack.com/pricing",
  logbrew: "https://logbrew.co/",
  tavily: "https://tavily.com/#pricing",
  exa: "https://exa.ai/pricing",
  serper: "https://serper.dev/",
  bravesearch: "https://brave.com/search/api/",
  perplexity: "https://docs.perplexity.ai/guides/pricing",
  e2b: "https://e2b.dev/pricing",
  daytona: "https://www.daytona.io/pricing",
  portkey: "https://portkey.ai/pricing",
  litellm: "https://www.litellm.ai/#pricing",
  aipanel: "https://github.com/ai-dashboad/ai-panel",
  upstash: "https://upstash.com/pricing/redis",
  rediscloud: "https://redis.io/pricing/",
  dragonfly: "https://www.dragonflydb.io/pricing",
  momento: "https://www.gomomento.com/pricing/",
  cloudfront: "https://aws.amazon.com/cloudfront/pricing/",
  fastly: "https://www.fastly.com/pricing"
};

function renderCalcPage(slug, isEn = false) {
  const isLlm = slug === "llm-api-cost";
  const isHost = slug === "hosting-cost";
  const isCoding = slug === "coding-agent-cost";
  const isRag = slug === "rag-vector-cost";
  const isGpu = slug === "gpu-cloud-cost";
  const isVoice = slug === "voice-ai-cost";
  const isScrape = slug === "browser-scraping-cost";
  const isDb = slug === "postgres-db-cost";
  const isMedia = slug === "media-gen-cost";
  const isEmail = slug === "email-api-cost";
  const isObs = slug === "llm-observability-cost";
  const isAuth = slug === "auth-billing-cost";
  const isWorkflow = slug === "workflow-queue-cost";
  const isCicd = slug === "cicd-runner-cost";
  const isStorage = slug === "object-storage-cost";
  const isPay = slug === "payment-billing-cost";
  const isRealtime = slug === "realtime-ws-cost";
  const isFlags = slug === "feature-flag-cost";
  const isErr = slug === "error-monitoring-cost";
  const isAiSearch = slug === "ai-search-api-cost";
  const isSandbox = slug === "cloud-sandbox-cost";
  const isGateway = slug === "ai-gateway-cost";
  const isRedis = slug === "serverless-redis-cost";
  const isCdn = slug === "cdn-waf-cost";
  const isHub = !isLlm && !isHost && !isCoding && !isRag && !isGpu && !isVoice && !isScrape && !isDb && !isMedia && !isEmail && !isObs && !isAuth && !isWorkflow && !isCicd && !isStorage && !isPay && !isRealtime && !isFlags && !isErr && !isAiSearch && !isSandbox && !isGateway && !isRedis && !isCdn;
  const pageSlug = isLlm ? "/calc/llm-api-cost" : (isHost ? "/calc/hosting-cost" : (isCoding ? "/calc/coding-agent-cost" : (isRag ? "/calc/rag-vector-cost" : (isGpu ? "/calc/gpu-cloud-cost" : (isVoice ? "/calc/voice-ai-cost" : (isScrape ? "/calc/browser-scraping-cost" : (isDb ? "/calc/postgres-db-cost" : (isMedia ? "/calc/media-gen-cost" : (isEmail ? "/calc/email-api-cost" : (isObs ? "/calc/llm-observability-cost" : (isAuth ? "/calc/auth-billing-cost" : (isWorkflow ? "/calc/workflow-queue-cost" : (isCicd ? "/calc/cicd-runner-cost" : (isStorage ? "/calc/object-storage-cost" : (isPay ? "/calc/payment-billing-cost" : (isRealtime ? "/calc/realtime-ws-cost" : (isFlags ? "/calc/feature-flag-cost" : (isErr ? "/calc/error-monitoring-cost" : (isAiSearch ? "/calc/ai-search-api-cost" : (isSandbox ? "/calc/cloud-sandbox-cost" : (isGateway ? "/calc/ai-gateway-cost" : (isRedis ? "/calc/serverless-redis-cost" : (isCdn ? "/calc/cdn-waf-cost" : "/calc")))))))))))))))))))))));
  const zhUrl = `https://autohorse.top${pageSlug}`;
  const enUrl = `https://autohorse.top/en${pageSlug}`;
  const canonical = isEn ? enUrl : zhUrl;

  const title = isLlm
    ? (isEn ? "2026 LLM API Cost Calculator: OpenAI vs Claude vs Gemini vs DeepSeek | AutoHorse" : "2026 大模型 API 月度成本计算器：GPT-4o / Claude / Gemini / DeepSeek 对比 | AutoHorse")
    : isHost
    ? (isEn ? "2026 Serverless & Cloud Hosting Cost Calculator: Cloudflare Workers vs Vercel vs Railway | AutoHorse" : "2026 云托管与 Serverless 账单计算器：Cloudflare Workers vs Vercel vs Railway | AutoHorse")
    : isCoding
    ? (isEn ? "2026 AI Coding Agent Team Cost Calculator: Cursor vs Windsurf vs Copilot vs BYOK | AutoHorse" : "2026 AI 编程工具团队月费计算器：Cursor vs Windsurf vs Copilot vs BYOK | AutoHorse")
    : isRag
    ? (isEn ? "2026 RAG & Vector Database Cost Calculator: Pinecone vs Qdrant vs pgvector vs Vectorize | AutoHorse" : "2026 RAG 向量数据库月费计算器：Pinecone vs Qdrant vs pgvector vs Vectorize | AutoHorse")
    : isGpu
    ? (isEn ? "2026 GPU Cloud Cost Calculator: RunPod vs Vast.ai vs Lambda vs Modal vs AWS | AutoHorse" : "2026 GPU 云算力月费计算器：RunPod vs Vast.ai vs Lambda vs Modal vs AWS | AutoHorse")
    : isVoice
    ? (isEn ? "2026 Voice AI & Realtime Audio Cost Calculator: OpenAI Realtime vs ElevenLabs vs Vapi | AutoHorse" : "2026 语音 AI Agent 月费计算器：OpenAI Realtime vs ElevenLabs vs Vapi | AutoHorse")
    : isScrape
    ? (isEn ? "2026 Web Scraping & Headless Browser API Cost Calculator: Firecrawl vs Apify vs Browserless | AutoHorse" : "2026 网页抓取与无头浏览器 API 月费计算器：Firecrawl vs Apify vs Browserless | AutoHorse")
    : isDb
    ? (isEn ? "2026 Serverless Postgres & Edge DB Cost Calculator: Neon vs Supabase vs D1 vs Turso | AutoHorse" : "2026 Serverless 数据库月费计算器：Neon vs Supabase vs Cloudflare D1 vs Turso | AutoHorse")
    : isMedia
    ? (isEn ? "2026 AI Image & Video API Cost Calculator: Fal.ai vs Replicate vs Runware vs Runway | AutoHorse" : "2026 AI 生图与视频 API 月费计算器：Fal.ai vs Replicate vs Runware vs Runway | AutoHorse")
    : isEmail
    ? (isEn ? "2026 Transactional Email API Cost Calculator: Resend vs Postmark vs AWS SES | AutoHorse" : "2026 事务邮件 API 月费计算器：Resend vs Postmark vs AWS SES | AutoHorse")
    : isObs
    ? (isEn ? "2026 LLM Observability & Tracing Cost Calculator: Langfuse vs LangSmith vs Helicone | AutoHorse" : "2026 LLM 可观测性与 Tracing 月费计算器：Langfuse vs LangSmith vs Helicone | AutoHorse")
    : isAuth
    ? (isEn ? "2026 SaaS Auth & MAU Cost Calculator: Clerk vs Better Auth vs WorkOS vs Auth0 | AutoHorse" : "2026 SaaS 认证与 MAU 月费计算器：Clerk vs Better Auth vs WorkOS vs Auth0 | AutoHorse")
    : isWorkflow
    ? (isEn ? "2026 AI Agent Workflow & Queue Cost Calculator: Inngest vs Trigger.dev vs Cloudflare | AutoHorse" : "2026 AI Agent 工作流与队列月费计算器：Inngest vs Trigger.dev vs Cloudflare | AutoHorse")
    : isCicd
    ? (isEn ? "2026 CI/CD Runner Cost Calculator: GitHub Actions vs Depot vs Blacksmith vs BuildJet | AutoHorse" : "2026 CI/CD 构建分钟月费计算器：GitHub Actions vs Depot vs Blacksmith | AutoHorse")
    : isStorage
    ? (isEn ? "2026 Object Storage & Egress Cost Calculator: AWS S3 vs Cloudflare R2 vs Backblaze B2 | AutoHorse" : "2026 对象存储与出站流量月费计算器：AWS S3 vs Cloudflare R2 vs Backblaze B2 | AutoHorse")
    : isPay
    ? (isEn ? "2026 SaaS Payments & MoR Fee Calculator: Stripe vs Paddle vs Polar.sh vs Lemon Squeezy | AutoHorse" : "2026 SaaS 收款与 MoR 手续费计算器：Stripe vs Paddle vs Polar.sh | AutoHorse")
    : isRealtime
    ? (isEn ? "2026 WebSocket & Realtime Pub/Sub Cost Calculator: Pusher vs Ably vs Cloudflare DO | AutoHorse" : "2026 实时 WebSocket 与 Pub/Sub 月费计算器：Pusher vs Ably vs Cloudflare | AutoHorse")
    : isFlags
    ? (isEn ? "2026 Feature Flag & A/B Testing Cost Calculator: LaunchDarkly vs PostHog vs Statsig | AutoHorse" : "2026 Feature Flag 特性开关与 A/B 实验月费计算器：LaunchDarkly vs PostHog | AutoHorse")
    : isErr
    ? (isEn ? "2026 Error Tracking & APM Cost Calculator: Sentry vs LogBrew vs Better Stack | AutoHorse" : "2026 错误追踪与日志 APM 月费计算器：Sentry vs LogBrew vs Better Stack | AutoHorse")
    : isAiSearch
    ? (isEn ? "2026 AI Search & Grounding API Cost Calculator: Tavily vs Exa vs Serper vs Brave | AutoHorse" : "2026 AI 搜索与联网 RAG API 月费计算器：Tavily vs Exa vs Serper | AutoHorse")
    : isSandbox
    ? (isEn ? "2026 AI Agent Cloud Sandbox Cost Calculator: E2B vs Daytona vs Modal vs Cloudflare | AutoHorse" : "2026 AI Agent 云沙盒与代码执行环境月费计算器：E2B vs Daytona vs Modal | AutoHorse")
    : isGateway
    ? (isEn ? "2026 AI Gateway & LLM Proxy Cost Calculator: OpenRouter vs Portkey vs Cloudflare vs ai-panel | AutoHorse" : "2026 AI API 网关与 Token 中转月费计算器：OpenRouter vs Portkey vs ai-panel | AutoHorse")
    : isRedis
    ? (isEn ? "2026 Serverless Redis & KV Cost Calculator: Upstash vs Redis Cloud vs Dragonfly vs Cloudflare KV | AutoHorse" : "2026 Serverless Redis 与 KV 缓存月费计算器：Upstash vs Redis Cloud vs Dragonfly | AutoHorse")
    : isCdn
    ? (isEn ? "2026 CDN & Edge WAF Cost Calculator: Cloudflare vs Bunny CDN vs CloudFront vs Fastly | AutoHorse" : "2026 CDN 加速与 WAF 安全月费计算器：Cloudflare vs Bunny CDN vs CloudFront | AutoHorse")
    : (isEn ? "AI & Cloud Cost Calculators & Tool Alternatives | AutoHorse" : "AI 模型与云主机成本计算器 · 商业选型参考 | AutoHorse");

  const desc = isLlm
    ? (isEn ? "Calculate real monthly LLM API spend across GPT-4.1, GPT-4o, Claude Sonnet 4, Gemini 2.5 Pro/Flash, and DeepSeek V3/R1 with prompt-caching savings." : "输入每月 Input/Output Token 与缓存命中率，实时测算 GPT-4.1、GPT-4o、Claude Sonnet 4、Gemini 2.5 与 DeepSeek V3/R1 的真实月账单。")
    : isHost
    ? (isEn ? "Estimate monthly serverless and container hosting bills across Cloudflare Workers, Vercel Pro, Railway, Render, and Fly.io including egress overages and team seats." : "按月请求量、出站流量（GB）与团队席位实时测算 Cloudflare Workers、Vercel Pro、Railway、Render、Fly.io 的真实月费与超额陷阱。")
    : isCoding
    ? (isEn ? "Compare monthly team budgets across Cursor Pro/Business, Windsurf Pro, GitHub Copilot Business, and BYOK API coding agents by seat count and heavy usage." : "按研发人数、重度用户比例与额外请求次数，实时测算 Cursor、Windsurf、GitHub Copilot 与 BYOK API 编程助手的月度团队总预算。")
    : isRag
    ? (isEn ? "Estimate monthly RAG vector storage and query costs across Cloudflare Vectorize, Supabase pgvector, Qdrant Cloud, and Pinecone Serverless." : "按向量总条数、维度（1536/3072）与月查询次数，实时测算 Cloudflare Vectorize、Supabase pgvector、Qdrant 与 Pinecone 的月度账单。")
    : isGpu
    ? (isEn ? "Compare monthly GPU cloud rental spend across RunPod, Vast.ai, Lambda Labs, Modal, and AWS EC2 for H100, A100, L40S, and RTX 4090." : "按 GPU 型号（H100 / A100 / L40S / RTX 4090）、卡数与每月运行时长，对比 RunPod、Vast.ai、Lambda、Modal 与 AWS 的真实算力账单。")
    : isVoice
    ? (isEn ? "Estimate monthly Voice AI agent spend by call minutes across Deepgram + Cartesia BYOK, Gemini Live, ElevenLabs, Vapi, and OpenAI Realtime API." : "按每月通话分钟数与并发路数，实时对比 Deepgram + Cartesia BYOK、Gemini Live、ElevenLabs、Vapi 与 OpenAI Realtime 的月度账单。")
    : isScrape
    ? (isEn ? "Estimate monthly web scraping & headless browser costs by pages/mo across Cloudflare Browser Rendering, Browserless, Apify, Firecrawl, and Bright Data." : "按每月抓取网页数量，实时对比 Cloudflare Browser Rendering、Browserless、Apify、Firecrawl 与 Bright Data 的月度账单。")
    : isDb
    ? (isEn ? "Compare monthly serverless database bills across Cloudflare D1, Neon Postgres, Supabase Pro, Turso, and AWS RDS by storage GB, compute hours, and egress." : "按存储容量（GB）、活跃计算小时与出站流量，实时对比 Cloudflare D1、Neon、Supabase、Turso 与 AWS RDS 的月度账单。")
    : isMedia
    ? (isEn ? "Estimate monthly AI image & video generation API bills across Runware, Fal.ai, Replicate, OpenAI GPT-Image-1, and Runway Gen-4." : "按每月 AI 生图张数（千张）与视频生成秒数，实时对比 Runware、Fal.ai、Replicate、OpenAI 与 Runway 的月度账单。")
    : isEmail
    ? (isEn ? "Estimate monthly transactional email API spend by monthly email volume across AWS SES, Resend, Postmark, SendGrid, and Loops." : "按每月发送邮件量（千封），实时对比 AWS SES、Resend、Postmark、SendGrid 与 Loops 的月度账单。")
    : isObs
    ? (isEn ? "Estimate monthly LLM observability, tracing, and eval spend across Helicone, Langfuse, LangSmith, Braintrust, and Datadog by monthly trace volume." : "按每月 Trace 条数（千条）与团队席位数，实时对比 Helicone、Langfuse、LangSmith、Braintrust 与 Datadog 的月度账单。")
    : isAuth
    ? (isEn ? "Compare monthly SaaS authentication bills by MAUs and Enterprise SSO connections across Better Auth, Supabase Auth, WorkOS, Clerk, and Auth0." : "按月活用户数（MAU）与企业 SSO 连接数，实时对比 Better Auth、Supabase Auth、WorkOS、Clerk 与 Auth0 的月账单。")
    : isWorkflow
    ? (isEn ? "Estimate monthly durable workflow and queue spend across Cloudflare Workflows, Upstash QStash, Trigger.dev, Inngest, and Temporal Cloud." : "按每月工作流运行次数（百万次）与平均执行时长，实时对比 Cloudflare Workflows、Upstash QStash、Trigger.dev、Inngest 与 Temporal Cloud 月费。")
    : isCicd
    ? (isEn ? "Estimate monthly CI/CD build runner spend across GitHub Actions, GitLab SaaS, Depot, Blacksmith, and BuildJet by build minutes and vCPU tier." : "按每月 CI 构建分钟数与 vCPU 核数，实时对比 GitHub Actions、GitLab SaaS、Depot、Blacksmith 与 BuildJet 的真实月账单。")
    : isStorage
    ? (isEn ? "Estimate monthly object storage and public egress bills across Cloudflare R2, Backblaze B2, Bunny Storage, Wasabi, and AWS S3 by TB stored and TB egress." : "按存储容量（TB）与每月公网出站流量（TB），实时对比 Cloudflare R2、Backblaze B2、Bunny Storage、Wasabi 与 AWS S3 的真实月账单。")
    : isPay
    ? (isEn ? "Compare monthly payment processing and Merchant of Record fees across Stripe Billing, Polar.sh, Creem, Paddle, and Lemon Squeezy by MRR and AOV." : "按每月营收（MRR）与平均客单价（AOV），实时对比 Stripe、Polar.sh、Creem、Paddle 与 Lemon Squeezy 的手续费与到手净额。")
    : isRealtime
    ? (isEn ? "Estimate monthly WebSocket and realtime pub/sub bills across Cloudflare Durable Objects, Supabase Realtime, Pusher, Ably, and Liveblocks by peak connections and messages." : "按峰值并发连接数与每月消息总量（百万条），实时对比 Cloudflare Durable Objects、Supabase Realtime、Pusher、Ably 与 Liveblocks 月费。")
    : isFlags
    ? (isEn ? "Estimate monthly feature flag and experimentation spend across GrowthBook, PostHog, Statsig, Flagsmith, and LaunchDarkly by MAUs and team seats." : "按月活用户（MAU）与研发团队席位数，实时对比 GrowthBook、PostHog、Statsig、Flagsmith 与 LaunchDarkly 的月度账单。")
    : isErr
    ? (isEn ? "Estimate monthly error tracking, logs, and APM bills across GlitchTip, LogBrew, Better Stack, Sentry Team, and Datadog by error events and GB ingested." : "按每月错误事件数（万条）与日志采集量（GB），实时对比 GlitchTip、LogBrew、Better Stack、Sentry 与 Datadog 的真实月账单。")
    : isAiSearch
    ? (isEn ? "Estimate monthly AI web search and RAG grounding API bills across Serper.dev, Brave Search, Exa.ai, Tavily, and Perplexity Sonar by query volume." : "按每月 Agent 联网检索次数（千次）与正文提取需求，实时对比 Serper.dev、Brave Search、Exa.ai、Tavily 与 Perplexity Sonar 月费。")
    : isSandbox
    ? (isEn ? "Estimate monthly AI agent code execution sandbox bills across Cloudflare Sandbox, Modal Sandboxes, Daytona, E2B, and Vercel Sandbox by runs and runtime seconds." : "按每月 Agent 沙盒运行次数（千次）、平均执行秒数与 vCPU 规格，实时对比 Cloudflare Sandbox、Modal、Daytona、E2B 与 Vercel Sandbox 月费。")
    : isGateway
    ? (isEn ? "Compare monthly LLM gateway & proxy overhead across self-hosted ai-panel, Cloudflare AI Gateway, Helicone, Portkey, and OpenRouter by request volume and AI spend." : "按每月网关转发请求量（百万次）与模型采购月费，实时对比开源自托管 ai-panel、Cloudflare AI Gateway、Helicone、Portkey 与 OpenRouter 抽成与月费。")
    : isRedis
    ? (isEn ? "Estimate monthly serverless Redis & KV bills across Cloudflare KV, Upstash Redis, Momento, Redis Cloud, and Dragonfly Cloud by command volume and RAM GB." : "按每月 Redis/KV 命令数（百万次）与内存容量（GB），实时对比 Cloudflare KV、Upstash Redis、Momento、Redis Cloud 与 Dragonfly Cloud 月费。")
    : isCdn
    ? (isEn ? "Estimate monthly CDN bandwidth and WAF bills across Cloudflare, Bunny CDN, AWS CloudFront, Fastly, and Vercel Edge by egress TB and HTTPS requests." : "按每月边缘出站流量（TB）与 HTTPS 请求量（百万次），实时对比 Cloudflare、Bunny CDN、AWS CloudFront、Fastly 与 Vercel Edge 月费。")
    : (isEn ? "24 interactive commercial cost calculators for LLM APIs, CDN/WAF, serverless Redis/KV, AI gateways, AI sandboxes, AI search, error/APM, feature flags, WebSockets, SaaS payments, object storage, CI/CD, workflows, auth, observability, coding agents, voice, media, email, scraping, DBs, GPUs, and hosting." : "面向独立开发者与技术团队的 24 款 AI 模型 API、CDN/WAF、Serverless Redis/KV、AI 网关中转、Agent 云沙盒、AI 搜索 API、错误监控 APM、Feature Flag、实时 WebSocket、SaaS 收款 MoR、对象存储 R2/S3、CI/CD 构建、工作流队列、Auth 认证、可观测性、编程助手、语音/生图、邮件、抓取、数据库、GPU 与云托管账单计算器。");

  const leadBlock = `
    <section id="sponsor" class="workbench" style="padding:24px;margin-top:24px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding-bottom:10px;margin-bottom:14px;border-bottom:1.5px solid #161614;font-family:var(--mono);font-size:0.76rem;">
        <strong>${isEn ? "SPONSOR SLOT & CUSTOM COST AUDIT" : "工具推荐位赞助 / 定制成本审计"}</strong>
        <span style="color:#DF3B1A;font-weight:700;">DIRECT INQUIRY</span>
      </div>
      <p style="font-size:0.9rem;color:#3A3834;margin-bottom:14px;">${isEn
        ? "Want to feature your developer tool/API on AutoHorse ($49/mo) or request a custom cloud & LLM cost-reduction audit? Leave your work email and URL."
        : "如果你希望在 AutoHorse 推荐位展示你的开发工具/API（$49/月），或需要针对云账单与 LLM API 的降本审计，请留下邮箱与项目链接："}</p>
      <form onsubmit="return window._submitLead(event, this)" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;align-items:end;">
        <div>
          <label style="display:block;font-family:var(--mono);font-size:0.72rem;margin-bottom:4px;">${isEn ? "INQUIRY TYPE" : "合作类型"}</label>
          <select name="lead_type" class="text-input" style="width:100%;">
            <option value="sponsor">${isEn ? "Featured Tool Sponsor ($49/mo)" : "工具推荐位赞助 ($49/月)"}</option>
            <option value="audit">${isEn ? "Cloud / LLM Cost Audit" : "云账单 / LLM 降本审计"}</option>
          </select>
        </div>
        <div>
          <label style="display:block;font-family:var(--mono);font-size:0.72rem;margin-bottom:4px;">${isEn ? "WORK EMAIL" : "联系邮箱"}</label>
          <input name="email" type="email" required placeholder="you@company.com" class="text-input" style="width:100%;" />
        </div>
        <div>
          <label style="display:block;font-family:var(--mono);font-size:0.72rem;margin-bottom:4px;">${isEn ? "PRODUCT / REPO URL" : "产品或仓库链接"}</label>
          <input name="url" type="url" placeholder="https://..." class="text-input" style="width:100%;" />
        </div>
        <button type="submit" class="primary-btn" style="height:40px;">${isEn ? "Send Request →" : "提交联系 →"}</button>
      </form>
      <div id="lead-status" style="margin-top:8px;font-family:var(--mono);font-size:0.76rem;color:#0F5E38;"></div>
    </section>`;

  let bodyHtml = "";
  let scriptHtml = "";

  if (isHub) {
    bodyHtml = `
      <div style="margin-bottom:24px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[COMMERCIAL BENCHMARK · COST CALCULATORS]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.8rem,3.4vw,2.6rem);margin-bottom:10px;">${isEn ? "AI & Cloud Cost Calculators" : "AI 模型与云托管真实账单计算器"}</h1>
        <p style="font-size:0.96rem;color:#3A3834;max-width:72ch;">${escapeXml(desc)}</p>
      </div>
      <div class="tools-grid">
        <a href="${isEn ? "/en/calc/llm-api-cost" : "/calc/llm-api-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#01</span><span class="tool-name">${isEn ? "LLM API Monthly Cost Calculator" : "大模型 API 月度成本对比"}</span></div><span class="tool-badge">9 MODELS</span></div>
            <p class="tool-desc">${isEn ? "Compare GPT-4.1, GPT-4o, Claude Sonnet 4, Gemini 2.5 Pro/Flash, and DeepSeek V3/R1 with prompt-cache savings." : "实时对比 GPT-4.1、GPT-4o、Claude Sonnet 4、Gemini 2.5 与 DeepSeek V3/R1 的每月 API 开销与缓存省钱比例。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">LIVE PRICING</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/hosting-cost" : "/calc/hosting-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#02</span><span class="tool-name">${isEn ? "Serverless & Cloud Hosting Calculator" : "Serverless 与云主机月费计算器"}</span></div><span class="tool-badge">5 PROVIDERS</span></div>
            <p class="tool-desc">${isEn ? "Estimate monthly bills across Cloudflare Workers, Vercel Pro, Railway, Render, and Fly.io including egress bandwidth overages." : "按请求数、出站流量（GB）与团队席位测算 Cloudflare Workers、Vercel Pro、Railway、Render、Fly.io 的真实月费。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">EGRESS MATH</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/coding-agent-cost" : "/calc/coding-agent-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#03</span><span class="tool-name">${isEn ? "AI Coding Agent Team Budget" : "AI 编程助手团队月费计算器"}</span></div><span class="tool-badge">5 PLANS</span></div>
            <p class="tool-desc">${isEn ? "Compare Cursor Pro/Business, Windsurf Pro, GitHub Copilot Business, and BYOK API agents by seats and overage requests." : "按研发席位数、重度用户比例与额外请求量，测算 Cursor、Windsurf、Copilot 与 BYOK API 编程方案的团队月账单。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">TEAM SEATS</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/rag-vector-cost" : "/calc/rag-vector-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#04</span><span class="tool-name">${isEn ? "RAG & Vector DB Cost Calculator" : "RAG 向量数据库月费计算器"}</span></div><span class="tool-badge">4 STACKS</span></div>
            <p class="tool-desc">${isEn ? "Compare monthly storage and query spend across Cloudflare Vectorize, Supabase pgvector, Qdrant Cloud, and Pinecone Serverless." : "按向量条数、维度与月查询量对比 Cloudflare Vectorize、Supabase pgvector、Qdrant 与 Pinecone 的月费。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">VECTOR MATH</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/gpu-cloud-cost" : "/calc/gpu-cloud-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#05</span><span class="tool-name">${isEn ? "GPU Cloud Rental Cost Calculator" : "GPU 云算力租赁月费计算器"}</span></div><span class="tool-badge">5 CLOUDS</span></div>
            <p class="tool-desc">${isEn ? "Compare H100, A100, L40S, and RTX 4090 hourly & monthly bills across RunPod, Vast.ai, Lambda Labs, Modal, and AWS EC2." : "按 GPU 型号、卡数与月运行时长对比 RunPod、Vast.ai、Lambda、Modal 与 AWS 的算力账单。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">GPU HOURS</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/voice-ai-cost" : "/calc/voice-ai-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#06</span><span class="tool-name">${isEn ? "Voice AI & Realtime Audio Cost" : "语音 AI Agent 月费计算器"}</span></div><span class="tool-badge">5 STACKS</span></div>
            <p class="tool-desc">${isEn ? "Compare per-minute & monthly bills across OpenAI Realtime, ElevenLabs, Vapi, Gemini Live, and Deepgram + Cartesia BYOK." : "按每月通话分钟数对比 OpenAI Realtime、ElevenLabs、Vapi、Gemini Live 与 Deepgram BYOK。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">PER MINUTE</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/browser-scraping-cost" : "/calc/browser-scraping-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#07</span><span class="tool-name">${isEn ? "Web Scraping & Browser API Cost" : "网页抓取与无头浏览器月费"}</span></div><span class="tool-badge">5 APIS</span></div>
            <p class="tool-desc">${isEn ? "Compare monthly scraping spend across Cloudflare Browser Rendering, Browserless, Apify, Firecrawl, and Bright Data." : "按月抓取网页数对比 Cloudflare Browser、Browserless、Apify、Firecrawl 与 Bright Data。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">PER 1K PAGES</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/postgres-db-cost" : "/calc/postgres-db-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#08</span><span class="tool-name">${isEn ? "Serverless Postgres & Edge DB Cost" : "Serverless 数据库月费计算器"}</span></div><span class="tool-badge">5 DBS</span></div>
            <p class="tool-desc">${isEn ? "Compare monthly DB bills across Cloudflare D1, Neon Postgres, Supabase Pro, Turso, and AWS RDS." : "按存储 GB、计算小时与流量对比 Cloudflare D1、Neon、Supabase、Turso 与 AWS RDS。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">DB STORAGE</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/media-gen-cost" : "/calc/media-gen-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#09</span><span class="tool-name">${isEn ? "AI Image & Video API Cost" : "AI 生图与视频 API 月费"}</span></div><span class="tool-badge">5 APIS</span></div>
            <p class="tool-desc">${isEn ? "Compare monthly Flux image & video generation bills across Runware, Fal.ai, Replicate, OpenAI, and Runway." : "按月生图张数与视频秒数对比 Runware、Fal.ai、Replicate、OpenAI 与 Runway。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">IMG / VIDEO</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/email-api-cost" : "/calc/email-api-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#10</span><span class="tool-name">${isEn ? "Transactional Email API Cost" : "事务邮件 API 月费计算器"}</span></div><span class="tool-badge">5 APIS</span></div>
            <p class="tool-desc">${isEn ? "Compare monthly transactional email spend across AWS SES, Resend, Postmark, SendGrid, and Loops." : "按每月发送邮件量对比 AWS SES、Resend、Postmark、SendGrid 与 Loops。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">EMAILS / MO</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/llm-observability-cost" : "/calc/llm-observability-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#11</span><span class="tool-name">${isEn ? "LLM Observability & Tracing Cost" : "LLM 可观测性与 Tracing 月费"}</span></div><span class="tool-badge">5 TOOLS</span></div>
            <p class="tool-desc">${isEn ? "Compare monthly tracing & eval spend across Helicone, Langfuse, LangSmith, Braintrust, and Datadog." : "按月 Trace 条数与席位数对比 Helicone、Langfuse、LangSmith、Braintrust 与 Datadog。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">TRACES / MO</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/auth-billing-cost" : "/calc/auth-billing-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#12</span><span class="tool-name">${isEn ? "SaaS Auth & MAU Cost Calculator" : "SaaS 认证与 MAU 月费计算器"}</span></div><span class="tool-badge">5 AUTHS</span></div>
            <p class="tool-desc">${isEn ? "Compare monthly auth bills from 10k to 250k MAUs across Better Auth, Supabase, WorkOS, Clerk, and Auth0." : "按月活用户数（MAU）与企业 SSO 对比 Better Auth、Supabase、WorkOS、Clerk 与 Auth0。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">MAU SCALING</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/workflow-queue-cost" : "/calc/workflow-queue-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#13</span><span class="tool-name">${isEn ? "AI Workflow & Queue Cost Calculator" : "AI 工作流与队列月费计算器"}</span></div><span class="tool-badge">5 ENGINES</span></div>
            <p class="tool-desc">${isEn ? "Compare durable workflow & queue bills across Cloudflare Workflows, QStash, Trigger.dev, Inngest, and Temporal." : "按月运行次数与任务时长对比 Cloudflare Workflows、QStash、Trigger.dev、Inngest 与 Temporal。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">RUNS / MO</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/cicd-runner-cost" : "/calc/cicd-runner-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#14</span><span class="tool-name">${isEn ? "CI/CD Build Runner Cost Calculator" : "CI/CD 构建分钟月费计算器"}</span></div><span class="tool-badge">5 RUNNERS</span></div>
            <p class="tool-desc">${isEn ? "Compare monthly CI build bills across GitHub Actions, GitLab SaaS, Depot, Blacksmith, and BuildJet." : "按月构建分钟与 vCPU 对比 GitHub Actions、GitLab、Depot、Blacksmith 与 BuildJet。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">BUILD MINS</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/object-storage-cost" : "/calc/object-storage-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#15</span><span class="tool-name">${isEn ? "Object Storage & Egress Calculator" : "对象存储与出站流量月费"}</span></div><span class="tool-badge">5 CLOUDS</span></div>
            <p class="tool-desc">${isEn ? "Compare storage + public egress bills across Cloudflare R2, Backblaze B2, Bunny, Wasabi, and AWS S3." : "按存储 TB 与公网出站流量对比 Cloudflare R2、Backblaze B2、Bunny、Wasabi 与 AWS S3。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">TB EGRESS</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/payment-billing-cost" : "/calc/payment-billing-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#16</span><span class="tool-name">${isEn ? "SaaS Payments & MoR Fee Calculator" : "SaaS 收款与 MoR 手续费"}</span></div><span class="tool-badge">5 GATEWAYS</span></div>
            <p class="tool-desc">${isEn ? "Compare processing + tax fees across Stripe Billing, Polar.sh, Creem, Paddle, and Lemon Squeezy." : "按月营收与客单价对比 Stripe、Polar.sh、Creem、Paddle 与 Lemon Squeezy 费率。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">MRR / AOV</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/realtime-ws-cost" : "/calc/realtime-ws-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#17</span><span class="tool-name">${isEn ? "WebSocket & Realtime Pub/Sub Cost" : "实时 WebSocket 与 Pub/Sub 月费"}</span></div><span class="tool-badge">5 ENGINES</span></div>
            <p class="tool-desc">${isEn ? "Compare peak WebSocket & message bills across Cloudflare DO, Supabase, Pusher, Ably, and Liveblocks." : "按峰值连接与消息总量对比 Cloudflare DO、Supabase、Pusher、Ably 与 Liveblocks。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">PEAK CONN</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/feature-flag-cost" : "/calc/feature-flag-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#18</span><span class="tool-name">${isEn ? "Feature Flag & A/B Cost Calculator" : "Feature Flag 与实验月费"}</span></div><span class="tool-badge">5 TOOLS</span></div>
            <p class="tool-desc">${isEn ? "Compare MAU + seat bills across GrowthBook, PostHog, Statsig, Flagsmith, and LaunchDarkly." : "按 MAU 与席位数对比 GrowthBook、PostHog、Statsig、Flagsmith 与 LaunchDarkly。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">MAU + SEATS</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/error-monitoring-cost" : "/calc/error-monitoring-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#19</span><span class="tool-name">${isEn ? "Error Tracking & Logs APM Cost" : "错误追踪与日志 APM 月费"}</span></div><span class="tool-badge">5 APMS</span></div>
            <p class="tool-desc">${isEn ? "Compare error events & log GB bills across GlitchTip, LogBrew, Better Stack, Sentry, and Datadog." : "按错误事件与日志 GB 对比 GlitchTip、LogBrew、Better Stack、Sentry 与 Datadog。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">EVENTS / GB</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/ai-search-api-cost" : "/calc/ai-search-api-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#20</span><span class="tool-name">${isEn ? "AI Web Search & Grounding API" : "AI 搜索与联网 RAG API 月费"}</span></div><span class="tool-badge">5 APIS</span></div>
            <p class="tool-desc">${isEn ? "Compare monthly Agent search bills across Serper, Brave, Exa, Tavily, and Perplexity Sonar." : "按月检索次数对比 Serper、Brave Search、Exa、Tavily 与 Perplexity Sonar。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">QUERIES / MO</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/cloud-sandbox-cost" : "/calc/cloud-sandbox-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#21</span><span class="tool-name">${isEn ? "AI Agent Cloud Sandbox Cost" : "AI Agent 云沙盒与执行月费"}</span></div><span class="tool-badge">5 SANDBOXES</span></div>
            <p class="tool-desc">${isEn ? "Compare monthly agent sandbox bills across Cloudflare, Modal, Daytona, E2B, and Vercel Sandbox." : "按运行次数与秒数对比 Cloudflare、Modal、Daytona、E2B 与 Vercel Sandbox。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">VCPU-SEC / MO</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/ai-gateway-cost" : "/calc/ai-gateway-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#22</span><span class="tool-name">${isEn ? "AI Gateway & LLM Proxy Cost" : "AI API 网关与中转月费"}</span></div><span class="tool-badge">5 GATEWAYS</span></div>
            <p class="tool-desc">${isEn ? "Compare gateway markup & proxy fees across ai-panel, Cloudflare AI Gateway, Helicone, Portkey, and OpenRouter." : "按请求量与模型月消费对比 ai-panel、Cloudflare、Helicone、Portkey 与 OpenRouter。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">REQ / SPEND</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/serverless-redis-cost" : "/calc/serverless-redis-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#23</span><span class="tool-name">${isEn ? "Serverless Redis & KV Cost" : "Serverless Redis / KV 月费"}</span></div><span class="tool-badge">5 STORES</span></div>
            <p class="tool-desc">${isEn ? "Compare command & RAM bills across Cloudflare KV, Upstash, Momento, Redis Cloud, and Dragonfly." : "按命令数与内存 GB 对比 Cloudflare KV、Upstash、Momento、Redis Cloud 与 Dragonfly。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">CMDS / RAM GB</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
        <a href="${isEn ? "/en/calc/cdn-waf-cost" : "/calc/cdn-waf-cost"}" class="tool-card" style="text-decoration:none;color:inherit;">
          <div>
            <div class="tool-top"><div><span class="tool-index">#24</span><span class="tool-name">${isEn ? "CDN Bandwidth & WAF Cost" : "CDN 流量与 WAF 月费"}</span></div><span class="tool-badge">5 CDNS</span></div>
            <p class="tool-desc">${isEn ? "Compare egress TB & HTTPS request bills across Cloudflare, Bunny CDN, CloudFront, Fastly, and Vercel." : "按出站流量 TB 与请求数对比 Cloudflare、Bunny CDN、CloudFront、Fastly 与 Vercel。"}</p>
          </div>
          <div class="tool-footer"><span style="font-family:var(--mono);font-size:0.74rem;color:var(--ink-muted);">EGRESS TB / REQ</span><span class="tool-link">${isEn ? "Open Calculator →" : "打开计算器 →"}</span></div>
        </a>
      </div>
      <div style="margin-top:22px;padding:16px;background:#F5F2EB;border:1.5px solid #161614;">
        <div style="font-family:var(--mono);font-size:0.75rem;font-weight:700;color:#DF3B1A;margin-bottom:10px;">${isEn ? "[SIDE-BY-SIDE COMMERCIAL COMPARISONS · /VS/*]" : "[2026 商业选型横评专页 · /VS/*]"}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;font-family:var(--mono);font-size:0.74rem;">
          ${COMMERCIAL_VS_PAGES.map((x) => `<a href="${isEn ? "/en" : ""}/vs/${x.slug}" class="nav-btn">${escapeXml(x.slug.replace(/-/g, " "))} →</a>`).join("")}
        </div>
      </div>`;
  } else if (isLlm) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 01 · PER 1M TOKENS USD]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "LLM API Monthly Cost Calculator" : "大模型 API 月度真实成本计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "MONTHLY INPUT (M TOKENS)" : "每月输入量（百万 Tokens）"}</label>
            <input id="c-in" type="number" min="0.1" step="0.5" value="25" class="text-input" style="width:100%;" oninput="window._calcLlm()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "MONTHLY OUTPUT (M TOKENS)" : "每月输出量（百万 Tokens）"}</label>
            <input id="c-out" type="number" min="0.1" step="0.5" value="5" class="text-input" style="width:100%;" oninput="window._calcLlm()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "PROMPT CACHE HIT (%)" : "Prompt 缓存命中率（%）"}</label>
            <input id="c-cache" type="number" min="0" max="95" step="5" value="30" class="text-input" style="width:100%;" oninput="window._calcLlm()" />
          </div>
        </div>
        <div id="llm-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">MODEL</th>
                <th style="padding:8px 6px;">IN / OUT ($/1M)</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">VS GPT-4O</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="llm-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    window._calcLlm = function() {
      var inM = Math.max(0, parseFloat(document.getElementById('c-in').value) || 0);
      var outM = Math.max(0, parseFloat(document.getElementById('c-out').value) || 0);
      var cachePct = Math.min(95, Math.max(0, parseFloat(document.getElementById('c-cache').value) || 0)) / 100;
      var models = [
        { name: "DeepSeek V3", inP: 0.27, cacheP: 0.07, outP: 1.10, go: "deepseek" },
        { name: "Gemini 2.5 Flash", inP: 0.15, cacheP: 0.0375, outP: 0.60, go: "gemini" },
        { name: "GPT-4.1 mini", inP: 0.40, cacheP: 0.10, outP: 1.60, go: "openai" },
        { name: "DeepSeek R1", inP: 0.55, cacheP: 0.14, outP: 2.19, go: "deepseek" },
        { name: "Claude Haiku 3.5", inP: 0.80, cacheP: 0.08, outP: 4.00, go: "anthropic" },
        { name: "Gemini 2.5 Pro", inP: 1.25, cacheP: 0.31, outP: 10.00, go: "gemini" },
        { name: "GPT-4.1", inP: 2.00, cacheP: 0.50, outP: 8.00, go: "openai" },
        { name: "GPT-4o", inP: 2.50, cacheP: 1.25, outP: 10.00, go: "openai" },
        { name: "Claude Sonnet 4", inP: 3.00, cacheP: 0.30, outP: 15.00, go: "anthropic" }
      ];
      var base = 0;
      var rows = models.map(function(m) {
        var cost = inM * ((1 - cachePct) * m.inP + cachePct * m.cacheP) + outM * m.outP;
        if (m.name === "GPT-4o") base = cost;
        return { m: m, cost: cost };
      }).sort(function(a, b) { return a.cost - b.cost; });
      var cheapest = rows[0];
      var expensive = rows[rows.length - 1];
      document.getElementById('llm-summary').innerHTML = ${JSON.stringify(isEn ? "CHEAPEST: " : "最低月费：")} +
        '<strong>' + cheapest.m.name + ' ($' + cheapest.cost.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "MAX SPREAD: " : "最高可省：")} + '<strong>$' + (expensive.cost - cheapest.cost).toFixed(2) + '/mo</strong> · ' +
        '<a href="/go/openrouter" target="_blank" rel="noopener" style="text-decoration:underline;color:#DF3B1A;font-weight:700;">' + ${JSON.stringify(isEn ? "Route all models via OpenRouter ↗" : "通过 OpenRouter 统一路由对比 ↗")} + '</a>';
      document.getElementById('llm-rows').innerHTML = rows.map(function(r) {
        var diff = base > 0 ? (((r.cost - base) / base) * 100) : 0;
        var diffStr = (diff <= 0 ? diff.toFixed(0) : ('+' + diff.toFixed(0))) + '%';
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.m.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.m.inP.toFixed(2) + ' / $' + r.m.outP.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.cost.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;color:' + (diff <= 0 ? '#0F5E38' : '#DF3B1A') + ';">' + diffStr + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.m.go + '" target="_blank" rel="noopener" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
      window._lastCalcHeaders = ['Model', 'In/Out ($/1M)', 'Est. Monthly', 'vs GPT-4o'];
      window._lastCalcRows = rows.map(function(r) {
        var diff = base > 0 ? (((r.cost - base) / base) * 100) : 0;
        return [r.m.name, '$' + r.m.inP.toFixed(2) + '/$' + r.m.outP.toFixed(2), '$' + r.cost.toFixed(2) + '/mo', (diff <= 0 ? diff.toFixed(0) : '+' + diff.toFixed(0)) + '%'];
      });
      history.replaceState(null, '', location.pathname + '?in=' + inM + '&out=' + outM + '&cache=' + Math.round(cachePct * 100));
    };
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('in')) document.getElementById('c-in').value = p.get('in');
      if (p.get('out')) document.getElementById('c-out').value = p.get('out');
      if (p.get('cache')) document.getElementById('c-cache').value = p.get('cache');
    })();
    window._calcLlm();`;
  } else if (isCoding) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 03 · TEAM SEAT & OVERAGE BUDGET]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "AI Coding Agent Team Cost Calculator" : "AI 编程助手团队月度成本计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "DEVELOPER SEATS" : "研发团队席位数"}</label>
            <input id="a-seats" type="number" min="1" step="1" value="10" class="text-input" style="width:100%;" oninput="window._calcAgent()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "HEAVY USERS (%)" : "重度使用成员比例（%）"}</label>
            <input id="a-heavy" type="number" min="0" max="100" step="10" value="30" class="text-input" style="width:100%;" oninput="window._calcAgent()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "EXTRA FAST REQS / HEAVY USER" : "重度成员月超额请求数"}</label>
            <input id="a-extra" type="number" min="0" step="100" value="500" class="text-input" style="width:100%;" oninput="window._calcAgent()" />
          </div>
        </div>
        <div id="agent-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">PLAN / STACK</th>
                <th style="padding:8px 6px;">SEAT COST</th>
                <th style="padding:8px 6px;">OVERAGE / API</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PLAN</th>
              </tr>
            </thead>
            <tbody id="agent-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('s')) document.getElementById('a-seats').value = p.get('s');
      if (p.get('h')) document.getElementById('a-heavy').value = p.get('h');
      if (p.get('e')) document.getElementById('a-extra').value = p.get('e');
    })();
    window._calcAgent = function() {
      var seats = Math.max(1, parseInt(document.getElementById('a-seats').value, 10) || 1);
      var heavyPct = Math.min(100, Math.max(0, parseFloat(document.getElementById('a-heavy').value) || 0)) / 100;
      var extraReqs = Math.max(0, parseFloat(document.getElementById('a-extra').value) || 0);
      var heavyUsers = Math.round(seats * heavyPct);
      var plans = [
        { name: "BYOK (Cline/Roo + DeepSeek V3)", seat: 0, over: seats * 4.5 + heavyUsers * (extraReqs * 0.004), go: "deepseek" },
        { name: "Windsurf Pro ($15/seat)", seat: seats * 15, over: heavyUsers * (extraReqs / 100) * 3.0, go: "windsurf" },
        { name: "GitHub Copilot Business ($19/seat)", seat: seats * 19, over: 0, go: "copilot" },
        { name: "Cursor Pro ($20/seat)", seat: seats * 20, over: heavyUsers * (extraReqs / 500) * 20, go: "cursor" },
        { name: "Cursor Business ($40/seat)", seat: seats * 40, over: heavyUsers * (extraReqs / 500) * 20, go: "cursor" }
      ].map(function(x) { return { name: x.name, seat: x.seat, over: x.over, total: x.seat + x.over, go: x.go }; })
       .sort(function(a, b) { return a.total - b.total; });
      window._lastCalcRows = plans.map(function(r) { return [r.name, '$' + r.seat.toFixed(2), '$' + r.over.toFixed(2), '$' + r.total.toFixed(2) + '/mo']; });
      window._lastCalcHeaders = ['Plan / Stack', 'Seat Cost', 'Overage / API', 'Est. Monthly'];
      history.replaceState(null, '', location.pathname + '?s=' + seats + '&h=' + Math.round(heavyPct*100) + '&e=' + extraReqs);
      document.getElementById('agent-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST TEAM BILL: " : "最低团队月费：")} +
        '<strong>' + plans[0].name + ' ($' + plans[0].total.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "ANNUAL SAVINGS VS TOP: " : "年化最高可省：")} + '<strong>$' + ((plans[plans.length - 1].total - plans[0].total) * 12).toFixed(0) + '/yr</strong>';
      document.getElementById('agent-rows').innerHTML = plans.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.seat.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.over.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.total.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener" class="nav-btn">View Plan ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcAgent();`;
  } else if (isRag) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 04 · VECTOR STORAGE &amp; QUERY BILL]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "RAG & Vector Database Cost Calculator" : "RAG 向量数据库月度成本计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "TOTAL VECTORS (MILLIONS)" : "向量总条数（百万条）"}</label>
            <input id="r-vec" type="number" min="0.1" step="0.5" value="5" class="text-input" style="width:100%;" oninput="window._calcRag()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "DIMENSIONS" : "向量维度"}</label>
            <select id="r-dim" class="text-input" style="width:100%;" onchange="window._calcRag()">
              <option value="1536" selected>1536 (OpenAI small / standard)</option>
              <option value="3072">3072 (OpenAI large)</option>
              <option value="768">768 (Open-source BGE / E5)</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "MONTHLY QUERIES (MILLIONS)" : "每月查询量（百万次）"}</label>
            <input id="r-q" type="number" min="0.1" step="1" value="10" class="text-input" style="width:100%;" oninput="window._calcRag()" />
          </div>
        </div>
        <div id="rag-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">VECTOR DB</th>
                <th style="padding:8px 6px;">STORAGE</th>
                <th style="padding:8px 6px;">QUERIES</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PLAN</th>
              </tr>
            </thead>
            <tbody id="rag-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('v')) document.getElementById('r-vec').value = p.get('v');
      if (p.get('d')) document.getElementById('r-dim').value = p.get('d');
      if (p.get('q')) document.getElementById('r-q').value = p.get('q');
    })();
    window._calcRag = function() {
      var vecM = Math.max(0.1, parseFloat(document.getElementById('r-vec').value) || 1);
      var dim = parseInt(document.getElementById('r-dim').value, 10) || 1536;
      var qM = Math.max(0.1, parseFloat(document.getElementById('r-q').value) || 1);
      var gb = vecM * 1000000 * dim * 4 / (1024 * 1024 * 1024);
      var dStoredM = vecM * dim;
      var dReadM = qM * dim;
      var dbs = [
        { name: "Cloudflare Vectorize (Paid)", stor: 5 + Math.max(0, dStoredM - 10) * 0.05, qry: Math.max(0, dReadM - 50) * 0.01, go: "cloudflare" },
        { name: "Supabase Pro + pgvector", stor: 25 + Math.max(0, gb * 1.5 - 8) * 0.125, qry: 0, go: "supabase" },
        { name: "Qdrant Cloud (Managed)", stor: gb * 1.8, qry: qM * 1.2, go: "qdrant" },
        { name: "Pinecone Serverless", stor: gb * 0.33 * 12 + 0, qry: qM * 8.25, go: "pinecone" }
      ].map(function(x) { return { name: x.name, stor: x.stor, qry: x.qry, total: x.stor + x.qry, go: x.go }; })
       .sort(function(a, b) { return a.total - b.total; });
      window._lastCalcHeaders = ['Vector DB', 'Storage', 'Queries', 'Est. Monthly'];
      window._lastCalcRows = dbs.map(function(r) { return [r.name, '$' + r.stor.toFixed(2), '$' + r.qry.toFixed(2), '$' + r.total.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?v=' + vecM + '&d=' + dim + '&q=' + qM);
      document.getElementById('rag-summary').innerHTML = ${JSON.stringify(isEn ? "RAW FLOAT32 SIZE: " : "原始向量体积：")} +
        '<strong>' + gb.toFixed(1) + ' GB</strong> · ' +
        ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} + '<strong>' + dbs[0].name + ' ($' + dbs[0].total.toFixed(2) + '/mo)</strong>';
      document.getElementById('rag-rows').innerHTML = dbs.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.stor.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.qry.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.total.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcRag();`;
  } else if (isGpu) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 05 · GPU CLOUD RENTAL BENCHMARK]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "GPU Cloud Rental Cost Calculator" : "GPU 云算力租赁月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "GPU MODEL" : "GPU 型号"}</label>
            <select id="g-gpu" class="text-input" style="width:100%;" onchange="window._calcGpu()">
              <option value="h100">H100 (80GB)</option>
              <option value="a100" selected>A100 (80GB)</option>
              <option value="l40s">L40S (48GB)</option>
              <option value="4090">RTX 4090 (24GB)</option>
            </select>
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "GPU COUNT" : "GPU 卡数"}</label>
            <input id="g-cnt" type="number" min="1" step="1" value="1" class="text-input" style="width:100%;" oninput="window._calcGpu()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "HOURS / MONTH" : "每月运行时长（小时）"}</label>
            <input id="g-hrs" type="number" min="1" step="10" value="300" class="text-input" style="width:100%;" oninput="window._calcGpu()" />
          </div>
        </div>
        <div id="gpu-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">GPU CLOUD</th>
                <th style="padding:8px 6px;">$/GPU/HR</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">EST. ANNUAL</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="gpu-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('gpu')) document.getElementById('g-gpu').value = p.get('gpu');
      if (p.get('n')) document.getElementById('g-cnt').value = p.get('n');
      if (p.get('h')) document.getElementById('g-hrs').value = p.get('h');
    })();
    window._calcGpu = function() {
      var gpu = document.getElementById('g-gpu').value || 'a100';
      var cnt = Math.max(1, parseInt(document.getElementById('g-cnt').value, 10) || 1);
      var hrs = Math.max(1, parseFloat(document.getElementById('g-hrs').value) || 1);
      var table = {
        h100: [
          { name: "Vast.ai (Verified Marketplace)", rate: 1.85, go: "vastai" },
          { name: "RunPod Secure Cloud", rate: 2.69, go: "runpod" },
          { name: "Lambda Labs On-Demand", rate: 2.99, go: "lambda" },
          { name: "Modal Serverless H100", rate: 3.95, go: "modal" },
          { name: "AWS EC2 p5.48xlarge (per GPU)", rate: 6.88, go: "aws" }
        ],
        a100: [
          { name: "Vast.ai (Verified Marketplace)", rate: 0.99, go: "vastai" },
          { name: "Lambda Labs On-Demand", rate: 1.29, go: "lambda" },
          { name: "RunPod Secure Cloud", rate: 1.64, go: "runpod" },
          { name: "Modal Serverless A100-80G", rate: 2.50, go: "modal" },
          { name: "AWS EC2 p4de.24xlarge (per GPU)", rate: 5.12, go: "aws" }
        ],
        l40s: [
          { name: "Vast.ai (Verified Marketplace)", rate: 0.68, go: "vastai" },
          { name: "RunPod Secure Cloud", rate: 0.89, go: "runpod" },
          { name: "Lambda Labs On-Demand", rate: 1.15, go: "lambda" },
          { name: "Modal Serverless L40S", rate: 1.95, go: "modal" },
          { name: "AWS EC2 g6e.xlarge (per GPU)", rate: 2.24, go: "aws" }
        ],
        "4090": [
          { name: "Vast.ai (Verified Marketplace)", rate: 0.34, go: "vastai" },
          { name: "RunPod Secure Cloud", rate: 0.59, go: "runpod" },
          { name: "Modal Serverless L4 (Alt.)", rate: 0.80, go: "modal" }
        ]
      };
      var rows = (table[gpu] || table.a100).map(function(x) {
        var mo = x.rate * cnt * hrs;
        return { name: x.name, rate: x.rate, mo: mo, yr: mo * 12, go: x.go };
      }).sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['GPU Cloud', '$/GPU/hr', 'Est. Monthly', 'Est. Annual'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, '$' + r.rate.toFixed(2), '$' + r.mo.toFixed(2) + '/mo', '$' + r.yr.toFixed(0) + '/yr']; });
      history.replaceState(null, '', location.pathname + '?gpu=' + gpu + '&n=' + cnt + '&h=' + hrs);
      document.getElementById('gpu-summary').innerHTML = ${JSON.stringify(isEn ? "TOTAL GPU-HOURS: " : "总计算力时：")} +
        '<strong>' + (cnt * hrs) + ' GPU·h/mo</strong> · ' +
        ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} + '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong>';
      document.getElementById('gpu-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.rate.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.yr.toFixed(0) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcGpu();`;
  } else if (isVoice) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 06 · REALTIME VOICE AI BENCHMARK]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "Voice AI & Realtime Audio Cost Calculator" : "语音 AI Agent 月度成本计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "MONTHLY CALL MINUTES" : "每月通话分钟数"}</label>
            <input id="v-min" type="number" min="100" step="1000" value="20000" class="text-input" style="width:100%;" oninput="window._calcVoice()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "TELEPHONY ($0.013/MIN)?" : "含 PSTN 电话线路（+$0.013/分）"}</label>
            <select id="v-tel" class="text-input" style="width:100%;" onchange="window._calcVoice()">
              <option value="0" selected>${isEn ? "WebRTC Only ($0)" : "纯 WebRTC（$0）"}</option>
              <option value="0.013">${isEn ? "Include PSTN (+$0.013/min)" : "含外呼电话（+$0.013/分）"}</option>
            </select>
          </div>
        </div>
        <div id="voice-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">VOICE STACK</th>
                <th style="padding:8px 6px;">$/MIN</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">EST. ANNUAL</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="voice-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('m')) document.getElementById('v-min').value = p.get('m');
      if (p.get('tel')) document.getElementById('v-tel').value = p.get('tel');
    })();
    window._calcVoice = function() {
      var mins = Math.max(10, parseFloat(document.getElementById('v-min').value) || 100);
      var tel = parseFloat(document.getElementById('v-tel').value) || 0;
      var stacks = [
        { name: "Deepgram Nova-2 + Cartesia Sonic (BYOK)", rate: 0.032, go: "deepgram" },
        { name: "Gemini Live API (Native Audio)", rate: 0.045, go: "gemini" },
        { name: "ElevenLabs Conversational AI", rate: 0.080, go: "elevenlabs" },
        { name: "Vapi Managed Orchestration", rate: 0.130, go: "vapi" },
        { name: "OpenAI Realtime API (gpt-4o)", rate: 0.220, go: "openai" }
      ].map(function(x) {
        var r = x.rate + tel;
        var mo = r * mins;
        return { name: x.name, rate: r, mo: mo, yr: mo * 12, go: x.go };
      }).sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Voice Stack', '$/min', 'Est. Monthly', 'Est. Annual'];
      window._lastCalcRows = stacks.map(function(r) { return [r.name, '$' + r.rate.toFixed(3), '$' + r.mo.toFixed(2) + '/mo', '$' + r.yr.toFixed(0) + '/yr']; });
      history.replaceState(null, '', location.pathname + '?m=' + mins + '&tel=' + tel);
      document.getElementById('voice-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + stacks[0].name + ' ($' + stacks[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (stacks[stacks.length - 1].mo - stacks[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('voice-rows').innerHTML = stacks.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.rate.toFixed(3) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.yr.toFixed(0) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcVoice();`;
  } else if (isScrape) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 07 · WEB SCRAPING &amp; BROWSER API BENCHMARK]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "Web Scraping & Headless Browser API Cost Calculator" : "网页抓取与无头浏览器 API 月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "PAGES SCRAPED / MONTH (K)" : "每月抓取网页数（千页）"}</label>
            <input id="s-k" type="number" min="1" step="10" value="100" class="text-input" style="width:100%;" oninput="window._calcScrape()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "AVG RENDER TIME (SEC/PAGE)" : "单页平均渲染耗时（秒）"}</label>
            <input id="s-sec" type="number" min="1" step="1" value="4" class="text-input" style="width:100%;" oninput="window._calcScrape()" />
          </div>
        </div>
        <div id="scrape-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">SCRAPING STACK</th>
                <th style="padding:8px 6px;">$/1K PAGES</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">EST. ANNUAL</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="scrape-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('k')) document.getElementById('s-k').value = p.get('k');
      if (p.get('sec')) document.getElementById('s-sec').value = p.get('sec');
    })();
    window._calcScrape = function() {
      var k = Math.max(1, parseFloat(document.getElementById('s-k').value) || 10);
      var sec = Math.max(1, parseFloat(document.getElementById('s-sec').value) || 4);
      var cfHrs = (k * 1000 * sec) / 3600;
      var cfMo = 5 + Math.max(0, cfHrs - 10) * 0.09;
      var stacks = [
        { name: "Cloudflare Browser Rendering", mo: cfMo, go: "cloudflare" },
        { name: "Firecrawl API (LLM Markdown)", mo: k * 0.83, go: "firecrawl" },
        { name: "Browserless Managed Chrome", mo: Math.max(50, k * 1.25), go: "browserless" },
        { name: "Bright Data Web Unlocker", mo: k * 1.50, go: "brightdata" },
        { name: "Apify Platform (Actors + Proxy)", mo: 49 + Math.max(0, k - 25) * 1.80, go: "apify" }
      ].map(function(x) {
        return { name: x.name, per1k: x.mo / k, mo: x.mo, yr: x.mo * 12, go: x.go };
      }).sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Scraping Stack', '$/1k pages', 'Est. Monthly', 'Est. Annual'];
      window._lastCalcRows = stacks.map(function(r) { return [r.name, '$' + r.per1k.toFixed(2), '$' + r.mo.toFixed(2) + '/mo', '$' + r.yr.toFixed(0) + '/yr']; });
      history.replaceState(null, '', location.pathname + '?k=' + k + '&sec=' + sec);
      document.getElementById('scrape-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + stacks[0].name + ' ($' + stacks[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (stacks[stacks.length - 1].mo - stacks[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('scrape-rows').innerHTML = stacks.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.per1k.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.yr.toFixed(0) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcScrape();`;
  } else if (isDb) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 08 · SERVERLESS POSTGRES &amp; EDGE DB]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "Serverless Postgres & Edge DB Cost Calculator" : "Serverless 数据库月度账单计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "DATABASE STORAGE (GB)" : "数据库存储容量（GB）"}</label>
            <input id="d-gb" type="number" min="1" step="5" value="20" class="text-input" style="width:100%;" oninput="window._calcDb()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "ACTIVE COMPUTE HOURS / MO" : "每月活跃计算小时数"}</label>
            <input id="d-hrs" type="number" min="10" step="50" value="350" class="text-input" style="width:100%;" oninput="window._calcDb()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "EGRESS BANDWIDTH (GB/MO)" : "出站流量（GB/月）"}</label>
            <input id="d-eg" type="number" min="0" step="25" value="100" class="text-input" style="width:100%;" oninput="window._calcDb()" />
          </div>
        </div>
        <div id="db-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">DATABASE</th>
                <th style="padding:8px 6px;">BASE PLAN</th>
                <th style="padding:8px 6px;">STORAGE + COMPUTE + EGRESS</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="db-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('gb')) document.getElementById('d-gb').value = p.get('gb');
      if (p.get('hrs')) document.getElementById('d-hrs').value = p.get('hrs');
      if (p.get('eg')) document.getElementById('d-eg').value = p.get('eg');
    })();
    window._calcDb = function() {
      var gb = Math.max(1, parseFloat(document.getElementById('d-gb').value) || 1);
      var hrs = Math.max(1, parseFloat(document.getElementById('d-hrs').value) || 100);
      var eg = Math.max(0, parseFloat(document.getElementById('d-eg').value) || 0);
      var dbs = [
        { name: "Cloudflare D1 (Edge SQLite)", base: 5, over: Math.max(0, gb - 5) * 0.75, go: "cloudflare" },
        { name: "Supabase Pro (Postgres + Auth)", base: 25, over: Math.max(0, gb - 8) * 0.125 + Math.max(0, eg - 250) * 0.09, go: "supabase" },
        { name: "Turso Scaler (libSQL)", base: 29, over: Math.max(0, gb - 24) * 0.75, go: "turso" },
        { name: "Neon Launch (Serverless Postgres)", base: 19, over: Math.max(0, gb - 10) * 0.35 + Math.max(0, hrs - 300) * 0.16, go: "neon" },
        { name: "AWS RDS (db.t4g.medium)", base: 55, over: gb * 0.115 + eg * 0.09, go: "aws" }
      ].map(function(x) { return { name: x.name, base: x.base, over: x.over, mo: x.base + x.over, go: x.go }; })
       .sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Database', 'Base Plan', 'Usage Overages', 'Est. Monthly'];
      window._lastCalcRows = dbs.map(function(r) { return [r.name, '$' + r.base.toFixed(2), '$' + r.over.toFixed(2), '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?gb=' + gb + '&hrs=' + hrs + '&eg=' + eg);
      document.getElementById('db-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + dbs[0].name + ' ($' + dbs[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (dbs[dbs.length - 1].mo - dbs[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('db-rows').innerHTML = dbs.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.base.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.over.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcDb();`;
  } else if (isMedia) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 09 · AI IMAGE &amp; VIDEO GENERATION API]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "AI Image & Video API Cost Calculator" : "AI 生图与视频 API 月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "IMAGES / MONTH (K)" : "每月生图张数（千张）"}</label>
            <input id="m-img" type="number" min="0" step="5" value="20" class="text-input" style="width:100%;" oninput="window._calcMedia()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "VIDEO SECONDS / MONTH" : "每月 AI 视频秒数"}</label>
            <input id="m-vid" type="number" min="0" step="100" value="1000" class="text-input" style="width:100%;" oninput="window._calcMedia()" />
          </div>
        </div>
        <div id="media-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">MEDIA API</th>
                <th style="padding:8px 6px;">IMAGE COST</th>
                <th style="padding:8px 6px;">VIDEO COST</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="media-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('img')) document.getElementById('m-img').value = p.get('img');
      if (p.get('vid')) document.getElementById('m-vid').value = p.get('vid');
    })();
    window._calcMedia = function() {
      var imgK = Math.max(0, parseFloat(document.getElementById('m-img').value) || 0);
      var vidS = Math.max(0, parseFloat(document.getElementById('m-vid').value) || 0);
      var rows = [
        { name: "Runware (Flux Dev + Video)", img: imgK * 1000 * 0.004, vid: vidS * 0.04, go: "runware" },
        { name: "Fal.ai (Flux Pro + Kling)", img: imgK * 1000 * 0.04, vid: vidS * 0.07, go: "fal" },
        { name: "Replicate (Flux + Wan)", img: imgK * 1000 * 0.05, vid: vidS * 0.09, go: "replicate" },
        { name: "Runway API (Gen-4 Turbo Video)", img: imgK * 1000 * 0.05, vid: vidS * 0.05, go: "runway" },
        { name: "OpenAI GPT-Image-1 (Medium)", img: imgK * 1000 * 0.042, vid: vidS * 0.12, go: "openai" }
      ].map(function(x) { return { name: x.name, img: x.img, vid: x.vid, mo: x.img + x.vid, go: x.go }; })
       .sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Media API', 'Image Cost', 'Video Cost', 'Est. Monthly'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, '$' + r.img.toFixed(2), '$' + r.vid.toFixed(2), '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?img=' + imgK + '&vid=' + vidS);
      document.getElementById('media-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('media-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.img.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.vid.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcMedia();`;
  } else if (isEmail) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 10 · TRANSACTIONAL EMAIL API BENCHMARK]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "Transactional Email API Cost Calculator" : "事务邮件 API 月度账单计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "EMAILS SENT / MONTH (K)" : "每月发送邮件量（千封）"}</label>
            <input id="e-k" type="number" min="1" step="10" value="100" class="text-input" style="width:100%;" oninput="window._calcEmail()" />
          </div>
        </div>
        <div id="email-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">EMAIL PROVIDER</th>
                <th style="padding:8px 6px;">$/1K EMAILS</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">EST. ANNUAL</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="email-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('k')) document.getElementById('e-k').value = p.get('k');
    })();
    window._calcEmail = function() {
      var k = Math.max(1, parseFloat(document.getElementById('e-k').value) || 50);
      var rows = [
        { name: "AWS SES", mo: k * 0.10, go: "aws" },
        { name: "Resend Pro", mo: k <= 50 ? 20 : (k <= 100 ? 90 : 90 + (k - 100) * 0.90), go: "resend" },
        { name: "SendGrid Essentials", mo: k <= 50 ? 19.95 : 89.95 + Math.max(0, k - 100) * 0.85, go: "sendgrid" },
        { name: "Postmark", mo: k <= 10 ? 15 : (k <= 50 ? 55 : 115 + Math.max(0, k - 125) * 1.20), go: "postmark" },
        { name: "Loops.so (SaaS Lifecycle)", mo: k <= 25 ? 49 : 99 + Math.max(0, k - 100) * 0.80, go: "loops" }
      ].map(function(x) { return { name: x.name, per1k: x.mo / k, mo: x.mo, yr: x.mo * 12, go: x.go }; })
       .sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Email Provider', '$/1k emails', 'Est. Monthly', 'Est. Annual'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, '$' + r.per1k.toFixed(2), '$' + r.mo.toFixed(2) + '/mo', '$' + r.yr.toFixed(0) + '/yr']; });
      history.replaceState(null, '', location.pathname + '?k=' + k);
      document.getElementById('email-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('email-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.per1k.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.yr.toFixed(0) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcEmail();`;
  } else if (isObs) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 11 · LLM OBSERVABILITY &amp; EVALS BENCHMARK]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "LLM Observability & Tracing Cost Calculator" : "LLM 可观测性与 Tracing 月度账单计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "MONTHLY TRACES (K)" : "每月 Trace 条数（千条）"}</label>
            <input id="o-k" type="number" min="10" step="50" value="500" class="text-input" style="width:100%;" oninput="window._calcObs()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "TEAM SEATS" : "团队席位数"}</label>
            <input id="o-seats" type="number" min="1" step="1" value="4" class="text-input" style="width:100%;" oninput="window._calcObs()" />
          </div>
        </div>
        <div id="obs-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">PLATFORM</th>
                <th style="padding:8px 6px;">BASE + SEATS</th>
                <th style="padding:8px 6px;">TRACE OVERAGES</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="obs-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('k')) document.getElementById('o-k').value = p.get('k');
      if (p.get('s')) document.getElementById('o-seats').value = p.get('s');
    })();
    window._calcObs = function() {
      var k = Math.max(10, parseFloat(document.getElementById('o-k').value) || 100);
      var s = Math.max(1, parseInt(document.getElementById('o-seats').value, 10) || 1);
      var rows = [
        { name: "Helicone Pro", base: 20 * s, over: Math.max(0, k - 100) * 0.025, go: "helicone" },
        { name: "Langfuse Cloud Core", base: 59, over: Math.max(0, k - 100) * 0.08, go: "langfuse" },
        { name: "Datadog LLM Obs", base: 30, over: k * 0.25, go: "datadog" },
        { name: "Braintrust Pro", base: 249, over: Math.max(0, k - 1000) * 0.15, go: "braintrust" },
        { name: "LangSmith Plus", base: 39 * s, over: Math.max(0, k - 10) * 0.50, go: "langsmith" }
      ].map(function(x) { return { name: x.name, base: x.base, over: x.over, mo: x.base + x.over, go: x.go }; })
       .sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Platform', 'Base + Seats', 'Trace Overages', 'Est. Monthly'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, '$' + r.base.toFixed(2), '$' + r.over.toFixed(2), '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?k=' + k + '&s=' + s);
      document.getElementById('obs-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('obs-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.base.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.over.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcObs();`;
  } else if (isAuth) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 12 · SAAS AUTH &amp; MAU SCALING BENCHMARK]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "SaaS Auth & MAU Cost Calculator" : "SaaS 认证与 MAU 月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "MONTHLY ACTIVE USERS (K)" : "月活用户数 MAU（千人）"}</label>
            <input id="a-mau" type="number" min="1" step="10" value="80" class="text-input" style="width:100%;" oninput="window._calcAuth()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "ENTERPRISE SSO CONNECTIONS" : "企业 SSO 连接数"}</label>
            <input id="a-sso" type="number" min="0" step="1" value="1" class="text-input" style="width:100%;" oninput="window._calcAuth()" />
          </div>
        </div>
        <div id="auth-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">AUTH PROVIDER</th>
                <th style="padding:8px 6px;">BASE + SSO</th>
                <th style="padding:8px 6px;">MAU OVERAGES</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="auth-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('mau')) document.getElementById('a-mau').value = p.get('mau');
      if (p.get('sso')) document.getElementById('a-sso').value = p.get('sso');
    })();
    window._calcAuth = function() {
      var mauK = Math.max(1, parseFloat(document.getElementById('a-mau').value) || 10);
      var sso = Math.max(0, parseInt(document.getElementById('a-sso').value, 10) || 0);
      var rows = [
        { name: "Better Auth (Workers + D1)", base: 5, over: 0, go: "betterauth" },
        { name: "Supabase Auth (Pro)", base: 25, over: Math.max(0, mauK - 100) * 3.25, go: "supabase" },
        { name: "WorkOS AuthKit", base: sso * 125, over: Math.max(0, mauK - 1000) * 2.50, go: "workos" },
        { name: "Auth0 Essentials / Pro", base: 35 + sso * 150, over: Math.max(0, mauK - 1) * 7.00, go: "auth0" },
        { name: "Clerk Pro", base: 25 + sso * 75, over: Math.max(0, mauK - 10) * 20.00, go: "clerk" }
      ].map(function(x) { return { name: x.name, base: x.base, over: x.over, mo: x.base + x.over, go: x.go }; })
       .sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Auth Provider', 'Base + SSO', 'MAU Overages', 'Est. Monthly'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, '$' + r.base.toFixed(2), '$' + r.over.toFixed(2), '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?mau=' + mauK + '&sso=' + sso);
      document.getElementById('auth-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('auth-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.base.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.over.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcAuth();`;
  } else if (isWorkflow) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 13 · DURABLE WORKFLOWS &amp; AI AGENT QUEUES]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "AI Workflow & Queue Cost Calculator" : "AI 工作流与队列月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "WORKFLOW STEPS / MONTH (M)" : "每月工作流步骤数（百万次）"}</label>
            <input id="w-runs" type="number" min="0.5" step="1" value="8" class="text-input" style="width:100%;" oninput="window._calcWf()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "AVG COMPUTE SECONDS / RUN" : "单次平均计算秒数"}</label>
            <input id="w-sec" type="number" min="1" step="5" value="25" class="text-input" style="width:100%;" oninput="window._calcWf()" />
          </div>
        </div>
        <div id="wf-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">WORKFLOW ENGINE</th>
                <th style="padding:8px 6px;">BASE PLAN</th>
                <th style="padding:8px 6px;">STEP / COMPUTE</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="wf-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('runs')) document.getElementById('w-runs').value = p.get('runs');
      if (p.get('sec')) document.getElementById('w-sec').value = p.get('sec');
    })();
    window._calcWf = function() {
      var runsM = Math.max(0.5, parseFloat(document.getElementById('w-runs').value) || 1);
      var sec = Math.max(1, parseFloat(document.getElementById('w-sec').value) || 5);
      var rows = [
        { name: "Cloudflare Workflows + Queues", base: 5, over: Math.max(0, runsM - 1) * 0.40, go: "cloudflare" },
        { name: "Upstash QStash (Pay-as-you-go)", base: 0, over: runsM * 10, go: "qstash" },
        { name: "Inngest Pro (5M steps incl.)", base: 75, over: Math.max(0, runsM - 5) * 5.00, go: "inngest" },
        { name: "Trigger.dev Pro (Compute credit)", base: 50, over: Math.max(0, runsM * sec * 0.60 - 50), go: "triggerdev" },
        { name: "Temporal Cloud (Actions)", base: 100, over: runsM * 25.00, go: "temporal" }
      ].map(function(x) { return { name: x.name, base: x.base, over: x.over, mo: x.base + x.over, go: x.go }; })
       .sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Workflow Engine', 'Base Plan', 'Step / Compute', 'Est. Monthly'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, '$' + r.base.toFixed(2), '$' + r.over.toFixed(2), '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?runs=' + runsM + '&sec=' + sec);
      document.getElementById('wf-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('wf-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.base.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.over.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcWf();`;
  } else if (isCicd) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 14 · CI/CD CLOUD RUNNERS &amp; BUILD MINUTES]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "CI/CD Runner Cost Calculator" : "CI/CD 构建分钟月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "BUILD MINUTES / MONTH (K)" : "每月 CI 构建分钟（千分钟）"}</label>
            <input id="c-mins" type="number" min="1" step="5" value="25" class="text-input" style="width:100%;" oninput="window._calcCicd()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "RUNNER VCPU TIER" : "Runner vCPU 规格"}</label>
            <select id="c-cpu" class="text-input" style="width:100%;" onchange="window._calcCicd()">
              <option value="4" selected>4 vCPU (Standard SaaS)</option>
              <option value="8">8 vCPU (Docker / Monorepo)</option>
              <option value="16">16 vCPU (Heavy Rust / C++)</option>
            </select>
          </div>
        </div>
        <div id="cicd-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">CI RUNNER</th>
                <th style="padding:8px 6px;">BASE PLAN</th>
                <th style="padding:8px 6px;">BUILD MINUTES</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="cicd-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('mins')) document.getElementById('c-mins').value = p.get('mins');
      if (p.get('cpu')) document.getElementById('c-cpu').value = p.get('cpu');
    })();
    window._calcCicd = function() {
      var minsK = Math.max(1, parseFloat(document.getElementById('c-mins').value) || 10);
      var cpu = parseInt(document.getElementById('c-cpu').value, 10) || 4;
      var mult = cpu === 16 ? 4 : (cpu === 8 ? 2 : 1);
      var rows = [
        { name: "BuildJet (" + cpu + " vCPU)", base: 0, over: minsK * 1000 * 0.008 * mult, go: "buildjet" },
        { name: "Blacksmith (" + cpu + " vCPU)", base: 0, over: Math.max(0, minsK - 3) * 1000 * 0.008 * mult, go: "blacksmith" },
        { name: "Depot Runners (" + cpu + " vCPU)", base: 20, over: minsK * 1000 * 0.008 * mult, go: "depot" },
        { name: "GitHub Actions (" + cpu + "-core)", base: 0, over: minsK * 1000 * 0.016 * mult, go: "githubactions" },
        { name: "GitLab SaaS Runners", base: 29, over: minsK * 10 * mult, go: "gitlab" }
      ].map(function(x) { return { name: x.name, base: x.base, over: x.over, mo: x.base + x.over, go: x.go }; })
       .sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['CI Runner', 'Base Plan', 'Build Minutes', 'Est. Monthly'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, '$' + r.base.toFixed(2), '$' + r.over.toFixed(2), '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?mins=' + minsK + '&cpu=' + cpu);
      document.getElementById('cicd-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('cicd-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.base.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.over.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcCicd();`;
  } else if (isStorage) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 15 · OBJECT STORAGE &amp; ZERO-EGRESS BENCHMARK]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "Object Storage & Egress Cost Calculator" : "对象存储与出站流量月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "STORED DATA (TB)" : "对象存储容量（TB）"}</label>
            <input id="s-tb" type="number" min="0.1" step="1" value="2" class="text-input" style="width:100%;" oninput="window._calcStorage()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "PUBLIC EGRESS / MONTH (TB)" : "每月公网出站流量（TB）"}</label>
            <input id="s-eg" type="number" min="0" step="1" value="10" class="text-input" style="width:100%;" oninput="window._calcStorage()" />
          </div>
        </div>
        <div id="st-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">STORAGE PROVIDER</th>
                <th style="padding:8px 6px;">STORAGE</th>
                <th style="padding:8px 6px;">EGRESS TAX</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="st-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('tb')) document.getElementById('s-tb').value = p.get('tb');
      if (p.get('eg')) document.getElementById('s-eg').value = p.get('eg');
    })();
    window._calcStorage = function() {
      var tb = Math.max(0.1, parseFloat(document.getElementById('s-tb').value) || 1);
      var eg = Math.max(0, parseFloat(document.getElementById('s-eg').value) || 0);
      var gb = tb * 1000;
      var egGb = eg * 1000;
      var rows = [
        { name: "Cloudflare R2", st: Math.max(0, gb - 10) * 0.015, bw: 0, go: "r2" },
        { name: "Backblaze B2", st: gb * 0.006, bw: Math.max(0, egGb - gb * 3) * 0.01, go: "b2" },
        { name: "Bunny Storage + CDN", st: gb * 0.01, bw: egGb * 0.01, go: "bunny" },
        { name: "Wasabi Hot Cloud", st: Math.max(1000, gb) * 0.00699, bw: Math.max(0, egGb - gb) * 0.04, go: "wasabi" },
        { name: "AWS S3 Standard", st: gb * 0.023, bw: egGb * 0.09, go: "s3" }
      ].map(function(x) { return { name: x.name, st: x.st, bw: x.bw, mo: x.st + x.bw, go: x.go }; })
       .sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Provider', 'Storage', 'Egress Tax', 'Est. Monthly'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, '$' + r.st.toFixed(2), '$' + r.bw.toFixed(2), '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?tb=' + tb + '&eg=' + eg);
      document.getElementById('st-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('st-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.st.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.bw.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcStorage();`;
  } else if (isPay) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 16 · SAAS PAYMENTS &amp; MERCHANT OF RECORD FEES]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "SaaS Payments & MoR Fee Calculator" : "SaaS 收款与 MoR 手续费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "MONTHLY REVENUE MRR ($K)" : "每月营收 MRR（千美元）"}</label>
            <input id="p-rev" type="number" min="1" step="5" value="15" class="text-input" style="width:100%;" oninput="window._calcPay()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "AVG ORDER VALUE ($)" : "平均客单价 AOV（美元）"}</label>
            <input id="p-aov" type="number" min="5" step="5" value="29" class="text-input" style="width:100%;" oninput="window._calcPay()" />
          </div>
        </div>
        <div id="pay-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">PAYMENT / MOR</th>
                <th style="padding:8px 6px;">PCT FEE</th>
                <th style="padding:8px 6px;">PER-TXN FEE</th>
                <th style="padding:8px 6px;">TOTAL FEES</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="pay-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('rev')) document.getElementById('p-rev').value = p.get('rev');
      if (p.get('aov')) document.getElementById('p-aov').value = p.get('aov');
    })();
    window._calcPay = function() {
      var revK = Math.max(1, parseFloat(document.getElementById('p-rev').value) || 10);
      var aov = Math.max(5, parseFloat(document.getElementById('p-aov').value) || 29);
      var rev = revK * 1000;
      var txns = rev / aov;
      var rows = [
        { name: "Stripe + Billing (No MoR)", pct: rev * 0.036, txn: txns * 0.30, go: "stripe" },
        { name: "Creem.io (Global MoR)", pct: rev * 0.039, txn: txns * 0.40, go: "creem" },
        { name: "Polar.sh (Developer MoR)", pct: rev * 0.040, txn: txns * 0.40, go: "polar" },
        { name: "Paddle Billing (B2B MoR)", pct: rev * 0.050, txn: txns * 0.50, go: "paddle" },
        { name: "Lemon Squeezy (MoR + Intl)", pct: rev * 0.055, txn: txns * 0.50, go: "lemonsqueezy" }
      ].map(function(x) { return { name: x.name, pct: x.pct, txn: x.txn, mo: x.pct + x.txn, go: x.go }; })
       .sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Gateway / MoR', 'Pct Fee', 'Per-Txn Fee', 'Total Monthly Fees'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, '$' + r.pct.toFixed(2), '$' + r.txn.toFixed(2), '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?rev=' + revK + '&aov=' + aov);
      document.getElementById('pay-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST FEES: " : "最低手续费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('pay-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.pct.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.txn.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcPay();`;
  } else if (isRealtime) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 17 · REALTIME WEBSOCKETS &amp; PUB/SUB SCALING]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "WebSocket & Realtime Pub/Sub Cost Calculator" : "实时 WebSocket 与 Pub/Sub 月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "PEAK CONCURRENT CONNECTIONS (K)" : "峰值并发连接数（千连接）"}</label>
            <input id="r-conn" type="number" min="0.5" step="1" value="5" class="text-input" style="width:100%;" oninput="window._calcRt()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "MESSAGES / MONTH (MILLIONS)" : "每月实时消息量（百万条）"}</label>
            <input id="r-msg" type="number" min="1" step="10" value="50" class="text-input" style="width:100%;" oninput="window._calcRt()" />
          </div>
        </div>
        <div id="rt-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">REALTIME ENGINE</th>
                <th style="padding:8px 6px;">CONN TIER</th>
                <th style="padding:8px 6px;">MESSAGE COST</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="rt-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('conn')) document.getElementById('r-conn').value = p.get('conn');
      if (p.get('msg')) document.getElementById('r-msg').value = p.get('msg');
    })();
    window._calcRt = function() {
      var connK = Math.max(0.5, parseFloat(document.getElementById('r-conn').value) || 2);
      var msgM = Math.max(1, parseFloat(document.getElementById('r-msg').value) || 10);
      var rows = [
        { name: "Cloudflare Durable Objects (WS Hibernation)", conn: 5, msg: msgM * 0.15, go: "cloudflare" },
        { name: "Supabase Realtime (Pro)", conn: 25 + Math.max(0, connK - 0.5) * 10, msg: Math.max(0, msgM - 5) * 2.50, go: "supabase" },
        { name: "Ably Realtime", conn: 29, msg: msgM * 2.50, go: "ably" },
        { name: "Liveblocks (Multiplayer)", conn: 99 + Math.max(0, connK - 2) * 35, msg: msgM * 1.00, go: "liveblocks" },
        { name: "Pusher Channels", conn: connK <= 0.5 ? 49 : (connK <= 2 ? 99 : (connK <= 10 ? 299 : 499)), msg: Math.max(0, msgM - 30) * 3.00, go: "pusher" }
      ].map(function(x) { return { name: x.name, conn: x.conn, msg: x.msg, mo: x.conn + x.msg, go: x.go }; })
       .sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Realtime Engine', 'Connection Tier', 'Message Cost', 'Est. Monthly'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, '$' + r.conn.toFixed(2), '$' + r.msg.toFixed(2), '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?conn=' + connK + '&msg=' + msgM);
      document.getElementById('rt-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('rt-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.conn.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.msg.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcRt();`;
  } else if (isFlags) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 18 · FEATURE FLAGS &amp; EXPERIMENTATION]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "Feature Flag & A/B Testing Cost Calculator" : "Feature Flag 特性开关与 A/B 实验月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "CLIENT MAU (THOUSANDS)" : "客户端月活用户 MAU（千人）"}</label>
            <input id="f-mau" type="number" min="1" step="10" value="50" class="text-input" style="width:100%;" oninput="window._calcFlags()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "TEAM SEATS" : "研发与产品席位数"}</label>
            <input id="f-seats" type="number" min="1" step="2" value="8" class="text-input" style="width:100%;" oninput="window._calcFlags()" />
          </div>
        </div>
        <div id="fl-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">FLAG PLATFORM</th>
                <th style="padding:8px 6px;">SEAT BASE</th>
                <th style="padding:8px 6px;">MAU / REQ</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="fl-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('mau')) document.getElementById('f-mau').value = p.get('mau');
      if (p.get('seats')) document.getElementById('f-seats').value = p.get('seats');
    })();
    window._calcFlags = function() {
      var mauK = Math.max(1, parseFloat(document.getElementById('f-mau').value) || 20);
      var seats = Math.max(1, parseInt(document.getElementById('f-seats').value, 10) || 5);
      var reqM = mauK * 0.05;
      var rows = [
        { name: "GrowthBook Cloud", base: seats * 20, over: 0, go: "growthbook" },
        { name: "PostHog Feature Flags", base: 0, over: Math.max(0, reqM - 1) * 100, go: "posthog" },
        { name: "Statsig Pro", base: 150, over: Math.max(0, reqM - 2) * 35, go: "statsig" },
        { name: "Flagsmith Scale-Up", base: 45, over: Math.max(0, reqM - 1) * 80, go: "flagsmith" },
        { name: "LaunchDarkly Foundation", base: seats * 12, over: Math.max(0, mauK - 1) * 10, go: "launchdarkly" }
      ].map(function(x) { return { name: x.name, base: x.base, over: x.over, mo: x.base + x.over, go: x.go }; })
       .sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Flag Platform', 'Seat Base', 'MAU / Req', 'Est. Monthly'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, '$' + r.base.toFixed(2), '$' + r.over.toFixed(2), '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?mau=' + mauK + '&seats=' + seats);
      document.getElementById('fl-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('fl-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.base.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.over.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcFlags();`;
  } else if (isErr) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 19 · ERROR TRACKING, LOGS &amp; APM]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "Error Tracking & Logs APM Cost Calculator" : "错误追踪与日志 APM 月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "ERROR EVENTS / MONTH (K)" : "每月错误事件数（千条）"}</label>
            <input id="e-evt" type="number" min="10" step="50" value="250" class="text-input" style="width:100%;" oninput="window._calcErr()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "LOGS & TRACES INGESTED (GB/MO)" : "每月日志与链路采集（GB）"}</label>
            <input id="e-gb" type="number" min="5" step="10" value="100" class="text-input" style="width:100%;" oninput="window._calcErr()" />
          </div>
        </div>
        <div id="err-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">APM / ERROR TOOL</th>
                <th style="padding:8px 6px;">BASE PLAN</th>
                <th style="padding:8px 6px;">VOLUME OVERAGE</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="err-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('evt')) document.getElementById('e-evt').value = p.get('evt');
      if (p.get('gb')) document.getElementById('e-gb').value = p.get('gb');
    })();
    window._calcErr = function() {
      var evtK = Math.max(10, parseFloat(document.getElementById('e-evt').value) || 100);
      var gb = Math.max(5, parseFloat(document.getElementById('e-gb').value) || 50);
      var rows = [
        { name: "GlitchTip Cloud", base: 15, over: Math.max(0, evtK - 100) * 0.15, go: "glitchtip" },
        { name: "LogBrew (EU + Hosted MCP)", base: 19, over: Math.max(0, gb - 50) * 0.30, go: "logbrew" },
        { name: "Better Stack Logs + Errors", base: 25, over: Math.max(0, gb - 30) * 0.50, go: "betterstack" },
        { name: "Sentry Team", base: 26, over: Math.max(0, evtK - 50) * 0.36 + Math.max(0, gb - 20) * 0.40, go: "sentry" },
        { name: "Datadog APM + Logs (3 hosts)", base: 93, over: gb * 1.80, go: "datadog" }
      ].map(function(x) { return { name: x.name, base: x.base, over: x.over, mo: x.base + x.over, go: x.go }; })
       .sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['APM / Error Tool', 'Base Plan', 'Volume Overage', 'Est. Monthly'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, '$' + r.base.toFixed(2), '$' + r.over.toFixed(2), '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?evt=' + evtK + '&gb=' + gb);
      document.getElementById('err-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('err-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.base.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.over.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcErr();`;
  } else if (isAiSearch) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 20 · AI WEB SEARCH &amp; RAG GROUNDING API]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "AI Web Search & Grounding API Cost Calculator" : "AI 搜索与联网 RAG API 月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "SEARCH QUERIES / MONTH (K)" : "每月 AI 联网检索次数（千次）"}</label>
            <input id="as-q" type="number" min="1" step="10" value="50" class="text-input" style="width:100%;" oninput="window._calcAiSearch()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "DEEP CONTENT / EXTRACTION" : "深度正文提取模式"}</label>
            <select id="as-mode" class="text-input" style="width:100%;" onchange="window._calcAiSearch()">
              <option value="1" selected>Standard Snippets (1x)</option>
              <option value="2">Full Markdown + Highlights (2x)</option>
            </select>
          </div>
        </div>
        <div id="as-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">SEARCH API</th>
                <th style="padding:8px 6px;">PER 1K QUERIES</th>
                <th style="padding:8px 6px;">FREE TIER</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="as-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('q')) document.getElementById('as-q').value = p.get('q');
      if (p.get('mode')) document.getElementById('as-mode').value = p.get('mode');
    })();
    window._calcAiSearch = function() {
      var qK = Math.max(1, parseFloat(document.getElementById('as-q').value) || 20);
      var mult = parseInt(document.getElementById('as-mode').value, 10) || 1;
      var rows = [
        { name: "Serper.dev (Google SERP)", rate: 1.00, free: 2.5, mo: Math.max(0, qK - 2.5) * 1.00, go: "serper" },
        { name: "Brave Search API", rate: 3.00, free: 2, mo: Math.max(0, qK - 2) * 3.00, go: "bravesearch" },
        { name: "Exa.ai (Neural Search)", rate: 5.00 * mult, free: 1, mo: Math.max(0, qK - 1) * 5.00 * mult, go: "exa" },
        { name: "Perplexity Sonar API", rate: 5.00 + 2.00 * mult, free: 0, mo: qK * (5.00 + 2.00 * mult), go: "perplexity" },
        { name: "Tavily Search API", rate: 8.00 * mult, free: 1, mo: Math.max(0, qK - 1) * 8.00 * mult, go: "tavily" }
      ].sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Search API', 'Per 1k Queries', 'Free Tier (k)', 'Est. Monthly'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, '$' + r.rate.toFixed(2), r.free + 'k', '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?q=' + qK + '&mode=' + mult);
      document.getElementById('as-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('as-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.rate.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">' + r.free + 'k/mo</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcAiSearch();`;
  } else if (isSandbox) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 21 · AI AGENT CLOUD SANDBOXES]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "AI Agent Cloud Sandbox Cost Calculator" : "AI Agent 云沙盒与代码执行月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "SANDBOX RUNS / MONTH (K)" : "每月沙盒运行次数（千次）"}</label>
            <input id="sb-runs" type="number" min="1" step="5" value="25" class="text-input" style="width:100%;" oninput="window._calcSandbox()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "AVG RUNTIME (SECONDS)" : "单次平均运行时长（秒）"}</label>
            <input id="sb-sec" type="number" min="1" step="5" value="30" class="text-input" style="width:100%;" oninput="window._calcSandbox()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "VCPU / RAM TIER" : "沙盒 vCPU 规格"}</label>
            <select id="sb-vcpu" class="text-input" style="width:100%;" onchange="window._calcSandbox()">
              <option value="1">1 vCPU / 1GB RAM</option>
              <option value="2" selected>2 vCPU / 2GB RAM</option>
              <option value="4">4 vCPU / 4GB RAM</option>
            </select>
          </div>
        </div>
        <div id="sb-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">SANDBOX PROVIDER</th>
                <th style="padding:8px 6px;">COMPUTE RATE</th>
                <th style="padding:8px 6px;">FREE CREDIT</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="sb-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('runs')) document.getElementById('sb-runs').value = p.get('runs');
      if (p.get('sec')) document.getElementById('sb-sec').value = p.get('sec');
      if (p.get('vcpu')) document.getElementById('sb-vcpu').value = p.get('vcpu');
    })();
    window._calcSandbox = function() {
      var runsK = Math.max(1, parseFloat(document.getElementById('sb-runs').value) || 25);
      var sec = Math.max(1, parseFloat(document.getElementById('sb-sec').value) || 30);
      var vcpu = parseInt(document.getElementById('sb-vcpu').value, 10) || 2;
      var totalVcpuSec = runsK * 1000 * sec * vcpu;
      var rows = [
        { name: "Cloudflare Sandbox", rate: "$0.000020/vCPU-s", free: "$5 Workers", mo: Math.max(5, totalVcpuSec * 0.000020), go: "cloudflare" },
        { name: "Modal Sandboxes", rate: "$0.000039/vCPU-s", free: "$30/mo credit", mo: Math.max(0, totalVcpuSec * 0.000039 - 30), go: "modal" },
        { name: "Vercel Sandbox (MicroVM)", rate: "$0.128/vCPU-hr", free: "Usage-based", mo: (totalVcpuSec / 3600) * 0.148, go: "vercel" },
        { name: "Daytona Sandboxes", rate: "$0.000046/vCPU-s", free: "$200 trial", mo: totalVcpuSec * 0.000046, go: "daytona" },
        { name: "E2B Cloud Sandboxes", rate: "$0.000050/vCPU-s", free: "$100 credit", mo: totalVcpuSec * 0.000050, go: "e2b" }
      ].sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Sandbox Provider', 'Compute Rate', 'Free Credit', 'Est. Monthly'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, r.rate, r.free, '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?runs=' + runsK + '&sec=' + sec + '&vcpu=' + vcpu);
      document.getElementById('sb-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "TOTAL VCPU-HRS: " : "总计算核时：")} + '<strong>' + (totalVcpuSec / 3600).toFixed(1) + ' vCPU-hr</strong>';
      document.getElementById('sb-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">' + r.rate + '</td>' +
          '<td style="padding:8px 6px;">' + r.free + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcSandbox();`;
  } else if (isGateway) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 22 · AI GATEWAY &amp; LLM PROXY OVERHEAD]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "AI Gateway & LLM Proxy Cost Calculator" : "AI API 网关与 Token 中转月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "GATEWAY REQUESTS / MONTH (M)" : "每月网关转发请求量（百万次）"}</label>
            <input id="gw-req" type="number" min="0.1" step="1" value="5" class="text-input" style="width:100%;" oninput="window._calcGateway()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "MONTHLY LLM TOKEN SPEND ($)" : "每月模型 Token 采购额（美元）"}</label>
            <input id="gw-spend" type="number" min="50" step="100" value="1500" class="text-input" style="width:100%;" oninput="window._calcGateway()" />
          </div>
        </div>
        <div id="gw-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">GATEWAY / PROXY</th>
                <th style="padding:8px 6px;">PLATFORM / MARKUP</th>
                <th style="padding:8px 6px;">GATEWAY OVERHEAD</th>
                <th style="padding:8px 6px;">OFFICIAL LINK</th>
              </tr>
            </thead>
            <tbody id="gw-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('req')) document.getElementById('gw-req').value = p.get('req');
      if (p.get('spend')) document.getElementById('gw-spend').value = p.get('spend');
    })();
    window._calcGateway = function() {
      var reqM = Math.max(0.1, parseFloat(document.getElementById('gw-req').value) || 5);
      var spend = Math.max(0, parseFloat(document.getElementById('gw-spend').value) || 1500);
      var rows = [
        { name: "ai-panel (Self-Hosted MIT)", rule: "$0 relay · Go+Docker", mo: 0, go: "aipanel" },
        { name: "Cloudflare AI Gateway", rule: "$0 core · Workers $5+", mo: reqM > 1 ? 5 : 0, go: "cloudflare" },
        { name: "Helicone AI Gateway", rule: "$20/mo + $0.05/10k req", mo: reqM <= 0.1 ? 0 : 20 + Math.max(0, reqM * 100 - 10) * 0.05, go: "helicone" },
        { name: "Portkey AI Gateway", rule: "$49/mo Pro + req tier", mo: reqM <= 0.1 ? 0 : 49 + Math.max(0, reqM - 1) * 15, go: "portkey" },
        { name: "OpenRouter", rule: "5.5% credit fee", mo: Math.max(0.80, spend * 0.055), go: "openrouter" }
      ].sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Gateway / Proxy', 'Platform / Markup', 'Gateway Overhead'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, r.rule, '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?req=' + reqM + '&spend=' + spend);
      document.getElementById('gw-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST OVERHEAD: " : "最低网关附加费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('gw-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">' + r.rule + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcGateway();`;
  } else if (isRedis) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 23 · SERVERLESS REDIS &amp; EDGE KV]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "Serverless Redis & KV Cost Calculator" : "Serverless Redis 与 KV 缓存月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "COMMANDS / MONTH (MILLIONS)" : "每月 Redis/KV 命令数（百万次）"}</label>
            <input id="rd-cmd" type="number" min="1" step="10" value="50" class="text-input" style="width:100%;" oninput="window._calcRedis()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "MEMORY / DATA SIZE (GB)" : "内存 / 数据容量（GB）"}</label>
            <input id="rd-gb" type="number" min="0.5" step="1" value="2" class="text-input" style="width:100%;" oninput="window._calcRedis()" />
          </div>
        </div>
        <div id="rd-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">REDIS / KV STORE</th>
                <th style="padding:8px 6px;">PRICING MODEL</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="rd-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('cmd')) document.getElementById('rd-cmd').value = p.get('cmd');
      if (p.get('gb')) document.getElementById('rd-gb').value = p.get('gb');
    })();
    window._calcRedis = function() {
      var cmdM = Math.max(1, parseFloat(document.getElementById('rd-cmd').value) || 50);
      var gb = Math.max(0.5, parseFloat(document.getElementById('rd-gb').value) || 2);
      var rows = [
        { name: "Cloudflare Workers KV", model: "$5 base + $0.50/M reads", mo: 5 + Math.max(0, cmdM * 0.9 - 10) * 0.5 + Math.max(0, cmdM * 0.1 - 1) * 5 + Math.max(0, gb - 1) * 0.5, go: "cloudflare" },
        { name: "Redis Cloud (Managed)", model: "Flat RAM GB (no cmd fee)", mo: gb <= 1 ? 7 : Math.ceil(gb) * 10, go: "rediscloud" },
        { name: "Momento Cache", model: "$0.50/GB xfer (50GB free)", mo: Math.max(0, cmdM * 0.8 - 50) * 0.5, go: "momento" },
        { name: "Dragonfly Cloud", model: "$49 base + RAM tier", mo: gb <= 5 ? 49 : 49 + (gb - 5) * 12, go: "dragonfly" },
        { name: "Upstash Redis", model: "$0.20/100k cmds + $0.25/GB", mo: Math.max(0, cmdM - 0.5) * 2.0 + gb * 0.25, go: "upstash" }
      ].sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['Redis / KV Store', 'Pricing Model', 'Est. Monthly'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, r.model, '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?cmd=' + cmdM + '&gb=' + gb);
      document.getElementById('rd-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('rd-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">' + r.model + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcRedis();`;
  } else if (isCdn) {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 24 · CDN EGRESS &amp; EDGE WAF]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "CDN Bandwidth & WAF Cost Calculator" : "CDN 加速与 WAF 安全月费计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "EDGE EGRESS / MONTH (TB)" : "每月边缘出站流量（TB）"}</label>
            <input id="cdn-tb" type="number" min="0.5" step="1" value="5" class="text-input" style="width:100%;" oninput="window._calcCdn()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "HTTPS REQUESTS / MONTH (M)" : "每月 HTTPS 请求量（百万次）"}</label>
            <input id="cdn-req" type="number" min="1" step="10" value="50" class="text-input" style="width:100%;" oninput="window._calcCdn()" />
          </div>
        </div>
        <div id="cdn-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">CDN / EDGE</th>
                <th style="padding:8px 6px;">EGRESS RATE</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PRICING</th>
              </tr>
            </thead>
            <tbody id="cdn-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('tb')) document.getElementById('cdn-tb').value = p.get('tb');
      if (p.get('req')) document.getElementById('cdn-req').value = p.get('req');
    })();
    window._calcCdn = function() {
      var tb = Math.max(0.5, parseFloat(document.getElementById('cdn-tb').value) || 5);
      var reqM = Math.max(1, parseFloat(document.getElementById('cdn-req').value) || 50);
      var gb = tb * 1024;
      var rows = [
        { name: "Cloudflare Pro (WAF)", rate: "$0/GB unmetered + $20", mo: 20, go: "cloudflare" },
        { name: "Bunny CDN (Standard)", rate: "$0.01/GB (EU/NA)", mo: Math.max(1, gb * 0.01), go: "bunny" },
        { name: "AWS CloudFront", rate: "$0.085/GB + $0.01/10k req", mo: Math.max(0, tb - 1) * 1024 * 0.085 + Math.max(0, reqM - 10) * 1.0, go: "cloudfront" },
        { name: "Fastly Edge", rate: "$0.12/GB ($50 min)", mo: Math.max(50, gb * 0.12 + reqM * 0.75), go: "fastly" },
        { name: "Vercel Edge Network", rate: "$20 Pro + $0.15/GB (>1TB)", mo: 20 + Math.max(0, tb - 1) * 1024 * 0.15 + Math.max(0, reqM - 10) * 0.6, go: "vercel" }
      ].sort(function(a, b) { return a.mo - b.mo; });
      window._lastCalcHeaders = ['CDN / Edge', 'Egress Rate', 'Est. Monthly'];
      window._lastCalcRows = rows.map(function(r) { return [r.name, r.rate, '$' + r.mo.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?tb=' + tb + '&req=' + reqM);
      document.getElementById('cdn-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + rows[0].name + ' ($' + rows[0].mo.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (rows[rows.length - 1].mo - rows[0].mo).toFixed(2) + '/mo</strong>';
      document.getElementById('cdn-rows').innerHTML = rows.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">' + r.rate + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.mo.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener nofollow sponsored" class="nav-btn">Pricing ↗</a></td>' +
        '</tr>';
      }).join('');
    };
    window._calcCdn();`;
  } else {
    bodyHtml = `
      <div style="margin-bottom:20px;">
        <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CALCULATOR 02 · MONTHLY INFRASTRUCTURE BILL]</div>
        <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3.2vw,2.4rem);margin-bottom:8px;">${isEn ? "Serverless & Cloud Hosting Cost Calculator" : "Serverless 与云托管月度账单计算器"}</h1>
        <p style="font-size:0.94rem;color:#3A3834;max-width:74ch;">${escapeXml(desc)}</p>
      </div>
      <section class="workbench" style="padding:22px;margin-bottom:20px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:16px;">
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "MONTHLY REQUESTS (MILLIONS)" : "每月请求量（百万次）"}</label>
            <input id="h-req" type="number" min="0.1" step="1" value="10" class="text-input" style="width:100%;" oninput="window._calcHost()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "EGRESS BANDWIDTH (GB/MO)" : "出站流量（GB/月）"}</label>
            <input id="h-gb" type="number" min="1" step="50" value="1200" class="text-input" style="width:100%;" oninput="window._calcHost()" />
          </div>
          <div>
            <label style="display:block;font-family:var(--mono);font-size:0.74rem;font-weight:700;margin-bottom:4px;">${isEn ? "TEAM SEATS" : "团队席位数"}</label>
            <input id="h-seats" type="number" min="1" step="1" value="2" class="text-input" style="width:100%;" oninput="window._calcHost()" />
          </div>
        </div>
        <div id="host-summary" style="padding:10px 12px;background:#F5F2EB;border:1px solid #161614;font-family:var(--mono);font-size:0.8rem;margin-bottom:14px;"></div>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-family:var(--mono);font-size:0.8rem;">
            <thead>
              <tr style="border-bottom:2px solid #161614;text-align:left;">
                <th style="padding:8px 6px;">PROVIDER</th>
                <th style="padding:8px 6px;">BASE + SEATS</th>
                <th style="padding:8px 6px;">OVERAGES (REQ + EGRESS)</th>
                <th style="padding:8px 6px;">EST. MONTHLY</th>
                <th style="padding:8px 6px;">OFFICIAL PLAN</th>
              </tr>
            </thead>
            <tbody id="host-rows"></tbody>
          </table>
        </div>
      </section>`;
    scriptHtml = `
    window._calcHost = function() {
      var reqM = Math.max(0, parseFloat(document.getElementById('h-req').value) || 0);
      var gb = Math.max(0, parseFloat(document.getElementById('h-gb').value) || 0);
      var seats = Math.max(1, parseInt(document.getElementById('h-seats').value, 10) || 1);
      var items = [
        { name: "Cloudflare Workers Paid", base: 5, over: Math.max(0, reqM - 10) * 0.30, go: "cloudflare" },
        { name: "Fly.io (2x shared-1x + egress)", base: 10, over: Math.max(0, gb - 100) * 0.02, go: "flyio" },
        { name: "Railway Pro", base: 20 * seats, over: gb * 0.05, go: "railway" },
        { name: "Render Team", base: 19 * seats + 7, over: Math.max(0, gb - 500) * 0.10, go: "render" },
        { name: "Vercel Pro", base: 20 * seats, over: Math.max(0, gb - 1000) * 0.15 + Math.max(0, reqM - 10) * 0.60, go: "vercel" }
      ].map(function(x) { return { name: x.name, base: x.base, over: x.over, total: x.base + x.over, go: x.go }; })
       .sort(function(a, b) { return a.total - b.total; });
      document.getElementById('host-summary').innerHTML = ${JSON.stringify(isEn ? "LOWEST BILL: " : "最低月费：")} +
        '<strong>' + items[0].name + ' ($' + items[0].total.toFixed(2) + '/mo)</strong> · ' +
        ${JSON.stringify(isEn ? "SAVES VS HIGHEST: " : "相比最高可省：")} + '<strong>$' + (items[items.length - 1].total - items[0].total).toFixed(2) + '/mo</strong>';
      document.getElementById('host-rows').innerHTML = items.map(function(r) {
        return '<tr style="border-bottom:1px solid #C8C1B4;">' +
          '<td style="padding:8px 6px;font-weight:700;">' + r.name + '</td>' +
          '<td style="padding:8px 6px;">$' + r.base.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;">$' + r.over.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;font-weight:800;">$' + r.total.toFixed(2) + '</td>' +
          '<td style="padding:8px 6px;"><a href="/go/' + r.go + '" target="_blank" rel="noopener" class="nav-btn">View Plan ↗</a></td>' +
        '</tr>';
      }).join('');
      window._lastCalcHeaders = ['Provider', 'Base + Seats', 'Overages', 'Est. Monthly'];
      window._lastCalcRows = items.map(function(r) { return [r.name, '$' + r.base.toFixed(2), '$' + r.over.toFixed(2), '$' + r.total.toFixed(2) + '/mo']; });
      history.replaceState(null, '', location.pathname + '?req=' + reqM + '&gb=' + gb + '&seats=' + seats);
    };
    (function(){
      var p = new URLSearchParams(location.search);
      if (p.get('req')) document.getElementById('h-req').value = p.get('req');
      if (p.get('gb')) document.getElementById('h-gb').value = p.get('gb');
      if (p.get('seats')) document.getElementById('h-seats').value = p.get('seats');
    })();
    window._calcHost();`;
  }

  return `<!DOCTYPE html>
<html lang="${isEn ? "en" : "zh-CN"}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeXml(title)}</title>
  <meta name="description" content="${escapeXml(desc)}" />
  <link rel="canonical" href="${canonical}" />
  <link rel="alternate" hreflang="zh-CN" href="${zhUrl}" />
  <link rel="alternate" hreflang="en" href="${enUrl}" />
  <link rel="alternate" hreflang="x-default" href="${enUrl}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeXml(title)}" />
  <meta property="og:description" content="${escapeXml(desc)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="https://autohorse.top/api/og/default.svg" />
  <link rel="stylesheet" href="/styles.css" />
  <script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: title,
    url: canonical,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    description: desc
  })}</script>
</head>
<body>
  <header class="masthead">
    <div class="container masthead-inner">
      <div class="brand-lockup">
        <a href="${isEn ? "/en" : "/"}" class="brand-wordmark"><span class="brand-mark-dot"></span>AUTOHORSE.TOP</a>
        <span class="issue-meta">COST BENCHMARK · ZERO TELEMETRY</span>
      </div>
      <div class="masthead-right">
        <a href="${isEn ? zhUrl : enUrl}" class="nav-btn">${isEn ? "中文" : "EN"}</a>
        <a href="${isEn ? "/en/calc/llm-api-cost" : "/calc/llm-api-cost"}" class="nav-btn">LLM COST</a>
        <a href="${isEn ? "/en/calc/hosting-cost" : "/calc/hosting-cost"}" class="nav-btn">CLOUD COST</a>
        <a href="${isEn ? "/en/calc/coding-agent-cost" : "/calc/coding-agent-cost"}" class="nav-btn">AGENT COST</a>
        <a href="${isEn ? "/en/calc/rag-vector-cost" : "/calc/rag-vector-cost"}" class="nav-btn">VECTOR DB</a>
        <a href="${isEn ? "/en/calc/gpu-cloud-cost" : "/calc/gpu-cloud-cost"}" class="nav-btn">GPU COST</a>
        <a href="${isEn ? "/en/calc/voice-ai-cost" : "/calc/voice-ai-cost"}" class="nav-btn">VOICE AI</a>
        <a href="${isEn ? "/en/calc/browser-scraping-cost" : "/calc/browser-scraping-cost"}" class="nav-btn">SCRAPING</a>
        <a href="${isEn ? "/en/calc/postgres-db-cost" : "/calc/postgres-db-cost"}" class="nav-btn">POSTGRES DB</a>
        <a href="${isEn ? "/en/calc/media-gen-cost" : "/calc/media-gen-cost"}" class="nav-btn">MEDIA AI</a>
        <a href="${isEn ? "/en/guides" : "/guides"}" class="nav-btn">UTILITIES</a>
      </div>
    </div>
  </header>
  <main class="container" style="padding-top:34px;padding-bottom:48px;">
    ${bodyHtml}
    ${!isHub ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:20px;">
      <button type="button" class="sec-btn" onclick="window._copyCalcLink(this)">${isEn ? "Copy Shareable Estimate Link" : "复制带参数预算链接"}</button>
      <button type="button" class="sec-btn" onclick="window._copyCalcMd(this)">${isEn ? "Copy Markdown Budget Table" : "复制 Markdown 选型对比表"}</button>
      ${COMMERCIAL_VS_PAGES.find((x) => x.calcSlug === slug) ? `<a href="${isEn ? "/en" : ""}/vs/${COMMERCIAL_VS_PAGES.find((x) => x.calcSlug === slug).slug}" class="sec-btn">${isEn ? "Read Side-by-Side Breakdown →" : "查看横评与选型结论 →"}</a>` : ""}
    </div>` : ""}
    ${leadBlock}
  </main>
  <footer class="container">
    <div><strong>AUTOHORSE.TOP</strong> · MIT Open Source · Cloudflare Workers + D1 SQLite</div>
    <div><a href="${isEn ? "/en/calc" : "/calc"}" style="text-decoration:underline;">Cost Calculators</a> · <a href="${isEn ? "/en/guides" : "/guides"}" style="text-decoration:underline;">Utilities (${GUIDE_PAGES.length})</a> · <a href="${isEn ? "/en/tools" : "/tools"}" style="text-decoration:underline;">Tools (36)</a></div>
  </footer>
  <script>
    ${scriptHtml}
    window._copyCalcLink = function(btn) {
      navigator.clipboard.writeText(location.href).then(function() { btn.textContent = 'LINK COPIED ✓'; });
    };
    window._copyCalcMd = function(btn) {
      if (!window._lastCalcRows || !window._lastCalcHeaders) return;
      var h = '| ' + window._lastCalcHeaders.join(' | ') + ' |\n| ' + window._lastCalcHeaders.map(function(){return '---';}).join(' | ') + ' |\n';
      var b = window._lastCalcRows.map(function(r){ return '| ' + r.join(' | ') + ' |'; }).join('\n');
      var md = h + b + '\n\nSource: ' + location.href;
      navigator.clipboard.writeText(md).then(function() { btn.textContent = 'MARKDOWN COPIED ✓'; });
    };
    window._submitLead = function(e, form) {
      e.preventDefault();
      var st = document.getElementById('lead-status');
      st.textContent = 'Submitting...';
      fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead_type: form.elements.lead_type.value,
          email: form.elements.email.value,
          url: form.elements.url.value
        })
      }).then(function(r) { return r.json(); }).then(function(d) {
        st.textContent = d.ok ? ${JSON.stringify(isEn ? "Received ✓ We will follow up via email." : "已收到 ✓ 我们会尽快通过邮件联系你。")} : ('Error: ' + (d.error || 'failed'));
        if (d.ok) form.reset();
      }).catch(function() { st.textContent = 'Network error'; });
      return false;
    };
    fetch("/api/pulse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: location.pathname, ref: document.referrer || new URLSearchParams(location.search).get("utm_source") || "direct" })
    }).catch(() => {});
  </script>${renderWebMcpInitScript()}
</body>
</html>`;
}

async function submitIndexNowUrls(env) {
  const recent = await env.DB.prepare("SELECT id, mode, handle FROM reports ORDER BY created_at DESC LIMIT 30")
    .all()
    .catch(() => ({ results: [] }));
  const urlList = getAllCanonicalUrls(recent.results || []);
  const nowMin = Math.floor(Date.now() / 60000);
  await env.DB.prepare(
    "INSERT INTO site_metrics (key, value) VALUES ('indexnow_last_min', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  ).bind(nowMin).run().catch(() => {});

  const payload = JSON.stringify({
    host: "autohorse.top",
    key: INDEXNOW_KEY,
    keyLocation: `https://autohorse.top/${INDEXNOW_KEY}.txt`,
    urlList
  });
  let resp = await fetch("https://www.bing.com/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: payload
  });
  if (resp.status === 429) {
    resp = await fetch("https://yandex.com/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: payload
    });
  }
  if (resp.ok || resp.status === 202) {
    await env.DB.prepare(
      "INSERT INTO site_metrics (key, value) VALUES ('indexnow_url_count', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    ).bind(urlList.length).run().catch(() => {});
  }
  return { ok: resp.ok || resp.status === 202, status: resp.status, submitted: urlList.length };
}

const MCP_TOOLS_SPEC = [
  {
    name: "generate_uuidv7_ulid",
    title: "Generate or Decode UUIDv7, UUIDv4, and ULID",
    description: "Generate RFC 9562 time-ordered UUIDv7, UUIDv4, or Crockford Base32 ULID identifiers via CSPRNG, or decode the embedded UTC millisecond timestamp from an existing UUIDv7 or ULID.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: ["uuidv7", "uuidv4", "ulid", "decode"], description: "Operation mode: generate uuidv7, uuidv4, ulid, or decode an existing ID." },
        count: { type: "integer", minimum: 1, maximum: 50, description: "Number of IDs to generate (1 to 50, default 5)." },
        id: { type: "string", description: "Existing UUIDv7 or 26-char ULID string when kind is 'decode'." }
      },
      required: ["kind"],
      additionalProperties: false
    },
    annotations: { title: "Generate or Decode UUIDv7/ULID", readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: false }
  },
  {
    name: "clean_tracking_url",
    title: "Parse URL Query Parameters & Strip Trackers",
    description: "Parse any URL into origin, pathname, and decoded query parameter JSON, while stripping utm_*, fbclid, gclid, msclkid, and spm tracking tags.",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Full HTTP/HTTPS URL to inspect and clean." }
      },
      required: ["url"],
      additionalProperties: false
    },
    annotations: { title: "Clean Tracking URL", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "decode_jwt_payload",
    title: "Inspect JWT Header, Payload & Expiration",
    description: "Decode a JSON Web Token (JWT) header and payload via Base64URL without verifying secrets, returning human-readable iat/exp timestamps and expiration status.",
    inputSchema: {
      type: "object",
      properties: {
        token: { type: "string", description: "Compact 3-part or 2-part JWT string (header.payload.signature)." }
      },
      required: ["token"],
      additionalProperties: false
    },
    annotations: { title: "Inspect JWT Payload", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "calculate_automation_roi",
    title: "Calculate XKCD 1205 Automation Payback",
    description: "Compute 5-year total hours saved, net gain after engineering build cost, and break-even days for automating a recurring manual task.",
    inputSchema: {
      type: "object",
      properties: {
        runsPerWeek: { type: "number", minimum: 0.1, maximum: 10000, description: "How many times the manual task runs per week." },
        minutesSavedPerRun: { type: "number", minimum: 0.1, maximum: 1440, description: "Minutes saved each time the task runs." },
        buildHours: { type: "number", minimum: 0.1, maximum: 2000, description: "Hours spent building and testing the automation." }
      },
      required: ["runsPerWeek", "minutesSavedPerRun", "buildHours"],
      additionalProperties: false
    },
    annotations: { title: "Calculate Automation ROI", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "get_github_2026_receipt",
    title: "Get 2026 GitHub Open-Source Spec Receipt",
    description: "Fetch a developer's public 2026 GitHub open-source receipt summary (public repos, total stars, active 2026 repos, top languages, flagship repo, and embeddable SVG card URLs) with zero OAuth.",
    inputSchema: {
      type: "object",
      properties: {
        username: { type: "string", description: "GitHub username (e.g. torvalds or yyx990803)." }
      },
      required: ["username"],
      additionalProperties: false
    },
    annotations: { title: "Get 2026 GitHub Receipt", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true }
  }
];

function genUuidV7Server() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  const ms = BigInt(Date.now());
  b[0] = Number((ms >> 40n) & 0xffn);
  b[1] = Number((ms >> 32n) & 0xffn);
  b[2] = Number((ms >> 24n) & 0xffn);
  b[3] = Number((ms >> 16n) & 0xffn);
  b[4] = Number((ms >> 8n) & 0xffn);
  b[5] = Number(ms & 0xffn);
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function genUlidServer() {
  const C32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  let t = Date.now();
  let ts = "";
  for (let i = 9; i >= 0; i--) {
    ts = C32[t % 32] + ts;
    t = Math.floor(t / 32);
  }
  const r = new Uint8Array(16);
  crypto.getRandomValues(r);
  let rnd = "";
  for (let i = 0; i < 16; i++) rnd += C32[r[i] & 31];
  return ts + rnd;
}

function decodeIdTimestamp(raw) {
  const s = String(raw || "").trim();
  const hex = s.replace(/-/g, "");
  if (/^[0-9a-f]{32}$/i.test(hex) && hex[12] === "7") {
    const ms = Number(BigInt("0x" + hex.slice(0, 12)));
    return { format: "UUIDv7", timestampMs: ms, isoUtc: new Date(ms).toISOString() };
  }
  const C32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  if (/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(s)) {
    let ms = 0;
    for (let i = 0; i < 10; i++) ms = ms * 32 + C32.indexOf(s[i].toUpperCase());
    return { format: "ULID", timestampMs: ms, isoUtc: new Date(ms).toISOString() };
  }
  throw new Error("Input is neither a valid RFC 9562 UUIDv7 nor a 26-char Crockford Base32 ULID.");
}

async function executeMcpTool(name, args, env) {
  const a = args || {};
  if (name === "generate_uuidv7_ulid") {
    if (a.kind === "decode") return decodeIdTimestamp(a.id);
    const n = Math.min(50, Math.max(1, Number(a.count) || 5));
    const ids = Array.from({ length: n }, () =>
      a.kind === "uuidv4" ? crypto.randomUUID() : a.kind === "ulid" ? genUlidServer() : genUuidV7Server()
    );
    return { kind: a.kind || "uuidv7", count: ids.length, ids };
  }
  if (name === "clean_tracking_url") {
    const u = new URL(String(a.url || ""));
    const TRACKERS = /^(utm_|fbclid$|gclid$|dclid$|msclkid$|twclid$|yclid$|mc_cid$|mc_eid$|spm$|scm$|_hsenc$|_hsmi$|igshid$|si$)/i;
    const params = {};
    const removed = [];
    for (const [k, v] of Array.from(u.searchParams.entries())) {
      params[k] = v;
      if (TRACKERS.test(k)) {
        removed.push(k);
        u.searchParams.delete(k);
      }
    }
    return { cleanedUrl: u.toString(), origin: u.origin, pathname: u.pathname, removedTrackers: removed, allQueryParams: params };
  }
  if (name === "decode_jwt_payload") {
    const parts = String(a.token || "").trim().replace(/^Bearer\s+/i, "").split(".");
    if (parts.length < 2) throw new Error("Invalid JWT format: expected header.payload[.signature]");
    const dec = (seg) => {
      const b64 = seg.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(seg.length / 4) * 4, "=");
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    };
    const header = dec(parts[0]);
    const payload = dec(parts[1]);
    const nowSec = Math.floor(Date.now() / 1000);
    return {
      header,
      payload,
      issuedAtUtc: typeof payload.iat === "number" ? new Date(payload.iat * 1000).toISOString() : null,
      expiresAtUtc: typeof payload.exp === "number" ? new Date(payload.exp * 1000).toISOString() : null,
      isExpired: typeof payload.exp === "number" ? payload.exp <= nowSec : null
    };
  }
  if (name === "calculate_automation_roi") {
    const runs = Number(a.runsPerWeek);
    const mins = Number(a.minutesSavedPerRun);
    const build = Number(a.buildHours);
    if (!(runs > 0 && mins > 0 && build >= 0)) throw new Error("runsPerWeek and minutesSavedPerRun must be > 0.");
    const saved5YrHours = Number(((runs * mins * 52 * 5) / 60).toFixed(1));
    const net5YrHours = Number((saved5YrHours - build).toFixed(1));
    const weeklyHours = (runs * mins) / 60;
    const breakEvenDays = weeklyHours > 0 ? Math.ceil((build / weeklyHours) * 7) : null;
    return { saved5YrHours, buildHours: build, net5YrHours, breakEvenDays, worthAutomating5Yr: net5YrHours > 0 };
  }
  if (name === "get_github_2026_receipt") {
    const clean = String(a.username || "").trim().replace(/^@/, "").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 39);
    if (!clean) throw new Error("Provide a valid GitHub username.");
    const gh = await fetchGithubSummary(clean, env);
    if (!gh) throw new Error(`GitHub user '${clean}' not found.`);
    const audit = computeGithubAudit(gh);
    return {
      username: gh.login,
      name: gh.name,
      score: audit.score,
      tier: audit.tierCode,
      publicRepos: gh.public_repos,
      totalStars: gh.total_stars,
      active2026Repos: gh.active_2026_repos,
      topLanguages: gh.top_langs,
      flagshipRepo: gh.flagship_repo,
      receiptPageUrl: `https://autohorse.top/en/2026/${encodeURIComponent(gh.login)}`,
      wrappedSvgUrl: `https://autohorse.top/api/wrapped/${encodeURIComponent(gh.login)}.svg`,
      readmeCardSvgUrl: `https://autohorse.top/api/card/${encodeURIComponent(gh.login)}.svg`
    };
  }
  throw new Error(`Unknown tool: ${name}`);
}

function renderLlmsTxt() {
  const guideLines = GUIDE_PAGES.map(
    (g) => `- [${g.enTitle}](https://autohorse.top/en/guides/${g.slug}): ${g.enDesc}`
  ).join("\n");
  return `# AutoHorse

> AutoHorse is an MIT open-source developer utility workbench and edge-cached GitHub SVG service running on Cloudflare Workers and D1 SQLite with plain ES modules and zero npm runtime dependencies.

## Core Surfaces

- [English Workbench](https://autohorse.top/en): Browser-local developer utilities, XKCD 1205 automation ROI calculator, and 4-theme GitHub SVG card builder.
- [LLM API Monthly Cost Calculator](https://autohorse.top/en/calc/llm-api-cost): Interactive cost comparison across DeepSeek V3/R1, Gemini 2.5 Pro/Flash, GPT-4.1/4o, and Claude Sonnet 4/Haiku 3.5 with prompt-caching math.
- [Serverless & Cloud Hosting Cost Calculator](https://autohorse.top/en/calc/hosting-cost): Monthly bill & egress overage comparison for Cloudflare Workers, Vercel Pro, Railway, Render, and Fly.io.
- [AI Coding Agent Team Cost Calculator](https://autohorse.top/en/calc/coding-agent-cost): Team seat & overage budget calculator for Cursor, Windsurf, GitHub Copilot Business, and BYOK API coding agents.
- [RAG & Vector Database Cost Calculator](https://autohorse.top/en/calc/rag-vector-cost): Storage and query cost calculator for Cloudflare Vectorize, Supabase pgvector, Qdrant Cloud, and Pinecone Serverless.
- [GPU Cloud Rental Cost Calculator](https://autohorse.top/en/calc/gpu-cloud-cost): H100, A100, L40S, and RTX 4090 monthly rental comparison across RunPod, Vast.ai, Lambda Labs, Modal, and AWS EC2.
- [Voice AI & Realtime Audio Cost Calculator](https://autohorse.top/en/calc/voice-ai-cost): Monthly per-minute comparison for OpenAI Realtime API, ElevenLabs, Vapi, Gemini Live, and Deepgram + Cartesia BYOK.
- [Web Scraping & Headless Browser API Cost Calculator](https://autohorse.top/en/calc/browser-scraping-cost): Monthly page-volume comparison for Cloudflare Browser Rendering, Firecrawl, Browserless, Apify, and Bright Data.
- [Serverless Postgres & Edge DB Cost Calculator](https://autohorse.top/en/calc/postgres-db-cost): Storage, compute-hour, and egress comparison for Cloudflare D1, Neon, Supabase, Turso, and AWS RDS.
- [AI Image & Video API Cost Calculator](https://autohorse.top/en/calc/media-gen-cost): Monthly Flux image and AI video generation comparison for Runware, Fal.ai, Replicate, OpenAI, and Runway.
- [Transactional Email API Cost Calculator](https://autohorse.top/en/calc/email-api-cost): Monthly email-volume comparison for AWS SES, Resend, Postmark, SendGrid, and Loops.
- [LLM Observability & Tracing Cost Calculator](https://autohorse.top/en/calc/llm-observability-cost): Monthly trace-volume and seat comparison for Helicone, Langfuse, LangSmith, Braintrust, and Datadog.
- [SaaS Auth & MAU Cost Calculator](https://autohorse.top/en/calc/auth-billing-cost): Monthly MAU and Enterprise SSO comparison for Better Auth, Supabase Auth, WorkOS, Clerk, and Auth0.
- [AI Workflow & Queue Cost Calculator](https://autohorse.top/en/calc/workflow-queue-cost): Monthly step-volume and compute comparison for Cloudflare Workflows, Upstash QStash, Inngest, Trigger.dev, and Temporal Cloud.
- [CI/CD Runner Cost Calculator](https://autohorse.top/en/calc/cicd-runner-cost): Monthly build-minute and vCPU comparison for GitHub Actions, GitLab SaaS, Depot, Blacksmith, and BuildJet.
- [Object Storage & Egress Cost Calculator](https://autohorse.top/en/calc/object-storage-cost): Storage and public egress comparison for Cloudflare R2, Backblaze B2, Bunny, Wasabi, and AWS S3.
- [SaaS Payments & MoR Fee Calculator](https://autohorse.top/en/calc/payment-billing-cost): MRR and AOV fee comparison for Stripe Billing, Polar.sh, Creem, Paddle, and Lemon Squeezy.
- [WebSocket & Realtime Pub/Sub Cost Calculator](https://autohorse.top/en/calc/realtime-ws-cost): Peak connections and message volume comparison for Cloudflare DO, Supabase, Pusher, Ably, and Liveblocks.
- [Feature Flag & A/B Cost Calculator](https://autohorse.top/en/calc/feature-flag-cost): Client MAU and seat comparison for GrowthBook, PostHog, Statsig, Flagsmith, and LaunchDarkly.
- [Error Tracking & Logs APM Cost Calculator](https://autohorse.top/en/calc/error-monitoring-cost): Error events and log GB comparison for GlitchTip, LogBrew, Better Stack, Sentry, and Datadog.
- [AI Web Search & Grounding API Cost Calculator](https://autohorse.top/en/calc/ai-search-api-cost): Monthly query comparison for Serper.dev, Brave Search, Exa.ai, Tavily, and Perplexity Sonar.
- [AI Agent Cloud Sandbox Cost Calculator](https://autohorse.top/en/calc/cloud-sandbox-cost): Monthly sandbox runs and vCPU-sec comparison for Cloudflare Sandbox, Modal, Daytona, E2B, and Vercel Sandbox.
- [AI Gateway & LLM Proxy Cost Calculator](https://autohorse.top/en/calc/ai-gateway-cost): Monthly request overhead and credit markup comparison for ai-panel, Cloudflare AI Gateway, Helicone, Portkey, and OpenRouter.
- [Serverless Redis & KV Cost Calculator](https://autohorse.top/en/calc/serverless-redis-cost): Monthly command volume and RAM GB comparison for Cloudflare KV, Upstash Redis, Momento, Redis Cloud, and Dragonfly Cloud.
- [CDN Bandwidth & WAF Cost Calculator](https://autohorse.top/en/calc/cdn-waf-cost): Monthly edge egress TB and HTTPS request comparison for Cloudflare, Bunny CDN, AWS CloudFront, Fastly, and Vercel Edge.
- [24 Commercial Pricing Comparisons](https://autohorse.top/en/vs): Side-by-side 2026 pricing breakdowns with FAQ structured data.
- [Cursor vs Windsurf vs Copilot Pricing](https://autohorse.top/en/vs/cursor-vs-windsurf): Side-by-side 2026 coding agent team budget comparison.
- [DeepSeek vs OpenAI API Cost](https://autohorse.top/en/vs/deepseek-vs-openai): Per-1M token & prompt cache savings breakdown.
- [Cloudflare Workers vs Vercel Pro Cost](https://autohorse.top/en/vs/cloudflare-vs-vercel): Serverless egress & seat overage comparison.
- [2026 GitHub Annual Spec-Sheet Receipt](https://autohorse.top/en/2026/torvalds): Zero-OAuth annual GitHub activity receipt and embeddable SVG card (/api/wrapped/USERNAME.svg).
- [Remote MCP & WebMCP Spec Sheet](https://autohorse.top/en/mcp): Anonymous Streamable HTTP MCP server at https://autohorse.top/mcp exposing 5 stateless developer tools.
- [36 Free Open-Source Automation Tools](https://autohorse.top/en/tools): Curated index of open-source CLI, workflow, and developer automation tools.
- [Source Repository (MIT)](https://github.com/autohorsetoplab/autohorse): Complete Cloudflare Workers + D1 + Vanilla ES Module source code.

## Developer Utilities (11 Client-Side + 4 Edge-Cached GitHub SVG Tools)

${guideLines}
`;
}

function renderMcpDocsPage() {
  const quickTabs = GUIDE_PAGES.map((g) => {
    const isWrapped = g.slug === "github-wrapped-2026-receipt";
    const style = isWrapped
      ? "padding:4px 8px;background:#FFF7F4;color:#DF3B1A;border:1px solid #DF3B1A;text-decoration:none;font-weight:700;"
      : "padding:4px 8px;background:#F5F2EB;color:#161614;border:1px solid #C8C1B4;text-decoration:none;";
    return `<a href="/en/guides/${g.slug}" style="${style}">${escapeXml(g.badge)}</a>`;
  }).join("");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AutoHorse Remote MCP Server &amp; WebMCP Spec Sheet | AutoHorse</title>
  <meta name="description" content="Connect Claude Code, Cursor, VS Code, or WebMCP browser agents to AutoHorse (https://autohorse.top/mcp) with zero authentication." />
  <link rel="canonical" href="https://autohorse.top/en/mcp" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="stylesheet" href="/styles.css" />
</head>
<body>
  <header class="masthead">
    <div class="container masthead-inner">
      <div class="brand-lockup">
        <a href="/en" class="brand-wordmark"><span class="brand-mark-dot"></span>AUTOHORSE.TOP</a>
        <span class="issue-meta">REMOTE MCP &amp; WEBMCP SPEC SHEET</span>
      </div>
      <div class="masthead-right">
        <a href="/en/guides" class="nav-btn">ALL ${GUIDE_PAGES.length} UTILITIES</a>
        <a href="/en" class="nav-btn">WORKBENCH →</a>
      </div>
    </div>
  </header>
  <main class="container" style="padding-top:24px;padding-bottom:48px;">
    <nav aria-label="Developer utilities" style="max-width:880px;margin-bottom:14px;display:flex;gap:6px;flex-wrap:wrap;font-family:var(--mono);font-size:0.7rem;">
      ${quickTabs}
    </nav>
    <article class="workbench" style="padding:28px;max-width:880px;">
      <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:8px;">[STREAMABLE HTTP MCP · ANONYMOUS · MIT OPEN SOURCE]</div>
      <h1 style="font-family:var(--serif);font-size:clamp(1.65rem,3vw,2.2rem);margin-bottom:12px;">AutoHorse Remote MCP &amp; WebMCP Connector</h1>
      <p style="font-size:1rem;line-height:1.7;color:#3A3834;margin-bottom:18px;">Connect any Model Context Protocol client anonymously over Streamable HTTP (<code>https://autohorse.top/mcp</code>) or inspect tools directly in WebMCP-enabled browsers via <code>document.modelContext</code>. Stateless execution: inputs are never logged or stored.</p>
      <div style="padding:16px;background:#161614;color:#F5F2EB;font-family:var(--mono);font-size:0.82rem;margin-bottom:18px;overflow-x:auto;">
claude mcp add --transport http autohorse https://autohorse.top/mcp

# Or in Cursor / VS Code mcp.json:
{
  "mcpServers": {
    "autohorse": { "url": "https://autohorse.top/mcp" }
  }
}</div>
      <h2 style="font-family:var(--mono);font-size:0.88rem;margin:20px 0 10px;">EXPOSED TOOLS (5)</h2>
      <ul style="line-height:1.75;padding-left:20px;margin-bottom:20px;">
        <li><code>generate_uuidv7_ulid</code>: Generate RFC 9562 time-ordered UUIDv7, UUIDv4, or Crockford Base32 ULIDs, or decode embedded UTC millisecond timestamps.</li>
        <li><code>clean_tracking_url</code>: Parse URL query parameters to JSON and strip <code>utm_*</code>, <code>fbclid</code>, <code>gclid</code>, and <code>spm</code> trackers.</li>
        <li><code>decode_jwt_payload</code>: Inspect JWT headers, payloads, and <code>iat</code> / <code>exp</code> timestamps.</li>
        <li><code>calculate_automation_roi</code>: Compute 5-year net hours saved and payback days (XKCD 1205 model).</li>
        <li><code>get_github_2026_receipt</code>: Fetch any developer's public 2026 GitHub annual receipt metrics and SVG card URLs without OAuth.</li>
      </ul>
      <p style="font-size:0.92rem;color:#3A3834;">Test this server live in <a href="https://glama.ai/mcp/inspector" style="text-decoration:underline;font-weight:700;">Glama MCP Inspector</a>, browse connectors on <a href="https://glama.ai/mcp/connectors" style="text-decoration:underline;font-weight:700;">Glama MCP Connectors</a>, or open the interactive browser workbench at <a href="/en" style="text-decoration:underline;color:#DF3B1A;font-weight:700;">autohorse.top/en →</a>.</p>
    </article>
  </main>
  <footer class="container">
    <div><strong>AUTOHORSE.TOP</strong> · MIT Open Source · <a href="https://github.com/autohorsetoplab/autohorse" style="text-decoration:underline;">GitHub</a></div>
    <div><a href="/en" style="text-decoration:underline;">Workbench</a> · <a href="/llms.txt" style="text-decoration:underline;">llms.txt</a> · <a href="/sitemap.xml" style="text-decoration:underline;">Sitemap</a></div>
  </footer>
  <script>
    if (!navigator.webdriver) {
      fetch("/api/pulse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: location.pathname, ref: document.referrer || new URLSearchParams(location.search).get("utm_source") || "direct" })
      }).catch(() => {});
    }
  </script>${renderWebMcpInitScript()}
</body>
</html>`;
}

async function handleMcpRequest(request, env) {
  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id"
  };
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: cors });
  }
  if (request.method === "DELETE") {
    return new Response(null, { status: 204, headers: cors });
  }
  if (request.method === "GET") {
    const accept = request.headers.get("Accept") || "";
    if (accept.includes("text/html")) {
      return new Response(renderMcpDocsPage(), { headers: { ...cors, "Content-Type": "text/html; charset=utf-8" } });
    }
    if (accept.includes("text/event-stream")) {
      return new Response("Stateless Streamable HTTP MCP endpoint: send JSON-RPC POST requests to /mcp.", {
        status: 405,
        headers: { ...cors, Allow: "POST, OPTIONS", "Content-Type": "text/plain; charset=utf-8" }
      });
    }
    return jsonResponse({
      name: "autohorse-mcp",
      version: "4.5.0",
      transport: "streamable-http",
      endpoint: "https://autohorse.top/mcp",
      authentication: "none",
      docs: "https://autohorse.top/en/mcp",
      tools: MCP_TOOLS_SPEC.map((t) => t.name)
    }, 200, cors);
  }
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405, headers: { ...cors, Allow: "GET, POST, OPTIONS" } });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400, cors);
  }

  const handleSingle = async (msg) => {
    if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
      return { jsonrpc: "2.0", id: msg?.id ?? null, error: { code: -32600, message: "Invalid Request" } };
    }
    if (msg.id === undefined) return null;
    if (msg.method === "initialize") {
      const clientVer = String(msg.params?.protocolVersion || "");
      const supported = ["2025-06-18", "2025-03-26", "2024-11-05"];
      const protocolVersion = supported.includes(clientVer) ? clientVer : "2025-03-26";
      return {
        jsonrpc: "2.0",
        id: msg.id,
        result: {
          protocolVersion,
          capabilities: { tools: { listChanged: false } },
          serverInfo: {
            name: "autohorse-mcp",
            title: "AutoHorse Developer Utilities & GitHub Spec-Sheet MCP",
            version: "4.5.0"
          },
          instructions: "Stateless developer utilities (UUIDv7/ULID generator & decoder, URL tracker cleaner, JWT payload inspector, XKCD 1205 ROI calculator) and zero-OAuth 2026 GitHub receipts."
        }
      };
    }
    if (msg.method === "ping") {
      return { jsonrpc: "2.0", id: msg.id, result: {} };
    }
    if (msg.method === "tools/list") {
      return { jsonrpc: "2.0", id: msg.id, result: { tools: MCP_TOOLS_SPEC } };
    }
    if (msg.method === "tools/call") {
      try {
        const out = await executeMcpTool(msg.params?.name, msg.params?.arguments || {}, env);
        return {
          jsonrpc: "2.0",
          id: msg.id,
          result: { content: [{ type: "text", text: JSON.stringify(out, null, 2) }], isError: false }
        };
      } catch (err) {
        return {
          jsonrpc: "2.0",
          id: msg.id,
          result: { content: [{ type: "text", text: String(err.message || err) }], isError: true }
        };
      }
    }
    return { jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: `Method not found: ${msg.method}` } };
  };

  if (Array.isArray(body)) {
    const responses = (await Promise.all(body.map(handleSingle))).filter(Boolean);
    if (responses.length === 0) return new Response(null, { status: 202, headers: cors });
    return jsonResponse(responses, 200, cors);
  }
  const singleResp = await handleSingle(body);
  if (!singleResp) return new Response(null, { status: 202, headers: cors });
  return jsonResponse(singleResp, 200, cors);
}

function renderWebMcpInitScript() {
  return `<script>
(() => {
  const mc = (typeof navigator !== "undefined" && navigator.modelContext) || (typeof document !== "undefined" && document.modelContext);
  if (!mc || typeof mc.registerTool !== "function") return;
  const C32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  const genV7 = () => {
    const b = new Uint8Array(16); crypto.getRandomValues(b);
    const ms = BigInt(Date.now());
    b[0]=Number((ms>>40n)&255n); b[1]=Number((ms>>32n)&255n); b[2]=Number((ms>>24n)&255n);
    b[3]=Number((ms>>16n)&255n); b[4]=Number((ms>>8n)&255n); b[5]=Number(ms&255n);
    b[6]=(b[6]&15)|112; b[8]=(b[8]&63)|128;
    const h = Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
    return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20);
  };
  const genUlid = () => {
    let t = Date.now(), ts = "";
    for (let i=9;i>=0;i--) { ts = C32[t%32]+ts; t = Math.floor(t/32); }
    const r = new Uint8Array(16); crypto.getRandomValues(r);
    let rnd = ""; for (let i=0;i<16;i++) rnd += C32[r[i]&31];
    return ts + rnd;
  };
  const tools = [
    {
      name: "generate_uuidv7_ulid",
      description: "Generate RFC 9562 time-ordered UUIDv7, UUIDv4, or Crockford Base32 ULID identifiers locally in the browser, or decode the UTC timestamp of an existing UUIDv7/ULID.",
      inputSchema: { type: "object", properties: { kind: { type: "string", enum: ["uuidv7", "uuidv4", "ulid", "decode"] }, count: { type: "integer" }, id: { type: "string" } }, required: ["kind"] },
      execute: async ({ kind, count = 5, id = "" }) => {
        if (kind === "decode") {
          const s = String(id).trim(), hex = s.replace(/-/g, "");
          if (/^[0-9a-f]{32}$/i.test(hex) && hex[12] === "7") { const ms = Number(BigInt("0x"+hex.slice(0,12))); return { format: "UUIDv7", timestampMs: ms, isoUtc: new Date(ms).toISOString() }; }
          if (/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(s)) { let ms = 0; for (let i=0;i<10;i++) ms = ms*32 + C32.indexOf(s[i].toUpperCase()); return { format: "ULID", timestampMs: ms, isoUtc: new Date(ms).toISOString() }; }
          throw new Error("Invalid UUIDv7 or ULID");
        }
        const n = Math.min(50, Math.max(1, Number(count) || 5));
        return { kind, ids: Array.from({ length: n }, () => kind === "uuidv4" ? crypto.randomUUID() : kind === "ulid" ? genUlid() : genV7()) };
      }
    },
    {
      name: "clean_tracking_url",
      description: "Parse URL query parameters into JSON and strip utm_*, fbclid, gclid, and spm tracking tags locally without sending the URL over the network.",
      inputSchema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] },
      execute: async ({ url }) => {
        const u = new URL(url), re = /^(utm_|fbclid$|gclid$|dclid$|msclkid$|spm$|scm$|igshid$|si$)/i, params = {}, removed = [];
        for (const [k, v] of Array.from(u.searchParams.entries())) { params[k] = v; if (re.test(k)) { removed.push(k); u.searchParams.delete(k); } }
        return { cleanedUrl: u.toString(), removedTrackers: removed, params };
      }
    },
    {
      name: "decode_jwt_payload",
      description: "Decode a JWT header and payload locally in the browser and check iat/exp expiration timestamps without uploading credentials.",
      inputSchema: { type: "object", properties: { token: { type: "string" } }, required: ["token"] },
      execute: async ({ token }) => {
        const p = String(token).trim().replace(/^Bearer\\s+/i, "").split(".");
        const dec = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(s.length/4)*4,"=")), c => c.charCodeAt(0))));
        const header = dec(p[0]), payload = dec(p[1]);
        return { header, payload, isExpired: typeof payload.exp === "number" ? payload.exp * 1000 <= Date.now() : null };
      }
    },
    {
      name: "calculate_automation_roi",
      description: "Calculate 5-year hours saved, net gain, and break-even days for automating a recurring task (XKCD 1205 model).",
      inputSchema: { type: "object", properties: { runsPerWeek: { type: "number" }, minutesSavedPerRun: { type: "number" }, buildHours: { type: "number" } }, required: ["runsPerWeek", "minutesSavedPerRun", "buildHours"] },
      execute: async ({ runsPerWeek, minutesSavedPerRun, buildHours }) => {
        const saved5YrHours = Number(((runsPerWeek * minutesSavedPerRun * 260) / 60).toFixed(1));
        return { saved5YrHours, net5YrHours: Number((saved5YrHours - buildHours).toFixed(1)), breakEvenDays: Math.ceil((buildHours / ((runsPerWeek * minutesSavedPerRun) / 60)) * 7) };
      }
    },
    {
      name: "get_github_2026_receipt",
      description: "Fetch a developer's public 2026 GitHub annual receipt metrics and embeddable SVG card URLs without OAuth.",
      inputSchema: { type: "object", properties: { username: { type: "string" } }, required: ["username"] },
      execute: async ({ username }) => {
        const u = String(username).trim().replace(/^@/, "");
        const r = await fetch("/api/audit?type=github&target=" + encodeURIComponent(u));
        return r.json();
      }
    }
  ];
  for (const t of tools) { try { mc.registerTool(t); } catch {} }
})();
</script>`;
}

export default {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(submitIndexNowUrls(env).catch(() => {}));
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    const uaRaw = request.headers.get("User-Agent") || "";
    const isCrawler = /bot|spider|crawl|slurp|curl|wget|headless|verifier|Playwright|Lighthouse|glama|facebookexternalhit|Bytespider|GPTBot|ClaudeBot|Perplexity|Yandex|BingPreview/i.test(uaRaw);

    try {
      if (pathname === "/mcp" || pathname === "/mcp/") {
        return handleMcpRequest(request, env);
      }
      if (pathname === "/en/mcp" || pathname === "/en/mcp/") {
        return new Response(renderMcpDocsPage(), {
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=600" }
        });
      }
      if (pathname === "/robots.txt") {
        return new Response("User-agent: *\nAllow: /\nDisallow: /go/\nDisallow: /api/ops/\n\nSitemap: https://autohorse.top/sitemap.xml\n", {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" }
        });
      }
      if (pathname === "/llms.txt" || pathname === "/llms-full.txt") {
        return new Response(renderLlmsTxt(), {
          headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=3600" }
        });
      }
      if (pathname === "/.well-known/mcp.json") {
        return jsonResponse({
          mcpVersion: "2025-03-26",
          name: "autohorse-mcp",
          title: "AutoHorse Developer Utilities & GitHub Spec-Sheet MCP",
          url: "https://autohorse.top/mcp",
          transport: "streamable-http",
          authentication: "none",
          documentationUrl: "https://autohorse.top/en/mcp"
        });
      }

      if (isCrawler && !pathname.startsWith("/api/")) {
        ctx.waitUntil(
          env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES ('crawler_hits', 1) ON CONFLICT(key) DO UPDATE SET value = value + 1")
            .run()
            .catch(() => {})
        );
      }

      if (pathname === `/${INDEXNOW_KEY}.txt`) {
        return new Response(INDEXNOW_KEY, {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" }
        });
      }

      if (pathname === "/sitemap.xml") {
        const recent = await env.DB.prepare("SELECT id, mode, handle, created_at FROM reports ORDER BY created_at DESC LIMIT 50")
          .all()
          .catch(() => ({ results: [] }));
        const today = new Date().toISOString().slice(0, 10);
        const allUrls = getAllCanonicalUrls(recent.results || []);
        const itemsXml = allUrls.map((loc, i) => {
          const prio = i === 0 ? "1.0" : (loc.includes("/tools/") ? "0.85" : "0.75");
          return `\n  <url><loc>${escapeXml(loc)}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>${prio}</priority></url>`;
        }).join("");
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${itemsXml}\n</urlset>`;
        return new Response(xml, {
          headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=900" }
        });
      }

      if (pathname === "/api/ops/indexnow" && (request.method === "POST" || request.method === "GET")) {
        const res = await submitIndexNowUrls(env);
        return jsonResponse(res);
      }

      if (pathname === "/") {
        const assetResp = await env.ASSETS.fetch(new URL("/index.html", request.url));
        let html = await assetResp.text();
        const homeJsonLd = JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "AutoHorse",
          url: "https://autohorse.top/",
          description: "2026 GitHub 年度开源履历工单、免限流 GitHub README SVG 动态卡片、15 款开发者速查工具（11 款纯本地）与 36 款零成本自动化索引。"
        });
        html = html
          .replace(
            '<link rel="canonical" href="https://autohorse.top/" />',
            '<link rel="canonical" href="https://autohorse.top/" />\n  <link rel="alternate" hreflang="zh-CN" href="https://autohorse.top/" />\n  <link rel="alternate" hreflang="en" href="https://autohorse.top/en" />\n  <link rel="alternate" hreflang="x-default" href="https://autohorse.top/en" />'
          )
          .replace("</head>", `  <script type="application/ld+json">${homeJsonLd}</script>\n</head>`)
          .replace('<div class="tools-grid" id="tools-grid"></div>', `<div class="tools-grid" id="tools-grid">${renderArsenalSsrCards(false)}</div>`)
          .replace("</body>", `${renderWebMcpInitScript()}\n</body>`);
        return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" } });
      }

      if (pathname === "/en" || pathname === "/en/") {
        const assetResp = await env.ASSETS.fetch(new URL("/index.html", request.url));
        let html = await assetResp.text();
        const enJsonLd = JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "AutoHorse",
          url: "https://autohorse.top/en",
          description: "Mint a 495x195 Swiss spec-sheet SVG card or 2026 GitHub Wrapped receipt, calculate XKCD 1205 script ROI, run 15 developer utilities (11 client-side), and browse 36 free open-source automation tools."
        });
        html = html
          .replace('<html lang="zh-CN">', '<html lang="en">')
          .replace(/<title>.*?<\/title>/, "<title>AutoHorse — 2026 GitHub Wrapped Receipt, README SVG Cards &amp; 36 Free Automation Tools</title>")
          .replace(/name="description" content="[^"]*"/, 'name="description" content="Mint a 2026 GitHub Wrapped spec-sheet receipt or 4-theme 495x195 SVG card for your README, compare GitHub profiles, run 15 dev utilities, and explore 36 free open-source tools."')
          .replace('<link rel="canonical" href="https://autohorse.top/" />', '<link rel="canonical" href="https://autohorse.top/en" />\n  <link rel="alternate" hreflang="zh-CN" href="https://autohorse.top/" />\n  <link rel="alternate" hreflang="en" href="https://autohorse.top/en" />\n  <link rel="alternate" hreflang="x-default" href="https://autohorse.top/en" />')
          .replace(/property="og:title" content="[^"]*"/, 'property="og:title" content="AutoHorse — 2026 GitHub Wrapped Receipt, README SVG Card &amp; 36 Free Tools"')
          .replace(/property="og:description" content="[^"]*"/, 'property="og:description" content="Mint a 4-theme Swiss spec-sheet SVG card or 2026 GitHub Wrapped receipt (zero OAuth), calculate XKCD 1205 ROI, and explore 36 free open-source tools."')
          .replace(/property="og:url" content="[^"]*"/, 'property="og:url" content="https://autohorse.top/en"')
          .replace("</head>", `  <script type="application/ld+json">${enJsonLd}</script>\n</head>`)
          .replace(/href="\/guides\//g, 'href="/en/guides/')
          .replace(/href="\/calc\//g, 'href="/en/calc/')
          .replace(/href="\/vs\//g, 'href="/en/vs/')
          .replace('#07 网页抓取 API 成本 →', '#07 Scraping API Cost →')
          .replace('#08 Serverless DB 成本 →', '#08 Serverless DB Cost →')
          .replace('#09 生图/视频 AI 成本 →', '#09 Image/Video AI Cost →')
          .replace('#10 邮件 API 成本 →', '#10 Email API Cost →')
          .replace('#11 LLM 可观测性成本 →', '#11 LLM Tracing Cost →')
          .replace('#12 Auth/MAU 成本 →', '#12 Auth/MAU Cost →')
          .replace('#13 Workflow/Queue 成本 →', '#13 Workflow/Queue Cost →')
          .replace('#14 CI/CD Runner 成本 →', '#14 CI/CD Runner Cost →')
          .replace('#15 对象存储/R2 成本 →', '#15 Object Storage / R2 Cost →')
          .replace('#16 SaaS 支付/MoR 费率 →', '#16 SaaS Payments / MoR →')
          .replace('#17 实时 WebSocket 成本 →', '#17 Realtime WS Cost →')
          .replace('#18 Feature Flag 成本 →', '#18 Feature Flag Cost →')
          .replace('#19 错误监控/APM 成本 →', '#19 Error / APM Cost →')
          .replace('#20 AI 搜索 API 成本 →', '#20 AI Search API Cost →')
          .replace('#21 Cloud Sandbox 成本 →', '#21 Cloud Sandbox Cost →')
          .replace('#22 AI Gateway 成本 →', '#22 AI Gateway Cost →')
          .replace('#23 Serverless Redis 成本 →', '#23 Serverless Redis Cost →')
          .replace('#24 CDN &amp; WAF 成本 →', '#24 CDN &amp; WAF Cost →')
          .replace('VS (24)', 'VS (24)')
          .replace('href="/vs"', 'href="/en/vs"')
          .replace('href="/calc"', 'href="/en/calc"')
          .replace('<h2>AI 与云托管真实账单计算器 (6) · Cost Benchmarks</h2>', '<h2>AI &amp; Cloud Cost Benchmarks (6)</h2>')
          .replace('<p>实时测算大模型 API、AI 编程团队席位、Serverless 出站流量、RAG 向量库、GPU 算力与语音 AI 月费，支持一键导出 Markdown 预算表。</p>', '<p>Calculate real monthly spend across LLM APIs, AI coding seats, serverless egress, vector DBs, GPU clouds, and Voice AI with 1-click Markdown export.</p>')
          .replace('全部成本计算器 →', 'All Calculators →')
          .replace('大模型 API 月度成本对比', 'LLM API Monthly Cost Calculator')
          .replace('对比 GPT-4.1/4o、Claude Sonnet 4、Gemini 2.5 与 DeepSeek V3/R1 的真实月费与 Prompt 缓存省钱率。', 'Compare GPT-4.1/4o, Claude Sonnet 4, Gemini 2.5, and DeepSeek V3/R1 with prompt-cache savings.')
          .replace('AI 编程助手团队月费计算', 'AI Coding Agent Team Budget')
          .replace('按研发人数与超额请求量对比 Cursor、Windsurf、Copilot Business 与 BYOK API 方案年化预算。', 'Compare Cursor, Windsurf, Copilot Business, and BYOK API agents by seats and overages.')
          .replace('Serverless 与云托管月费', 'Serverless &amp; Cloud Hosting')
          .replace('测算 Cloudflare Workers、Vercel Pro、Railway、Render、Fly.io 的请求与出站流量超额账单。', 'Estimate Cloudflare Workers, Vercel Pro, Railway, Render, and Fly.io monthly egress bills.')
          .replace('RAG 向量数据库月费计算', 'RAG &amp; Vector DB Cost')
          .replace('按向量条数、维度与月查询量对比 Cloudflare Vectorize、Supabase pgvector、Qdrant 与 Pinecone。', 'Compare Cloudflare Vectorize, Supabase pgvector, Qdrant, and Pinecone storage &amp; query costs.')
          .replace('GPU 云算力租赁月费计算', 'GPU Cloud Rental Cost')
          .replace('按卡型（H100/A100/L40S/4090）与月时长对比 RunPod、Vast.ai、Lambda、Modal 与 AWS。', 'Compare H100, A100, L40S, and RTX 4090 across RunPod, Vast.ai, Lambda, Modal, and AWS.')
          .replace('语音 AI Agent 月费计算', 'Voice AI &amp; Realtime Cost')
          .replace('按月通话分钟数对比 OpenAI Realtime、ElevenLabs、Vapi、Gemini Live 与 Deepgram BYOK。', 'Compare OpenAI Realtime, ElevenLabs, Vapi, Gemini Live, and Deepgram BYOK per-minute spend.')
          .replace(/打开计算器 →/g, 'Open Calculator →')
          .replace('href="/2026/yyx990803"', 'href="/en/2026/yyx990803"')
          .replace('href="/guides"', 'href="/en/guides"')
          .replace('href="/tools"', 'href="/en/tools"')
          .replace('<div class="tools-grid" id="tools-grid"></div>', `<div class="tools-grid" id="tools-grid">${renderArsenalSsrCards(true)}</div>`)
          .replace(/<script type="module" src="\/app\.js[^"]*"><\/script>/, '<script>localStorage.setItem("ah_lang","en");</script><script type="module" src="/app.js?v=440"></script>')
          .replace("</body>", `${renderWebMcpInitScript()}\n</body>`);
        return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" } });
      }

      if (pathname === "/guides" || pathname === "/guides/" || pathname === "/en/guides" || pathname === "/en/guides/") {
        const isEn = pathname.startsWith("/en/");
        return new Response(renderGuidesHubSsrPage(isEn), {
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=600" }
        });
      }

      if (pathname === "/tools" || pathname === "/tools/" || pathname === "/en/tools" || pathname === "/en/tools/") {
        const isEn = pathname.startsWith("/en/");
        const sub = await env.DB.prepare("SELECT id, name, url, category, desc_en, desc_zh FROM tool_submissions WHERE status='approved' ORDER BY id DESC LIMIT 20")
          .all()
          .catch(() => ({ results: [] }));
        return new Response(renderToolsHubSsrPage(isEn, sub.results || []), {
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300" }
        });
      }

      if (pathname.startsWith("/go/")) {
        const slug = decodeURIComponent(pathname.slice(4).split("/")[0] || "").toLowerCase();
        const dest = AFFILIATE_TARGETS[slug];
        if (!dest) return Response.redirect("https://autohorse.top/calc", 302);
        if (!isCrawler) {
          ctx.waitUntil(
            env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET value = value + 1")
              .bind(`go:${slug}`)
              .run()
              .catch(() => {})
          );
        }
        return Response.redirect(dest, 302);
      }

      if (pathname === "/api/lead" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const email = String(body.email || "").trim().slice(0, 120);
        const leadType = String(body.lead_type || "sponsor").trim().slice(0, 32);
        const url = String(body.url || "").trim().slice(0, 240);
        if (!email || !email.includes("@")) return jsonResponse({ ok: false, error: "invalid_email" }, 400);
        await env.DB.prepare("INSERT INTO leads (lead_type, email, url, note, created_at) VALUES (?, ?, ?, ?, ?)")
          .bind(leadType, email, url, "", new Date().toISOString())
          .run();
        await env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES ('leads_total', 1) ON CONFLICT(key) DO UPDATE SET value = value + 1").run().catch(() => {});
        return jsonResponse({ ok: true });
      }

      if (pathname === "/calc" || pathname === "/calc/" || pathname === "/en/calc" || pathname === "/en/calc/" || pathname.startsWith("/calc/") || pathname.startsWith("/en/calc/")) {
        const isEn = pathname.startsWith("/en/calc");
        const prefix = isEn ? "/en/calc/" : "/calc/";
        const slug = pathname.startsWith(prefix) ? decodeURIComponent(pathname.slice(prefix.length).split("/")[0] || "") : "";
        return new Response(renderCalcPage(slug, isEn), {
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=600" }
        });
      }

      if (pathname.startsWith("/guides/") || pathname.startsWith("/en/guides/")) {
        const isEn = pathname.startsWith("/en/guides/");
        const prefix = isEn ? "/en/guides/" : "/guides/";
        const slug = decodeURIComponent(pathname.slice(prefix.length).split("/")[0] || "");
        const guide = GUIDE_PAGES.find((g) => g.slug === slug);
        if (!guide) {
          return Response.redirect(isEn ? "https://autohorse.top/en" : "https://autohorse.top/", 302);
        }
        return new Response(renderGuideSsrPage(guide, isEn), {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "public, max-age=600"
          }
        });
      }

      if (pathname.startsWith("/tools/") || pathname.startsWith("/en/tools/")) {
        const isEn = pathname.startsWith("/en/tools/");
        const prefix = isEn ? "/en/tools/" : "/tools/";
        const slug = decodeURIComponent(pathname.slice(prefix.length).split("/")[0] || "");
        const idx = ARSENAL_TOOLS.findIndex((t) => t.id === slug);
        if (idx === -1) {
          return Response.redirect(isEn ? "https://autohorse.top/en#arsenal" : "https://autohorse.top/#arsenal", 302);
        }
        const tool = ARSENAL_TOOLS[idx];
        const voteRow = await env.DB.prepare("SELECT votes FROM tool_votes WHERE tool_id = ?")
          .bind(tool.id)
          .first()
          .catch(() => null);
        const totalVotes = tool.baseVotes + (voteRow?.votes || 0);
        const related = ARSENAL_TOOLS.filter((x) => x.cat === tool.cat && x.id !== tool.id).slice(0, 3);
        return new Response(renderToolSsrPage(tool, idx, totalVotes, related, isEn), {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "public, max-age=600"
          }
        });
      }

      if ((pathname === "/api/pulse" || pathname === "/api/visit") && request.method === "POST") {
        if (isCrawler) return jsonResponse({ ok: true, skipped: "crawler" });
        const body = await request.json().catch(() => ({}));
        const day = new Date().toISOString().slice(0, 10);
        const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
        const ua = uaRaw.slice(0, 80);
        const country = request.cf?.country || "XX";
        const refKey = `ref:${classifyReferrer(body.ref)}`;
        const rawPath = String(body.path || "/");
        const pathBucket = (rawPath === "/tools" || rawPath === "/en/tools" || rawPath.startsWith("/tools/") || rawPath.startsWith("/en/tools/")) ? "path:/tools/*"
          : (rawPath === "/calc" || rawPath === "/en/calc" || rawPath.startsWith("/calc/") || rawPath.startsWith("/en/calc/")) ? "path:/calc/*"
          : (rawPath === "/guides" || rawPath === "/en/guides" || rawPath.startsWith("/guides/") || rawPath.startsWith("/en/guides/")) ? "path:/guides/*"
          : (rawPath.startsWith("/2026/") || rawPath.startsWith("/en/2026/") || rawPath.startsWith("/wrapped/")) ? "path:/2026/*"
          : rawPath.startsWith("/u/") ? "path:/u/*"
          : (rawPath === "/vs" || rawPath === "/en/vs" || rawPath.startsWith("/vs/") || rawPath.startsWith("/en/vs/")) ? "path:/vs/*"
          : rawPath.startsWith("/r/") ? "path:/r/*"
          : (rawPath === "/en" || rawPath === "/en/" || rawPath.startsWith("/en/mcp")) ? "path:/en"
          : "path:/";
        const visitorHash = await sha256Short(`${day}|${ip}|${ua}|autohorse-salt`);

        ctx.waitUntil(
          env.DB.batch([
            env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES ('total_pv', 1) ON CONFLICT(key) DO UPDATE SET value = value + 1"),
            env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET value = value + 1").bind(`day:${day}`),
            env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET value = value + 1").bind(refKey),
            env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET value = value + 1").bind(pathBucket),
            env.DB.prepare("INSERT OR IGNORE INTO daily_visitors (visitor_hash, day, country, created_at) VALUES (?, ?, ?, ?)").bind(
              visitorHash,
              day,
              country,
              new Date().toISOString()
            )
          ]).catch((err) => {
            console.error(JSON.stringify({ message: "visit_track_failed", error: String(err) }));
          })
        );

        return jsonResponse({ ok: true });
      }

      if (pathname === "/api/stats" && request.method === "GET") {
        const [metricsRes, uvRes, votesRes, recentRes, tiersRes] = await Promise.all([
          env.DB.prepare("SELECT key, value FROM site_metrics").all(),
          env.DB.prepare("SELECT COUNT(*) AS cnt FROM daily_visitors").first(),
          env.DB.prepare("SELECT tool_id, votes FROM tool_votes").all(),
          env.DB.prepare("SELECT id, mode, handle, tier_code, score, created_at FROM reports ORDER BY created_at DESC LIMIT 8").all(),
          env.DB.prepare("SELECT tier_code AS label, COUNT(*) AS value FROM reports GROUP BY tier_code ORDER BY value DESC").all()
        ]);

        const metricMap = {};
        const sources = [];
        for (const row of metricsRes.results || []) {
          metricMap[row.key] = row.value;
          if (row.key.startsWith("ref:")) {
            sources.push({ label: row.key.slice(4), value: row.value });
          }
        }
        sources.sort((a, b) => b.value - a.value);

        const votes = {};
        for (const v of votesRes.results || []) {
          votes[v.tool_id] = v.votes;
        }

        const expectedUrls = getAllCanonicalUrls(recentRes.results || []).length;
        const nowMin = Math.floor(Date.now() / 60000);
        if ((metricMap.indexnow_url_count || 0) < expectedUrls && (nowMin - (metricMap.indexnow_last_min || 0)) >= 360) {
          ctx.waitUntil(submitIndexNowUrls(env).catch(() => {}));
        }

        return jsonResponse({
          pv: metricMap.total_pv || 1,
          uv: uvRes?.cnt || 1,
          cards: metricMap.total_reports || 0,
          badge_renders: metricMap.badge_renders || 0,
          crawler_hits: metricMap.crawler_hits || 0,
          votes,
          recent: recentRes.results || [],
          sources,
          tiers: tiersRes.results || []
        });
      }

      if (pathname === "/api/report/quiz" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const rawScores = Array.isArray(body.scores) ? body.scores.slice(0, 5).map(Number) : [15, 15, 15, 15, 15];
        const total = Math.max(18, Math.min(99, rawScores.reduce((a, b) => a + (Number.isFinite(b) ? b : 12), 0)));
        const handle = String(body.handle || "Anonymous").trim().slice(0, 32) || "Anonymous";
        const tierCode = scoreToTier(total);
        const id = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
        const axes = rawScores.map((s) => Math.min(99, Math.max(25, s * 5 - 2)));
        const hoursSaved = Math.round(total * 3.2);

        const roast = buildFallbackRoast(tierCode, handle);
        const payload = { axes };
        const now = new Date().toISOString();

        await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO reports (id, mode, handle, avatar_url, tier_code, score, hours_saved, summary_zh, summary_en, payload_json, views, created_at)
             VALUES (?, 'quiz', ?, '', ?, ?, ?, ?, ?, ?, 1, ?)`
          ).bind(id, handle, tierCode, total, hoursSaved, roast.zh, roast.en, JSON.stringify(payload), now),
          env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES ('total_reports', 1) ON CONFLICT(key) DO UPDATE SET value = value + 1")
        ]);

        console.log(JSON.stringify({ message: "quiz_report_minted", id, tierCode, score: total }));

        return jsonResponse({
          report: {
            id,
            mode: "quiz",
            handle,
            tier_code: tierCode,
            score: total,
            hours_saved: hoursSaved,
            summary_zh: roast.zh,
            summary_en: roast.en,
            payload
          }
        });
      }

      if (pathname === "/api/report/github" && request.method === "GET") {
        const username = (url.searchParams.get("username") || "").trim();
        const gh = await fetchGithubSummary(username, env);
        if (!gh) {
          return jsonResponse({ error: "GitHub user not found or API rate-limited" }, 404);
        }

        const repoPts = Math.min(30, gh.public_repos * 0.9);
        const starPts = Math.min(38, Math.log10(gh.total_stars + 1) * 14);
        const followerPts = Math.min(20, Math.log10(gh.followers + 1) * 9);
        const seniorityPts = Math.min(11, Math.max(2, 2027 - gh.created_year));
        const score = Math.max(32, Math.min(99, Math.round(repoPts + starPts + followerPts + seniorityPts)));
        const tierCode = scoreToTier(score);
        const hoursSaved = Math.round(score * 4.1);
        const id = `gh-${gh.login.toLowerCase()}`;

        const summaryZh = `开源履历核验：@${gh.login} 维护 ${gh.public_repos} 个公开仓库，累计获得 ${gh.total_stars.toLocaleString()} 星标，常用语言为 ${gh.top_lang}。`;
        const summaryEn = `Open-source audit: @${gh.login} maintains ${gh.public_repos} public repositories totaling ${gh.total_stars.toLocaleString()} stars (primary: ${gh.top_lang}).`;

        const axes = [
          Math.min(99, Math.round(45 + starPts * 1.3)),
          Math.min(98, Math.round(48 + repoPts * 1.5)),
          Math.min(99, score),
          Math.min(96, Math.round(42 + followerPts * 2.4)),
          Math.min(99, Math.round(50 + seniorityPts * 4))
        ];
        const payload = [axes, gh];
        const payloadObj = {
          axes,
          public_repos: gh.public_repos,
          total_stars: gh.total_stars,
          followers: gh.followers,
          top_lang: gh.top_lang
        };
        void payload;
        const now = new Date().toISOString();

        await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO reports (id, mode, handle, avatar_url, tier_code, score, hours_saved, summary_zh, summary_en, payload_json, views, created_at)
             VALUES (?, 'github', ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
             ON CONFLICT(id) DO UPDATE SET tier_code = excluded.tier_code, score = excluded.score, summary_zh = excluded.summary_zh, summary_en = excluded.summary_en, payload_json = excluded.payload_json, views = reports.views + 1`
          ).bind(id, gh.login, gh.avatar_url, tierCode, score, hoursSaved, summaryZh, summaryEn, JSON.stringify(payloadObj), now),
          env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES ('total_reports', 1) ON CONFLICT(key) DO UPDATE SET value = value + 1")
        ]);

        return jsonResponse({
          report: {
            id,
            mode: "github",
            handle: gh.login,
            avatar_url: gh.avatar_url,
            tier_code: tierCode,
            score,
            hours_saved: hoursSaved,
            summary_zh: summaryZh,
            summary_en: summaryEn,
            payload: payloadObj
          }
        });
      }

      if (pathname === "/api/report/item" && request.method === "GET") {
        const id = (url.searchParams.get("id") || "").trim();
        if (!id) return jsonResponse({ error: "missing id" }, 400);
        const row = await env.DB.prepare("SELECT * FROM reports WHERE id = ?").bind(id).first();
        if (!row) return jsonResponse({ error: "not found" }, 404);
        return jsonResponse({ report: row });
      }

      if (pathname === "/api/wrapped" || pathname.startsWith("/api/wrapped/")) {
        const rawUser = pathname === "/api/wrapped"
          ? (url.searchParams.get("username") || "yyx990803").replace(/^@/, "").trim()
          : decodeURIComponent(pathname.slice("/api/wrapped/".length)).replace(/\.svg$/i, "").replace(/^@/, "").trim();
        const theme = normalizeCardTheme(url.searchParams.get("theme"));
        const wrapRef = (request.headers.get("Referer") || "").toLowerCase();
        if (!wrapRef.includes("autohorse.top")) {
          ctx.waitUntil(
            env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES ('badge_renders', 1) ON CONFLICT(key) DO UPDATE SET value = value + 1")
              .run()
              .catch(() => {})
          );
        }
        let gh = await fetchGithubSummary(rawUser, env);
        if (!gh) {
          gh = {
            login: rawUser || "developer",
            name: rawUser || "developer",
            public_repos: 0,
            total_stars: 0,
            total_forks: 0,
            active_2026_repos: 0,
            followers: 0,
            top_lang: "N/A",
            top_langs: [{ lang: "Code", pct: 100 }],
            flagship_repo: { name: "repositories", stars: 0 },
            created_year: 2024
          };
        }
        const audit = computeGithubAudit(gh);
        return new Response(renderWrappedSvg(gh, audit.tierCode, audit.score, theme), {
          headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "Cache-Control": "public, max-age=1800, s-maxage=1800"
          }
        });
      }

      if (pathname === "/2026" || pathname === "/2026/" || pathname === "/wrapped" || pathname === "/wrapped/") {
        return Response.redirect("https://autohorse.top/guides/github-wrapped-2026-receipt", 302);
      }

      if (pathname.startsWith("/2026/") || pathname.startsWith("/en/2026/") || pathname.startsWith("/wrapped/")) {
        const isEn = pathname.startsWith("/en/2026/");
        const prefix = isEn ? "/en/2026/" : (pathname.startsWith("/wrapped/") ? "/wrapped/" : "/2026/");
        const rawUser = decodeURIComponent(pathname.slice(prefix.length).split("/")[0] || "").replace(/^@/, "").trim() || "yyx990803";
        if (pathname.startsWith("/wrapped/")) {
          return Response.redirect(`https://autohorse.top/2026/${encodeURIComponent(rawUser)}`, 301);
        }
        let gh = await fetchGithubSummary(rawUser, env).catch(() => null);
        if (!gh) {
          gh = {
            login: rawUser,
            name: rawUser,
            public_repos: 0,
            total_stars: 0,
            total_forks: 0,
            active_2026_repos: 0,
            followers: 0,
            top_lang: "N/A",
            top_langs: [{ lang: "Code", pct: 100 }],
            flagship_repo: { name: "repositories", stars: 0 },
            created_year: 2024
          };
        }
        const audit = computeGithubAudit(gh);
        return new Response(renderWrappedSsrPage(gh, audit, isEn), {
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=600" }
        });
      }

      if (pathname === "/api/pin" || pathname.startsWith("/api/repo/")) {
        let owner = "";
        let repo = "";
        if (pathname === "/api/pin") {
          owner = (url.searchParams.get("username") || url.searchParams.get("owner") || "autohorsetoplab").trim();
          repo = (url.searchParams.get("repo") || "autohorse").trim();
        } else {
          const rest = decodeURIComponent(pathname.slice("/api/repo/".length)).replace(/\.svg$/i, "");
          const segs = rest.split("/").filter(Boolean);
          owner = segs[0] || "autohorsetoplab";
          repo = segs[1] || "autohorse";
        }
        const theme = normalizeCardTheme(url.searchParams.get("theme"));
        const repoRef = (request.headers.get("Referer") || "").toLowerCase();
        if (!repoRef.includes("autohorse.top")) {
          ctx.waitUntil(
            env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES ('badge_renders', 1) ON CONFLICT(key) DO UPDATE SET value = value + 1")
              .run()
              .catch(() => {})
          );
        }
        let repoData = await fetchRepoSummary(owner, repo, env);
        if (!repoData) {
          repoData = {
            full_name: `${owner}/${repo}`,
            description: "GitHub open-source repository (cached snapshot pending)",
            stargazers_count: 0,
            forks_count: 0,
            open_issues_count: 0,
            language: "N/A",
            license: "OSS"
          };
        }
        return new Response(renderRepoCardSvg(repoData, theme), {
          headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "Cache-Control": "public, max-age=1800, s-maxage=1800"
          }
        });
      }

      if (pathname === "/api/card" || pathname.startsWith("/api/card/")) {
        const rawUser = pathname === "/api/card"
          ? (url.searchParams.get("username") || "torvalds").replace(/^@/, "").trim()
          : decodeURIComponent(pathname.slice("/api/card/".length)).replace(/\.svg$/i, "").replace(/^@/, "").trim();
        const theme = normalizeCardTheme(url.searchParams.get("theme"));
        const cardRef = (request.headers.get("Referer") || "").toLowerCase();
        if (!cardRef.includes("autohorse.top")) {
          ctx.waitUntil(
            env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES ('badge_renders', 1) ON CONFLICT(key) DO UPDATE SET value = value + 1")
              .run()
              .catch(() => {})
          );
        }

        let gh = await fetchGithubSummary(rawUser, env);
        let tierCode = "B_WRANGLER";
        let score = 78;
        let axes = [78, 74, 78, 70, 80];

        if (gh) {
          const audit = computeGithubAudit(gh);
          score = audit.score;
          tierCode = audit.tierCode;
          axes = audit.axes;
        } else {
          const row = await env.DB.prepare("SELECT * FROM reports WHERE id = ?")
            .bind(`gh-${rawUser.toLowerCase()}`)
            .first();
          if (row) {
            tierCode = row.tier_code;
            score = row.score;
            try {
              const p = JSON.parse(row.payload_json);
              axes = p.axes || axes;
              gh = {
                login: row.handle || rawUser,
                name: row.handle || rawUser,
                public_repos: p.public_repos || 0,
                total_stars: p.total_stars || 0,
                followers: p.followers || 0,
                top_lang: p.top_lang || "N/A",
                created_year: 2024
              };
            } catch {}
          }
        }

        if (!gh) {
          gh = { login: rawUser || "developer", name: rawUser || "developer", public_repos: 0, total_stars: 0, followers: 0, top_lang: "N/A", created_year: 2024 };
        }

        const svg = renderGithubCardSvg(gh, tierCode, score, axes, theme);
        return new Response(svg, {
          headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "Cache-Control": "public, max-age=1800, s-maxage=1800"
          }
        });
      }

      if (pathname.startsWith("/api/badge/")) {
        const rawUser = decodeURIComponent(pathname.slice("/api/badge/".length)).replace(/\.svg$/i, "");
        const badgeRef = (request.headers.get("Referer") || "").toLowerCase();
        if (!badgeRef.includes("autohorse.top")) {
          ctx.waitUntil(
            env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES ('badge_renders', 1) ON CONFLICT(key) DO UPDATE SET value = value + 1")
              .run()
              .catch(() => {})
          );
        }
        const row = await env.DB.prepare("SELECT * FROM reports WHERE id = ?")
          .bind(`gh-${rawUser.toLowerCase()}`)
          .first();

        let tierCode = "A_RANCHER";
        let score = 85;
        let stars = 0;

        if (row) {
          tierCode = row.tier_code;
          score = row.score;
          try { stars = JSON.parse(row.payload_json).total_stars || 0; } catch {}
        } else {
          const gh = await fetchGithubSummary(rawUser, env);
          if (gh) {
            stars = gh.total_stars;
            const pts = Math.min(30, gh.public_repos * 0.9) + Math.min(38, Math.log10(gh.total_stars + 1) * 14) + 20;
            score = Math.max(40, Math.min(99, Math.round(pts)));
            tierCode = scoreToTier(score);
          }
        }

        const svg = renderGithubBadgeSvg(rawUser, tierCode, score, stars);
        return new Response(svg, {
          headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "Cache-Control": "public, max-age=1800, s-maxage=1800"
          }
        });
      }

      if (pathname.startsWith("/api/og/")) {
        const id = decodeURIComponent(pathname.slice("/api/og/".length)).replace(/\.svg$/i, "");
        let svg;
        if (id && id !== "default") {
          const row = await env.DB.prepare("SELECT * FROM reports WHERE id = ?").bind(id).first();
          if (row) {
            const t = TIER_META[row.tier_code] || TIER_META.B_WRANGLER;
            svg = renderOgSvg(t.en, row.summary_en, t.badge, row.score, row.handle);
          }
        }
        if (!svg) {
          svg = renderOgSvg("Stop Pulling the Cart.", "2026 Workflow Audit · GitHub Spec Card · 36 Free Automation Tools", "VOL. 26", "96", "autohorse.top");
        }
        return new Response(svg, {
          headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600"
          }
        });
      }

      if (pathname === "/api/upvote" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const toolId = String(body.tool_id || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
        if (!toolId) return jsonResponse({ error: "invalid tool_id" }, 400);

        const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
        const lockKey = await sha256Short(`vote|${toolId}|${ip}`);
        const lockRes = await env.DB.prepare("INSERT OR IGNORE INTO vote_locks (lock_key, created_at) VALUES (?, ?)")
          .bind(lockKey, new Date().toISOString())
          .run();

        if (lockRes.meta?.changes > 0) {
          await env.DB.prepare(
            "INSERT INTO tool_votes (tool_id, votes) VALUES (?, 1) ON CONFLICT(tool_id) DO UPDATE SET votes = votes + 1"
          ).bind(toolId).run();
        }
        return jsonResponse({ ok: true });
      }

      if (pathname === "/api/submit-tool" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const name = String(body.name || "").trim().slice(0, 60);
        const toolUrl = String(body.url || "").trim().slice(0, 200);
        const cat = String(body.category || "workflow").trim().slice(0, 24);
        const desc = String(body.desc || "").trim().slice(0, 200);
        if (!name || !toolUrl.startsWith("http")) {
          return jsonResponse({ error: "invalid submission" }, 400);
        }
        await env.DB.prepare(
          "INSERT INTO tool_submissions (name, url, category, desc_en, desc_zh, status, created_at) VALUES (?, ?, ?, ?, ?, 'pending', ?)"
        ).bind(name, toolUrl, cat, desc, desc, new Date().toISOString()).run();
        console.log(JSON.stringify({ message: "tool_submitted", name, url: toolUrl }));
        return jsonResponse({ ok: true });
      }

      if (pathname === "/vs" || pathname === "/vs/" || pathname === "/en/vs" || pathname === "/en/vs/") {
        return new Response(renderVsHubSsrPage(pathname.startsWith("/en/")), {
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=600" }
        });
      }

      if (pathname.startsWith("/vs/") || pathname.startsWith("/en/vs/")) {
        const isEnVs = pathname.startsWith("/en/vs/");
        const rawRest = isEnVs ? pathname.slice(7) : pathname.slice(4);
        const parts = rawRest.split("/").filter(Boolean).map(decodeURIComponent);
        if (parts.length === 1) {
          const cv = COMMERCIAL_VS_PAGES.find((x) => x.slug === parts[0]);
          if (cv) {
            return new Response(renderCommercialVsPage(cv, isEnVs), {
              headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=600" }
            });
          }
        }
        const assetResp = await env.ASSETS.fetch(new URL("/index.html", request.url));
        if (parts.length < 2) return assetResp;
        const cleanA = parts[0].replace(/[^a-zA-Z0-9-]/g, "").slice(0, 39) || "torvalds";
        const cleanB = parts[1].replace(/[^a-zA-Z0-9-]/g, "").slice(0, 39) || "yyx990803";
        const [ghA, ghB] = await Promise.all([
          fetchGithubSummary(cleanA, env).catch(() => null),
          fetchGithubSummary(cleanB, env).catch(() => null)
        ]);
        const audA = ghA ? computeGithubAudit(ghA) : { score: 80, tierCode: "A_RANCHER" };
        const audB = ghB ? computeGithubAudit(ghB) : { score: 80, tierCode: "A_RANCHER" };
        const canonical = `https://autohorse.top/vs/${encodeURIComponent(ghA?.login || cleanA)}/${encodeURIComponent(ghB?.login || cleanB)}`;
        const starsAStr = ghA ? `${ghA.total_stars.toLocaleString()} ★ (${ghA.top_lang})` : "GitHub";
        const starsBStr = ghB ? `${ghB.total_stars.toLocaleString()} ★ (${ghB.top_lang})` : "GitHub";
        const customTitle = `@${escapeXml(ghA?.login || cleanA)} vs @${escapeXml(ghB?.login || cleanB)} — GitHub Open-Source Spec-Sheet Comparison | AutoHorse`;
        const customDesc = `Side-by-side GitHub audit: @${escapeXml(ghA?.login || cleanA)} (${starsAStr}, Index ${audA.score}/100) vs @${escapeXml(ghB?.login || cleanB)} (${starsBStr}, Index ${audB.score}/100) · 公开仓库、总星标与五维战力对比。`;
        const vsJsonLd = JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: `@${ghA?.login || cleanA} vs @${ghB?.login || cleanB} — GitHub Spec-Sheet Comparison`,
          description: customDesc,
          url: canonical
        });
        const ssrVsSection = `
    <section class="board-card" style="margin-top:28px;">
      <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[ARCHIVAL DOSSIER · HEAD-TO-HEAD SPEC COMPARISON]</div>
      <h2 style="font-family:var(--serif);font-size:1.35rem;margin-bottom:10px;">@${escapeXml(ghA?.login || cleanA)} vs @${escapeXml(ghB?.login || cleanB)} — GitHub Open-Source Telemetry</h2>
      <p style="font-size:0.92rem;color:#3A3834;margin-bottom:16px;">${customDesc}</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px;margin-bottom:16px;">
        <a href="/u/${encodeURIComponent(ghA?.login || cleanA)}" style="display:block;border:1px solid #C8C1B4;padding:10px;background:#fff;">
          <img src="/api/card/${encodeURIComponent(ghA?.login || cleanA)}.svg" alt="@${escapeXml(ghA?.login || cleanA)} GitHub Spec-Sheet Card" width="495" height="195" style="width:100%;height:auto;display:block;" loading="lazy" />
        </a>
        <a href="/u/${encodeURIComponent(ghB?.login || cleanB)}" style="display:block;border:1px solid #C8C1B4;padding:10px;background:#fff;">
          <img src="/api/card/${encodeURIComponent(ghB?.login || cleanB)}.svg" alt="@${escapeXml(ghB?.login || cleanB)} GitHub Spec-Sheet Card" width="495" height="195" style="width:100%;height:auto;display:block;" loading="lazy" />
        </a>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;font-family:var(--mono);font-size:0.76rem;">
        <a href="/vs/torvalds/yyx990803" class="nav-btn">@torvalds vs @yyx990803</a>
        <a href="/vs/sindresorhus/antfu" class="nav-btn">@sindresorhus vs @antfu</a>
        <a href="/vs/karpathy/shadcn" class="nav-btn">@karpathy vs @shadcn</a>
        <a href="/vs/gaearon/tj" class="nav-btn">@gaearon vs @tj</a>
        <a href="/guides/github-profile-vs-compare" class="nav-btn">VS Guide →</a>
        <a href="/guides/github-readme-stats-alternative" class="nav-btn">README SVG Card →</a>
      </div>
    </section>`;

        let html = await assetResp.text();
        html = html
          .replace(/<title>.*?<\/title>/, `<title>${customTitle}</title>`)
          .replace(/name="description" content="[^"]*"/, `name="description" content="${customDesc}"`)
          .replace('<link rel="canonical" href="https://autohorse.top/" />', `<link rel="canonical" href="${escapeXml(canonical)}" />`)
          .replace(/property="og:title" content="[^"]*"/, `property="og:title" content="${customTitle}"`)
          .replace(/property="og:description" content="[^"]*"/, `property="og:description" content="${customDesc}"`)
          .replace(/property="og:url" content="[^"]*"/, `property="og:url" content="${escapeXml(canonical)}"`)
          .replace("</head>", `  <script type="application/ld+json">${vsJsonLd}</script>\n</head>`)
          .replace("</main>", `${ssrVsSection}\n  </main>`);
        return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=600" } });
      }

      if (pathname.startsWith("/r/") || pathname.startsWith("/u/")) {
        const isGh = pathname.startsWith("/u/");
        const slug = decodeURIComponent(pathname.slice(3).split("/")[0] || "").trim();
        const lookupId = isGh ? `gh-${slug.toLowerCase()}` : slug;
        let row = lookupId
          ? await env.DB.prepare("SELECT * FROM reports WHERE id = ?").bind(lookupId).first().catch(() => null)
          : null;

        if (!row && isGh && slug) {
          const gh = await fetchGithubSummary(slug, env).catch(() => null);
          if (gh) {
            const aud = computeGithubAudit(gh);
            row = {
              id: `gh-${gh.login.toLowerCase()}`,
              mode: "github",
              handle: gh.login,
              tier_code: aud.tierCode,
              score: aud.score,
              summary_zh: `开源履历核验：@${gh.login} (${gh.name}) 维护 ${gh.public_repos} 个公开仓库，累计获得 ${gh.total_stars.toLocaleString()} 星标，主力语言 ${gh.top_lang}。`,
              summary_en: `Open-source audit: @${gh.login} maintains ${gh.public_repos} public repositories totaling ${gh.total_stars.toLocaleString()} stars (primary: ${gh.top_lang}).`
            };
          }
        }

        const assetResp = await env.ASSETS.fetch(new URL("/index.html", request.url));
        if (!row) return assetResp;

        const tier = TIER_META[row.tier_code] || TIER_META.B_WRANGLER;
        const canonical = isGh
          ? `https://autohorse.top/u/${encodeURIComponent(row.handle)}`
          : `https://autohorse.top/r/${encodeURIComponent(row.id)}`;
        const customTitle = isGh
          ? `@${escapeXml(row.handle)} · [${tier.badge}] GitHub Spec-Sheet & Audit (${row.score}/100) — AutoHorse`
          : `@${escapeXml(row.handle)} · [${tier.badge}] ${tier.zh} (${row.score}/100) — AutoHorse`;
        const customDesc = escapeXml(row.summary_en ? `${row.summary_zh} ${row.summary_en}` : row.summary_zh);
        const ogImg = `https://autohorse.top/api/og/${encodeURIComponent(row.id)}.svg`;
        const profileJsonLd = JSON.stringify({
          "@context": "https://schema.org",
          "@type": isGh ? "ProfilePage" : "WebPage",
          name: `@${row.handle} — AutoHorse Inspection Slip (${row.score}/100)`,
          description: row.summary_en || row.summary_zh,
          url: canonical,
          ...(isGh ? { mainEntity: { "@type": "Person", name: row.handle, identifier: row.handle, sameAs: `https://github.com/${row.handle}` } } : {})
        });
        const ssrProfileSection = isGh ? `
    <section class="board-card" style="margin-top:28px;">
      <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[ARCHIVAL README SPEC-SHEET · @${escapeXml(row.handle)}]</div>
      <h2 style="font-family:var(--serif);font-size:1.3rem;margin-bottom:8px;">@${escapeXml(row.handle)} — [${tier.badge}] ${row.score}/100</h2>
      <p style="font-size:0.92rem;color:#3A3834;margin-bottom:14px;">${customDesc}</p>
      <div style="max-width:495px;margin-bottom:14px;border:1px solid #C8C1B4;background:#fff;padding:8px;">
        <img src="/api/card/${encodeURIComponent(row.handle)}.svg" alt="@${escapeXml(row.handle)} GitHub README SVG Spec-Sheet" width="495" height="195" style="width:100%;height:auto;display:block;" loading="lazy" />
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;font-family:var(--mono);font-size:0.76rem;">
        <a href="/2026/${encodeURIComponent(row.handle)}" class="primary-btn" style="padding:5px 10px;font-size:0.75rem;">2026 Annual Receipt →</a>
        <a href="/vs/${encodeURIComponent(row.handle)}/torvalds" class="nav-btn">VS @torvalds →</a>
        <a href="/vs/${encodeURIComponent(row.handle)}/yyx990803" class="nav-btn">VS @yyx990803 →</a>
        <a href="/guides/github-readme-stats-alternative" class="nav-btn">Embed SVG Card in README →</a>
      </div>
      ${renderCostCtaStrip(false)}
    </section>` : "";

        let html = await assetResp.text();
        html = html
          .replace(/<title>.*?<\/title>/, `<title>${customTitle}</title>`)
          .replace(/name="description" content="[^"]*"/, `name="description" content="${customDesc}"`)
          .replace('<link rel="canonical" href="https://autohorse.top/" />', `<link rel="canonical" href="${escapeXml(canonical)}" />`)
          .replace(/property="og:title" content="[^"]*"/, `property="og:title" content="${customTitle}"`)
          .replace(/property="og:description" content="[^"]*"/, `property="og:description" content="${customDesc}"`)
          .replace(/property="og:url" content="[^"]*"/, `property="og:url" content="${escapeXml(canonical)}"`)
          .replace(/property="og:image" content="[^"]*"/, `property="og:image" content="${ogImg}"`)
          .replace(/name="twitter:image" content="[^"]*"/, `name="twitter:image" content="${ogImg}"`)
          .replace("</head>", `  <script type="application/ld+json">${profileJsonLd}</script>\n</head>`)
          .replace("</main>", `${ssrProfileSection}\n  </main>`);

        return new Response(html, {
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=600" }
        });
      }

      const assetOut = await env.ASSETS.fetch(request);
      if (pathname.endsWith(".js") && !assetOut.headers.get("Content-Type")) {
        const hdrs = new Headers(assetOut.headers);
        hdrs.set("Content-Type", "application/javascript; charset=utf-8");
        return new Response(assetOut.body, { status: assetOut.status, headers: hdrs });
      }
      return assetOut;
    } catch (err) {
      console.error(JSON.stringify({
        message: "worker_unhandled_error",
        path: pathname,
        error: err instanceof Error ? err.message : String(err)
      }));
      return jsonResponse({ error: "Internal server error" }, 500);
    }
  }
};
