// AutoHorse V4.3 — Client Workbench, SPA Route Telemetry, 2026 Wrapped Receipt & 13 Utilities
import { I18N, QUIZ_QUESTIONS, TIERS, ARSENAL_TOOLS } from "./data.js";

const state = {
  lang: detectInitialLang(),
  quizIndex: 0,
  answers: [],
  currentReport: null,
  activeCat: "all",
  searchQuery: "",
  voteCounts: {},
  lastTrackedPath: "",
  votedIds: new Set(JSON.parse(localStorage.getItem("ah_voted") || "[]"))
};

function navigateSpaRoute(nextPath) {
  if (!nextPath || nextPath === window.location.pathname) return;
  window.history.pushState({}, "", nextPath);
  if (nextPath !== state.lastTrackedPath) {
    state.lastTrackedPath = nextPath;
    fetch("/api/pulse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: nextPath, ref: "https://autohorse.top" })
    }).catch(() => {});
  }
}

function detectInitialLang() {
  const params = new URLSearchParams(window.location.search);
  const qLang = params.get("lang");
  if (qLang === "en" || qLang === "zh") return qLang;
  const saved = localStorage.getItem("ah_lang");
  if (saved === "en" || saved === "zh") return saved;
  return (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en";
}

function t(key) {
  return I18N[state.lang][key] || I18N.en[key] || key;
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.remove("show"), 2400);
}

function applyLanguage() {
  document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (I18N[state.lang][key]) el.textContent = I18N[state.lang][key];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (I18N[state.lang][key]) el.setAttribute("placeholder", I18N[state.lang][key]);
  });
  const isEn = state.lang === "en";
  const utilTitle = document.getElementById("util-sec-title");
  if (utilTitle) utilTitle.textContent = isEn ? "Field Utilities · Zero-Install Developer Micro-Tools (15)" : "在线速查工作台 · 免安装极客小工具 (15)";
  const wrappedQuick = document.getElementById("wrapped-quick-link");
  if (wrappedQuick) {
    wrappedQuick.textContent = isEn ? "★ 2026 Wrapped →" : "★ 2026 年度凭条 →";
    wrappedQuick.setAttribute("href", isEn ? "/en/2026/yyx990803" : "/2026/yyx990803");
  }
  const repoQuick = document.getElementById("repo-card-quick-link");
  if (repoQuick) {
    repoQuick.textContent = isEn ? "+ Repo Pin Card (495×148) →" : "+ 仓库规格卡 (495×148) →";
    repoQuick.setAttribute("href", isEn ? "/en/guides/github-repo-card-generator" : "/guides/github-repo-card-generator");
  }
  const utilSub = document.getElementById("util-sec-sub");
  if (utilSub) utilSub.textContent = isEn ? "100% browser-side utilities with zero popups, zero signups, and zero third-party trackers." : "纯浏览器本地执行，无弹窗广告、无追踪脚本，点开即用。";
  const allGuidesLink = document.getElementById("all-guides-link");
  if (allGuidesLink) {
    allGuidesLink.textContent = isEn ? "All Utilities →" : "全部小工具索引 →";
    allGuidesLink.setAttribute("href", isEn ? "/en/guides" : "/guides");
  }
  const allToolsLink = document.getElementById("all-tools-link");
  if (allToolsLink) {
    allToolsLink.textContent = isEn ? "Full Directory →" : "独立目录页 →";
    allToolsLink.setAttribute("href", isEn ? "/en/tools" : "/tools");
  }
  const vsLbl = document.getElementById("vs-quick-label");
  if (vsLbl) vsLbl.textContent = isEn ? "Head-to-head samples:" : "热门开源履历对比样本：";
  document.querySelectorAll(".guide-link-card").forEach((card) => {
    const slug = card.getAttribute("data-slug");
    card.setAttribute("href", `${isEn ? "/en/guides/" : "/guides/"}${slug}`);
    const tEl = card.querySelector(".guide-card-title");
    const dEl = card.querySelector(".guide-card-desc");
    const cEl = card.querySelector(".guide-card-cta");
    if (tEl) tEl.textContent = card.getAttribute(isEn ? "data-en-title" : "data-zh-title");
    if (dEl) dEl.textContent = card.getAttribute(isEn ? "data-en-desc" : "data-zh-desc");
    if (cEl) cEl.textContent = isEn ? "Open Utility →" : "打开工具 →";
  });
  renderQuiz();
  updateRoiCalculator();
  renderArsenal();
  if (state.currentReport) renderReportCard(state.currentReport);
}

/* ---------------- Tabs ---------------- */
function setupTabs() {
  document.querySelectorAll(".mode-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".mode-tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      const tab = btn.getAttribute("data-tab");
      document.getElementById(`panel-${tab}`).classList.add("active");
    });
  });
}

/* ---------------- Quiz Engine ---------------- */
function renderQuiz() {
  const stage = document.getElementById("quiz-stage");
  if (!stage) return;
  const idx = Math.min(state.quizIndex, QUIZ_QUESTIONS.length - 1);
  const q = QUIZ_QUESTIONS[idx];
  const stepStr = String(idx + 1).padStart(2, "0");

  document.getElementById("quiz-step-text").textContent =
    `${t("quizStepPrefix")} ${stepStr} ${t("quizStepSuffix")}`;
  document.getElementById("quiz-pct-text").textContent = `${(idx + 1) * 20}%`;
  document.getElementById("quiz-q-title").textContent = state.lang === "zh" ? q.q_zh : q.q_en;

  const optsEl = document.getElementById("quiz-options");
  optsEl.innerHTML = "";
  q.options.forEach((opt, optIdx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quiz-opt" + (state.answers[idx] === optIdx ? " selected" : "");
    btn.textContent = state.lang === "zh" ? opt.zh : opt.en;
    btn.addEventListener("click", () => {
      state.answers[idx] = optIdx;
      if (idx < QUIZ_QUESTIONS.length - 1) {
        state.quizIndex = idx + 1;
        renderQuiz();
      } else {
        renderQuiz();
        document.getElementById("quiz-finish-box").style.display = "flex";
        document.getElementById("quiz-nickname").focus();
      }
    });
    optsEl.appendChild(btn);
  });

  document.getElementById("quiz-finish-box").style.display =
    state.answers.length === QUIZ_QUESTIONS.length ? "flex" : "none";
}

