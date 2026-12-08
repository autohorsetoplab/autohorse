import { I18N, QUIZ_QUESTIONS, TIERS, ARSENAL_TOOLS } from "./data.js";

const state = {
  lang: detectInitialLang(),
  quizIndex: 0,
  answers: [],
  currentReport: null,
  activeCat: "all",
  searchQuery: "",
  voteCounts: {},
  votedIds: new Set(JSON.parse(localStorage.getItem("ah_voted") || "[]"))
};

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
  showToast._timer = setTimeout(() => el.classList.remove("show"), 2600);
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

  document.getElementById("quiz-step-text").textContent =
    `${t("quizStepPrefix")} ${idx + 1} ${t("quizStepSuffix")}`;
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
  const handle = handleInput || (state.lang === "zh" ? "匿名赛博骑士" : "Anon Cyber Rider");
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
      window.history.replaceState({}, "", `/r/${data.report.id}`);
      renderReportCard(data.report);
      fetchLiveStats();
    }
  } catch (err) {
    showToast("Network error, please retry");
  } finally {
    btn.disabled = false;
    btn.textContent = t("generateBtn");
  }
}

/* ---------------- GitHub 2026 Card & Badge ---------------- */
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
    window.history.replaceState({}, "", `/u/${encodeURIComponent(data.report.handle)}`);
    renderReportCard(data.report);
    fetchLiveStats();
  } catch {
    showToast("Failed to reach GitHub API");
  } finally {
    btn.disabled = false;
    btn.textContent = t("ghBtn");
  }
}

/* ---------------- SVG Radar & Report Card ---------------- */
function createRadarSvg(axes, labels, accent = "#F59E0B") {
  const cx = 130, cy = 130, r = 86;
  const n = 5;
  const angle = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;

  let rings = "";
  [0.33, 0.66, 1].forEach((scale) => {
    const pts = Array.from({ length: n }, (_, i) => {
      const a = angle(i);
      return `${(cx + Math.cos(a) * r * scale).toFixed(1)},${(cy + Math.sin(a) * r * scale).toFixed(1)}`;
    }).join(" ");
    rings += `<polygon points="${pts}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>`;
  });

  const dataPts = axes.map((val, i) => {
    const s = Math.max(0.15, Math.min(1, val / 100));
    const a = angle(i);
    return `${(cx + Math.cos(a) * r * s).toFixed(1)},${(cy + Math.sin(a) * r * s).toFixed(1)}`;
  }).join(" ");

  const labelNodes = labels.map((lbl, i) => {
    const a = angle(i);
    const lx = cx + Math.cos(a) * (r + 26);
    const ly = cy + Math.sin(a) * (r + 20);
    return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" fill="#cbd5e1" font-size="11" font-weight="600" text-anchor="middle" dominant-baseline="middle">${lbl}</text>`;
  }).join("");

  return `<svg width="300" height="260" viewBox="-26 -6 312 272">
    ${rings}
    <polygon points="${dataPts}" fill="${accent}33" stroke="${accent}" stroke-width="2.5"/>
    ${labelNodes}
  </svg>`;
}

