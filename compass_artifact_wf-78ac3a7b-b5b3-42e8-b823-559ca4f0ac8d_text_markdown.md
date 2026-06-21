# Build Plan & Research Report: An Apple-Style, Subtle-3D Portfolio for Mohit Agarwal (Data/AI Engineer)

## TL;DR
- **Build it as a Vite + React + React Three Fiber single-page app** where 3D lives in ONE persistent, fixed `<Canvas>` behind scroll-pinned DOM sections, driven by Lenis smooth scroll + GSAP ScrollTrigger; reserve framer-motion for DOM micro-interactions. This is the proven stack for "subtle 3D + heavy motion" in 2025/2026 and fits Mohit's existing framer-motion skill set.
- **Make the 3D do double duty:** ambient depth (low-poly geometry with iridescent/bloom shaders, depth particles, a Stripe-style noise gradient) in hero/transitions, and *literal work visualization* (a Bronze→Silver→Gold medallion flow, a dbt/Snowflake lineage DAG, a multi-agent orchestration graph) rendered as elegant animated node-graphs in the project sections. Restraint is the whole game — monochrome palettes, soft bloom, slow easing.
- **Performance and taste are the two failure modes.** Budget the 3D aggressively (<100 draw calls, Draco/KTX2 compressed assets, lazy-loaded canvas, `prefers-reduced-motion` + static mobile fallback), and follow Apple/Emil-Kowalski motion discipline (few weights, custom cubic-beziers, ease-out, generous whitespace). Generate ambient art with Midjourney/Flux and looping video with Kling/Veo, then compress to AVIF/WebM.

## Key Findings