async function submitQuiz() {
  if (state.answers.length < QUIZ_QUESTIONS.length) return;
  const btn = document.getElementById("quiz-submit-btn");
  const handleInput = document.getElementById("quiz-nickname").value.trim();
  const handle = handleInput || (state.lang === "zh" ? "匿名样本" : "Anonymous");
  const scores = state.answers.map((optIdx, qIdx) => QUIZ_QUESTIONS[qIdx].options[optIdx].score);

  btn.disabled = true;
  btn.textContent = t("generatingBtn");
  try {
    const res = await fetch("/api/report/quiz", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ handle, scores, answers: state.answers, lang: state.lang })
    });
    const data = await res.json();
    if (data.report) {
      state.currentReport = data.report;
      navigateSpaRoute(`/r/${data.report.id}`);
      renderReportCard(data.report);
      fetchLiveStats();
    }
  } catch {
    showToast("Network error, please retry");
  } finally {
    btn.disabled = false;
    btn.textContent = t("generateBtn");
  }
}

/* ---------------- GitHub 2026 Slip & Badge ---------------- */
async function submitGithub(usernameRaw) {
  const username = (usernameRaw || document.getElementById("gh-username").value || "")
    .trim()
    .replace(/^@/, "");
  if (!username) return;
  document.getElementById("gh-username").value = username;
  const btn = document.getElementById("gh-submit-btn");
  btn.disabled = true;
  btn.textContent = t("generatingBtn");
  try {
    const res = await fetch(`/api/report/github?username=${encodeURIComponent(username)}`);
    const data = await res.json();
    if (!res.ok || !data.report) {
      showToast(data.error || "GitHub user not found");
      return;
    }
    state.currentReport = data.report;
    navigateSpaRoute(`/u/${encodeURIComponent(data.report.handle)}`);
    renderReportCard(data.report);
    fetchLiveStats();
  } catch {
    showToast("Failed to reach GitHub API");
  } finally {
    btn.disabled = false;
    btn.textContent = t("ghBtn");
  }
}

/* ---------------- GitHub VS Mode (/vs/:a/:b) ---------------- */
async function submitGithubVs(rawA, rawB) {
  const userA = (rawA || document.getElementById("vs-user-a").value || "").trim().replace(/^@/, "");
  const userB = (rawB || document.getElementById("vs-user-b").value || "").trim().replace(/^@/, "");
  if (!userA || !userB) return;
  document.getElementById("vs-user-a").value = userA;
  document.getElementById("vs-user-b").value = userB;
  const btn = document.getElementById("vs-submit-btn");
  btn.disabled = true;
  try {
    const [resA, resB] = await Promise.all([
      fetch(`/api/report/github?username=${encodeURIComponent(userA)}`).then((r) => r.json()),
      fetch(`/api/report/github?username=${encodeURIComponent(userB)}`).then((r) => r.json())
    ]);
    if (!resA?.report || !resB?.report) {
      showToast("GitHub user not found");
      return;
    }
    navigateSpaRoute(`/vs/${encodeURIComponent(resA.report.handle)}/${encodeURIComponent(resB.report.handle)}`);
    renderVsCard(resA.report, resB.report);
    fetchLiveStats();
  } catch {
    showToast("Comparison failed");
  } finally {
    btn.disabled = false;
  }
}

function renderVsCard(repA, repB) {
  const container = document.getElementById("result-container");
  const pA = repA.payload || {};
  const pB = repB.payload || {};
  const tA = TIERS[repA.tier_code] || TIERS.B_WRANGLER;
  const tB = TIERS[repB.tier_code] || TIERS.B_WRANGLER;
  const vsUrl = `${window.location.origin}/vs/${encodeURIComponent(repA.handle)}/${encodeURIComponent(repB.handle)}`;

  const col = (rep, p, tier, isWin) => `
    <div style="padding:14px;border:1.5px solid var(--ink);background:${isWin ? "#fff" : "var(--paper)"};">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong style="font-family:var(--mono);font-size:0.95rem;">@${escapeHtml(rep.handle)}</strong>
        <span style="font-family:var(--mono);font-size:0.72rem;font-weight:800;padding:2px 6px;border:1.5px solid ${tier.color};color:${tier.color};">${escapeHtml(tier.badge)}</span>
      </div>
      <div style="font-family:var(--serif);font-size:1.35rem;font-weight:700;margin-bottom:10px;">INDEX ${rep.score} <span style="font-size:0.82rem;color:var(--ink-muted);">/ 100</span></div>
      <div style="font-family:var(--mono);font-size:0.76rem;display:grid;gap:5px;border-top:1px dashed var(--rule-light);padding-top:8px;">
        <div style="display:flex;justify-content:space-between;"><span>STARS</span><strong>${(p.total_stars ?? 0).toLocaleString()}</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>REPOS</span><strong>${p.public_repos ?? 0}</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>FOLLOWERS</span><strong>${(p.followers ?? 0).toLocaleString()}</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>TOP LANG</span><strong>${escapeHtml(p.top_lang || "N/A")}</strong></div>
      </div>
    </div>
  `;

  container.style.display = "block";
  container.innerHTML = `
    <div class="result-card">
      <div class="slip-header">
        <span>HEAD-TO-HEAD SPEC SHEET · 双人开源履历核验单</span>
        <span>REF: /vs/${escapeHtml(repA.handle)}/${escapeHtml(repB.handle)}</span>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
        ${col(repA, pA, tA, repA.score >= repB.score)}
        ${col(repB, pB, tB, repB.score > repA.score)}
      </div>
      <div class="share-actions">
        <button type="button" class="primary-btn" id="btn-copy-vs">${state.lang === "zh" ? "复制双人对比短链" : "Copy VS Permalink"}</button>
        <a href="/u/${encodeURIComponent(repA.handle)}" class="sec-btn">@${escapeHtml(repA.handle)} 徽章</a>
        <a href="/u/${encodeURIComponent(repB.handle)}" class="sec-btn">@${escapeHtml(repB.handle)} 徽章</a>
      </div>
    </div>
  `;
  document.getElementById("btn-copy-vs").addEventListener("click", () => {
    navigator.clipboard.writeText(`GitHub 开源履历对比【@${repA.handle} (${repA.score}) vs @${repB.handle} (${repB.score})】：${vsUrl}`);
    showToast(t("copied"));
  });
}