function renderReportCard(rep) {
  const container = document.getElementById("result-container");
  const tier = TIERS[rep.tier_code] || TIERS.B_WRANGLER;
  const payload = typeof rep.payload_json === "string" ? JSON.parse(rep.payload_json) : (rep.payload || {});
  const axes = payload.axes || [80, 75, 78, 72, 84];
  const labels = state.lang === "zh"
    ? ["AI 统帅力", "反内卷指数", "自动化杠杆", "摸鱼回本率", "2027 进化力"]
    : ["AI Command", "Anti-Grind", "Automation", "Slack ROI", "2027 Velocity"];

  const title = state.lang === "zh" ? tier.title_zh : tier.title_en;
  const tag = state.lang === "zh" ? tier.tag_zh : tier.tag_en;
  const summary = state.lang === "zh" ? rep.summary_zh : rep.summary_en;
  const sharePath = rep.mode === "github" ? `/u/${rep.handle}` : `/r/${rep.id}`;
  const shareUrl = `${window.location.origin}${sharePath}`;

  let ghBlock = "";
  if (rep.mode === "github") {
    const badgeMd = `[![AutoHorse 2026](${window.location.origin}/api/badge/${rep.handle}.svg)](${window.location.origin}/u/${rep.handle})`;
    ghBlock = `
      <div class="gh-metrics">
        <div class="gh-metric"><span>Repos</span><strong>${payload.public_repos ?? 0}</strong></div>
        <div class="gh-metric"><span>Total Stars</span><strong>${payload.total_stars ?? 0}</strong></div>
        <div class="gh-metric"><span>Top Lang</span><strong>${escapeHtml(payload.top_lang || "Polyglot")}</strong></div>
        <div class="gh-metric"><span>Followers</span><strong>${payload.followers ?? 0}</strong></div>
      </div>
      <div class="badge-embed-box">
        <div style="font-size:0.8rem;color:var(--muted);margin-bottom:6px;">${t("badgeCopyLabel")}</div>
        <img src="/api/badge/${encodeURIComponent(rep.handle)}.svg" alt="GitHub Badge" style="height:28px;" />
        <div class="badge-code-row">
          <input type="text" readonly value="${escapeAttr(badgeMd)}" id="badge-md-input" />
          <button type="button" class="chip-btn" id="copy-badge-btn">${t("copyMarkdown")}</button>
        </div>
      </div>
    `;
  }

  // Recommend 3 tools from arsenal
  const recTools = ARSENAL_TOOLS.slice(0, 3);
  const recHtml = recTools.map((tool) => `
    <a href="#arsenal" class="prescribed-item">
      <strong style="color:#6ee7b7;display:block;">⚡ ${escapeHtml(tool.name)}</strong>
      <span style="color:#cbd5e1;">${escapeHtml((state.lang === "zh" ? tool.zh : tool.en).slice(0, 48))}...</span>
    </a>
  `).join("");

  container.style.display = "block";
  container.innerHTML = `
    <div class="result-card">
      <div class="result-grid">
        <div>
          <div class="tier-pill" style="border:1px solid ${tier.color};color:${tier.color};">
            RANK ${tier.badge} · ${escapeHtml(tag)}
          </div>
          <div class="result-handle">@${escapeHtml(rep.handle)} · #${escapeHtml(rep.id)}</div>
          <div class="result-title">${escapeHtml(title)}</div>
          <div class="score-big">${rep.score} <span>/ 100 AI Leverage Index · Est. +${rep.hours_saved}h/yr</span></div>
          <div class="roast-quote">“${escapeHtml(summary)}”</div>
          ${ghBlock}
          <div class="share-actions">
            <button type="button" class="primary-btn" id="btn-dl-poster">${t("downloadPoster")}</button>
            <button type="button" class="sec-btn" id="btn-copy-link">${t("copyShareLink")}</button>
            <button type="button" class="sec-btn" id="btn-reset-quiz">${t("retakeBtn")}</button>
          </div>
        </div>
        <div class="radar-wrap">
          ${createRadarSvg(axes, labels, tier.color)}
          <div style="font-size:0.78rem;color:var(--muted);">autohorse.top${escapeHtml(sharePath)}</div>
        </div>
      </div>
      <div class="prescribed-box">
        <strong style="font-size:0.9rem;">${t("prescribedTitle")}</strong>
        <div class="prescribed-list">${recHtml}</div>
      </div>
    </div>
  `;

  container.scrollIntoView({ behavior: "smooth", block: "nearest" });

  const copyBadgeBtn = document.getElementById("copy-badge-btn");
  if (copyBadgeBtn) {
    copyBadgeBtn.addEventListener("click", () => {
      const val = document.getElementById("badge-md-input").value;
      navigator.clipboard.writeText(val);
      showToast(t("copied"));
    });
  }

  document.getElementById("btn-copy-link").addEventListener("click", () => {
    const shareText = state.lang === "zh"
      ? `我在 AutoHorse 测出了 2026 年度段位【${title} (${rep.score}分)】，来 PK 一下你的赛博牛马含金量：${shareUrl}`
      : `I scored ${rep.score}/100 (${title}) on the 2026 AI Workhorse Diagnostic! Beat my score: ${shareUrl}`;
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

  document.getElementById("btn-dl-poster").addEventListener("click", () => {
    downloadPosterPng(rep, tier, title, tag, summary, axes, labels);
  });
}

/* ---------------- HD 1080x1350 Poster Canvas Generator ---------------- */
function downloadPosterPng(rep, tier, title, tag, summary, axes, labels) {
  const canvas = document.getElementById("poster-canvas");
  const ctx = canvas.getContext("2d");
  const W = 1080, H = 1350;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#070b14");
  grad.addColorStop(0.55, "#0f172a");
  grad.addColorStop(1, "#061214");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Decorative cyber grid
  ctx.strokeStyle = "rgba(255,255,255,0.035)";
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 54) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y < H; y += 54) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // Border frame
  ctx.strokeStyle = tier.color;
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  // Header
  ctx.fillStyle = "#fcd34d";
  ctx.font = "bold 28px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("🐴 AUTOHORSE.TOP · 2026 YEAR-END AUDIT", 88, 118);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "24px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(`@${rep.handle}  ·  ID #${rep.id}`, 88, 168);

  // Big Rank Stamp
  ctx.fillStyle = tier.color;
  ctx.font = "900 116px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(tier.badge, 88, 300);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 62px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(title, 88, 392);

  ctx.fillStyle = "#6ee7b7";
  ctx.font = "bold 30px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(`${tag}  |  Score: ${rep.score}/100  |  +${rep.hours_saved}h/yr`, 88, 448);

  // Radar chart center
  const cx = 540, cy = 690, rad = 165;
  [0.35, 0.7, 1].forEach((s) => {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      const px = cx + Math.cos(a) * rad * s;
      const py = cy + Math.sin(a) * rad * s;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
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
  ctx.fillStyle = "rgba(245, 158, 11, 0.26)";
  ctx.fill();
  ctx.strokeStyle = tier.color;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "bold 24px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  labels.forEach((lbl, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    ctx.fillText(lbl, cx + Math.cos(a) * (rad + 44), cy + Math.sin(a) * (rad + 36));
  });
  ctx.textAlign = "left";

  // Roast Box
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.fillRect(88, 930, W - 176, 210);
  ctx.fillStyle = tier.color;
  ctx.fillRect(88, 930, 8, 210);

  ctx.fillStyle = "#f1f5f9";
  ctx.font = "29px -apple-system, BlinkMacSystemFont, sans-serif";
  wrapCanvasText(ctx, `“${summary}”`, 122, 985, W - 240, 44);

  // Footer CTA
  ctx.fillStyle = "#fcd34d";
  ctx.font = "bold 32px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(
    state.lang === "zh"
      ? "👉 浏览器输入 autohorse.top 测测你的 2026 赛博牛马段位"
      : "👉 Visit autohorse.top — Mint your 2026 AI Workhorse Card",
    88,
    1228
  );
  ctx.fillStyle = "#94a3b8";
  ctx.font = "23px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("Let AI pull the cart · Free Open-Source Automation Arsenal", 88, 1272);

  const link = document.createElement("a");
  link.download = `autohorse-2026-${rep.handle}.png`;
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
  document.getElementById("val-mins").textContent = `${mins} min`;
  document.getElementById("val-setup").textContent = `${setup} h`;
  document.getElementById("val-rate").textContent = `${rate}`;

  const grossHours = (freq * mins * 52) / 60;
  const netHours = Math.max(0, grossHours - setup);
  const days = netHours / 8;
  const money = Math.round(netHours * rate);
  const paybackWeeks = setup / ((freq * mins) / 60);

  document.getElementById("out-hours").textContent = `${ netHours.toFixed(0) }h`;
  document.getElementById("out-days").textContent = `${ days.toFixed(1) }d`;
  document.getElementById("out-money").textContent = money.toLocaleString();

  const verdictEl = document.getElementById("out-verdict");
  if (paybackWeeks <= 2) {
    verdictEl.textContent = t("roiVerdictFast");
    verdictEl.style.color = "#6ee7b7";
  } else if (paybackWeeks <= 5) {
    verdictEl.textContent = t("roiVerdictGood");
    verdictEl.style.color = "#fcd34d";
  } else {
    verdictEl.textContent = t("roiVerdictSlow");
    verdictEl.style.color = "#94a3b8";
  }
}