**1. The stack is settled and battle-tested.** For a React project that wants subtle 3D plus rich motion, the canonical 2026 stack is: React Three Fiber (R3F, the React renderer for Three.js) + @react-three/drei (helpers) + @react-three/postprocessing (bloom/vignette/DOF) for the 3D layer; Lenis (1.3.x, ~3 kB gzipped, zero runtime dependencies, from Darkroom Engineering) for smooth scroll; GSAP + ScrollTrigger as the scroll-choreography engine; framer-motion (already in Mohit's project at ^12.x) for DOM component animation; and optionally Theatre.js for visually keyframing camera fly-throughs. These compose cleanly: Lenis drives one RAF loop that feeds both `ScrollTrigger.update` and the R3F render loop.

**2. Apple's elegance is a *system*, not a font.** The "Apple look" comes from a tight type scale with very few weights, generous whitespace, color restraint, custom cubic-bezier easing tuned to feel physical, and scroll-pinned sticky sections with progressive reveal. Their signature hero effect (AirPods/iPhone/MacBook) is a **scroll-scrubbed image sequence drawn frame-by-frame to a `<canvas>`** — not video — because canvas gives precise bidirectional scrubbing without codec keyframe-decode jank.

**3. Subtle 3D ≠ heavy 3D.** The best minimal sites use tiny, restrained tricks: Stripe's animated background is a flat 2D plane with a simplex-noise GLSL shader (reads as 3D, costs almost nothing); Resend's hero is a single dark, rounded-edge metallic cube with bloom; Vercel's Next.js Conf page is an R3F light-refraction prism with bloom + LUT post-processing. The lesson: one strong focal 3D idea + monochrome palette + soft bloom beats a busy scene.

**4. Data-engineering work visualizes beautifully as animated node-graphs.** React Flow (xyflow) with dagre/ELK auto-layout is purpose-built for ETL/lineage/DAG diagrams and is the pragmatic choice for the medallion architecture, dbt lineage, and multi-agent orchestration views. For ambient "data flowing through nodes" depth, do it in 3D (instanced points along bezier paths). Keep it abstract and monochrome to avoid cheese.

**5. AI asset generation is mature but fragmented in 2026.** Use Midjourney v7 (artistic hero art), Flux 2 (photoreal/abstract textures), and Nano Banana / Imagen for edits; generate looping ambient video with Kling 3.0 or Google Veo 3.1. Per OpenAI's Help Center, "The Sora web and app experiences were discontinued on April 26, 2026. The Sora API will be discontinued on September 24, 2026" — with no published successor video model, so don't build on it. Then compress: AVIF/WebP stills, WebM(VP9/AV1) + MP4(H.264) video with poster frames and lazy loading.

## Details

### 1. Tech stack — what to use and when

**React Three Fiber (R3F)** is the foundation: it's Three.js expressed as declarative JSX components, stable since v8 (May 2022), and "outperforms three.js at scale by leveraging React's scheduler" (Vercel engineering). Use it because Mohit's world is already React + framer-motion.

- **@react-three/drei** — the helper ecosystem: `useGLTF`, `Environment`, `Float`, `Instances/Instance` (for cheap repeated geometry), `Html` (DOM-in-3D), `ScrollControls`/`Scroll`/`useScroll` (built-in scroll rig), `Text`, `MeshTransmissionMaterial`. This is where most "ambient" effects come from with little code.
- **@react-three/postprocessing** — wraps the `postprocessing` library; gives Bloom, Vignette, DepthOfField, Noise, ToneMapping in a single merged `EffectComposer` pass (efficient). Bloom is the single highest-leverage effect for the "premium" look (Resend, Vercel both rely on it). Pin versions (`@react-three/postprocessing@3.x`, `postprocessing@6.37`) to avoid API churn.
- **Lenis** (`lenis/react`, 1.3.x, ~3 kB gzipped, zero runtime dependencies) — momentum smooth scroll. Note: the old `@studio-freight/*` packages are retired; import from `lenis/react`. Lenis "runs on native scroll" so sticky positioning, anchors, and accessibility keep working, and it's "built for sync — drives WebGL scroll scenes, GSAP ScrollTrigger, and parallax off one loop."
- **GSAP + ScrollTrigger** — the scroll choreography brain. It "tweens numbers; Three.js receives those numbers and moves things." Standard wiring: `lenis.on('scroll', ScrollTrigger.update)` and `gsap.ticker.add((t)=>lenis.raf(t*1000))` with `gsap.ticker.lagSmoothing(0)`. Use `@gsap/react`'s `useGSAP()` hook for React-safe cleanup. (GSAP's full toolset, including ScrollTrigger, is now free.)
- **framer-motion / motion** — keep for DOM: section fade/slide reveals (`whileInView`, which uses IntersectionObserver under the hood — cheap, off-main-thread visibility detection), nav, buttons, tooltips, layout transitions. Its `useScroll`/`useTransform`/`useMotionTemplate` can also drive clip-path text reveals. Do NOT use the deprecated `framer-motion-3d` for the core scene; drive R3F objects via GSAP/`useFrame` instead.
- **Theatre.js** (`@theatre/core`, `@theatre/studio`, `@theatre/r3f`) — optional. A visual keyframe editor for choreographing camera fly-throughs on scroll; you scrub a "sheet" by `sheet.sequence.position = scroll.offset * duration`. Use it ONLY if you want a cinematic multi-waypoint camera move and prefer GUI keyframing over hand-coding. Adds dev-time weight; `@theatre/studio` must be excluded from production.

**R3F vs lightweight CSS/canvas for "subtle 3D":** If the 3D is purely ambient (a drifting gradient, a floating shape), you often don't need R3F at all — a single shader plane (Stripe's "minigl" approach) or the Apple canvas-image-sequence technique is lighter and bulletproof. Use full R3F when you need real geometry, depth, camera moves, and the data-viz scenes. A sound hybrid: **R3F for the persistent ambient/data scene, plus a canvas image-sequence for one Apple-style hero "product reveal" of his architecture.**

**Bundle/perf tradeoffs:** Three.js + R3F + drei is a meaningful payload (hundreds of KB), so code-split it: lazy-load the `<Canvas>` and heavy scenes via `React.lazy`/dynamic import + Suspense, and `manualChunks` to split `three` into its own vendor chunk in `vite.config`. A shader-only background (Stripe) is ~10 kB by comparison. Spline is an alternative no-code 3D tool (great designer workflow, `@splinetool/react-spline`) but for a code-comfortable engineer wanting performance control, R3F wins; reserve Spline for rapid prototyping of a single hero object.