/* ---------------- Drafting-Paper Ink Radar & Slip ---------------- */
function createRadarSvg(axes, labels, accent = "#DF3B1A") {
  const cx = 130, cy = 130, r = 82;
  const n = 5;
  const angle = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;

  let rings = "";
  [0.33, 0.66, 1].forEach((scale) => {
    const pts = Array.from({ length: n }, (_, i) => {
      const a = angle(i);
      return `${(cx + Math.cos(a) * r * scale).toFixed(1)},${(cy + Math.sin(a) * r * scale).toFixed(1)}`;
    }).join(" ");
    rings += `<polygon points="${pts}" fill="none" stroke="#d4cec2" stroke-width="1"/>`;
  });

  let spokes = "";
  for (let i = 0; i < n; i++) {
    const a = angle(i);
    spokes += `<line x1="${cx}" y1="${cy}" x2="${(cx + Math.cos(a) * r).toFixed(1)}" y2="${(cy + Math.sin(a) * r).toFixed(1)}" stroke="#e5e0d5" stroke-width="1"/>`;
  }

  const dataPts = axes.map((val, i) => {
    const s = Math.max(0.15, Math.min(1, val / 100));
    const a = angle(i);
    return `${(cx + Math.cos(a) * r * s).toFixed(1)},${(cy + Math.sin(a) * r * s).toFixed(1)}`;
  }).join(" ");

  const labelNodes = labels.map((lbl, i) => {
    const a = angle(i);
    const lx = cx + Math.cos(a) * (r + 28);
    const ly = cy + Math.sin(a) * (r + 20);
    return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" fill="#161614" font-family="monospace" font-size="10.5" font-weight="700" text-anchor="middle" dominant-baseline="middle">${lbl}</text>`;
  }).join("");

  return `<svg width="290" height="250" viewBox="-30 -6 320 272">
    ${rings}
    ${spokes}
    <polygon points="${dataPts}" fill="${accent}22" stroke="#161614" stroke-width="2"/>
    ${labelNodes}
  </svg>`;
}

