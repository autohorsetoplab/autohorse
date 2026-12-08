// AutoHorse (autohorse.top) — Cloudflare Worker Entrypoint
// Bindings: env.DB (D1), env.AI (Workers AI), env.ASSETS (Static Assets)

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
  karpathy: { login: "karpathy", name: "Andrej Karpathy", avatar_url: "https://avatars.githubusercontent.com/u/241138?v=4", public_repos: 62, followers: 138000, total_stars: 185000, top_lang: "Python", created_year: 2010 }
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
  if (r.includes("ruanyifeng") || r.includes("weekly") || r.includes("ruanyf")) return "ruanyf-weekly";
  if (r.includes("hellogithub")) return "hellogithub";
  if (r.includes("t.co") || r.includes("x.com") || r.includes("twitter.com")) return "x-twitter";
  if (r.includes("google.")) return "google";
  if (r.includes("bing.")) return "bing";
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

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    try {
      if (pathname === `/${INDEXNOW_KEY}.txt`) {
        return new Response(INDEXNOW_KEY, {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" }
        });
      }

      if (pathname === "/sitemap.xml") {
        const recent = await env.DB.prepare("SELECT id, mode, handle, created_at FROM reports ORDER BY created_at DESC LIMIT 50")
          .all()
          .catch(() => ({ results: [] }));
        const today = "2026-12-08";
        let urls = `
  <url><loc>https://autohorse.top/</loc><lastmod>${today}</lastmod><changefreq>hourly</changefreq><priority>1.0</priority></url>
  <url><loc>https://autohorse.top/?lang=zh</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>
  <url><loc>https://autohorse.top/?lang=en</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>`;
        for (const r of recent.results || []) {
          const loc = r.mode === "github"
            ? `https://autohorse.top/u/${encodeURIComponent(r.handle)}`
            : `https://autohorse.top/r/${encodeURIComponent(r.id)}`;
          urls += `\n  <url><loc>${escapeXml(loc)}</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`;
        }
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}\n</urlset>`;
        return new Response(xml, {
          headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=900" }
        });
      }

      if (pathname === "/api/visit" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const day = new Date().toISOString().slice(0, 10);
        const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
        const ua = (request.headers.get("User-Agent") || "").slice(0, 80);
        const country = request.cf?.country || "XX";
        const refKey = `ref:${classifyReferrer(body.ref)}`;
        const visitorHash = await sha256Short(`${day}|${ip}|${ua}|autohorse-salt`);

        ctx.waitUntil(
          env.DB.batch([
            env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES ('total_pv', 1) ON CONFLICT(key) DO UPDATE SET value = value + 1"),
            env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET value = value + 1").bind(`day:${day}`),
            env.DB.prepare("INSERT INTO site_metrics (key, value) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET value = value + 1").bind(refKey),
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

        return jsonResponse({
          pv: metricMap.total_pv || 1,
          uv: uvRes?.cnt || 1,
          cards: metricMap.total_reports || 0,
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
        const payload = {
          axes,
          public_repos: gh.public_repos,
          total_stars: gh.total_stars,
          followers: gh.followers,
          top_lang: gh.top_lang
        };
        const now = new Date().toISOString();

        await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO reports (id, mode, handle, avatar_url, tier_code, score, hours_saved, summary_zh, summary_en, payload_json, views, created_at)
             VALUES (?, 'github', ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
             ON CONFLICT(id) DO UPDATE SET tier_code = excluded.tier_code, score = excluded.score, summary_zh = excluded.summary_zh, summary_en = excluded.summary_en, payload_json = excluded.payload_json, views = reports.views + 1`
          ).bind(id, gh.login, gh.avatar_url, tierCode, score, hoursSaved, summaryZh, summaryEn, JSON.stringify(payload), now),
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
            payload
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

      if (pathname.startsWith("/api/badge/")) {
        const rawUser = decodeURIComponent(pathname.slice("/api/badge/".length)).replace(/\.svg$/i, "");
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
          svg = renderOgSvg("Stop Pulling the Cart.", "2026 Workflow Audit · GitHub Spec Badge · 24 Free Automation Tools", "VOL. 26", "96", "autohorse.top");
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

      if (pathname.startsWith("/r/") || pathname.startsWith("/u/")) {
        const isGh = pathname.startsWith("/u/");
        const slug = decodeURIComponent(pathname.slice(3).split("/")[0] || "");
        const lookupId = isGh ? `gh-${slug.toLowerCase()}` : slug;
        const row = lookupId
          ? await env.DB.prepare("SELECT * FROM reports WHERE id = ?").bind(lookupId).first().catch(() => null)
          : null;

        const assetResp = await env.ASSETS.fetch(new URL("/index.html", request.url));
        if (!row) return assetResp;

        const tier = TIER_META[row.tier_code] || TIER_META.B_WRANGLER;
        const customTitle = `@${escapeXml(row.handle)} · [${tier.badge}] ${tier.zh} (${row.score}/100) — AutoHorse`;
        const customDesc = escapeXml(row.summary_zh);
        const ogImg = `https://autohorse.top/api/og/${encodeURIComponent(row.id)}.svg`;

        let html = await assetResp.text();
        html = html
          .replace(/<title>.*?<\/title>/, `<title>${customTitle}</title>`)
          .replace(/property="og:title" content="[^"]*"/, `property="og:title" content="${customTitle}"`)
          .replace(/property="og:description" content="[^"]*"/, `property="og:description" content="${customDesc}"`)
          .replace(/property="og:image" content="[^"]*"/, `property="og:image" content="${ogImg}"`)
          .replace(/name="twitter:image" content="[^"]*"/, `name="twitter:image" content="${ogImg}"`);

        return new Response(html, {
          headers: { "Content-Type": "text/html; charset=utf-8" }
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