### 2. Apple-style design patterns — concrete techniques

- **Type & layout:** Use SF Pro / system-ui (`font-family: system-ui, -apple-system`) or a close neutral (Inter) — but remember the warning that "the font is one ingredient; whitespace density, type-scale hierarchy, motion timing, and color restraint are equally responsible." Apple's discipline: **very few weights at once** (Regular/Medium/Semibold; avoid Ultralight/Thin for body), large display headings (optical-size shift at ~20pt+), big negative space, tight tracking on large headings.
- **Scroll-pinned sticky sections:** the core Apple page mechanic — a section pins (`position: sticky` / ScrollTrigger `pin`) while inner content (text, 3D, image sequence) animates against scroll progress, then unpins. Build each "chapter" as a pinned panel.
- **Scroll-scrubbed canvas image sequence (the AirPods technique):** export ~60–150 frames of a 3D render, `padStart`-numbered; on scroll compute `frameIndex = Math.min(count-1, Math.floor(scrollFraction*count))` and `ctx.drawImage` to a fixed canvas. Use WebP frames (compresses transparent padding to near-zero) and `createImageBitmap`/preloading to avoid decode jank. This is ideal for an elegant reveal of Mohit's *architecture diagram* materializing.
- **Progressive reveal:** content fades/translates up in sequence as it enters viewport (framer-motion `whileInView` with small stagger). Keep travel distances small.
- **Easing & motion physics:** Apple uses custom `cubic-bezier` curves that "accelerate then decelerate" (ease-in-ease-out) tuned to feel like physical objects. For UI moments follow Emil Kowalski's rules (his philosophy is one of Mohit's installed skills): **default to ease-out; use custom cubic-beziers over CSS defaults; keep UI animations under ~300ms (≤500ms for larger drawer/section moves); animate only `transform` and `opacity`; never animate keyboard-initiated actions.** "ease-out at 200ms feels faster than ease-in at 200ms because the user sees immediate movement." For the *cinematic* scroll-3D moves, longer durations are fine since the user controls the timeline.
- **Color restraint:** one near-black, one off-white, one restrained accent. Let bloom/gradient supply richness.

### 3. Best-in-class references (named, with techniques)

