/* ==========================================================================
   CSI205TC CW1 Question 2 — Portfolio Interactivity
   Sakura & Wisteria Mist UI v2: 3-state circular theme reveal, project filter,
   progressive-disclosure modal, scroll-spy, and Navigation Timing telemetry.
   ========================================================================== */

(function () {
  "use strict";

  var THEME_KEY = "portfolio-theme";
  var themeSeg = document.getElementById("theme-seg");
  var filterBar = document.getElementById("filter-bar");
  var searchInput = document.getElementById("project-search");
  var projectCards = document.querySelectorAll(".project-card");

  // 1. Three-state theme switcher with 420ms circular View Transition reveal
  function readThemePref() {
    try {
      var v = localStorage.getItem(THEME_KEY);
      if (v === "light" || v === "dark") return v;
    } catch (e) {}
    return "system";
  }

  function paintThemeSeg() {
    if (!themeSeg) return;
    var cur = readThemePref();
    themeSeg.querySelectorAll("button[data-theme-pref]").forEach(function (btn) {
      var active = btn.getAttribute("data-theme-pref") === cur;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  paintThemeSeg();
  if (themeSeg) {
    themeSeg.addEventListener("click", function (ev) {
      var btn = ev.target.closest("button[data-theme-pref]");
      if (!btn) return;
      var next = btn.getAttribute("data-theme-pref");
      function commit() {
        try {
          if (next === "system") localStorage.removeItem(THEME_KEY);
          else localStorage.setItem(THEME_KEY, next);
        } catch (e) {}
        if (typeof window.__applyTheme === "function") window.__applyTheme();
        paintThemeSeg();
      }
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!document.startViewTransition || reduced) {
        commit();
        return;
      }
      var x = ev.clientX || window.innerWidth / 2;
      var y = ev.clientY || 32;
      var maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      var vt = document.startViewTransition(commit);
      vt.ready.then(function () {
        document.documentElement.animate(
          { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + maxR + "px at " + x + "px " + y + "px)"] },
          { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" }
        );
      }).catch(function () {});
    });
  }

  // 2. Project category filtering & live keyword search
  var activeCategory = "all";
  function applyProjectFilters() {
    var q = searchInput ? searchInput.value.trim().toLowerCase() : "";
    projectCards.forEach(function (card) {
      var cat = card.getAttribute("data-category");
      var kw = (card.getAttribute("data-keywords") || "").toLowerCase();
      var title = (card.querySelector("h3") ? card.querySelector("h3").textContent : "").toLowerCase();
      var match = (activeCategory === "all" || cat === activeCategory) && (!q || kw.indexOf(q) >= 0 || title.indexOf(q) >= 0);
      card.classList.toggle("is-hidden", !match);
    });
  }

  if (filterBar) {
    filterBar.addEventListener("click", function (ev) {
      var btn = ev.target.closest("button[data-filter]");
      if (!btn) return;
      activeCategory = btn.getAttribute("data-filter");
      filterBar.querySelectorAll("button[data-filter]").forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      applyProjectFilters();
    });
  }
  if (searchInput) searchInput.addEventListener("input", applyProjectFilters);

  // 3. Client-side protocol & Navigation Timing snapshot
  var setText = function (id, val) {
    var el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setText("meta-host", window.location.hostname || "localhost (file)");
  setText("meta-proto", window.location.protocol.replace(":", "").toUpperCase());
  setText("meta-path", window.location.pathname || "/");

  var navEntry = performance.getEntriesByType("navigation")[0];
  if (navEntry && navEntry.nextHopProtocol) {
    setText("meta-nexthop", navEntry.nextHopProtocol.toUpperCase());
  } else {
    setText("meta-nexthop", "HTTP/1.1 or H2");
  }
  if (navEntry && navEntry.responseStart > 0) {
    setText("meta-timing", "TTFB " + Math.round(navEntry.responseStart) + " ms · DOM " + Math.round(navEntry.domContentLoadedEventEnd || performance.now()) + " ms");
  } else {
    setText("meta-timing", "Static Session Ready");
  }

  // 4. Active section scroll-spy
  var sections = document.querySelectorAll("main section[id]");
  var navAnchors = document.querySelectorAll(".nav-link[href^='#'], .botnav-item[href^='#']");
  if ("IntersectionObserver" in window && sections.length) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = entry.target.getAttribute("id");
          navAnchors.forEach(function (a) {
            a.classList.toggle("is-active", a.getAttribute("href") === "#" + id);
          });
        });
      },
      { rootMargin: "-30% 0px -55% 0px" }
    );
    sections.forEach(function (sec) { observer.observe(sec); });
  }

  // 5. Progressive-disclosure glass-strong project modal
  var DETAILS = {
    "q1-video": {
      badge: "Verified · 4 .pcapng",
      sub: "CSI205TC CW1 · Question 1",
      title: "TCP vs. UDP Real-Time Video Streaming",
      kv: [["Protocol", "TCP & UDP"], ["Frames", "150 @ 640x360"], ["TCP Burst", "100% / 3.33 ms"], ["UDP Burst", "42.7% / 0.82 ms"]],
      quote: "Symmetric 32 KB SO_RCVBUF burst testing exposed authentic TCP ZeroWindow pauses and 10 retransmissions versus silent 30.87% UDP chunk loss.",
      tech: "TCP uses a 20-byte big-endian '!IQd' header with TCP_NODELAY=1 and recv_exact() stream reassembly. UDP fragments frames into 1,400 B payloads (1,462 B Ethernet frames < 1,500 B MTU) with a 10-frame sliding window. Dissected via Wireshark 4.6.10."
    },
    "q2-pages": {
      badge: "Live HTTPS / H2",
      sub: "CSI205TC CW1 · Question 2",
      title: "GitHub Pages Portfolio & Dual-Vantage Diagnostics",
      kv: [["US West LA", "0.66 ms · 7 hops"], ["CN Shanghai", "306 ms · 13+ hops"], ["Wireshark", "132 clean frames"], ["Transport", "TLS 1.3 + HTTP/2"]],
      quote: "Dual-vantage probing from Los Angeles and Shanghai demonstrates how Fastly BGP Anycast resolves identical IPv4/IPv6 addresses to vastly different physical paths.",
      tech: "Hosted on GitHub Pages with Enforce HTTPS enabled and verified Let's Encrypt TLS certificate (CN=www.060630.xyz). Styled with Sakura & Wisteria Mist UI v2 semantic tokens, zero external build dependencies, and strict WCAG AA contrast."
    },
    "q3-mapreduce": {
      badge: "4/4 Suites Passed",
      sub: "CSI205TC CW1 · Question 3",
      title: "Pure-Python Standard-Library MapReduce",
      kv: [["Dependencies", "Stdlib Only"], ["Gutenberg", "24,600 pairs"], ["Unique Words", "2,419"], ["Runtime", "27.329 ms"]],
      quote: "Separating Map file splits, Shuffle/Group sorting, and Reduce aggregation mirrors distributed execution barriers in 211 lines of standard Python.",
      tech: "Validated 100% against collections.Counter across four suites: Lab 9 preserve-case baseline, 150 KB Project Gutenberg prose, punctuation/case edge cases, and zero-byte/whitespace files."
    },
    "q4-hadoop-spark": {
      badge: "Bit-Exact SHA-256",
      sub: "CSI205TC CW1 · Question 4",
      title: "Hadoop 3.5 Streaming vs. Apache Spark 3.5 RDD",
      kv: [["Corpus", "2.7 -> 27.0 MB"], ["Spark [2] 10x", "4.09 s (6.60 MB/s)"], ["Hadoop 10x", "6.27 s (4.30 MB/s)"], ["Combiner", "-98.75% bytes"]],
      quote: "Separating cold JVM startup from pure compute reveals that Spark local[1] overtakes Hadoop at 27 MB while local[2] delivers a 1.53x speedup.",
      tech: "30 timed trial logs across 1x/4x/10x Project Gutenberg corpora plus 3-trial Combiner ablation showing Map output materialized bytes dropping from 45,932,466 B to 572,527 B."
    },
    "q5-mllib": {
      badge: "0.9257 ROC-AUC",
      sub: "CSI205TC CW1 · Question 5",
      title: "Apache Spark MLlib Adult Income Pipeline",
      kv: [["Dataset", "48,842 rows"], ["Best Model", "GBTClassifier"], ["Accuracy", "86.95% (+11.2pp)"], ["Peak Pos-F1", "0.7218 @ t=0.40"]],
      quote: "Dropping fnlwgt and switching tree ensembles to native categorical StringIndexer (maxBins=64) lifted Random Forest and GBT accuracy substantially.",
      tech: "Leakage-free pyspark.ml.Pipeline inside 3-fold CrossValidator comparing Logistic Regression, Random Forest, and GBT, paired with empirical probability threshold sensitivity analysis (0.25-0.60) and demographic fairness discussion."
    },
    "personal-garden": {
      badge: "Production Site",
      sub: "Personal Design System",
      title: "AndsomeR Digital Garden & Sakura-Wisteria Kit",
      kv: [["Domain", "andsomer.com"], ["Theme", "Light & Dark"], ["Glass Tiers", "3 semantic levels"], ["Zero Green", "Plum-on-Sage"]],
      quote: "A calm lavender-mist paper canvas in daylight and warm graphite with pastel orchid accents at night.",
      tech: "Originally designed for andsomer.com and distilled into a reusable vanilla CSS token kit (theme-vanilla.css) featuring 4 strict border radii (12/20/28/full), circular View Transition theme switching, and QuoteCover typography."
    }
  };

  var modal = document.getElementById("project-modal");
  var modalBody = document.getElementById("modal-body");
  var modalFold = document.getElementById("modal-fold");
  function openModal(id) {
    var d = DETAILS[id];
    if (!d || !modal) return;
    setText("modal-badge", d.badge);
    setText("modal-sub", d.sub);
    setText("modal-title", d.title);
    setText("modal-quote", "\u201c" + d.quote + "\u201d");
    setText("modal-tech", d.tech);
    var kvEl = document.getElementById("modal-kv");
    if (kvEl) {
      kvEl.innerHTML = d.kv.map(function (pair) {
        return "<div><span>" + pair[0] + "</span><b class='sw-mono'>" + pair[1] + "</b></div>";
      }).join("");
    }
    if (modalFold) modalFold.open = false;
    if (modalBody) modalBody.scrollTop = 0;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = "";
  }
  document.querySelectorAll(".open-detail").forEach(function (el) {
    el.addEventListener("click", function () { openModal(el.getAttribute("data-project-id")); });
  });
  var closeX = document.getElementById("modal-close-x");
  var closeBtn = document.getElementById("modal-close-btn");
  if (closeX) closeX.addEventListener("click", closeModal);
  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
  window.addEventListener("keydown", function (e) { if (e.key === "Escape" && modal && !modal.hidden) closeModal(); });

  // 6. Live Taicang UTC+8 clock & footer year
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  var clockEl = document.getElementById("taicang-clock");
  function tickClock() {
    if (!clockEl) return;
    try {
      var t = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Shanghai", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
      clockEl.textContent = "Taicang " + t + " · UTC+8";
    } catch (e) {}
  }
  tickClock();
  setInterval(tickClock, 30000);
})();
