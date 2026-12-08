// AutoHorse (autohorse.top) — Cloudflare Worker Entrypoint
// Bindings: env.DB (D1), env.AI (Workers AI), env.ASSETS (Static Assets)

const INDEXNOW_KEY = "4f8b92c1e7a64d3091b5c8e2f7a13d64";

const TIER_META = {
  SSR_ARCHITECT: { badge: "SSR", color: "#F59E0B", zh: "主权半人马架构师", en: "Sovereign AI Centaur" },
  A_RANCHER: { badge: "S", color: "#10B981", zh: "逍遥赛博牧马人", en: "Cyber Rancher" },
  B_WRANGLER: { badge: "A", color: "#38BDF8", zh: "进阶提示词驯马师", en: "Prompt Wrangler" },
  C_WORKHORSE: { badge: "B", color: "#A78BFA", zh: "超频纯血汗血宝马", en: "Overclocked Workhorse" },
  D_MANUAL: { badge: "C", color: "#FB7185", zh: "古法纯手工拉车圣体", en: "Artisanal Cart-Puller" }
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
  if (r.includes("ruanyifeng") || r.includes("weekly")) return "ruanyf-weekly";
  if (r.includes("t.co") || r.includes("x.com") || r.includes("twitter.com")) return "x-twitter";
  if (r.includes("google.")) return "google";
  if (r.includes("bing.")) return "bing";
  if (r.includes("jike") || r.includes("okjike")) return "jike";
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

function buildFallbackRoast(tierCode, handle, score) {
  const map = {
    SSR_ARCHITECT: {
      zh: `${handle} 在 2026 已经完成了硅基飞升：别人还在和表格肉搏，你的 AI Agent 已经在替你写周报、跑脚本、顺便反省人生了。`,
      en: `${handle} achieved full silicon leverage in 2026: while mortals wrestle spreadsheets, your fleet of scripts and agents pulls the entire cart.`
    },
    A_RANCHER: {
      zh: `表面云淡风轻准点下班，实则键盘底下藏着一整套自动化外挂。2026 你不是牛马，你是手握算力缰绳的赛博牧马人。`,
      en: `Logging off on time with suspiciously high output—you've quietly automated the boring 70% of your job and kept the credit.`
    },
    B_WRANGLER: {
      zh: `你已经摸到了 AI 偷懒的门道，但偶尔还是会陷入“调 Prompt 半小时，手动改只要五分钟”的哲学困境。再搭两条自动化工作流就能彻底起飞！`,
      en: `Half human, half copilot. You save hours on drafting, though you occasionally spend 25 minutes engineering a prompt for a 5-minute task.`
    },
    C_WORKHORSE: {
      zh: `扎心真相：2026 你确实用上了 AI，但效率提升的唯一结果是老板给你塞了三倍的活。2027 急需把重复杂活彻底脚本化！`,
      en: `Hard truth: AI made you twice as fast in 2026, and your reward was three times more tickets. Time to automate silently in 2027.`
    },
    D_MANUAL: {
      zh: `感天动地的 2026 纯手工匠人！每一格 Excel 都饱含你手腕的温度，连硅谷大模型看了都要起立给你敬一杯冰美式。`,
      en: `100% organic, free-range, artisanal manual labor! Every spreadsheet cell was clicked by hand—silicon agents salute your wrist endurance.`
    }
  };
  return map[tierCode] || map.B_WRANGLER;
}

async function generateOptionalAiRoast(env, handle, tierCode, score) {
  const fallback = buildFallbackRoast(tierCode, handle, score);
  if (!env.AI) return fallback;
  try {
    const tierInfo = TIER_META[tierCode];
    const aiPromise = env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
      messages: [
        {
          role: "system",
          content: "You write witty, punchy 1-sentence year-end tech work roasts in JSON format {\"zh\":\"...\",\"en\":\"...\"}. Keep each under 65 words, playful, sharp, never offensive."
        },
        {
          role: "user",
          content: `User handle: ${handle}. Score: ${score}/100. Rank: ${tierInfo.en} (${tierInfo.zh}). Write a funny, relatable 2026 AI productivity roast/praise.`
        }
      ],
      max_tokens: 180
    });
    const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("ai_timeout")), 2200));
    const res = await Promise.race([aiPromise, timeoutPromise]);
    const text = String(res?.response || "").trim();
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start !== -1 && end > start) {
      const parsed = JSON.parse(text.slice(start, end + 1));
      if (parsed.zh && parsed.en) {
        return { zh: String(parsed.zh).slice(0, 180), en: String(parsed.en).slice(0, 220) };
      }
    }
  } catch {
    // Graceful fallback keeps latency crisp
  }
  return fallback;
}

