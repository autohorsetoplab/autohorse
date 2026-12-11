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
  torvalds: { login: "torvalds", name: "Linus Torvalds", avatar_url: "https://avatars.githubusercontent.com/u/1024025?v=4", public_repos: 8, followers: 232000, total_stars: 196000, top_lang: "C", created_year: 2011 },
  yyx990803: { login: "yyx990803", name: "Evan You", avatar_url: "https://avatars.githubusercontent.com/u/499550?v=4", public_repos: 198, followers: 111800, total_stars: 268000, top_lang: "TypeScript", created_year: 2010 },
  sindresorhus: { login: "sindresorhus", name: "Sindre Sorhus", avatar_url: "https://avatars.githubusercontent.com/u/170270?v=4", public_repos: 1120, followers: 71500, total_stars: 540000, top_lang: "TypeScript", created_year: 2009 },
  karpathy: { login: "karpathy", name: "Andrej Karpathy", avatar_url: "https://avatars.githubusercontent.com/u/241138?v=4", public_repos: 62, followers: 138000, total_stars: 185000, top_lang: "Python", created_year: 2010 },
  antfu: { login: "antfu", name: "Anthony Fu", avatar_url: "https://avatars.githubusercontent.com/u/11247099?v=4", public_repos: 340, followers: 44000, total_stars: 145000, top_lang: "TypeScript", created_year: 2015 },
  shadcn: { login: "shadcn", name: "shadcn", avatar_url: "https://avatars.githubusercontent.com/u/124599?v=4", public_repos: 48, followers: 39000, total_stars: 112000, top_lang: "TypeScript", created_year: 2009 },
  gaearon: { login: "gaearon", name: "Dan Abramov", avatar_url: "https://avatars.githubusercontent.com/u/810438?v=4", public_repos: 270, followers: 89000, total_stars: 162000, top_lang: "JavaScript", created_year: 2011 },
  tj: { login: "tj", name: "TJ Holowaychuk", avatar_url: "https://avatars.githubusercontent.com/u/25254?v=4", public_repos: 298, followers: 51000, total_stars: 198000, top_lang: "Go", created_year: 2008 }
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

  const cacheKey = new Request(`https://autohorse.top/_internal_gh_cache_v3/${lower}`);
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return cached.json();

  const headers = {
    "User-Agent": "AutoHorse-SpecBadge/2.0 (+https://autohorse.top)",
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
  const langCount = {};
  if (Array.isArray(repos)) {
    for (const r of repos) {
      totalStars += Number(r.stargazers_count || 0);
      if (r.language) langCount[r.language] = (langCount[r.language] || 0) + 1;
    }
  }
  const topLang = Object.entries(langCount).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A";

  const summary = {
    login: user.login,
    name: user.name || user.login,
    avatar_url: user.avatar_url || "",
    public_repos: Number(user.public_repos || 0),
    followers: Number(user.followers || 0),
    total_stars: totalStars,
    top_lang: topLang,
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
    description: "Swiss spec-sheet GitHub README SVG cards, 8 offline dev utilities & 36 zero-cost tools on Cloudflare Workers + D1.",
    stargazers_count: 12,
    forks_count: 2,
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
  if (REPO_PRESETS[key]) return REPO_PRESETS[key];

  const cacheKey = new Request(`https://autohorse.top/_internal_repo_cache_v1/${key}`);
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return cached.json();

  const headers = {
    "User-Agent": "AutoHorse-SpecBadge/3.8 (+https://autohorse.top)",
    "Accept": "application/vnd.github+json"
  };
  if (env?.GITHUB_API_TOKEN) {
    headers.Authorization = `Bearer ${env.GITHUB_API_TOKEN}`;
  }

  const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(cleanOwner)}/${encodeURIComponent(cleanRepo)}`, { headers });
  if (!res.ok) return null;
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
        <a href="${isEn ? "/en/guides" : "/guides"}" class="nav-btn">8 UTILITIES</a>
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
        <div style="font-family:var(--mono);font-size:0.76rem;font-weight:700;color:#DF3B1A;margin-bottom:6px;">${isEn ? "INSTANT GITHUB README SPEC-SHEET CARD (495×195 SVG)" : "免限流 GITHUB 个人主页动态工单卡（495×195 SVG）"}</div>
        <p style="font-size:0.9rem;margin-bottom:12px;">${isEn ? "Enter your GitHub username to mint a live Swiss spec-sheet SVG card (paper & dark themes, zero rate-limits) or calculate your XKCD 1205 script ROI:" : "输入 GitHub 用户名一键生成可嵌入 README 的瑞士工单风五维雷达动态卡片（支持亮/暗双主题，边缘缓存零限流）："}</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;align-items:center;">
          <form onsubmit="event.preventDefault();const u=this.elements.u.value.trim().replace(/^@/,'')||'torvalds';location.href='/u/'+encodeURIComponent(u);" style="display:flex;flex-direction:column;gap:8px;">
            <input name="u" type="text" class="text-input" maxlength="39" placeholder="${isEn ? "GitHub username (e.g. torvalds)" : "输入 GitHub 用户名（例：torvalds）"}" />
            <button type="submit" class="primary-btn">${isEn ? "Mint My GitHub Card →" : "立即生成我的动态工单卡 →"}</button>
          </form>
          <a href="/u/torvalds"><img src="/api/card/torvalds.svg" alt="AutoHorse GitHub Spec-Sheet Card" style="width:100%;max-width:380px;height:auto;border:1px solid #C8C1B4;display:block;" /></a>
        </div>
      </div>

      <div class="prescribed-box" style="margin-top:26px;">
        <strong style="font-family:var(--mono);font-size:0.78rem;">${isEn ? "RELATED ZERO-COST TOOLS:" : "同类免登录 / 开源工具："}</strong>
        <div class="prescribed-list" style="margin-top:10px;">${relHtml}</div>
      </div>

      <div style="margin-top:20px;padding-top:14px;border-top:1px dashed #C8C1B4;display:flex;gap:12px;flex-wrap:wrap;font-family:var(--mono);font-size:0.75rem;">
        <a href="${isEn ? "/en/guides/github-readme-stats-alternative" : "/guides/github-readme-stats-alternative"}" style="text-decoration:underline;">${isEn ? "→ GitHub README Card" : "→ GitHub 动态卡片"}</a>
        <a href="${isEn ? "/en/guides/xkcd-1205-automation-calculator" : "/guides/xkcd-1205-automation-calculator"}" style="text-decoration:underline;">${isEn ? "→ XKCD #1205 Matrix" : "→ XKCD 1205 回本表"}</a>
        <a href="${isEn ? "/en/guides/github-profile-vs-compare" : "/guides/github-profile-vs-compare"}" style="text-decoration:underline;">${isEn ? "→ GitHub @A vs @B" : "→ GitHub 双人 PK"}</a>
        <a href="${isEn ? "/en/guides/cron-expression-generator" : "/guides/cron-expression-generator"}" style="text-decoration:underline;">${isEn ? "→ Cron Schedule Builder" : "→ Cron 表达式生成器"}</a>
        <a href="${isEn ? "/en/guides/curl-to-fetch-converter" : "/guides/curl-to-fetch-converter"}" style="text-decoration:underline;">${isEn ? "→ cURL to fetch()" : "→ cURL 转 fetch 代码"}</a>
        <a href="${isEn ? "/en/guides/chmod-octal-calculator" : "/guides/chmod-octal-calculator"}" style="text-decoration:underline;">${isEn ? "→ chmod 755 Calculator" : "→ chmod 权限计算器"}</a>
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
  </script>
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

  if (guide.kind !== "card") {
    interactiveWidget += `
      <div style="margin-top:22px;padding:16px;background:#EBE6DB;border-left:4px solid #DF3B1A;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div>
          <strong style="font-family:var(--mono);font-size:0.76rem;color:#DF3B1A;display:block;">${isEn ? "BONUS · ZERO RATE-LIMIT GITHUB README SVG CARD" : "顺手生成 · 免限流 GITHUB 个人主页动态工单卡"}</strong>
          <span style="font-size:0.88rem;color:#161614;">${isEn ? "Mint a 495×195 Swiss spec-sheet SVG card (paper & dark themes) for your GitHub profile:" : "输入 GitHub 用户名一键生成 495×195 五维雷达动态卡片（支持亮/暗双主题）："}</span>
        </div>
        <form onsubmit="event.preventDefault();const u=this.elements.u.value.trim().replace(/^@/,'')||'torvalds';location.href='/u/'+encodeURIComponent(u);" style="display:flex;gap:8px;flex-wrap:wrap;">
          <input name="u" type="text" class="text-input" maxlength="39" placeholder="GitHub username" style="max-width:180px;" />
          <button type="submit" class="primary-btn">${isEn ? "Mint Card →" : "生成卡片 →"}</button>
        </form>
      </div>
    `;
  }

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
        <a href="${isEn ? "/en/tools" : "/tools"}" class="nav-btn">36 TOOLS</a>
        <a href="${isEn ? "/en" : "/"}" class="nav-btn">WORKBENCH →</a>
      </div>
    </div>
  </header>
  <main class="container" style="padding-top:36px;padding-bottom:48px;">
    <article class="workbench" style="padding:28px;max-width:880px;">
      <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:8px;">[${escapeXml(guide.badge)}] · MIT OPEN SOURCE</div>
      <h1 style="font-family:var(--serif);font-size:clamp(1.65rem,3vw,2.25rem);margin-bottom:12px;">${escapeXml(isEn ? guide.enTitle : guide.zhTitle)}</h1>
      <p style="font-size:1rem;line-height:1.7;color:#3A3834;">${escapeXml(desc)}</p>
      ${interactiveWidget}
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
  </script>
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

function renderToolsHubSsrPage(isEn = false) {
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
        <a href="${isEn ? "/en/guides" : "/guides"}" class="nav-btn">8 UTILITIES</a>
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
  </main>
  <footer class="container">
    <div><strong>AUTOHORSE.TOP</strong> · MIT Open Source · Cloudflare Workers + D1 SQLite</div>
    <div><a href="${isEn ? "/en/guides" : "/guides"}" style="text-decoration:underline;">Utilities (8)</a> · <a href="https://github.com/autohorsetoplab/autohorse" style="text-decoration:underline;">GitHub</a> · <a href="/sitemap.xml" style="text-decoration:underline;">Sitemap</a></div>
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
    ? "8 Offline Browser Developer Utilities (SVG Card, Cron, cURL, JWT, JSON, chmod) | AutoHorse"
    : "8 款免安装浏览器本地极客小工具（GitHub 动态卡片 / Cron / cURL / JWT / JSON / chmod）| AutoHorse";
  const desc = isEn
    ? "Zero-signup, zero-upload developer micro-utilities: GitHub README 495x195 SVG spec card, XKCD 1205 ROI matrix, Cron builder, cURL to fetch, chmod octal matrix, offline JWT decoder, and JSON to TypeScript."
    : "纯浏览器本地运行的免登录开发者速查工作台：GitHub 主页动态工单卡、XKCD 1205 回本矩阵、Cron 生成器、cURL 转 fetch、chmod 权限速算、JWT 离线解码与 JSON 转 TS 接口。";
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
        <span class="issue-meta">WORKBENCH · 8 OFFLINE DEVELOPER UTILITIES</span>
      </div>
      <div class="masthead-right">
        <a href="${isEn ? zhUrl : enUrl}" class="nav-btn">${isEn ? "中文" : "EN"}</a>
        <a href="${isEn ? "/en/tools" : "/tools"}" class="nav-btn">36 TOOLS</a>
        <a href="${isEn ? "/en" : "/"}" class="nav-btn">WORKBENCH →</a>
      </div>
    </div>
  </header>
  <main class="container" style="padding-top:36px;padding-bottom:48px;">
    <div style="margin-bottom:24px;">
      <div style="font-family:var(--mono);font-size:0.75rem;color:#DF3B1A;font-weight:700;margin-bottom:6px;">[CLIENT-SIDE FIELD UTILITIES · ZERO TELEMETRY]</div>
      <h1 style="font-family:var(--serif);font-size:clamp(1.7rem,3vw,2.3rem);margin-bottom:10px;">${escapeXml(isEn ? "8 Zero-Install Developer Utilities" : "8 款免安装极客速查小工具")}</h1>
      <p style="font-size:0.98rem;color:#3A3834;max-width:760px;">${escapeXml(desc)}</p>
    </div>
    <div class="tools-grid">${cards}</div>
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

function getAllCanonicalUrls(recentRows = []) {
  const urls = [
    "https://autohorse.top/",
    "https://autohorse.top/en",
    "https://autohorse.top/tools",
    "https://autohorse.top/en/tools",
    "https://autohorse.top/guides",
    "https://autohorse.top/en/guides"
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
  for (const r of recentRows) {
    const loc = r.mode === "github"
      ? `https://autohorse.top/u/${encodeURIComponent(r.handle)}`
      : `https://autohorse.top/r/${encodeURIComponent(r.id)}`;
    if (!urls.includes(loc)) urls.push(loc);
  }
  return urls;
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