function renderReportCard(rep) {
  const container = document.getElementById("result-container");
  const tier = TIERS[rep.tier_code] || TIERS.B_WRANGLER;
  const payload = typeof rep.payload_json === "string" ? JSON.parse(rep.payload_json) : (rep.payload || {});
  const axes = payload.axes || [80, 75, 78, 72, 84];
  const labels = state.lang === "zh"
    ? ["脚本覆盖", "减负比", "文档脱水", "环境复用", "准点率"]
    : ["Scripting", "Leverage", "Indexing", "Tooling", "Autonomy"];

  const title = state.lang === "zh" ? tier.title_zh : tier.title_en;
  const tag = state.lang === "zh" ? tier.tag_zh : tier.tag_en;
  const summary = state.lang === "zh" ? rep.summary_zh : rep.summary_en;
  const sharePath = rep.mode === "github" ? `/u/${rep.handle}` : `/r/${rep.id}`;
  const shareUrl = `${window.location.origin}${sharePath}`;

  let ghBlock = "";
  if (rep.mode === "github") {
    const encHandle = encodeURIComponent(rep.handle);
    const cardPaperMd = `[![AutoHorse Spec Sheet](${window.location.origin}/api/card/${rep.handle}.svg)](${window.location.origin}/u/${rep.handle})`;
    const cardDarkMd = `[![AutoHorse Spec Sheet](${window.location.origin}/api/card/${rep.handle}.svg?theme=dark)](${window.location.origin}/u/${rep.handle})`;
    const cardBlueMd = `[![AutoHorse Spec Sheet](${window.location.origin}/api/card/${rep.handle}.svg?theme=blueprint)](${window.location.origin}/u/${rep.handle})`;
    const cardTermMd = `[![AutoHorse Spec Sheet](${window.location.origin}/api/card/${rep.handle}.svg?theme=terminal)](${window.location.origin}/u/${rep.handle})`;
    const badgeMd = `[![AutoHorse](${window.location.origin}/api/badge/${rep.handle}.svg)](${window.location.origin}/u/${rep.handle})`;
    ghBlock = `
      <div class="gh-metrics">
        <div class="gh-metric"><span>REPOS</span><strong>${payload.public_repos ?? 0}</strong></div>
        <div class="gh-metric"><span>STARS</span><strong>${(payload.total_stars ?? 0).toLocaleString()}</strong></div>
        <div class="gh-metric"><span>LANG</span><strong>${escapeHtml(payload.top_lang || "N/A")}</strong></div>
        <div class="gh-metric"><span>FOLLOW</span><strong>${(payload.followers ?? 0).toLocaleString()}</strong></div>
      </div>
      <div class="badge-embed-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
          <span style="font-family:var(--mono);font-size:0.74rem;font-weight:700;color:var(--ink);">01 · FULL README SPEC-SHEET CARD (495×195 SVG · 4 THEMES)</span>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button type="button" class="nav-btn card-theme-opt" data-md="${escapeAttr(cardPaperMd)}" data-src="/api/card/${encHandle}.svg?theme=paper" style="padding:3px 7px;font-size:0.68rem;background:#161614;color:#F5F2EB;">PAPER</button>
            <button type="button" class="nav-btn card-theme-opt" data-md="${escapeAttr(cardDarkMd)}" data-src="/api/card/${encHandle}.svg?theme=dark" style="padding:3px 7px;font-size:0.68rem;">DARK</button>
            <button type="button" class="nav-btn card-theme-opt" data-md="${escapeAttr(cardBlueMd)}" data-src="/api/card/${encHandle}.svg?theme=blueprint" style="padding:3px 7px;font-size:0.68rem;">BLUEPRINT</button>
            <button type="button" class="nav-btn card-theme-opt" data-md="${escapeAttr(cardTermMd)}" data-src="/api/card/${encHandle}.svg?theme=terminal" style="padding:3px 7px;font-size:0.68rem;">TERMINAL</button>
          </div>
        </div>
        <img id="gh-card-svg-preview" src="/api/card/${encHandle}.svg" alt="GitHub Spec-Sheet Card" style="width:100%;max-width:460px;height:auto;display:block;margin-bottom:8px;border:1px solid var(--rule-light);" />
        <div class="badge-code-row" style="margin-bottom:12px;">
          <input type="text" readonly value="${escapeAttr(cardPaperMd)}" id="card-md-input" />
          <button type="button" class="primary-btn" id="copy-card-btn" style="padding:7px 12px;font-size:0.74rem;">${t("copyMarkdown")}</button>
        </div>
        <div style="font-family:var(--mono);font-size:0.72rem;color:var(--ink-muted);margin-bottom:6px;padding-top:8px;border-top:1px dashed var(--rule-light);">02 · COMPACT PILL BADGE (24PX)</div>
        <img src="/api/badge/${encHandle}.svg" alt="GitHub Spec Badge" style="height:24px;margin-bottom:6px;display:block;" />
        <div class="badge-code-row">
          <input type="text" readonly value="${escapeAttr(badgeMd)}" id="badge-md-input" />
          <button type="button" class="nav-btn" id="copy-badge-btn">${t("copyMarkdown")}</button>
        </div>
        <div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--rule-light);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <span style="font-family:var(--mono);font-size:0.73rem;color:var(--vermilion);font-weight:700;">03 · 2026 ANNUAL OPEN-SOURCE RECEIPT</span>
          <a href="${state.lang === "en" ? "/en/2026/" : "/2026/"}${encHandle}" class="sec-btn" style="padding:5px 10px;font-size:0.74rem;border-color:var(--vermilion);color:var(--vermilion);">${state.lang === "zh" ? `查看 @${escapeHtml(rep.handle)} 的 2026 年度凭条 →` : `Open @${escapeHtml(rep.handle)}'s 2026 Receipt →`}</a>
        </div>
      </div>
    `;
  }

  const recTools = ARSENAL_TOOLS.slice(0, 3);
  const toolPrefix = state.lang === "en" ? "/en/tools/" : "/tools/";
  const recHtml = recTools.map((tool, i) => `
    <a href="${toolPrefix}${encodeURIComponent(tool.id)}" class="prescribed-item">
      <strong style="display:block;font-family:var(--mono);font-size:0.78rem;">#0${i + 1} ${escapeHtml(tool.name)}</strong>
      <span style="color:var(--ink-soft);">${escapeHtml((state.lang === "zh" ? tool.zh : tool.en).slice(0, 42))}...</span>
    </a>
  `).join("");

  const isSharedLanding = state.answers.length === 0 && (window.location.pathname.startsWith("/r/") || window.location.pathname.startsWith("/u/"));
  const pkBannerHtml = isSharedLanding
    ? (rep.mode === "github"
        ? `
    <div class="viral-pk-banner" style="flex-wrap:wrap;gap:10px;">
      <span>${state.lang === "zh" ? `正在查阅 @${escapeHtml(rep.handle)} 的开源工单（${rep.score}/100）· 输入你的 GitHub ID：` : `Viewing @${escapeHtml(rep.handle)}'s spec sheet (${rep.score}/100) — Mint yours:`}</span>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
        <input type="text" id="banner-gh-input" placeholder="${state.lang === "zh" ? "你的 GitHub 用户名" : "Your GitHub username"}" maxlength="39" style="padding:6px 10px;border:1px solid #F5F2EB;background:#262623;color:#F5F2EB;font-family:var(--mono);font-size:0.8rem;min-width:165px;" />
        <button type="button" id="btn-banner-mint">${state.lang === "zh" ? "生成我的卡片 →" : "Mint My Card →"}</button>
        <button type="button" id="btn-banner-vs" style="background:transparent;color:#F5F2EB;border:1px solid #F5F2EB;">VS @${escapeHtml(rep.handle)}</button>
      </div>
    </div>`
        : `
    <div class="viral-pk-banner">
      <span>${state.lang === "zh" ? `正在查阅 @${escapeHtml(rep.handle)} 的工单样本（${rep.score}/100）` : `Viewing @${escapeHtml(rep.handle)}'s audit slip (${rep.score}/100)`}</span>
      <button type="button" id="btn-pk-mine">${state.lang === "zh" ? "30 秒测测我的自动化段位 →" : "Run My 30s Audit & Compare →"}</button>
    </div>`)
    : "";

  container.style.display = "block";
  container.innerHTML = `
    ${pkBannerHtml}
    <div class="result-card">
      <div class="slip-header">
        <span>INSPECTION SLIP · SN-${escapeHtml(String(rep.id).toUpperCase())}</span>
        <span>SUBJECT: @${escapeHtml(rep.handle)}</span>
      </div>
      <div class="result-grid">
        <div>
          <div class="rubber-stamp" style="border-color:${tier.color};color:${tier.color};">
            ${escapeHtml(tier.badge)} · ${escapeHtml(tag)}
          </div>
          <div class="result-title">${escapeHtml(title)}</div>
          <div class="score-line">INDEX <strong>${rep.score}</strong> / 100 · EST. RECLAIMED: +${rep.hours_saved}h/yr</div>
          <div class="roast-quote">${escapeHtml(summary)}</div>
          ${ghBlock}
          <div class="share-actions">
            <button type="button" class="primary-btn" id="btn-copy-poster">${state.lang === "zh" ? "复制高清工单图" : "Copy Slip Image"}</button>
            <button type="button" class="sec-btn" id="btn-dl-poster">${t("downloadPoster")}</button>
            <button type="button" class="sec-btn" id="btn-copy-link">${t("copyShareLink")}</button>
            <button type="button" class="sec-btn" id="btn-reset-quiz">${t("retakeBtn")}</button>
          </div>
        </div>
        <div class="radar-wrap">
          ${createRadarSvg(axes, labels, tier.color)}
          <div style="font-family:var(--mono);font-size:0.7rem;color:var(--ink-muted);">REF: autohorse.top${escapeHtml(sharePath)}</div>
        </div>
      </div>
      <div class="prescribed-box">
        <strong style="font-family:var(--mono);font-size:0.78rem;">${t("prescribedTitle")}</strong>
        <div class="prescribed-list">${recHtml}</div>
      </div>
    </div>
  `;

  container.scrollIntoView({ behavior: "smooth", block: "nearest" });

  const copyCardBtn = document.getElementById("copy-card-btn");
  if (copyCardBtn) {
    copyCardBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(document.getElementById("card-md-input").value);
      showToast(t("copied"));
    });
  }

  const themeBtns = container.querySelectorAll(".card-theme-opt");
  if (themeBtns.length) {
    themeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById("gh-card-svg-preview").src = btn.getAttribute("data-src");
        document.getElementById("card-md-input").value = btn.getAttribute("data-md");
        themeBtns.forEach((b) => {
          b.style.background = "transparent";
          b.style.color = "var(--ink)";
        });
        btn.style.background = "#161614";
        btn.style.color = "#F5F2EB";
      });
    });
  }

  const copyBadgeBtn = document.getElementById("copy-badge-btn");
  if (copyBadgeBtn) {
    copyBadgeBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(document.getElementById("badge-md-input").value);
      showToast(t("copied"));
    });
  }

  document.getElementById("btn-copy-link").addEventListener("click", () => {
    const shareText = state.lang === "zh"
      ? `2026 工时自动化审计工单【${title} · ${rep.score}/100】：${shareUrl}`
      : `2026 Workflow Audit Slip [${title} · ${rep.score}/100]: ${shareUrl}`;
    navigator.clipboard.writeText(shareText);
    showToast(t("copied"));
  });

  document.getElementById("btn-reset-quiz").addEventListener("click", () => {
    state.quizIndex = 0;
    state.answers = [];
    state.currentReport = null;
    container.style.display = "none";
    window.history.replaceState({}, "", "/");
    renderQuiz();
  });

  const bannerInput = document.getElementById("banner-gh-input");
  const bannerMint = document.getElementById("btn-banner-mint");
  const bannerVs = document.getElementById("btn-banner-vs");
  if (bannerInput && bannerMint && bannerVs) {
    const runMint = () => {
      const u = bannerInput.value.trim().replace(/^@/, "");
      if (!u) { bannerInput.focus(); return; }
      submitGithub(u);
    };
    bannerMint.addEventListener("click", runMint);
    bannerInput.addEventListener("keydown", (e) => { if (e.key === "Enter") runMint(); });
    bannerVs.addEventListener("click", () => {
      const u = bannerInput.value.trim().replace(/^@/, "");
      if (!u) { bannerInput.focus(); return; }
      submitGithubVs(u, rep.handle);
    });
  }

  const pkBtn = document.getElementById("btn-pk-mine");
  if (pkBtn) {
    pkBtn.addEventListener("click", () => {
      state.quizIndex = 0;
      state.answers = [];
      state.currentReport = null;
      container.style.display = "none";
      window.history.replaceState({}, "", "/");
      document.querySelector('[data-tab="quiz"]').click();
      renderQuiz();
      document.getElementById("workbench").scrollIntoView({ behavior: "smooth" });
    });
  }

  document.getElementById("btn-dl-poster").addEventListener("click", () => {
    downloadPosterPng(rep, tier, title, tag, summary, axes, labels, false);
  });
  const copyPosterBtn = document.getElementById("btn-copy-poster");
  if (copyPosterBtn) {
    copyPosterBtn.addEventListener("click", () => {
      downloadPosterPng(rep, tier, title, tag, summary, axes, labels, true);
    });
  }
}

/* ---------------- Paper Inspection-Ticket Poster (1080x1350) ---------------- */
function downloadPosterPng(rep, tier, title, tag, summary, axes, labels, copyOnly = false) {
  const canvas = document.getElementById("poster-canvas");
  const ctx = canvas.getContext("2d");
  const W = 1080, H = 1350;

  // Warm archival paper stock
  ctx.fillStyle = "#F5F2EB";
  ctx.fillRect(0, 0, W, H);

  // Subtle drafting grid
  ctx.strokeStyle = "rgba(22, 22, 20, 0.045)";
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 45) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y < H; y += 45) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // Outer double ink rule
  ctx.strokeStyle = "#161614";
  ctx.lineWidth = 5;
  ctx.strokeRect(48, 48, W - 96, H - 96);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(60, 60, W - 120, H - 120);

  // Top Masthead Row
  ctx.fillStyle = "#DF3B1A";
  ctx.fillRect(92, 98, 22, 22);
  ctx.fillStyle = "#161614";
  ctx.font = "bold 28px Menlo, Consolas, monospace";
  ctx.fillText("AUTOHORSE.TOP // WORKFLOW INSPECTION SLIP", 128, 119);

  ctx.beginPath();
  ctx.moveTo(92, 144);
  ctx.lineTo(W - 92, 144);
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Serial Metadata
  ctx.fillStyle = "#57534E";
  ctx.font = "23px Menlo, Consolas, monospace";
  ctx.fillText(`SERIAL: SN-2026-${String(rep.id).toUpperCase()}    SUBJECT: @${rep.handle}`, 92, 186);

  // Tilted Vermilion Rubber Stamp
  ctx.save();
  ctx.translate(820, 255);
  ctx.rotate(-0.07);
  ctx.strokeStyle = "#DF3B1A";
  ctx.lineWidth = 5;
  ctx.strokeRect(-145, -52, 290, 96);
  ctx.fillStyle = "#DF3B1A";
  ctx.font = "bold 44px Menlo, Consolas, monospace";
  ctx.textAlign = "center";
  ctx.fillText(tier.badge, 0, 12);
  ctx.restore();
  ctx.textAlign = "left";

  // Main Editorial Title
  ctx.fillStyle = "#161614";
  ctx.font = "bold 68px Georgia, 'Songti SC', serif";
  ctx.fillText(title, 92, 288);

  ctx.fillStyle = "#4A4843";
  ctx.font = "bold 24px Menlo, Consolas, monospace";
  ctx.fillText(`${tag}  |  INDEX: ${rep.score}/100  |  +${rep.hours_saved}H/YR`, 92, 348);

  ctx.beginPath();
  ctx.moveTo(92, 382);
  ctx.lineTo(W - 92, 382);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Drafting Radar Diagram
  const cx = 540, cy = 640, rad = 162;
  [0.33, 0.66, 1].forEach((s) => {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      const px = cx + Math.cos(a) * rad * s;
      const py = cy + Math.sin(a) * rad * s;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = "#C7C0B3";
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  ctx.beginPath();
  axes.forEach((v, i) => {
    const s = Math.max(0.15, Math.min(1, v / 100));
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    const px = cx + Math.cos(a) * rad * s;
    const py = cy + Math.sin(a) * rad * s;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = "rgba(223, 59, 26, 0.16)";
  ctx.fill();
  ctx.strokeStyle = "#161614";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = "#161614";
  ctx.font = "bold 24px -apple-system, 'PingFang SC', sans-serif";
  ctx.textAlign = "center";
  labels.forEach((lbl, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    ctx.fillText(lbl, cx + Math.cos(a) * (rad + 48), cy + Math.sin(a) * (rad + 36));
  });
  ctx.textAlign = "left";

  // Audit Notes Box
  ctx.fillStyle = "#EBE6DB";
  ctx.fillRect(92, 895, W - 184, 215);
  ctx.fillStyle = "#161614";
  ctx.fillRect(92, 895, 8, 215);

  ctx.fillStyle = "#161614";
  ctx.font = "29px -apple-system, 'PingFang SC', sans-serif";
  wrapCanvasText(ctx, summary, 126, 952, W - 248, 45);

  // Barcode & Footer Strip
  for (let bx = 92; bx < 330; bx += 7) {
    ctx.fillStyle = "#161614";
    ctx.fillRect(bx, 1175, (bx % 3 === 0) ? 4 : 2, 56);
  }

  ctx.fillStyle = "#161614";
  ctx.font = "bold 28px Menlo, Consolas, monospace";
  ctx.fillText("AUTOHORSE.TOP", 352, 1204);
  ctx.fillStyle = "#57534E";
  ctx.font = "20px -apple-system, 'PingFang SC', sans-serif";
  ctx.fillText(
    state.lang === "zh"
      ? "访问 autohorse.top · 生成 GitHub 工单卡 & 查阅 36 款免费效率工具"
      : "Visit autohorse.top · GitHub Spec Cards & 36 Zero-Cost Dev Tools",
    352,
    1236
  );

  if (copyOnly && navigator.clipboard && window.ClipboardItem) {
    canvas.toBlob(async (blob) => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        showToast(state.lang === "zh" ? "高清工单图已复制，可直接粘贴发群！" : "Slip PNG copied to clipboard!");
      } catch {
        const link = document.createElement("a");
        link.download = `autohorse-slip-${rep.id}.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();
      }
    }, "image/png");
    return;
  }

  const link = document.createElement("a");
  link.download = `autohorse-slip-${rep.id}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const chars = Array.from(text);
  let line = "";
  let lineCount = 0;
  for (let i = 0; i < chars.length; i++) {
    const testLine = line + chars[i];
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, y + lineCount * lineHeight);
      line = chars[i];
      lineCount++;
      if (lineCount >= 3) {
        ctx.fillText(line + "...", x, y + lineCount * lineHeight);
        return;
      }
    } else {
      line = testLine;
    }
  }
  if (line) ctx.fillText(line, x, y + lineCount * lineHeight);
}

/* ---------------- ROI Calculator ---------------- */
function updateRoiCalculator() {
  const freq = Number(document.getElementById("in-freq").value);
  const mins = Number(document.getElementById("in-mins").value);
  const setup = Number(document.getElementById("in-setup").value);
  const rate = Number(document.getElementById("in-rate").value);

  document.getElementById("val-freq").textContent = `${freq}x`;
  document.getElementById("val-mins").textContent = `${mins}m`;
  document.getElementById("val-setup").textContent = `${setup}h`;
  document.getElementById("val-rate").textContent = `${rate}`;

  const grossHours = (freq * mins * 52) / 60;
  const netHours = Math.max(0, grossHours - setup);
  const days = netHours / 8;
  const money = Math.round(netHours * rate);
  const paybackWeeks = setup / ((freq * mins) / 60);

  document.getElementById("out-hours").textContent = `${netHours.toFixed(0)}h`;
  document.getElementById("out-days").textContent = `${days.toFixed(1)}d`;
  document.getElementById("out-money").textContent = money.toLocaleString();

  const verdictEl = document.getElementById("out-verdict");
  if (paybackWeeks <= 2) {
    verdictEl.textContent = t("roiVerdictFast");
    verdictEl.style.color = "#155E3B";
  } else if (paybackWeeks <= 5) {
    verdictEl.textContent = t("roiVerdictGood");
    verdictEl.style.color = "#161614";
  } else {
    verdictEl.textContent = t("roiVerdictSlow");
    verdictEl.style.color = "#78746C";
  }
}

/* ---------------- Arsenal Index ---------------- */
function renderArsenal() {
  const grid = document.getElementById("tools-grid");
  const q = state.searchQuery.toLowerCase();

  const filtered = ARSENAL_TOOLS.filter((item) => {
    const catOk = state.activeCat === "all" || item.cat === state.activeCat;
    if (!catOk) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.zh.toLowerCase().includes(q) ||
      item.en.toLowerCase().includes(q)
    );
  }).sort((a, b) => {
    const va = a.baseVotes + (state.voteCounts[a.id] || 0);
    const vb = b.baseVotes + (state.voteCounts[b.id] || 0);
    return vb - va;
  });

  grid.innerHTML = filtered.map((item, idx) => {
    const votes = item.baseVotes + (state.voteCounts[item.id] || 0);
    const voted = state.votedIds.has(item.id);
    const desc = state.lang === "zh" ? item.zh : item.en;
    const num = String(idx + 1).padStart(2, "0");
    const actionHtml = item.prompt
      ? `<button type="button" class="tool-link copy-prompt-btn" data-id="${item.id}">${t("copyPromptBtn")}</button>`
      : `<a href="${item.url}" target="_blank" rel="noopener" class="tool-link">${t("openToolBtn")}</a>`;

    return `
      <article class="tool-card">
        <div>
          <div class="tool-top">
            <div><span class="tool-index">#${num}</span><a href="${state.lang === "en" ? "/en/tools/" : "/tools/"}${encodeURIComponent(item.id)}" class="tool-name" style="border-bottom:1px dotted var(--rule-light);">${escapeHtml(item.name)}</a></div>
            <span class="tool-badge">${escapeHtml(item.badge)}</span>
          </div>
          <p class="tool-desc">${escapeHtml(desc)}</p>
        </div>
        <div class="tool-footer">
          <button type="button" class="upvote-btn ${voted ? "voted" : ""}" data-vote="${item.id}">
            ▲ ${votes}
          </button>
          ${actionHtml}
        </div>
      </article>
    `;
  }).join("");

  grid.querySelectorAll("[data-vote]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-vote");
      if (state.votedIds.has(id)) return;
      state.votedIds.add(id);
      localStorage.setItem("ah_voted", JSON.stringify([...state.votedIds]));
      state.voteCounts[id] = (state.voteCounts[id] || 0) + 1;
      renderArsenal();
      try {
        await fetch("/api/upvote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tool_id: id })
        });
      } catch {}
    });
  });

  grid.querySelectorAll(".copy-prompt-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tool = ARSENAL_TOOLS.find((x) => x.id === btn.getAttribute("data-id"));
      if (tool?.prompt) {
        navigator.clipboard.writeText(tool.prompt);
        showToast(t("copied"));
      }
    });
  });
}

/* ---------------- Live Telemetry & Deep Links ---------------- */
async function trackVisitAndLoadInitial() {
  const path = window.location.pathname;
  state.lastTrackedPath = path;
  const ref = document.referrer || new URLSearchParams(window.location.search).get("utm_source") || "direct";
  try {
    await fetch("/api/pulse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path, ref })
    });
  } catch {}

  if (path.startsWith("/vs/")) {
    const parts = path.slice(4).split("/").filter(Boolean).map(decodeURIComponent);
    if (parts.length >= 2) {
      document.querySelector('[data-tab="github"]').click();
      await submitGithubVs(parts[0], parts[1]);
    }
  } else if (path.startsWith("/r/")) {
    const id = path.slice(3).split("/")[0];
    if (id) {
      document.querySelector('[data-tab="quiz"]').click();
      const r = await fetch(`/api/report/item?id=${encodeURIComponent(id)}`).then((x) => x.json()).catch(() => null);
      if (r?.report) {
        state.currentReport = r.report;
        renderReportCard(r.report);
      }
    }
  } else if (path.startsWith("/u/")) {
    const user = decodeURIComponent(path.slice(3).split("/")[0] || "");
    if (user) {
      document.querySelector('[data-tab="github"]').click();
      await submitGithub(user);
    }
  }

  await fetchLiveStats();
}

async function fetchLiveStats() {
  try {
    const data = await fetch("/api/stats").then((r) => r.json());
    if (!data) return;

    state.voteCounts = data.votes || {};
    renderArsenal();

    const pv = data.pv || 1;
    const uv = data.uv || 1;
    const cards = data.cards || 0;
    const totalVotes = Object.values(state.voteCounts).reduce((a, b) => a + b, 0) +
      ARSENAL_TOOLS.reduce((a, b) => a + b.baseVotes, 0);

    const pct = Math.min(100, (pv / 10000) * 100);
    document.getElementById("top-pv-text").textContent = `${String(pv).padStart(4, "0")} / 10,000`;
    const leadPct = document.getElementById("lead-pct-text");
    if (leadPct) leadPct.textContent = `${pct.toFixed(2)}% (${pv} PV)`;
    document.getElementById("board-goal-pct").textContent = `${pct.toFixed(2)}%`;
    document.getElementById("board-goal-fill").style.width = `${Math.max(1, pct)}%`;

    const endMs = new Date("2026-12-22T23:59:59+08:00").getTime();
    const daysLeft = Math.max(0, Math.ceil((endMs - Date.now()) / 86400000));
    document.getElementById("board-days-left").textContent = String(daysLeft);

    document.getElementById("kpi-pv").textContent = pv.toLocaleString();
    document.getElementById("kpi-uv").textContent = uv.toLocaleString();
    document.getElementById("kpi-cards").textContent = cards.toLocaleString();
    document.getElementById("kpi-votes").textContent = totalVotes.toLocaleString();

    const feedEl = document.getElementById("recent-feed");
    const recent = data.recent || [];
    feedEl.innerHTML = recent.length
      ? recent.map((item) => {
          const tier = TIERS[item.tier_code] || TIERS.B_WRANGLER;
          const tTitle = state.lang === "zh" ? tier.title_zh : tier.title_en;
          return `
            <div class="feed-item" data-load-id="${escapeAttr(item.id)}">
              <div>
                <span style="font-family:var(--mono);font-size:0.74rem;color:${tier.color};font-weight:700;">[${tier.badge}]</span>
                <strong>@${escapeHtml(item.handle)}</strong> · ${escapeHtml(tTitle)}
              </div>
              <span style="font-family:var(--mono);font-size:0.78rem;font-weight:700;">${item.score}/100 →</span>
            </div>
          `;
        }).join("")
      : `<div style="color:var(--ink-muted);font-size:0.84rem;">No slips recorded yet.</div>`;

    feedEl.querySelectorAll("[data-load-id]").forEach((row) => {
      row.addEventListener("click", async () => {
        const id = row.getAttribute("data-load-id");
        const r = await fetch(`/api/report/item?id=${encodeURIComponent(id)}`).then((x) => x.json()).catch(() => null);
        if (r?.report) {
          state.currentReport = r.report;
          navigateSpaRoute(r.report.mode === "github" ? `/u/${encodeURIComponent(r.report.handle)}` : `/r/${encodeURIComponent(r.report.id)}`);
          renderReportCard(r.report);
          document.getElementById("workbench").scrollIntoView({ behavior: "smooth" });
        }
      });
    });

    renderMiniBars("sources-bars", data.sources || [{ label: "direct", value: pv }], "#161614");
    renderMiniBars("tiers-bars", (data.tiers || []).map((x) => ({
      label: (TIERS[x.label] ? (state.lang === "zh" ? TIERS[x.label].title_zh : TIERS[x.label].title_en) : x.label),
      value: x.value
    })), "#DF3B1A");
  } catch {}
}

function renderMiniBars(targetId, list, color) {
  const el = document.getElementById(targetId);
  if (!list.length) {
    el.innerHTML = `<div style="color:var(--ink-muted);font-size:0.78rem;">Pending samples...</div>`;
    return;
  }
  const max = Math.max(1, ...list.map((x) => x.value));
  el.innerHTML = list.slice(0, 5).map((item) => `
    <div class="bar-row">
      <div class="bar-row-top">
        <span>${escapeHtml(item.label)}</span>
        <strong>${item.value}</strong>
      </div>
      <div class="bar-mini"><div style="width:${Math.max(3, (item.value / max) * 100)}%;background:${color};"></div></div>
    </div>
  `).join("");
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function escapeAttr(s) {
  return escapeHtml(s);
}

/* ---------------- Boot ---------------- */
function init() {
  setupTabs();
  applyLanguage();

  document.getElementById("lang-toggle").addEventListener("click", () => {
    state.lang = state.lang === "zh" ? "en" : "zh";
    localStorage.setItem("ah_lang", state.lang);
    applyLanguage();
  });

  document.getElementById("quiz-submit-btn").addEventListener("click", submitQuiz);
  document.getElementById("gh-submit-btn").addEventListener("click", () => submitGithub());
  document.getElementById("gh-username").addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitGithub();
  });
  document.querySelectorAll(".gh-demo").forEach((btn) => {
    btn.addEventListener("click", () => submitGithub(btn.getAttribute("data-user")));
  });
  const heroPreview = document.getElementById("hero-card-preview");
  const heroThemeBtns = document.querySelectorAll(".hero-theme-btn");
  if (heroPreview && heroThemeBtns.length) {
    heroThemeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const th = btn.getAttribute("data-theme") || "paper";
        const curUser = (document.getElementById("gh-username")?.value || "").trim().replace(/^@/, "") || "torvalds";
        heroPreview.src = `/api/card/${encodeURIComponent(curUser)}.svg?theme=${encodeURIComponent(th)}`;
        heroThemeBtns.forEach((b) => {
          b.style.background = "transparent";
          b.style.color = "var(--ink)";
        });
        btn.style.background = "#161614";
        btn.style.color = "#F5F2EB";
      });
    });
  }
  const vsBtn = document.getElementById("vs-submit-btn");
  if (vsBtn) {
    vsBtn.addEventListener("click", () => submitGithubVs());
  }

  ["in-freq", "in-mins", "in-setup", "in-rate"].forEach((id) => {
    document.getElementById(id).addEventListener("input", updateRoiCalculator);
  });

  document.querySelectorAll(".cat-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".cat-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.activeCat = btn.getAttribute("data-cat");
      renderArsenal();
    });
  });

  document.getElementById("tool-search").addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderArsenal();
  });

  const modal = document.getElementById("submit-modal");
  document.getElementById("open-submit-modal").addEventListener("click", () => modal.classList.add("open"));
  document.getElementById("close-submit-modal").addEventListener("click", () => modal.classList.remove("open"));
  document.getElementById("submit-tool-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      name: document.getElementById("sub-name").value.trim(),
      url: document.getElementById("sub-url").value.trim(),
      category: document.getElementById("sub-cat").value,
      desc: document.getElementById("sub-desc").value.trim()
    };
    await fetch("/api/submit-tool", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).catch(() => {});
    modal.classList.remove("open");
    e.target.reset();
    showToast(t("submitSuccess"));
  });

  trackVisitAndLoadInitial();
}

init();