/* ---------------- Arsenal Directory ---------------- */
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

  grid.innerHTML = filtered.map((item) => {
    const votes = item.baseVotes + (state.voteCounts[item.id] || 0);
    const voted = state.votedIds.has(item.id);
    const desc = state.lang === "zh" ? item.zh : item.en;
    const actionHtml = item.prompt
      ? `<button type="button" class="tool-link copy-prompt-btn" data-id="${item.id}">${t("copyPromptBtn")}</button>`
      : `<a href="${item.url}" target="_blank" rel="noopener" class="tool-link">${t("openToolBtn")}</a>`;

    return `
      <article class="tool-card">
        <div>
          <div class="tool-top">
            <div class="tool-name">${escapeHtml(item.name)}</div>
            <span class="tool-badge">${escapeHtml(item.badge)}</span>
          </div>
          <p class="tool-desc">${escapeHtml(desc)}</p>
        </div>
        <div class="tool-footer">
          <button type="button" class="upvote-btn ${voted ? "voted" : ""}" data-vote="${item.id}">
            ▲ <span>${votes}</span>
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

/* ---------------- Live 14-Day 10K Stats & Deep Links ---------------- */
async function trackVisitAndLoadInitial() {
  const path = window.location.pathname;
  const ref = document.referrer || new URLSearchParams(window.location.search).get("utm_source") || "direct";
  try {
    await fetch("/api/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path, ref })
    });
  } catch {}

  if (path.startsWith("/r/")) {
    const id = path.slice(3).split("/")[0];
    if (id) {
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
    document.getElementById("top-pv-text").textContent = `${pv.toLocaleString()} / 10,000`;
    document.getElementById("top-pv-bar").style.width = `${Math.max(2, pct)}%`;
    document.getElementById("board-goal-pct").textContent = `${pct.toFixed(2)}%`;
    document.getElementById("board-goal-fill").style.width = `${Math.max(1.5, pct)}%`;

    const endMs = new Date("2026-12-22T23:59:59+08:00").getTime();
    const daysLeft = Math.max(0, Math.ceil((endMs - Date.now()) / 86400000));
    document.getElementById("board-days-left").textContent = String(daysLeft);

    document.getElementById("kpi-pv").textContent = pv.toLocaleString();
    document.getElementById("kpi-uv").textContent = uv.toLocaleString();
    document.getElementById("kpi-cards").textContent = cards.toLocaleString();
    document.getElementById("kpi-votes").textContent = totalVotes.toLocaleString();

    // Recent feed
    const feedEl = document.getElementById("recent-feed");
    const recent = data.recent || [];
    feedEl.innerHTML = recent.length
      ? recent.map((item) => {
          const tier = TIERS[item.tier_code] || TIERS.B_WRANGLER;
          const tTitle = state.lang === "zh" ? tier.title_zh : tier.title_en;
          return `
            <div class="feed-item" data-load-id="${escapeAttr(item.id)}" data-mode="${escapeAttr(item.mode)}" data-handle="${escapeAttr(item.handle)}">
              <div>
                <strong style="color:${tier.color}">[${tier.badge}]</strong>
                <strong>@${escapeHtml(item.handle)}</strong> · ${escapeHtml(tTitle)}
              </div>
              <span style="color:var(--mint);font-weight:700;">${item.score} pts →</span>
            </div>
          `;
        }).join("")
      : `<div style="color:var(--muted);font-size:0.86rem;">Be the first to mint a 2026 Workhorse Card above!</div>`;

    feedEl.querySelectorAll("[data-load-id]").forEach((row) => {
      row.addEventListener("click", async () => {
        const id = row.getAttribute("data-load-id");
        const r = await fetch(`/api/report/item?id=${encodeURIComponent(id)}`).then((x) => x.json()).catch(() => null);
        if (r?.report) {
          state.currentReport = r.report;
          renderReportCard(r.report);
          document.getElementById("workbench").scrollIntoView({ behavior: "smooth" });
        }
      });
    });

    renderMiniBars("sources-bars", data.sources || [{ label: "direct", value: pv }], "#10b981");
    renderMiniBars("tiers-bars", (data.tiers || []).map((x) => ({
      label: (TIERS[x.label] ? (state.lang === "zh" ? TIERS[x.label].title_zh : TIERS[x.label].title_en) : x.label),
      value: x.value
    })), "#f59e0b");
  } catch {}
}

function renderMiniBars(targetId, list, color) {
  const el = document.getElementById(targetId);
  if (!list.length) {
    el.innerHTML = `<div style="color:var(--muted);font-size:0.82rem;">Collecting live data...</div>`;
    return;
  }
  const max = Math.max(1, ...list.map((x) => x.value));
  el.innerHTML = list.slice(0, 5).map((item) => `
    <div class="bar-row">
      <div class="bar-row-top">
        <span>${escapeHtml(item.label)}</span>
        <strong>${item.value}</strong>
      </div>
      <div class="bar-mini"><div style="width:${Math.max(4, (item.value / max) * 100)}%;background:${color};"></div></div>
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

  // Modal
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