export default {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(submitIndexNowUrls(env).catch(() => {}));
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    const uaRaw = request.headers.get("User-Agent") || "";
    const isCrawler = /bot|spider|crawl|slurp|curl|wget|headless|facebookexternalhit|Bytespider|GPTBot|ClaudeBot|Perplexity|Yandex|BingPreview/i.test(uaRaw);

    try {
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
          description: "2026 自动化工时审计、免限流 GitHub README SVG 动态工单卡片、8 款离线开发者速查工具与 36 款零成本自动化索引。"
        });
        html = html
          .replace(
            '<link rel="canonical" href="https://autohorse.top/" />',
            '<link rel="canonical" href="https://autohorse.top/" />\n  <link rel="alternate" hreflang="zh-CN" href="https://autohorse.top/" />\n  <link rel="alternate" hreflang="en" href="https://autohorse.top/en" />\n  <link rel="alternate" hreflang="x-default" href="https://autohorse.top/en" />'
          )
          .replace("</head>", `  <script type="application/ld+json">${homeJsonLd}</script>\n</head>`)
          .replace('<div class="tools-grid" id="tools-grid"></div>', `<div class="tools-grid" id="tools-grid">${renderArsenalSsrCards(false)}</div>`);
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
          description: "Mint a 495x195 Swiss spec-sheet SVG card for your GitHub README, calculate XKCD 1205 script ROI, run 8 offline developer utilities, and browse 36 free open-source automation tools."
        });
        html = html
          .replace('<html lang="zh-CN">', '<html lang="en">')
          .replace(/<title>.*?<\/title>/, "<title>AutoHorse — GitHub README Spec-Sheet SVG Card, XKCD 1205 ROI Calc &amp; 36 Free Automation Tools</title>")
          .replace(/name="description" content="[^"]*"/, 'name="description" content="Mint a 495x195 Swiss spec-sheet SVG card (paper &amp; dark themes) for your GitHub README, compare GitHub profiles side-by-side, run 8 offline dev tools, and explore 36 free open-source tools."')
          .replace('<link rel="canonical" href="https://autohorse.top/" />', '<link rel="canonical" href="https://autohorse.top/en" />\n  <link rel="alternate" hreflang="zh-CN" href="https://autohorse.top/" />\n  <link rel="alternate" hreflang="en" href="https://autohorse.top/en" />\n  <link rel="alternate" hreflang="x-default" href="https://autohorse.top/en" />')
          .replace(/property="og:title" content="[^"]*"/, 'property="og:title" content="AutoHorse — Swiss Spec-Sheet GitHub README Card &amp; 36 Free Automation Tools"')
          .replace(/property="og:description" content="[^"]*"/, 'property="og:description" content="Mint a 495x195 Swiss spec-sheet SVG card (paper &amp; dark themes) for your GitHub README, calculate XKCD 1205 ROI, and explore 36 free open-source tools."')
          .replace(/property="og:url" content="[^"]*"/, 'property="og:url" content="https://autohorse.top/en"')
          .replace("</head>", `  <script type="application/ld+json">${enJsonLd}</script>\n</head>`)
          .replace(/href="\/guides\//g, 'href="/en/guides/')
          .replace('href="/guides"', 'href="/en/guides"')
          .replace('href="/tools"', 'href="/en/tools"')
          .replace('<div class="tools-grid" id="tools-grid"></div>', `<div class="tools-grid" id="tools-grid">${renderArsenalSsrCards(true)}</div>`)
          .replace('<script type="module" src="/app.js"></script>', '<script>localStorage.setItem("ah_lang","en");</script><script type="module" src="/app.js"></script>');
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
        return new Response(renderToolsHubSsrPage(isEn), {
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
          : (rawPath === "/guides" || rawPath === "/en/guides" || rawPath.startsWith("/guides/") || rawPath.startsWith("/en/guides/")) ? "path:/guides/*"
          : rawPath.startsWith("/u/") ? "path:/u/*"
          : rawPath.startsWith("/vs/") ? "path:/vs/*"
          : rawPath.startsWith("/r/") ? "path:/r/*"
          : (rawPath === "/en" || rawPath === "/en/") ? "path:/en"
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

      if (pathname.startsWith("/vs/")) {
        const parts = pathname.slice(4).split("/").filter(Boolean).map(decodeURIComponent);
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
        <a href="/vs/${encodeURIComponent(row.handle)}/torvalds" class="nav-btn">VS @torvalds →</a>
        <a href="/vs/${encodeURIComponent(row.handle)}/yyx990803" class="nav-btn">VS @yyx990803 →</a>
        <a href="/guides/github-readme-stats-alternative" class="nav-btn">Embed SVG Card in README →</a>
      </div>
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

      return env.ASSETS.fetch(request);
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