- **Stripe.com** — animated mesh-gradient hero is a **flat 2D plane with a custom GLSL shader**: a vertex shader displaces it using embedded Ashima/Stegu simplex `snoise()`, four color stops blended in the fragment shader, via Stripe's ~800-line "minigl" wrapper (~10 kB). A ScrollObserver disables it off-screen. *Takeaway: "3D" feel with near-zero cost; perfect for an ambient hero behind type.* (Verified via Kevin Hufnagl & Bram.us reverse-engineering.)
- **Resend.com** — a 3×3×3 grid of 27 rounded-edge boxes (`ExtrudeBufferGeometry` with bevel), `MeshStandardMaterial` `metalness:1, roughness ~0.11`, dark grey, two PointLights, **UnrealBloom + god rays**, with one layer rotating independently. *Takeaway: a single restrained metallic object + bloom = premium.*
- **Vercel — Next.js Conf page** — built with **R3F**: a triangular prism refracts a cursor-following light beam into a rainbow; the glow splash is a moved `.png` (perf trick, not extra WebGL); post-processing = **Bloom + Color LUT grade**. *Takeaway: one hero focal element on dark bg + cinematic grading.*
- **Bruno Simon — bruno-simon.com** — the canonical creative-dev portfolio (drive a low-poly car). Original used custom shaders with **no real lights/shadows** (faked shading), Cannon.js physics, GLTF+Draco (<2 MB); 2025 rebuild uses TSL on WebGPU-when-available. Awwwards Site of the Day + Site of the Month + FWA. Strict 2-color palette (#DF6C4F / #ECD06F). *Takeaway (per MDX analysis): "a single strong interaction concept executed well beats a dozen half-baked 3D flourishes."*
- **Lusion.co** — studio gold standard. Pre-renders normal/AO/thickness/diffuse maps + two matcaps into textures to fake expensive translucent lighting cheaply; custom cloth vertex animation stored as 16-bit ints in PNG (983 KB desktop). Three.js + GSAP. **Lusion v3 was an Awwwards Site of the Year 2023 winner** (+ FWA/CSSDA). Strict #000/#fff palette. *Takeaway: photoreal material quality with zero clutter via baking.*
- **Igloo Inc — igloo.inc** — by studio Abeto; **Awwwards Developer Site of the Year 2024** (jury member Luis Bizarro: "Igloo Inc isn't just an immersive experience — it's pure art, like your favorite video game transformed into a website… it redefines the standards of what kind of creative coding should be showcased"). Scroll-driven WebGL fly-through; projects encased in procedurally generated ice; **entire UI rendered in WebGL** with SDF-texture letter-scramble (no DOM relayout); particle footer from a custom VDB→browser volume exporter; chromatic aberration on camera drift. Stack: Three.js, three-mesh-bvh, Svelte, GSAP, Vite, Houdini, Blender. Muted blue-grey palette. *Takeaway: atmosphere + slow pacing + muted palette = "forget you're in a browser."*
- **Caveat on Linear.app:** widely cited as "3D" but its depth is layered CSS — gradients, glow auras, glassmorphism, shadows, parallax — not real WebGL. Industry surveys note most "3D" sites are actually 2.5D. Cite Linear as the *gradient/depth-via-CSS* reference, not R3F.

### 4. Visualizing Mohit's data-engineering work in 3D/motion

The principle (from MDX's analysis of what works): **start from the communication goal, work back to the technique; 3D must communicate, not decorate.** Two registers:

**(a) Literal work visualization — node-graphs (use React Flow / xyflow):**
- **Medallion (Bronze→Silver→Gold):** three horizontal "lanes" or stacked planes; animate particles/packets flowing left→right through transform nodes as the section scrolls into view. Color-code only by layer (bronze/silver/gold as restrained metallic tints on a monochrome base). 
- **dbt DAG / column-level lineage on Snowflake:** React Flow with **dagre or ELK.js auto-layout** (purpose-built for DAGs/lineage — `getLayoutedElements` with `rankdir`). Custom node components with status indicators (record counts, run duration). Hover to highlight a column's downstream lineage path (React state-driven edge highlighting).
- **Multi-agent LLM orchestration:** a radial/force layout (React Flow + d3-force or a custom radial algorithm) with a central orchestrator node and agent nodes radiating out; animate message-passing as traveling pulses along edges. 
- **ETL/ELT flow:** sequential left-right pipeline nodes (extract→load→transform) with animated flow; React Flow's "Pipeline Flow" pattern maps directly to Airflow/Prefect DAG exports.

**(b) Ambient "data depth" in 3D (R3F):** instanced points/lines drifting through space along bezier curves to suggest "data in motion"; a slowly rotating low-poly polyhedron with an iridescent shader as a hero motif (the "data crystal"); depth particles with DOF. Keep monochrome + bloom. Avoid literal glowing-blue-cyber clichés — that's where it gets cheesy. Tools worth knowing: **globe.gl/react-globe.gl** (network nodes on a globe) and **Cosmograph** (GPU force-directed graph for embeddings) if he wants a "data globe" or large-graph moment.

The honest finding: there is no famous named AI-infra site with an elegant 3D data hero to copy — this is **white space Mohit can own**. The strongest move is React Flow node-graphs for the literal architecture (instantly legible to hiring managers) + restrained R3F ambient depth around them.

### 5. AI image + video generation for assets (2026)

**Images:**
- **Abstract/ambient hero backgrounds & textures:** Midjourney v7 (best artistic/aesthetic, `--style raw`, `--ar 16:9`) for hero art; Flux 2 Pro for photoreal/optical textures (responds to "85mm, f/1.8, shallow depth of field"). 
- **3D-render-style hero art:** Midjourney v7 or Flux 2; for editing/consistency use Google's Nano Banana / Gemini image model; for crisp text-in-image use Ideogram V3 or Imagen 4.
- **Consistent style across assets:** lock a prompt template + style reference image (Midjourney `--cref`/style refs); generate all assets in one session; pick one palette and lighting recipe and reuse it verbatim.
- **Cohesive minimal prompting strategy:** specify palette ("near-black #0a0a0a, off-white"), lighting ("soft single-source, subtle bloom"), material ("matte, low-poly, subsurface"), mood ("calm, precise, editorial"), and negative space; avoid "vibrant/cyberpunk/neon."

**Video (looping ambient / explainer):**
- **Sora's standalone product was discontinued April 26, 2026** (API sunsets Sept 24, 2026), with no published OpenAI successor — do not anchor a pipeline on it. Use **Google Veo 3.1** (best all-rounder, native audio, 4K; Veo 3.1 Fast on the Gemini API is $0.10/sec video-only and $0.15/sec with audio, standard Veo 3.1 $0.40/sec, so an 8-sec Fast clip ≈ $1.20, verified March 2026) or **Kling 3.0** (best value, ~$0.10/sec, multi-shot Director Mode) for hero/ambient loops; **Runway Gen-4.5** for tight image-to-video control and character/style consistency (it debuted #1 on the Artificial Analysis Video Arena at 1,247 Elo in Dec 2025, ahead of Veo 3 at 1,226 and Sora 2 Pro at 1,206, but by May 2026 was displaced from the top 10 by ByteDance Seedance 2.0 and Kling 3.0). Practical sweet spot is 5–10s clips; quality degrades past ~10s. Generate silent, layer sound in post. Use image-to-video (feed a Midjourney/Flux still) to lock style.

**Web formats & optimization:**
- **Stills:** AVIF (consistently 45–55%, commonly cited ~50%, smaller than JPEG at comparable quality; ~95% global browser support as of 2026 per caniuse; used by Netflix for thumbnails) or WebP, with sensible fallbacks; lazy-load below-fold.
- **Video:** encode **WebM (VP9 or AV1) + MP4 (H.264) fallback**, list smallest `<source>` first. For decorative background loops: drop to **360–480p, 15–24 fps, strip audio, CRF 26–28** — a 30s hero can shrink from ~50 MB to <2 MB. Always set `muted autoplay loop playsinline`, `preload="none"` or `"metadata"`, a **poster image** (it's an LCP candidate), and `loading="lazy"`. Serve from a CDN. On mobile, swap the video for a static image entirely.

### 6. Performance & UX best practices

- **Performance budget:** target **<100 draw calls** (most devices hold 60fps; >500 struggles — check `renderer.info.render.calls`), 60fps / <16ms frames, and <100 MB GPU memory. The biggest bottleneck is the main thread (shader compile, geometry parse, texture decode), not network.
- **Assets:** Draco-compress geometry (`gltf-transform optimize model.glb out.glb --compress draco --texture-compress ktx2`) — Draco can cut geometry ~90–95% (best for >1 MB meshes; decode happens in a Web Worker). Use **KTX2/Basis** textures (stay compressed in VRAM — a 200 KB PNG can occupy 20 MB+ of VRAM; KTX2 ~10× less). Note Draco helps *load size*, not runtime FPS — for FPS, reduce draw calls/vertices.
- **Instancing:** render repeated elements (particles, node markers, the medallion's many small cubes) with `InstancedMesh`/drei `<Instances>` to batch into one draw call.
- **R3F discipline:** mutate Three objects in `useFrame` via refs, NOT React state (state changes trigger re-renders); avoid allocating new `Vector3`/objects per frame (reuse `useMemo`'d ones); dispose geometries/materials on unmount; consider on-demand rendering (`frameloop="demand"` + `invalidate()`) to save battery when idle.
- **Lazy + viewport-gated:** initialize WebGL only after the page is interactive; use IntersectionObserver to pause the render loop for off-screen scenes (a 60fps loop on off-screen content "is pure waste" and heats devices).
- **Core Web Vitals / SEO:** a `<canvas>` has zero indexable text and can block LCP. Keep all real content as crawlable DOM layered over the canvas; ship a `<noscript>`/SSR fallback with the same headline + CTA; ensure the LCP element isn't an empty canvas. Defer the 3D bundle past first paint; optionally move heavy work to a Web Worker via OffscreenCanvas (Chrome/Edge/Firefox/Safari 16.4+).
- **Accessibility — `prefers-reduced-motion`:** this is "not optional"; it affects a meaningful share of macOS/iOS users. On reduced-motion: disable scroll-scrubbing/parallax/auto-motion, show static poster frames and a still 3D scene (or a static image), keep instant state changes. Always provide a CSS fallback if WebGL is unavailable/blocked.
- **Mobile fallback:** detect low-end (e.g., low devicePixelRatio + small width) and ship a static hero image or a drastically simplified scene; lower DPR cap (`dpr={[1,1.5]}`); fewer particles; disable post-processing.
- **Preloader pattern:** a minimal, on-brand loader (drei `useProgress` / `<Loader>`) that tracks asset load; keep it elegant (thin progress line, fade-out) — don't block the DOM content behind it.

### 7. Information architecture & build/deploy

**Recommended single-page scroll narrative (Apple-style chapters):**
1. **Hero** — name, one-line positioning ("Data & AI Engineer — I build the pipelines and agents behind decisions"), ambient 3D (Stripe-style gradient or rotating "data crystal"), subtle scroll cue.
2. **About** — short, human, with a personality beat; the "data crystal" or particle field drifts in depth behind.
3. **Selected Work / Projects** (the centerpiece) — one pinned chapter per project, each with a *literal* node-graph visualization:
   - **DB2 → Snowflake migration:** animate a lineage/flow morphing from legacy DB2 nodes to a Snowflake medallion (Bronze→Silver→Gold) DAG; call out scale/impact metrics.
   - **Multi-agent document extraction:** radial orchestration graph with message pulses; show the agent roles and the document→structured-data outcome.
   - **Power BI modernization:** before/after dashboard model; lineage from sources → semantic model → reports.
   - **IIT Bombay research internship:** frame as a research/credibility beat with the problem, method, result.
   For each: lead with the challenge → what he built → measurable result (storytelling beats a code dump; quantify impact).
4. **Skills / Tech** — restrained logo/tag grid (Snowflake, dbt, Python, Airflow/orchestration, LLM/agents, Power BI) with subtle reveal; avoid skill-bar clichés.
5. **Experience** — concise timeline.
6. **Contact** — clear CTA, email, GitHub, LinkedIn; keep the ambient scene calm here.

**Project structure (Vite + React + TS):**
```
src/
  scene/        # R3F: Canvas, ambient scene, shaders, data-viz 3D
  sections/     # DOM chapters (Hero, About, Work, Skills, Contact)
  graphs/       # React Flow node-graph components (medallion, lineage, agents)
  motion/       # framer-motion variants, easing tokens
  lib/          # lenis setup, gsap registration, hooks (useScrollProgress)
  assets/       # compressed glb/ktx2/avif/webm
public/draco/   # Draco + KTX2 decoders (host on CDN)
```
- **Scroll integration pattern:** one `<ReactLenis root>` wrapper; register GSAP ScrollTrigger once at module level; sync Lenis↔ScrollTrigger via the ticker; expose a shared scroll-progress signal; in the R3F scene read it in `useFrame` to drive camera/objects (e.g., `tl.current.seek(scroll.offset * tl.current.duration())`). Keep the `<Canvas>` `position:fixed; pointer-events:none` behind the DOM so HTML content sits on top and stays accessible.
- **Hosting:** **Vercel** (first-class Vite support, edge CDN, preview deploys) or Netlify; build to `dist/`, enable SPA fallback. Put Draco/KTX2 decoders and large assets on the CDN. Use SWC plugin + `manualChunks` to split `three` and lazy-load the scene.
- **Asset pipeline:** model in Blender (or generate via AI + image-to-3D) → `gltf-transform optimize` (Draco + KTX2/WebP) → import via `useGLTF`; stills → AVIF/WebP via sharp/Squoosh; video → FFmpeg to WebM(VP9/AV1)+MP4 with poster.

## Recommendations

**Stage 1 — Foundation (week 1):** Scaffold Vite + React + TS; wire Lenis + GSAP ScrollTrigger + a single fixed R3F `<Canvas>`; build the DOM chapter skeleton with framer-motion `whileInView` reveals and the Apple-style pinned-section mechanic. Lock the design system first: type scale (3–4 sizes, 3 weights), color tokens (near-black, off-white, one accent), and an easing token file (ease-out default ~`cubic-bezier(0.22,1,0.36,1)`, ≤300ms for UI). *Benchmark to proceed:* sections pin/reveal smoothly at 60fps with zero layout shift.

**Stage 2 — Ambient 3D (week 2):** Add the lightest-possible hero (Stripe-style noise-shader gradient OR a single rotating low-poly "data crystal" with iridescent shader + Bloom). Add depth particles via `InstancedMesh`. Gate everything behind `prefers-reduced-motion` and a mobile static fallback from day one. *Benchmark:* Lighthouse mobile LCP <2.5s with canvas deferred; bundle's `three` chunk code-split.

**Stage 3 — Work visualization (weeks 3–4, the differentiator):** Build the React Flow node-graphs (medallion, DB2→Snowflake lineage with dagre layout, multi-agent radial graph) and animate flow on scroll. This is where Mohit out-positions generic 3D portfolios — *legible* infra storytelling. Write each project as challenge→build→quantified result. *Benchmark:* a non-technical viewer understands each project's value in <15s.

**Stage 4 — AI assets & polish (week 5):** Generate cohesive ambient art (Midjourney v7 / Flux 2, locked style template) and one optional 5–10s looping hero video (Kling 3.0 / Veo 3.1) or an Apple-style canvas image-sequence reveal of his architecture. Compress to AVIF/WebM. Apply postprocessing tastefully (Bloom only, low threshold). Run the animation-review and impeccable-design skills as a final pass. *Benchmark:* total initial payload lean, 60fps on a mid-range phone, passes a reduced-motion audit.

**What would change these recommendations:**
- If load/perf budgets slip (LCP >2.5s, draw calls >100, jank on mid phones) → drop full R3F scene for shader-only background + canvas image sequence; cut particles; raise compression.
- If timeline is tight → ship Stages 1+3 only (DOM motion + React Flow graphs); ambient 3D is enhancement, not core.
- If he wants designer-speed iteration over control → prototype the hero object in Spline, export via `@splinetool/react-spline`, then optimize.
- If a cinematic multi-waypoint camera move becomes central → add Theatre.js; otherwise skip it.

## Caveats
- **Reverse-engineered examples:** the Stripe ("minigl") and Resend cube techniques come from third-party developers inspecting production code, not official statements — accurate but inferred. Lusion, Igloo Inc, Bruno Simon, and Vercel techniques are from first-party case studies/engineering blogs (high confidence).
- **"3D" is often 2.5D:** several admired "3D" sites (e.g., Linear) achieve depth with layered CSS/gradients/parallax, not WebGL. For a *subtle* Apple-like feel, that cheaper path is frequently the right one — don't over-engineer.
- **AI-tooling landscape shifts monthly:** model names/prices/availability (Sora discontinued; Veo/Kling/Runway versions) are current as of mid-2026 and will change; verify before purchase. Commercial-license terms vary by model and plan.
- **No named exemplar for elegant 3D data-infra heroes:** this is genuinely white space — an opportunity, but it means Mohit is designing without a direct template; lean on React Flow legibility + restrained R3F ambiance.
- **WebGPU is emerging but not universal** (stable in Chrome/Edge; flagged/partial elsewhere) — stay on WebGL via Three.js for production reach in 2026; R3F lets you swap renderers later.
- **Effort is non-trivial:** a polished scroll-3D site is weeks of iteration (Bruno Simon's took months). Scope to the four stages and treat ambient 3D as enhancement over the legible content core.