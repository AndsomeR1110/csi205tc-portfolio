/* ==========================================================================
   CSI205TC CW1 Question 2 — Interactive Bilingual Sub-Branch Engine
   Zero-dependency vanilla JS · Sakura & Wisteria Mist UI v2
   Features: EN/中文 i18n · 3-State Circular View-Transition Theme ·
             Full-Stage Hero Inertia Physics Desk + Elastic Collisions ·
             Dual-Face Rolling Clock · WAAPI MaskedWordFlip ·
             Scroll Reading Progress & Reveal Choreography ·
             Cursor Radial Spotlight · Animated SVG BGP Route Visualizer ·
             Live 5x HTTPS Probe · Navigation Timing Snapshot · Lightbox
   ========================================================================== */
(function () {
  "use strict";

  var DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;

  var SVG_NS = "http://www.w3.org/2000/svg";
  var state = {
    lang: "en",
    filter: "all",
    query: "",
    cw2Idx: 0,
    vantage: "us",
    flipIdx: 0,
    modalId: null,
    modalImgIdx: 0,
    routeRaf: null,
    probing: false,
    kpiAnimated: false
  };

  var EVIDENCE_ITEMS = [
    { src: "assets/q2_latency.webp", en: "Dual-Vantage HTTPS Stage Latency & 132-Frame Breakdown", zh: "美西 vs 上海分阶段握手耗时 & 132 帧抓包结构" },
    { src: "assets/q2_terminal.webp", en: "Clean Public dig (A/AAAA/CNAME), Ping & Multi-Hop Traceroute", zh: "双节点真实公网 DNS、Ping 与多跳 Traceroute 终端输出" },
    { src: "assets/q2_wireshark.webp", en: "Wireshark 4.6.10 Dissection (DNS, TCP, TLS 1.3, HTTP 301)", zh: "Wireshark 4.6.10 协议逐帧拆解（已做 IP 脱敏）" },
    { src: "assets/q1_wireshark.webp", en: "Q1 Transport Layer: TCP ZeroWindow, Retransmissions & UDP MTU", zh: "Q1 传输层抓包：TCP 零窗口、重传与 UDP MTU 分片实录" }
  ];

  function reducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function getStr(obj, dottedKey) {
    var parts = dottedKey.split(".");
    var cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur == null) return "";
      cur = cur[parts[i]];
    }
    return cur == null ? "" : String(cur);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function replaySwapAnim(el) {
    if (!el || reducedMotion()) return;
    el.classList.remove("img-swap-in");
    void el.offsetWidth;
    el.classList.add("img-swap-in");
  }

  /* ------------------------------------------------------------------------
     1. 3-State Theme Switcher with 420ms Circular View Transition
     ------------------------------------------------------------------------ */
  var themeSeg = document.getElementById("theme-seg");
  var mediaDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function resolveDark(choice) {
    if (choice === "dark") return true;
    if (choice === "light") return false;
    return mediaDark ? mediaDark.matches : false;
  }

  function paintThemeButtons(choice) {
    if (!themeSeg) return;
    var btns = themeSeg.querySelectorAll("button[data-theme-choice]");
    for (var i = 0; i < btns.length; i++) {
      var active = btns[i].getAttribute("data-theme-choice") === choice;
      btns[i].classList.toggle("is-active", active);
      btns[i].setAttribute("aria-pressed", active ? "true" : "false");
    }
  }

  function applyTheme(choice, originEvent) {
    try { localStorage.setItem("portfolio-theme", choice); } catch (e) {}
    paintThemeButtons(choice);
    var nextDark = resolveDark(choice);
    var curDark = document.documentElement.getAttribute("data-theme") === "dark";

    var commit = function () {
      document.documentElement.setAttribute("data-theme", nextDark ? "dark" : "light");
      document.documentElement.classList.toggle("dark", nextDark);
      renderRouteSvg();
    };

    if (nextDark === curDark || !document.startViewTransition || reducedMotion() || !originEvent) {
      commit();
      return;
    }

    var cx = originEvent.clientX || window.innerWidth / 2;
    var cy = originEvent.clientY || 32;
    var maxR = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy));
    var vt = document.startViewTransition(commit);
    vt.ready.then(function () {
      document.documentElement.animate(
        { clipPath: ["circle(0px at " + cx + "px " + cy + "px)", "circle(" + maxR + "px at " + cx + "px " + cy + "px)"] },
        { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(function () {});
  }

  function initTheme() {
    var saved = "system";
    try { saved = localStorage.getItem("portfolio-theme") || "system"; } catch (e) {}
    paintThemeButtons(saved);
    var initDark = resolveDark(saved);
    document.documentElement.setAttribute("data-theme", initDark ? "dark" : "light");
    document.documentElement.classList.toggle("dark", initDark);

    if (themeSeg) {
      themeSeg.addEventListener("click", function (ev) {
        var btn = ev.target.closest("button[data-theme-choice]");
        if (!btn) return;
        applyTheme(btn.getAttribute("data-theme-choice"), ev);
      });
    }
    if (mediaDark && mediaDark.addEventListener) {
      mediaDark.addEventListener("change", function () {
        var cur = "system";
        try { cur = localStorage.getItem("portfolio-theme") || "system"; } catch (e) {}
        if (cur === "system") {
          document.documentElement.setAttribute("data-theme", mediaDark.matches ? "dark" : "light");
          document.documentElement.classList.toggle("dark", mediaDark.matches);
          renderRouteSvg();
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Bilingual (EN / 中文) Renderer + Animated KPI Count-Up
     ------------------------------------------------------------------------ */
  function applyLanguage(newLang) {
    state.lang = newLang === "zh" ? "zh" : "en";
    document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
    try { localStorage.setItem("portfolio-lang", state.lang); } catch (e) {}

    var langSeg = document.getElementById("lang-seg");
    if (langSeg) {
      var btns = langSeg.querySelectorAll("button[data-lang]");
      for (var i = 0; i < btns.length; i++) {
        var isAct = btns[i].getAttribute("data-lang") === state.lang;
        btns[i].classList.toggle("is-active", isAct);
        btns[i].setAttribute("aria-pressed", isAct ? "true" : "false");
      }
    }

    var dict = DATA.ui[state.lang];
    var nodes = document.querySelectorAll("[data-i18n]");
    for (var j = 0; j < nodes.length; j++) {
      var k = nodes[j].getAttribute("data-i18n");
      var v = getStr(dict, k);
      if (v) nodes[j].textContent = v;
    }
    var htmlNodes = document.querySelectorAll("[data-i18n-html]");
    for (var h = 0; h < htmlNodes.length; h++) {
      var hk = htmlNodes[h].getAttribute("data-i18n-html");
      var hv = getStr(dict, hk);
      if (hv) htmlNodes[h].innerHTML = hv;
    }

    var searchInput = document.getElementById("project-search");
    if (searchInput) searchInput.placeholder = dict.searchPlaceholder;

    renderHeroStats();
    renderFlipText();
    renderProjects();
    renderCw2Spotlight(false);
    renderVantage();
    renderEvidenceStrip();
    renderVpsNotes();
    observeReveals();
    if (state.modalId) openModal(state.modalId, true);
  }

  function renderHeroStats() {
    var box = document.getElementById("hero-stats");
    if (!box) return;
    var stats = DATA.ui[state.lang].stats;
    var html = "";
    for (var i = 0; i < stats.length; i++) {
      html += '<div class="hero-stat"><b data-stat-idx="' + i + '">' + escapeHtml(stats[i].val) + "</b><span>" + escapeHtml(stats[i].lbl) + "</span></div>";
    }
    box.innerHTML = html;

    if (!state.kpiAnimated && !reducedMotion()) {
      state.kpiAnimated = true;
      var nums = box.querySelectorAll("b[data-stat-idx]");
      var start = performance.now();
      var dur = 820;
      var step = function (now) {
        var t = Math.min(1, (now - start) / dur);
        var ease = 1 - Math.pow(1 - t, 3);
        for (var k = 0; k < nums.length; k++) {
          var s = stats[k];
          if (t >= 1) {
            nums[k].textContent = s.val;
          } else {
            nums[k].textContent = (s.num * ease).toFixed(s.dec) + s.suffix;
          }
        }
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }

  /* ------------------------------------------------------------------------
     3. Live Client Connection Snapshot & 5x Browser HTTPS Fetch Probe
     ------------------------------------------------------------------------ */
  function populateConnectionSnapshot() {
    var hostEl = document.getElementById("meta-host");
    var protoEl = document.getElementById("meta-proto");
    var pathEl = document.getElementById("meta-path");
    var timingEl = document.getElementById("meta-timing");

    var proto = window.location.protocol.replace(":", "").toUpperCase() || "FILE";
    var navEntries = window.performance && performance.getEntriesByType ? performance.getEntriesByType("navigation") : [];
    var nav = navEntries && navEntries.length ? navEntries[0] : null;
    var alpn = nav && nav.nextHopProtocol ? nav.nextHopProtocol.toUpperCase() : "";

    if (hostEl) hostEl.textContent = window.location.host || "local-preview";
    if (protoEl) protoEl.textContent = alpn ? proto + " / " + alpn : proto;
    if (pathEl) pathEl.textContent = window.location.pathname || "/";

    if (timingEl) {
      if (nav && nav.domContentLoadedEventEnd > 0) {
        var domMs = Math.round(nav.domContentLoadedEventEnd);
        var loadMs = nav.loadEventEnd > 0 ? Math.round(nav.loadEventEnd) : domMs;
        timingEl.textContent = "DOM " + domMs + " ms · Load " + loadMs + " ms";
      } else {
        timingEl.textContent = "DOM ready";
      }
    }
  }

  function measureSingleFetch() {
    var start = performance.now();
    var target = window.location.protocol.indexOf("http") === 0
      ? window.location.pathname + "?probe=" + Date.now() + "_" + Math.floor(Math.random() * 9999)
      : "js/data.js";
    return fetch(target, { cache: "no-store" })
      .then(function (res) {
        var ms = Math.max(1, Math.round(performance.now() - start));
        return { ok: res.ok, ms: ms, status: res.status };
      })
      .catch(function () {
        var ms = Math.max(1, Math.round(performance.now() - start));
        return { ok: false, ms: ms, status: 0 };
      });
  }

  function runSingleTilePing() {
    var valEl = document.getElementById("tile-ping-val");
    var subEl = document.getElementById("tile-ping-sub");
    if (!valEl || !subEl) return;
    valEl.textContent = state.lang === "zh" ? "测速中..." : "Probing...";
    measureSingleFetch().then(function (r) {
      var proto = window.location.protocol === "https:" ? "HTTPS" : "Local";
      valEl.textContent = r.ms + " ms · " + proto;
      subEl.textContent = r.ok
        ? (state.lang === "zh" ? "HTTP " + r.status + " · 点我再测一次" : "HTTP " + r.status + " · Click to re-run")
        : (state.lang === "zh" ? "本地预览（HTTPS 实测）" : "Local preview (live on HTTPS)");
    });
  }

  function runFiveProbe() {
    if (state.probing) return;
    state.probing = true;
    var btn = document.getElementById("probe-btn");
    var statsEl = document.getElementById("probe-stats");
    var barsWrap = document.getElementById("spark-bars");
    var dict = DATA.ui[state.lang];
    if (btn) {
      btn.disabled = true;
      btn.textContent = dict.probeRunning;
    }

    var results = [];
    var step = function (idx) {
      if (idx >= 5) {
        var min = Math.min.apply(null, results);
        var max = Math.max.apply(null, results);
        var sum = 0;
        for (var k = 0; k < results.length; k++) sum += results[k];
        var avg = Math.round(sum / results.length);
        if (statsEl) {
          statsEl.textContent = (state.lang === "zh" ? "实测 5 次：" : "5× Live RTT: ") +
            "min " + min + " ms · avg " + avg + " ms · max " + max + " ms";
        }
        if (barsWrap) {
          var bars = barsWrap.querySelectorAll(".spark-bar");
          var ceiling = Math.max(max, 12);
          for (var b = 0; b < bars.length; b++) {
            var px = Math.max(8, Math.round((results[b] / ceiling) * 32));
            bars[b].style.height = px + "px";
            bars[b].innerHTML = "<span>" + results[b] + "</span>";
          }
        }
        if (btn) {
          btn.disabled = false;
          btn.textContent = DATA.ui[state.lang].probeBtn;
        }
        state.probing = false;
        return;
      }

      measureSingleFetch().then(function (r) {
        results.push(r.ms);
        if (barsWrap) {
          var bar = barsWrap.querySelectorAll(".spark-bar")[idx];
          if (bar) {
            bar.style.height = Math.min(32, Math.max(10, Math.round(r.ms / 5))) + "px";
            bar.innerHTML = "<span>" + r.ms + "</span>";
          }
        }
        setTimeout(function () { step(idx + 1); }, 90);
      });
    };
    step(0);
  }

  /* ------------------------------------------------------------------------
     4. Project Visual Gallery, Category Filter & Live Search
     ------------------------------------------------------------------------ */
  function renderProjects() {
    var grid = document.getElementById("project-grid");
    if (!grid) return;
    var lang = state.lang;
    var dict = DATA.ui[lang];
    var html = "";

    for (var i = 0; i < DATA.projects.length; i++) {
      var p = DATA.projects[i];
      var badgeCls = "sw-badge sw-badge-" + (p.badgeStyle || "live");
      var imgCount = lang === "zh" ? p.images.length + " 张图" : p.images.length + " figs";
      var tagsHtml = "";
      for (var t = 0; t < p.tags.length; t++) {
        tagsHtml += '<span class="sw-tag">' + escapeHtml(p.tags[t]) + "</span>";
      }
      var mediaCls = p.fitContain ? "card-media fit-contain" : "card-media";
      var searchable = [p.title.en, p.title.zh, p.desc.en, p.desc.zh, p.pill, p.tags.join(" "), p.category].join(" ").toLowerCase();
      var delay = (i % 3) * 65;

      html +=
        '<article class="sw-card-list spotlight-hover reveal-item project-card" style="--reveal-delay:' + delay + 'ms;" data-category="' + escapeHtml(p.category) + '" data-search="' + escapeHtml(searchable) + '" data-id="' + escapeHtml(p.id) + '">' +
          '<button type="button" class="' + mediaCls + '" data-open-modal="' + escapeHtml(p.id) + '" aria-label="Inspect ' + escapeHtml(p.title[lang]) + '">' +
            '<img src="' + escapeHtml(p.cover) + '" alt="' + escapeHtml(p.title[lang]) + '" loading="lazy" />' +
            '<span class="media-pill glass-strong">' + escapeHtml(p.pill) + "</span>" +
            '<span class="media-count glass-strong">' + escapeHtml(imgCount) + "</span>" +
          "</button>" +
          '<div class="card-body">' +
            '<div class="card-meta-row">' +
              '<span class="card-date">' + escapeHtml(p.date) + "</span>" +
              '<span class="' + badgeCls + '">' + escapeHtml(p.badge[lang]) + "</span>" +
            "</div>" +
            '<h3 class="card-h3">' + escapeHtml(p.title[lang]) + "</h3>" +
            '<p class="card-p clamp-2">' + escapeHtml(p.desc[lang]) + "</p>" +
            '<div class="tag-row">' + tagsHtml + "</div>" +
            '<div class="card-foot">' +
              '<span class="sw-mono" style="font-size:12px;font-weight:700;color:var(--color-primary);">' + escapeHtml(p.metricFoot) + "</span>" +
              '<button type="button" class="sw-btn sw-btn-chip" data-open-modal="' + escapeHtml(p.id) + '">' + escapeHtml(dict.detailsBtn) + "</button>" +
            "</div>" +
          "</div>" +
        "</article>";
    }

    grid.innerHTML = html;
    applyProjectFilter();
  }

  function applyProjectFilter() {
    var cards = document.querySelectorAll("#project-grid .project-card");
    var q = state.query.trim().toLowerCase();
    var visible = 0;

    for (var i = 0; i < cards.length; i++) {
      var cat = cards[i].getAttribute("data-category");
      var hay = cards[i].getAttribute("data-search") || "";
      var catOk = state.filter === "all" || cat === state.filter;
      var qOk = !q || hay.indexOf(q) !== -1;
      var show = catOk && qOk;
      cards[i].classList.toggle("is-hidden", !show);
      if (show) {
        cards[i].classList.add("is-revealed");
        visible++;
      }
    }

    var emptyEl = document.getElementById("empty-state");
    if (emptyEl) {
      emptyEl.hidden = visible > 0;
      emptyEl.textContent = state.lang === "zh" ? "没有找到匹配的实验卡片，换个关键词试试？" : "No matching experiments found.";
    }
  }

  /* ------------------------------------------------------------------------
     5. CW2 4-Node Physical Cluster Spotlight
     ------------------------------------------------------------------------ */
  function renderCw2Spotlight(animateImg) {
    var lang = state.lang;
    var items = DATA.cw2Gallery;
    var active = items[state.cw2Idx] || items[0];

    var mainImg = document.getElementById("cw2-main-img");
    var capEl = document.getElementById("cw2-caption");
    var thumbs = document.getElementById("cw2-thumbs");
    var kpis = document.getElementById("cw2-kpis");

    if (mainImg) {
      mainImg.src = active.src;
      mainImg.alt = active.cap[lang];
      if (animateImg) replaySwapAnim(mainImg);
    }
    if (capEl) capEl.textContent = active.cap[lang];

    if (thumbs) {
      var thHtml = "";
      for (var i = 0; i < items.length; i++) {
        var act = i === state.cw2Idx;
        thHtml += '<button type="button" class="cw2-thumb' + (act ? " is-active" : "") + '" role="tab" aria-selected="' + (act ? "true" : "false") + '" data-cw2-idx="' + i + '">' + escapeHtml(items[i].label[lang]) + "</button>";
      }
      thumbs.innerHTML = thHtml;
    }

    if (kpis) {
      var kList = DATA.ui[lang].cw2Kpis;
      var kHtml = "";
      for (var j = 0; j < kList.length; j++) {
        kHtml += '<div class="cw2-kpi"><span>' + escapeHtml(kList[j].l) + "</span><b>" + escapeHtml(kList[j].v) + "</b></div>";
      }
      kpis.innerHTML = kHtml;
    }
  }

  /* ------------------------------------------------------------------------
     6. Animated SVG Dual-Vantage BGP Route Visualizer
     ------------------------------------------------------------------------ */
  function renderVantage() {
    var lang = state.lang;
    var v = DATA.vantages[state.vantage] || DATA.vantages.us;

    var seg = document.getElementById("vantage-seg");
    if (seg) {
      var btns = seg.querySelectorAll("button[data-vantage]");
      for (var i = 0; i < btns.length; i++) {
        var active = btns[i].getAttribute("data-vantage") === state.vantage;
        btns[i].classList.toggle("is-active", active);
        btns[i].setAttribute("aria-pressed", active ? "true" : "false");
      }
    }

    var badge = document.getElementById("vantage-badge");
    var sum = document.getElementById("vantage-summary");
    if (badge) badge.textContent = v.badge[lang];
    if (sum) sum.textContent = v.summary[lang];

    var st = v.stages;
    var sumMs = st.dns + st.tcp + st.tls + st.ttfb;
    var pct = function (n) { return Math.max(2, (n / sumMs) * 100).toFixed(1) + "%"; };
    var elDns = document.getElementById("seg-dns");
    var elTcp = document.getElementById("seg-tcp");
    var elTls = document.getElementById("seg-tls");
    var elTtfb = document.getElementById("seg-ttfb");
    if (elDns) elDns.style.width = pct(st.dns);
    if (elTcp) elTcp.style.width = pct(st.tcp);
    if (elTls) elTls.style.width = pct(st.tls);
    if (elTtfb) elTtfb.style.width = pct(st.ttfb);

    var legend = document.getElementById("stage-legend");
    if (legend) {
      legend.innerHTML =
        '<span><i class="leg-dot seg-dns"></i>DNS: ' + st.dns + " ms</span>" +
        '<span><i class="leg-dot seg-tcp"></i>TCP: ' + st.tcp + " ms</span>" +
        '<span><i class="leg-dot seg-tls"></i>TLS 1.3: ' + st.tls + " ms</span>" +
        '<span><i class="leg-dot seg-ttfb"></i>TTFB: ' + st.ttfb + " ms</span>" +
        '<span style="color:var(--color-primary);font-weight:700;">Total: ' + st.total + " ms</span>";
    }

    renderRouteSvg();
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) el.setAttribute(k, attrs[k]);
    }
    return el;
  }

  function renderRouteSvg() {
    var svg = document.getElementById("route-svg");
    if (!svg) return;
    if (state.routeRaf) {
      cancelAnimationFrame(state.routeRaf);
      state.routeRaf = null;
    }

    var v = DATA.vantages[state.vantage] || DATA.vantages.us;
    var hops = v.hops;
    var cs = getComputedStyle(document.documentElement);
    var cPrimary = cs.getPropertyValue("--color-primary").trim() || "#86488e";
    var cCoral = cs.getPropertyValue("--color-coral").trim() || "#c4517a";
    var cText = cs.getPropertyValue("--color-text").trim() || "#2f2732";
    var cMuted = cs.getPropertyValue("--color-text-muted").trim() || "#665c6b";
    var cBorder = cs.getPropertyValue("--color-border-strong").trim() || "#ddd2e2";
    var cSurface = cs.getPropertyValue("--color-surface").trim() || "#fffcfe";

    svg.innerHTML = "";
    var pts = [];
    for (var i = 0; i < hops.length; i++) {
      var x = 68 + (i * (744 / (hops.length - 1)));
      var y = (i % 2 === 0) ? 74 : 58;
      pts.push({ x: x, y: y });
    }

    var d = "M " + pts[0].x + " " + pts[0].y;
    for (var p = 1; p < pts.length; p++) {
      var mx = (pts[p - 1].x + pts[p].x) / 2;
      d += " C " + mx + " " + pts[p - 1].y + ", " + mx + " " + pts[p].y + ", " + pts[p].x + " " + pts[p].y;
    }

    svg.appendChild(svgEl("path", { d: d, fill: "none", stroke: cBorder, "stroke-width": "3", "stroke-linecap": "round" }));
    var routePath = svgEl("path", { d: d, fill: "none", stroke: cPrimary, "stroke-width": "2.2", "stroke-dasharray": "6 6", opacity: "0.75" });
    svg.appendChild(routePath);

    for (var n = 0; n < hops.length; n++) {
      var isStart = n === 0;
      var isEnd = n === hops.length - 1;
      var fill = isStart ? cPrimary : (isEnd ? cCoral : cSurface);
      var stroke = isEnd ? cCoral : cPrimary;

      svg.appendChild(svgEl("circle", { cx: pts[n].x, cy: pts[n].y, r: isStart || isEnd ? "10" : "8", fill: fill, stroke: stroke, "stroke-width": "2.4" }));

      var lbl = svgEl("text", { x: pts[n].x, y: pts[n].y - 18, "text-anchor": "middle", fill: cText, "font-size": "12", "font-weight": "700", "font-family": "var(--font-sans)" });
      lbl.textContent = hops[n].label;
      svg.appendChild(lbl);

      var ms = svgEl("text", { x: pts[n].x, y: pts[n].y + 28, "text-anchor": "middle", fill: isEnd ? cCoral : cPrimary, "font-size": "11.5", "font-weight": "700", "font-family": "var(--font-mono)" });
      ms.textContent = hops[n].ms;
      svg.appendChild(ms);

      var role = svgEl("text", { x: pts[n].x, y: pts[n].y + 44, "text-anchor": "middle", fill: cMuted, "font-size": "10", "font-family": "var(--font-mono)" });
      role.textContent = hops[n].role;
      svg.appendChild(role);
    }

    var packets = [
      svgEl("circle", { r: "5.4", fill: cCoral, opacity: "0.95" }),
      svgEl("circle", { r: "4.5", fill: cPrimary, opacity: "0.85" }),
      svgEl("circle", { r: "3.9", fill: cCoral, opacity: "0.70" })
    ];
    for (var k = 0; k < packets.length; k++) svg.appendChild(packets[k]);

    var totalLen = routePath.getTotalLength();
    if (reducedMotion()) {
      for (var rm = 0; rm < packets.length; rm++) {
        var rp = routePath.getPointAtLength(((rm + 1) / 4) * totalLen);
        packets[rm].setAttribute("cx", rp.x);
        packets[rm].setAttribute("cy", rp.y);
      }
      return;
    }

    var speed = v.speedMs || 1800;
    var startTs = null;
    function tick(ts) {
      if (!startTs) startTs = ts;
      var base = ((ts - startTs) % speed) / speed;
      for (var c = 0; c < packets.length; c++) {
        var prog = (base + c * 0.33) % 1;
        var pt = routePath.getPointAtLength(prog * totalLen);
        packets[c].setAttribute("cx", pt.x.toFixed(1));
        packets[c].setAttribute("cy", pt.y.toFixed(1));
      }
      state.routeRaf = requestAnimationFrame(tick);
    }
    state.routeRaf = requestAnimationFrame(tick);
  }

  function renderEvidenceStrip() {
    var strip = document.getElementById("evidence-strip");
    if (!strip) return;
    var html = "";
    for (var i = 0; i < EVIDENCE_ITEMS.length; i++) {
      var item = EVIDENCE_ITEMS[i];
      var cap = item[state.lang];
      html +=
        '<button type="button" class="ev-card spotlight-hover reveal-item" style="--reveal-delay:' + (i * 55) + 'ms;" data-lightbox-src="' + escapeHtml(item.src) + '" data-lightbox-cap="' + escapeHtml(cap) + '">' +
          '<img src="' + escapeHtml(item.src) + '" alt="' + escapeHtml(cap) + '" loading="lazy" />' +
          '<div class="ev-cap">' + escapeHtml(cap) + "</div>" +
        "</button>";
    }
    strip.innerHTML = html;
  }

  /* ------------------------------------------------------------------------
     7. VPS Field Notes, Reading Progress, Reveals & Pointer Spotlight
     ------------------------------------------------------------------------ */
  function renderVpsNotes() {
    var grid = document.getElementById("vps-grid");
    if (!grid) return;
    var lang = state.lang;
    var html = "";
    for (var i = 0; i < DATA.vpsNotes.length; i++) {
      var n = DATA.vpsNotes[i];
      html +=
        '<article class="sw-card-list note-card spotlight-hover reveal-item" style="--reveal-delay:' + ((i % 2) * 70) + 'ms;">' +
          '<div class="note-kicker">' + escapeHtml(n.kicker[lang]) + "</div>" +
          '<h3 class="card-h3">' + escapeHtml(n.title[lang]) + "</h3>" +
          '<p class="card-p">' + escapeHtml(n.body[lang]) + "</p>" +
        "</article>";
    }
    grid.innerHTML = html;
  }

  function initScrollEffects() {
    var mark = document.getElementById("scroll-mark");
    var bar = document.getElementById("scroll-progress");

    if (reducedMotion()) {
      if (mark) mark.style.setProperty("--mark-pct", "100%");
    }

    var ticking = false;
    function update() {
      ticking = false;
      if (bar) {
        var docH = document.documentElement.scrollHeight - window.innerHeight;
        var ratio = docH > 0 ? Math.max(0, Math.min(1, (window.scrollY || 0) / docH)) : 0;
        bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      }
      if (mark && !reducedMotion()) {
        var rect = mark.getBoundingClientRect();
        var vh = window.innerHeight || 800;
        var raw = (vh * 0.88 - rect.top) / (vh * 0.45);
        var pct = Math.max(0, Math.min(1, raw)) * 100;
        mark.style.setProperty("--mark-pct", pct.toFixed(1) + "%");
      }
      /* Ensure anchor jumps or fast scrolls reveal everything above/in viewport */
      var pending = document.querySelectorAll(".reveal-item:not(.is-revealed)");
      var viewH = window.innerHeight || 800;
      for (var p = 0; p < pending.length; p++) {
        if (pending[p].getBoundingClientRect().top < viewH * 1.04) {
          pending[p].classList.add("is-revealed");
        }
      }
    }

    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  var revealObserver = null;
  function observeReveals() {
    var items = document.querySelectorAll(".reveal-item:not(.is-revealed)");
    if (!items.length) return;

    if (reducedMotion() || !window.IntersectionObserver) {
      for (var i = 0; i < items.length; i++) items[i].classList.add("is-revealed");
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        for (var j = 0; j < entries.length; j++) {
          if (entries[j].isIntersecting) {
            entries[j].target.classList.add("is-revealed");
            revealObserver.unobserve(entries[j].target);
          }
        }
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.04 });
    }

    for (var k = 0; k < items.length; k++) {
      var rect = items[k].getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        items[k].classList.add("is-revealed");
      } else {
        revealObserver.observe(items[k]);
      }
    }
  }

  function initCursorSpotlight() {
    if (reducedMotion()) return;
    document.addEventListener("pointermove", function (ev) {
      var target = ev.target && ev.target.closest ? ev.target.closest(".spotlight-hover") : null;
      if (!target) return;
      var rect = target.getBoundingClientRect();
      target.style.setProperty("--mx", (ev.clientX - rect.left).toFixed(1) + "px");
      target.style.setProperty("--my", (ev.clientY - rect.top).toFixed(1) + "px");
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     8. Full-Stage Hero Inertia Physics Desk + Elastic Collisions & Flip
     ------------------------------------------------------------------------ */
  function paintFlipDots() {
    var dots = document.querySelectorAll("#flip-dots .flip-dot");
    for (var i = 0; i < dots.length; i++) {
      dots[i].classList.toggle("is-active", i === state.flipIdx);
    }
  }

  function renderFlipText() {
    var pair = DATA.flipPairs[state.flipIdx][state.lang];
    var l1 = document.getElementById("flip-line-1");
    var l2 = document.getElementById("flip-line-2");
    if (l1) l1.textContent = pair[0];
    if (l2) l2.textContent = pair[1];
    paintFlipDots();
  }

  function triggerWordFlip() {
    state.flipIdx = (state.flipIdx + 1) % DATA.flipPairs.length;
    var pair = DATA.flipPairs[state.flipIdx][state.lang];
    var l1 = document.getElementById("flip-line-1");
    var l2 = document.getElementById("flip-line-2");
    paintFlipDots();
    if (!l1 || !l2) return;

    if (reducedMotion() || !l1.animate) {
      l1.textContent = pair[0];
      l2.textContent = pair[1];
      return;
    }

    var ease = "cubic-bezier(0.22, 1, 0.36, 1)";
    [l1, l2].forEach(function (el, i) {
      var outAnim = el.animate(
        [{ transform: "translateY(0%)", opacity: 1 }, { transform: "translateY(-115%)", opacity: 0 }],
        { duration: 200, delay: i * 65, easing: ease, fill: "forwards" }
      );
      outAnim.onfinish = function () {
        el.textContent = pair[i];
        el.animate(
          [{ transform: "translateY(115%)", opacity: 0 }, { transform: "translateY(0%)", opacity: 1 }],
          { duration: 250, easing: ease, fill: "forwards" }
        );
      };
    });
  }

  function triggerTileAction(tileKey) {
    if (tileKey === "clock") {
      window.open("https://github.com/AndsomeR1110/csi205tc-portfolio", "_blank", "noopener,noreferrer");
    } else if (tileKey === "flip") {
      triggerWordFlip();
    } else if (tileKey === "ping") {
      runSingleTilePing();
    } else if (tileKey === "box") {
      var pick = DATA.projects[Math.floor(Math.random() * DATA.projects.length)];
      if (pick) openModal(pick.id);
    }
  }

  function initPhysicsDesk() {
    var heroStage = document.getElementById("hero-stage");
    var tray = document.getElementById("desk-tray");
    var resetBtn = document.getElementById("desk-reset");
    if (!tray || !heroStage) return;

    var tileEls = Array.prototype.slice.call(tray.querySelectorAll(".phys-tile"));
    var bodies = [];
    var topZ = 12;
    var rafId = null;
    var lastTs = 0;

    function isDesktop() {
      return window.innerWidth >= 640;
    }

    /* Compute drag & wall-bounce bounds covering the ENTIRE #hero-stage! */
    function getStageBounds(tileW, tileH) {
      var sRect = heroStage.getBoundingClientRect();
      var tRect = tray.getBoundingClientRect();
      var pad = 12;
      return {
        minX: (sRect.left - tRect.left) + pad,
        maxX: (sRect.right - tRect.left) - tileW - pad,
        minY: (sRect.top - tRect.top) + pad,
        maxY: (sRect.bottom - tRect.top) - tileH - pad
      };
    }

    function markMoved(isMoved) {
      if (resetBtn) resetBtn.classList.toggle("is-moved", isMoved);
    }

    function computeLayout(resetPos) {
      if (!isDesktop()) {
        tileEls.forEach(function (el) {
          el.style.width = "";
          el.style.height = "";
          el.style.transform = "";
          el.style.zIndex = "";
        });
        return;
      }

      var tw = tray.clientWidth;
      var th = tray.clientHeight || 318;
      var pad = 12;
      var gap = 12;
      var w = Math.floor((tw - pad * 2 - gap) / 2);
      var h = Math.floor((th - pad * 2 - gap) / 2);
      var rots = [-1.0, 1.1, 0.9, -1.0];

      tileEls.forEach(function (el, idx) {
        var col = idx % 2;
        var row = Math.floor(idx / 2);
        var hx = pad + col * (w + gap);
        var hy = pad + row * (h + gap);
        el.style.width = w + "px";
        el.style.height = h + "px";

        if (!bodies[idx]) {
          bodies[idx] = { el: el, w: w, h: h, x: hx, y: hy, vx: 0, vy: 0, rot: rots[idx], homeX: hx, homeY: hy, homeRot: rots[idx], dragging: false, resetting: false };
        } else {
          bodies[idx].w = w;
          bodies[idx].h = h;
          bodies[idx].homeX = hx;
          bodies[idx].homeY = hy;
          bodies[idx].homeRot = rots[idx];
          if (resetPos) {
            bodies[idx].x = hx;
            bodies[idx].y = hy;
            bodies[idx].vx = 0;
            bodies[idx].vy = 0;
            bodies[idx].rot = rots[idx];
          } else {
            var bnd = getStageBounds(w, h);
            bodies[idx].x = Math.min(Math.max(bnd.minX, bodies[idx].x), bnd.maxX);
            bodies[idx].y = Math.min(Math.max(bnd.minY, bodies[idx].y), bnd.maxY);
          }
        }
        paintBody(bodies[idx]);
      });
    }

    function paintBody(b) {
      var scale = b.dragging ? 1.038 : 1;
      b.el.style.transform = "translate3d(" + b.x.toFixed(1) + "px," + b.y.toFixed(1) + "px,0) rotate(" + b.rot.toFixed(2) + "deg) scale(" + scale + ")";
    }

    function stepPhysics(ts) {
      if (!lastTs) lastTs = ts;
      var dt = Math.min(0.045, (ts - lastTs) / 1000);
      lastTs = ts;
      var active = false;

      for (var i = 0; i < bodies.length; i++) {
        var b = bodies[i];
        if (!b || b.dragging) continue;

        if (b.resetting) {
          b.x += (b.homeX - b.x) * 0.2;
          b.y += (b.homeY - b.y) * 0.2;
          b.rot += (b.homeRot - b.rot) * 0.2;
          if (Math.hypot(b.homeX - b.x, b.homeY - b.y) < 0.7) {
            b.x = b.homeX; b.y = b.homeY; b.rot = b.homeRot; b.resetting = false;
          } else {
            active = true;
          }
          paintBody(b);
          continue;
        }

        if (Math.abs(b.vx) > 4 || Math.abs(b.vy) > 4) {
          var decay = Math.exp(-5.4 * dt);
          b.vx *= decay;
          b.vy *= decay;
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          var bnd = getStageBounds(b.w, b.h);
          if (b.x < bnd.minX) { b.x = bnd.minX; b.vx = Math.abs(b.vx) * 0.58; }
          if (b.x > bnd.maxX) { b.x = bnd.maxX; b.vx = -Math.abs(b.vx) * 0.58; }
          if (b.y < bnd.minY) { b.y = bnd.minY; b.vy = Math.abs(b.vy) * 0.58; }
          if (b.y > bnd.maxY) { b.y = bnd.maxY; b.vy = -Math.abs(b.vy) * 0.58; }

          b.rot = b.homeRot + Math.max(-11, Math.min(11, b.vx * 0.011));
          paintBody(b);
          active = true;
        } else if (Math.abs(b.rot - b.homeRot) > 0.15) {
          b.vx = 0; b.vy = 0;
          b.rot += (b.homeRot - b.rot) * 0.18;
          paintBody(b);
          active = true;
        }
      }

      /* Gentle elastic bump when a flying tile hits another free tile */
      for (var a = 0; a < bodies.length; a++) {
        for (var c = a + 1; c < bodies.length; c++) {
          var b1 = bodies[a], b2 = bodies[c];
          if (!b1 || !b2 || b1.resetting || b2.resetting || b1.dragging || b2.dragging) continue;
          var moving = Math.hypot(b1.vx, b1.vy) + Math.hypot(b2.vx, b2.vy);
          if (moving < 30) continue;
          var dx = (b2.x + b2.w / 2) - (b1.x + b1.w / 2);
          var dy = (b2.y + b2.h / 2) - (b1.y + b1.h / 2);
          var ox = (b1.w + b2.w) / 2 - Math.abs(dx);
          var oy = (b1.h + b2.h) / 2 - Math.abs(dy);
          if (ox > 8 && oy > 8) {
            if (ox < oy) {
              var sx = dx >= 0 ? 1 : -1;
              b1.vx -= sx * 90; b2.vx += sx * 90;
            } else {
              var sy = dy >= 0 ? 1 : -1;
              b1.vy -= sy * 90; b2.vy += sy * 90;
            }
            active = true;
          }
        }
      }

      if (active) {
        rafId = requestAnimationFrame(stepPhysics);
      } else {
        rafId = null;
        lastTs = 0;
      }
    }

    function wakePhysics() {
      if (!rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(stepPhysics);
      }
    }

    tileEls.forEach(function (el, idx) {
      var startX = 0, startY = 0, origX = 0, origY = 0, moved = 0, prevX = 0, prevY = 0, prevT = 0;

      el.addEventListener("pointerdown", function (ev) {
        if (!isDesktop() || reducedMotion() || ev.button !== 0) return;
        var b = bodies[idx];
        if (!b) return;
        ev.preventDefault();
        el.setPointerCapture(ev.pointerId);
        b.dragging = true;
        b.resetting = false;
        b.vx = 0; b.vy = 0;
        el.classList.add("is-dragging");
        heroStage.classList.add("is-stage-dragging");
        el.style.zIndex = String(++topZ);
        startX = prevX = ev.clientX;
        startY = prevY = ev.clientY;
        prevT = performance.now();
        origX = b.x;
        origY = b.y;
        moved = 0;
        paintBody(b);
      });

      el.addEventListener("pointermove", function (ev) {
        var b = bodies[idx];
        if (!b || !b.dragging) return;
        var now = performance.now();
        var dt = Math.max(0.01, (now - prevT) / 1000);
        var dx = ev.clientX - startX;
        var dy = ev.clientY - startY;
        moved = Math.hypot(dx, dy);

        b.vx = Math.max(-1800, Math.min(1800, (ev.clientX - prevX) / dt));
        b.vy = Math.max(-1800, Math.min(1800, (ev.clientY - prevY) / dt));
        prevX = ev.clientX;
        prevY = ev.clientY;
        prevT = now;

        var bnd = getStageBounds(b.w, b.h);
        b.x = Math.max(bnd.minX, Math.min(bnd.maxX, origX + dx));
        b.y = Math.max(bnd.minY, Math.min(bnd.maxY, origY + dy));
        b.rot = b.homeRot + Math.max(-12, Math.min(12, b.vx * 0.01));
        if (moved > 6) markMoved(true);
        paintBody(b);
      });

      var endDrag = function (ev) {
        var b = bodies[idx];
        if (!b || !b.dragging) return;
        b.dragging = false;
        el.classList.remove("is-dragging");
        heroStage.classList.remove("is-stage-dragging");
        try { el.releasePointerCapture(ev.pointerId); } catch (e) {}
        if (moved < 6) {
          b.vx = 0; b.vy = 0;
          paintBody(b);
          triggerTileAction(el.getAttribute("data-tile"));
        } else {
          paintBody(b);
          wakePhysics();
        }
      };

      el.addEventListener("pointerup", endDrag);
      el.addEventListener("pointercancel", endDrag);

      el.addEventListener("click", function () {
        if (!isDesktop() || reducedMotion()) {
          triggerTileAction(el.getAttribute("data-tile"));
        }
      });

      el.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          triggerTileAction(el.getAttribute("data-tile"));
        }
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        if (!isDesktop()) return;
        markMoved(false);
        bodies.forEach(function (b) { b.vx = 0; b.vy = 0; b.resetting = true; });
        wakePhysics();
      });
    }

    computeLayout(true);
    window.addEventListener("resize", function () { computeLayout(false); });
  }

  /* ------------------------------------------------------------------------
     9. Multi-Image Modal & Full-Screen Image Lightbox
     ------------------------------------------------------------------------ */
  function findProject(id) {
    for (var i = 0; i < DATA.projects.length; i++) {
      if (DATA.projects[i].id === id) return DATA.projects[i];
    }
    return null;
  }

  function paintModalImage(project, idx, animate) {
    var imgs = project.images;
    state.modalImgIdx = Math.max(0, Math.min(imgs.length - 1, idx));
    var cur = imgs[state.modalImgIdx];
    var mainImg = document.getElementById("modal-main-img");
    var capEl = document.getElementById("modal-caption");
    if (mainImg) {
      mainImg.src = cur.src;
      mainImg.alt = cur.cap[state.lang];
      if (animate) replaySwapAnim(mainImg);
    }
    if (capEl) capEl.textContent = cur.cap[state.lang];

    var thumbBtns = document.querySelectorAll("#modal-thumbs .modal-thumb");
    for (var i = 0; i < thumbBtns.length; i++) {
      thumbBtns[i].classList.toggle("is-active", i === state.modalImgIdx);
    }
  }

  function openModal(projectId, keepIdx) {
    var p = findProject(projectId);
    if (!p) return;
    var modal = document.getElementById("project-modal");
    var body = document.getElementById("modal-body");
    var lang = state.lang;
    state.modalId = projectId;

    document.getElementById("modal-pill").textContent = p.pill;
    document.getElementById("modal-title").textContent = p.title[lang];
    document.getElementById("modal-story").textContent = p.story[lang];
    document.getElementById("modal-tech").textContent = p.tech[lang];

    var kvEl = document.getElementById("modal-kv");
    var kvList = p.kv[lang];
    var kvHtml = "";
    for (var i = 0; i < kvList.length; i++) {
      kvHtml += "<div><span>" + escapeHtml(kvList[i][0]) + "</span><b>" + escapeHtml(kvList[i][1]) + "</b></div>";
    }
    kvEl.innerHTML = kvHtml;

    var thumbs = document.getElementById("modal-thumbs");
    if (p.images.length > 1) {
      var th = "";
      for (var j = 0; j < p.images.length; j++) {
        th += '<button type="button" class="modal-thumb" data-modal-img="' + j + '" aria-label="View figure ' + (j + 1) + '"><img src="' + escapeHtml(p.images[j].src) + '" alt="" /></button>';
      }
      thumbs.innerHTML = th;
      thumbs.hidden = false;
    } else {
      thumbs.innerHTML = "";
      thumbs.hidden = true;
    }

    paintModalImage(p, keepIdx ? state.modalImgIdx : 0, false);

    if (!keepIdx) {
      var fold = document.getElementById("modal-tech-fold");
      if (fold) fold.open = false;
      if (body) body.scrollTop = 0;
    }
    if (modal) {
      modal.hidden = false;
      document.body.style.overflow = "hidden";
    }
  }

  function closeModal() {
    var modal = document.getElementById("project-modal");
    if (modal) modal.hidden = true;
    state.modalId = null;
    if (document.getElementById("lightbox").hidden) {
      document.body.style.overflow = "";
    }
  }

  function openLightbox(src, caption) {
    var lb = document.getElementById("lightbox");
    var img = document.getElementById("lightbox-img");
    var cap = document.getElementById("lightbox-cap");
    if (!lb || !img) return;
    img.src = src;
    img.alt = caption || "";
    if (cap) cap.textContent = caption || "";
    lb.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    var lb = document.getElementById("lightbox");
    if (lb) lb.hidden = true;
    if (!state.modalId) document.body.style.overflow = "";
  }

  /* ------------------------------------------------------------------------
     10. Clock, Scribble Redraw & Scroll-Spy Navigation
     ------------------------------------------------------------------------ */
  function startClock() {
    var el = document.getElementById("clock-readout");
    if (!el) return;
    function update() {
      var now = new Date();
      var utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
      var bj = new Date(utcMs + 8 * 3600000);
      var pad = function (n) { return n < 10 ? "0" + n : String(n); };
      el.innerHTML = pad(bj.getHours()) + '<span class="blink-colon">:</span>' + pad(bj.getMinutes()) + '<span class="blink-colon">:</span>' + pad(bj.getSeconds());
    }
    update();
    setInterval(update, 1000);
  }

  function initScribbleRedraw() {
    var trig = document.getElementById("scribble-trigger");
    var path = document.getElementById("scribble-path");
    if (!trig || !path) return;
    var redraw = function () {
      if (reducedMotion() || !path.animate) return;
      var len = path.getTotalLength();
      path.style.strokeDasharray = String(len);
      path.animate(
        [{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
        { duration: 680, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
    };
    trig.addEventListener("click", redraw);
    trig.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); redraw(); }
    });
  }

  function initScrollSpy() {
    var sections = ["projects", "cw2-lab", "network", "vps-notes", "contact"];
    var setNav = function (activeId) {
      var links = document.querySelectorAll("[data-nav]");
      for (var j = 0; j < links.length; j++) {
        links[j].classList.toggle("is-active", links[j].getAttribute("data-nav") === activeId);
      }
    };
    var updateSpy = function () {
      var y = window.scrollY || window.pageYOffset || 0;
      if (y < 220) {
        setNav("top");
        return;
      }
      var current = "projects";
      for (var i = 0; i < sections.length; i++) {
        var el = document.getElementById(sections[i]);
        if (el && el.getBoundingClientRect().top <= 160) current = sections[i];
      }
      setNav(current);
    };
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(function () { ticking = false; updateSpy(); });
      }
    }, { passive: true });
    updateSpy();
  }

  /* ------------------------------------------------------------------------
     11. Event Binding & Bootstrap
     ------------------------------------------------------------------------ */
  function bindEvents() {
    var langSeg = document.getElementById("lang-seg");
    if (langSeg) {
      langSeg.addEventListener("click", function (ev) {
        var btn = ev.target.closest("button[data-lang]");
        if (btn) applyLanguage(btn.getAttribute("data-lang"));
      });
    }

    var filterBar = document.getElementById("filter-bar");
    if (filterBar) {
      filterBar.addEventListener("click", function (ev) {
        var chip = ev.target.closest("button[data-filter]");
        if (!chip) return;
        state.filter = chip.getAttribute("data-filter");
        var all = filterBar.querySelectorAll("button[data-filter]");
        for (var i = 0; i < all.length; i++) {
          var act = all[i] === chip;
          all[i].classList.toggle("is-active", act);
          all[i].setAttribute("aria-pressed", act ? "true" : "false");
        }
        applyProjectFilter();
      });
    }

    var searchInput = document.getElementById("project-search");
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        state.query = searchInput.value || "";
        applyProjectFilter();
      });
    }

    var projectGrid = document.getElementById("project-grid");
    if (projectGrid) {
      projectGrid.addEventListener("click", function (ev) {
        var btn = ev.target.closest("[data-open-modal]");
        if (btn) openModal(btn.getAttribute("data-open-modal"));
      });
    }

    var cw2Thumbs = document.getElementById("cw2-thumbs");
    if (cw2Thumbs) {
      cw2Thumbs.addEventListener("click", function (ev) {
        var btn = ev.target.closest("[data-cw2-idx]");
        if (!btn) return;
        state.cw2Idx = parseInt(btn.getAttribute("data-cw2-idx"), 10) || 0;
        renderCw2Spotlight(true);
      });
    }

    var cw2Zoom = document.getElementById("cw2-zoom-btn");
    if (cw2Zoom) {
      cw2Zoom.addEventListener("click", function () {
        var item = DATA.cw2Gallery[state.cw2Idx] || DATA.cw2Gallery[0];
        openLightbox(item.src, item.cap[state.lang]);
      });
    }

    var cw2Open = document.getElementById("cw2-open-modal");
    if (cw2Open) {
      cw2Open.addEventListener("click", function () { openModal("cw2-cluster"); });
    }

    var vantageSeg = document.getElementById("vantage-seg");
    if (vantageSeg) {
      vantageSeg.addEventListener("click", function (ev) {
        var btn = ev.target.closest("button[data-vantage]");
        if (!btn) return;
        state.vantage = btn.getAttribute("data-vantage");
        renderVantage();
      });
    }

    var probeBtn = document.getElementById("probe-btn");
    if (probeBtn) probeBtn.addEventListener("click", runFiveProbe);

    var evStrip = document.getElementById("evidence-strip");
    if (evStrip) {
      evStrip.addEventListener("click", function (ev) {
        var card = ev.target.closest("[data-lightbox-src]");
        if (card) openLightbox(card.getAttribute("data-lightbox-src"), card.getAttribute("data-lightbox-cap"));
      });
    }

    var modalThumbs = document.getElementById("modal-thumbs");
    if (modalThumbs) {
      modalThumbs.addEventListener("click", function (ev) {
        var btn = ev.target.closest("[data-modal-img]");
        if (!btn || !state.modalId) return;
        var p = findProject(state.modalId);
        if (p) paintModalImage(p, parseInt(btn.getAttribute("data-modal-img"), 10) || 0, true);
      });
    }

    var modalMainFrame = document.getElementById("modal-main-frame");
    if (modalMainFrame) {
      modalMainFrame.addEventListener("click", function () {
        var p = findProject(state.modalId);
        if (!p) return;
        var img = p.images[state.modalImgIdx];
        if (img) openLightbox(img.src, img.cap[state.lang]);
      });
    }

    var modalOverlay = document.getElementById("project-modal");
    if (modalOverlay) {
      modalOverlay.addEventListener("click", function (ev) {
        if (ev.target === modalOverlay) closeModal();
      });
    }
    var mCloseX = document.getElementById("modal-close-x");
    var mCloseBtn = document.getElementById("modal-close-btn");
    if (mCloseX) mCloseX.addEventListener("click", closeModal);
    if (mCloseBtn) mCloseBtn.addEventListener("click", closeModal);

    var lbOverlay = document.getElementById("lightbox");
    if (lbOverlay) {
      lbOverlay.addEventListener("click", function (ev) {
        if (ev.target === lbOverlay) closeLightbox();
      });
    }
    var lbClose = document.getElementById("lightbox-close");
    if (lbClose) lbClose.addEventListener("click", closeLightbox);

    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "Escape") return;
      if (!document.getElementById("lightbox").hidden) {
        closeLightbox();
      } else if (state.modalId) {
        closeModal();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    var savedLang = "en";
    try { savedLang = localStorage.getItem("portfolio-lang") === "zh" ? "zh" : "en"; } catch (e) {}
    applyLanguage(savedLang);
    populateConnectionSnapshot();
    startClock();
    initScribbleRedraw();
    initPhysicsDesk();
    initScrollEffects();
    initCursorSpotlight();
    initScrollSpy();
    bindEvents();
  });

  window.addEventListener("load", populateConnectionSnapshot);
})();