const GH_PRESETS = {
  torvalds: { login: "torvalds", name: "Linus Torvalds", avatar_url: "https://avatars.githubusercontent.com/u/1024025?v=4", public_repos: 8, followers: 232000, total_stars: 196000, top_lang: "C", created_year: 2011 },
  yyx990803: { login: "yyx990803", name: "Evan You", avatar_url: "https://avatars.githubusercontent.com/u/499550?v=4", public_repos: 198, followers: 111800, total_stars: 268000, top_lang: "TypeScript", created_year: 2010 },
  sindresorhus: { login: "sindresorhus", name: "Sindre Sorhus", avatar_url: "https://avatars.githubusercontent.com/u/170270?v=4", public_repos: 1120, followers: 71500, total_stars: 540000, top_lang: "TypeScript", created_year: 2009 },
  karpathy: { login: "karpathy", name: "Andrej Karpathy", avatar_url: "https://avatars.githubusercontent.com/u/241138?v=4", public_repos: 62, followers: 138000, total_stars: 185000, top_lang: "Python", created_year: 2010 }
};

async function fetchGithubSummary(username, env) {
  const clean = username.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 39);
  if (!clean) return null;
  const lower = clean.toLowerCase();
  if (GH_PRESETS[lower]) return GH_PRESETS[lower];

  const cacheKey = new Request(`https://autohorse.top/_internal_gh_cache_v2/${lower}`);
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return cached.json();

  const headers = {
    "User-Agent": "AutoHorse-2026-Badge/1.0 (+https://autohorse.top)",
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
  const topLang = Object.entries(langCount).sort((a, b) => b[1] - a[1])[0]?.[0] || "Polyglot";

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
  const rightText = `[${tier.badge}] ${tier.en} · ${score} pts${stars ? ` · ★${stars}` : ""}`;
  const leftW = 118;
  const rightW = Math.max(195, rightText.length * 6.8 + 24);
  const totalW = Math.round(leftW + rightW);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="28" role="img" aria-label="AutoHorse 2026: ${escapeXml(rightText)}">
  <defs>
    <linearGradient id="bgR" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111827"/>
      <stop offset="100%" stop-color="#064e3b"/>
    </linearGradient>
  </defs>
  <rect width="${totalW}" height="28" rx="6" fill="#0b0f17"/>
  <rect x="${leftW}" width="${rightW}" height="28" rx="6" fill="url(#bgR)"/>
  <rect x="${leftW}" width="6" height="28" fill="#111827"/>
  <rect x="0.5" y="0.5" width="${totalW - 1}" height="27" rx="5.5" fill="none" stroke="${tier.color}" stroke-opacity="0.55"/>
  <text x="12" y="18" fill="#fcd34d" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11" font-weight="bold">🐴 AutoHorse 26</text>
  <text x="${leftW + 12}" y="18" fill="#f8fafc" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11" font-weight="bold">${escapeXml(rightText)}</text>
</svg>`;
}

function renderOgSvg(title, subtitle, badge, score, handle) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#070a11"/>
      <stop offset="60%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#06281e"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <rect x="36" y="36" width="1128" height="558" rx="24" fill="none" stroke="#f59e0b" stroke-width="3" stroke-opacity="0.5"/>
  <text x="84" y="116" fill="#fcd34d" font-family="sans-serif" font-size="28" font-weight="bold">🐴 AUTOHORSE.TOP · 2026 AI WORKHORSE &amp; AUTOMATION ARSENAL</text>
  <text x="84" y="255" fill="#f59e0b" font-family="sans-serif" font-size="108" font-weight="900">${escapeXml(badge)}</text>
  <text x="370" y="215" fill="#ffffff" font-family="sans-serif" font-size="52" font-weight="bold">${escapeXml(title)}</text>
  <text x="370" y="272" fill="#6ee7b7" font-family="sans-serif" font-size="30" font-weight="bold">@${escapeXml(handle)} · Leverage Score: ${escapeXml(score)}/100</text>
  <text x="84" y="385" fill="#cbd5e1" font-family="sans-serif" font-size="30">${escapeXml(subtitle.slice(0, 74))}</text>
  <text x="84" y="525" fill="#94a3b8" font-family="sans-serif" font-size="26">Let AI pull the cart · Mint your card &amp; explore 24 free automation tools → autohorse.top</text>
</svg>`;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    try {
      // 1. IndexNow verification key file
      if (pathname === `/${INDEXNOW_KEY}.txt`) {
        return new Response(INDEXNOW_KEY, {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" }
        });
      }

      // 2. Dynamic Sitemap (includes recent shared cards for long-tail indexing)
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

      // 3. Record Pageview & Privacy-Safe Unique Visitor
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

      // 4. Live Public Telemetry Stats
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

      // 5. Submit 30s Quiz Report
      if (pathname === "/api/report/quiz" && request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        const rawScores = Array.isArray(body.scores) ? body.scores.slice(0, 5).map(Number) : [15, 15, 15, 15, 15];
        const total = Math.max(18, Math.min(99, rawScores.reduce((a, b) => a + (Number.isFinite(b) ? b : 12), 0)));
        const handle = String(body.handle || "CyberRider").trim().slice(0, 32) || "CyberRider";
        const tierCode = scoreToTier(total);
        const id = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
        const axes = rawScores.map((s) => Math.min(99, Math.max(25, s * 5 - 2)));
        const hoursSaved = Math.round(total * 3.2);

        const roast = await generateOptionalAiRoast(env, handle, tierCode, total);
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

      // 6. Generate GitHub 2026 Wrapped & Badge Report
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

        const summaryZh = `@${gh.login} 手握 ${gh.public_repos} 个开源仓库与 ${gh.total_stars} 颗 Star，主力语言 ${gh.top_lang}。在 2026 硅基浪潮里，代码就是你替自己打造的自动千里马。`;
        const summaryEn = `@${gh.login} commands ${gh.public_repos} public repos and ${gh.total_stars} stars (${gh.top_lang} main). Your open-source commits are working around the clock while mortals sleep.`;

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
             ON CONFLICT(id) DO UPDATE SET score = excluded.score, payload_json = excluded.payload_json, views = reports.views + 1`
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

      // 7. Fetch Single Report by ID
      if (pathname === "/api/report/item" && request.method === "GET") {
        const id = (url.searchParams.get("id") || "").trim();
        if (!id) return jsonResponse({ error: "missing id" }, 400);
        const row = await env.DB.prepare("SELECT * FROM reports WHERE id = ?").bind(id).first();
        if (!row) return jsonResponse({ error: "not found" }, 404);
        return jsonResponse({ report: row });
      }

      // 8. Dynamic GitHub Profile README SVG Badge (/api/badge/:user.svg)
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
          try {
            stars = JSON.parse(row.payload_json).total_stars || 0;
          } catch {}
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

      // 9. Dynamic OpenGraph SVG Card (/api/og/:id)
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
          svg = renderOgSvg("Are You Riding AI or Pulling the Cart?", "2026 AI Workhorse Diagnostic · GitHub Badge · 24 Free Automation Tools", "2026", "96", "autohorse.top");
        }
        return new Response(svg, {
          headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600"
          }
        });
      }

      // 10. Community Upvote Tool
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

      // 11. Submit Free Tool to Arsenal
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

      // 12. Share Routes (/r/:id and /u/:username) — Inject personalized OpenGraph meta tags!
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
        const customTitle = `@${escapeXml(row.handle)} · [${tier.badge}] ${tier.zh} (${row.score}/100) — AutoHorse 2026`;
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

      // Fallback to Static Assets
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
