# CSI205TC CW1 — Question 2: Bilingual Networks, Clusters & VPS Sub-Branch

**Author**: Ran An (`2469866`) · Academy of Artificial Intelligence and Advanced Technology (AIAT), XJTLU Entrepreneur College (Taicang)  
**Live GitHub Pages URL**: <https://andsomer1110.github.io/csi205tc-portfolio/> (canonical HTTPS: <https://www.060630.xyz/csi205tc-portfolio/>)  
**Design System**: *Sakura & Wisteria Mist UI v2* (migrated from the author's personal digital garden `andsomer.com`, zero external build dependencies)

## Architecture & Files

```text
webpage/
├── index.html             # Semantic HTML5 layout (Hero Physics Desk, 8 Visual Labs, CW2 Spotlight, Route Lab, VPS Notes, Modal & Lightbox)
├── css/
│   ├── theme-vanilla.css  # Author's Sakura & Wisteria Mist UI v2 design tokens & 3-tier glass primitives
│   └── style.css          # Responsive layout, physics tray, SVG route stage, spark bars & modal/lightbox styles
├── js/
│   ├── data.js            # Bilingual EN / 中文 structured dataset (8 projects, CW2 gallery, dual-vantage hops, VPS field notes)
│   └── main.js            # EN/中文 switcher, 420ms circular theme transition, inertia physics desk, WAAPI word flip, animated BGP route SVG, 5× live HTTPS fetch probe, Navigation Timing snapshot, Lightbox
└── assets/                # 23 optimized WebP figures & brand emblem (~1 MB total; privacy-sanitized)
```

## Key Features
- **Bilingual EN / 中文 Toggle**: Defaults to English for CSI205TC coursework grading while switching seamlessly to the author's authentic conversational Chinese voice (`localStorage` persisted).
- **Interactive Motion Effects**: 4-tile inertia-draggable Hero physics desk with wall bounce & reset, WAAPI two-beat `MaskedWordFlip`, animated Sakura `ScribbleHighlight`, scroll-driven `ReadingHighlight`, and 420 ms circular View Transition 3-state theme switcher (`Light / Dark / Auto`).
- **Real Visual Evidence & CW2 Cluster Spotlight**: 23 real charts, brand emblem, decoded video frames, Wireshark 4.6.10 traces, live CW2 HDFS (:9870) / Spark (:8080) screenshots, and sanitized self-hosted VPS app captures — all inspectable via multi-image modal galleries and full-screen Lightbox.
- **Dual-Vantage BGP Route Visualizer & Live 5× Browser Probe**: Animated hop-by-hop SVG packet flow comparing Los Angeles (`0.66 ms`, 7 hops) vs. Shanghai (`306 ms`, 13+ hops), real-time `Navigation Timing` connection snapshot, and an interactive 5-request uncached `fetch()` speed probe.
