/* ==========================================================================
   pxlphase.github.io : Computational Geometry & Studio Engine (2027)
   1. Live Multi-Mode Computational Geometry Backdrop:
      - Bowyer-Watson Delaunay Triangulation + Dual Voronoi Nodes (Default)
      - Divergence-Free Curl Vector Flow Field
      - Marching-Squares Parametric Scalar Iso-Contours
   2. CNC Specular Rim Pointer Tracking on Glass Cards (--mx, --my)
   3. Graphical Industrial & Product Design Spec Inspector (Click-Only)
   4. Studio Three.js OpenCascade B-Rep Lab (Vendored Local Three.js)
   5. Zero-Lag HD Live Capture Modal + Keyboard Command Deck (Ctrl/Cmd+K)
   ========================================================================== */
import * as THREE from "/assets/vendor/three.module.min.js";
import { OrbitControls } from "/assets/vendor/OrbitControls.js";

function isLightMode() {
  return document.documentElement.getAttribute("data-theme") === "light";
}

/* ---------- 1. THEME PERSISTENCE (OBSIDIAN DARK DEFAULT) ---------- */
function initTheme() {
  const saved = localStorage.getItem("pxl_theme_2027");
  if (saved === "light" || saved === "dark") {
    document.documentElement.setAttribute("data-theme", saved);
  } else {
    document.documentElement.setAttribute("data-theme", "dark");
  }

  const toggle = document.getElementById("themeToggle");
  function syncToggle() {
    if (!toggle) return;
    toggle.innerHTML = isLightMode()
      ? '<span class="status-dot thermal" aria-hidden="true"></span>Light'
      : '<span class="status-dot optical" aria-hidden="true"></span>Obsidian';
  }
  syncToggle();

  if (toggle) {
    toggle.addEventListener("click", () => {
      const next = isLightMode() ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("pxl_theme_2027", next);
      syncToggle();
      window.dispatchEvent(new CustomEvent("pxl-theme-change"));
    });
  }
}

/* ---------- 2. REAL BOWYER-WATSON DELAUNAY + VECTOR + CONTOUR ENGINE ---------- */
let setSolverModeGlobal = () => {};

function bowyerWatson(pts, w, h) {
  const M = Math.max(w, h) * 3.5;
  const p0 = { x: -M, y: -M, id: -1 };
  const p1 = { x: 2 * M, y: -M, id: -2 };
  const p2 = { x: w * 0.5, y: 2.5 * M, id: -3 };

  function circum(a, b, c) {
    const ax = a.x, ay = a.y;
    const bx = b.x, by = b.y;
    const cx = c.x, cy = c.y;
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(d) < 1e-6) return { x: 0, y: 0, r2: Infinity };
    const a2 = ax * ax + ay * ay;
    const b2 = bx * bx + by * by;
    const c2 = cx * cx + cy * cy;
    const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
    const uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
    const dx = ux - ax, dy = uy - ay;
    return { x: ux, y: uy, r2: dx * dx + dy * dy };
  }

  let tris = [{ a: p0, b: p1, c: p2, cc: circum(p0, p1, p2) }];

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const bad = [];
    const keep = [];

    for (let t = 0; t < tris.length; t++) {
      const tr = tris[t];
      const dx = p.x - tr.cc.x;
      const dy = p.y - tr.cc.y;
      if (dx * dx + dy * dy < tr.cc.r2) {
        bad.push(tr);
      } else {
        keep.push(tr);
      }
    }

    const edges = [];
    for (let b = 0; b < bad.length; b++) {
      const tr = bad[b];
      edges.push([tr.a, tr.b], [tr.b, tr.c], [tr.c, tr.a]);
    }

    const poly = [];
    for (let e = 0; e < edges.length; e++) {
      const [u, v] = edges[e];
      let shared = false;
      for (let j = 0; j < edges.length; j++) {
        if (e === j) continue;
        const [u2, v2] = edges[j];
        if ((u === u2 && v === v2) || (u === v2 && v === u2)) {
          shared = true;
          break;
        }
      }
      if (!shared) poly.push([u, v]);
    }

    tris = keep;
    for (let k = 0; k < poly.length; k++) {
      const [u, v] = poly[k];
      tris.push({ a: u, b: v, c: p, cc: circum(u, v, p) });
    }
  }

  return tris.filter((tr) => tr.a.id >= 0 && tr.b.id >= 0 && tr.c.id >= 0);
}

function initComputationalField() {
  const canvas = document.getElementById("ambientField");
  if (!canvas) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1;
  let running = true;
  let t = 0;
  let mode = "delaunay"; // "delaunay" | "vector" | "contour"

  const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, vx: 0, vy: 0, active: false };
  const vertices = [];
  const streamlines = [];
  const ripples = [];
  const telemetryEl = document.getElementById("solverTelemetry");

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seedGeometry() {
    vertices.length = 0;
    const cols = w > 1100 ? 10 : 7;
    const rows = h > 700 ? 7 : 5;
    let id = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = ((c + 0.5) / cols) * w + (Math.random() - 0.5) * (w / cols) * 0.65;
        const by = ((r + 0.5) / rows) * h + (Math.random() - 0.5) * (h / rows) * 0.65;
        vertices.push({
          id: id++,
          bx,
          by,
          x: bx,
          y: by,
          ox: Math.random() * Math.PI * 2,
          oy: Math.random() * Math.PI * 2,
          amp: 18 + Math.random() * 24,
          spd: 0.004 + Math.random() * 0.0045,
          energy: 0,
        });
      }
    }

    streamlines.length = 0;
    const sCount = w > 1100 ? 115 : 70;
    for (let i = 0; i < sCount; i++) {
      streamlines.push({
        x: Math.random() * w,
        y: Math.random() * h,
        life: Math.floor(Math.random() * 140),
        maxLife: 110 + Math.floor(Math.random() * 120),
        trail: [],
        warm: i % 5 === 0,
      });
    }
  }

  function setMode(next) {
    if (next !== "delaunay" && next !== "vector" && next !== "contour") return;
    mode = next;
    document.querySelectorAll(".solver-btn[data-solver]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-solver") === mode);
    });
  }
  setSolverModeGlobal = setMode;

  document.querySelectorAll(".solver-btn[data-solver]").forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.getAttribute("data-solver")));
  });

  window.addEventListener("resize", () => {
    resize();
    seedGeometry();
  }, { passive: true });

  window.addEventListener("pointermove", (e) => {
    mouse.tx = e.clientX;
    mouse.ty = e.clientY;
    mouse.active = true;
  }, { passive: true });

  window.addEventListener("pointerleave", () => {
    mouse.active = false;
  });

  window.addEventListener("click", (e) => {
    if (e.target.closest("a, button, .glass-card, .modal-backdrop, .site-header, .solver-hud, .cad-viewport-col")) return;
    ripples.push({ x: e.clientX, y: e.clientY, r: 10, maxR: 340, life: 56, maxLife: 56 });
  });

  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    if (running) requestAnimationFrame(tick);
  });

  resize();
  seedGeometry();

  // Scalar potential used by Vector Field & Marching-Squares Contours
  function potential(x, y, time, scrollOff) {
    const nx = x * 0.0029;
    const ny = (y + scrollOff * 0.25) * 0.0029;
    let v =
      Math.sin(nx * 2.1 + time * 0.55) * Math.cos(ny * 1.8 - time * 0.42) +
      0.55 * Math.sin((nx - ny) * 2.7 + time * 0.36) +
      0.32 * Math.cos((nx + ny * 1.4) * 3.4 - time * 0.28);
    if (mouse.active) {
      const dx = x - mouse.x;
      const dy = y - mouse.y;
      const d2 = dx * dx + dy * dy;
      v += 1.45 * Math.exp(-d2 / 52000);
    }
    return v;
  }

  function drawDelaunay(light, optical, thermal, ink, scrollY) {
    const parallax = (scrollY * 0.14) % h;

    for (let i = 0; i < vertices.length; i++) {
      const v = vertices[i];
      let x = v.bx + Math.cos(t * v.spd + v.ox) * v.amp;
      let y = ((v.by - parallax + h * 2) % h) + Math.sin(t * v.spd * 1.15 + v.oy) * v.amp;

      let e = 0;
      if (mouse.active) {
        const dx = x - mouse.x;
        const dy = y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 260 && dist > 1) {
          const pull = (1 - dist / 260);
          const swirl = pull * pull * 26;
          x += (-dy / dist) * swirl + (dx / dist) * pull * 16;
          y += (dx / dist) * swirl + (dy / dist) * pull * 16;
          e = pull;
        }
      }

      for (let r = 0; r < ripples.length; r++) {
        const rp = ripples[r];
        const dist = Math.hypot(x - rp.x, y - rp.y);
        const band = Math.abs(dist - rp.r);
        if (band < 48) {
          const k = (1 - band / 48) * (rp.life / rp.maxLife);
          e = Math.min(1, e + k * 0.9);
          x += ((x - rp.x) / (dist + 1)) * k * 14;
          y += ((y - rp.y) / (dist + 1)) * k * 14;
        }
      }

      v.x = x;
      v.y = y;
      v.energy += (e - v.energy) * 0.16;
    }

    const tris = bowyerWatson(vertices, w, h);
    if (telemetryEl && t % 18 === 0) {
      telemetryEl.textContent = `DELAUNAY · ${vertices.length}V / ${tris.length}T`;
    }

    // Draw triangulated mesh facets + dual Voronoi circumcenter ticks
    const maxEdge = Math.min(w, h) * 0.42;
    for (let i = 0; i < tris.length; i++) {
      const tr = tris[i];
      const d1 = Math.hypot(tr.a.x - tr.b.x, tr.a.y - tr.b.y);
      const d2 = Math.hypot(tr.b.x - tr.c.x, tr.b.y - tr.c.y);
      const d3 = Math.hypot(tr.c.x - tr.a.x, tr.c.y - tr.a.y);
      if (d1 > maxEdge || d2 > maxEdge || d3 > maxEdge) continue;

      const energy = Math.max(tr.a.energy, tr.b.energy, tr.c.energy);
      const edgeAlpha = (light ? 0.10 : 0.13) + energy * (light ? 0.24 : 0.34);

      if (energy > 0.16) {
        ctx.fillStyle = energy > 0.55
          ? `rgba(${thermal}, ${(energy * 0.085).toFixed(3)})`
          : `rgba(${optical}, ${(energy * 0.075).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(tr.a.x, tr.a.y);
        ctx.lineTo(tr.b.x, tr.b.y);
        ctx.lineTo(tr.c.x, tr.c.y);
        ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = energy > 0.52
        ? `rgba(${thermal}, ${edgeAlpha.toFixed(3)})`
        : `rgba(${optical}, ${edgeAlpha.toFixed(3)})`;
      ctx.lineWidth = energy > 0.35 ? 1.05 : 0.75;
      ctx.beginPath();
      ctx.moveTo(tr.a.x, tr.a.y);
      ctx.lineTo(tr.b.x, tr.b.y);
      ctx.lineTo(tr.c.x, tr.c.y);
      ctx.closePath();
      ctx.stroke();

      // Dual Voronoi circumcenter micro-dot on active facets
      if (energy > 0.22 && tr.cc.x > 0 && tr.cc.x < w && tr.cc.y > 0 && tr.cc.y < h) {
        ctx.fillStyle = `rgba(${ink}, ${(energy * 0.42).toFixed(3)})`;
        ctx.fillRect(tr.cc.x - 1, tr.cc.y - 1, 2, 2);
      }
    }

    // Draw glowing vertices
    for (let i = 0; i < vertices.length; i++) {
      const v = vertices[i];
      const a = (light ? 0.26 : 0.34) + v.energy * 0.56;
      ctx.fillStyle = v.energy > 0.48
        ? `rgba(${thermal}, ${a.toFixed(3)})`
        : `rgba(${optical}, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(v.x, v.y, 1.5 + v.energy * 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawVectorField(light, optical, thermal, ink, scrollY) {
    const time = t * 0.014;
    if (telemetryEl && t % 18 === 0) {
      telemetryEl.textContent = `CURL FIELD · ${streamlines.length} FLOW`;
    }

    // Subtle spatial quiver arrows on 68px grid
    const step = 68;
    const eps = 6;
    ctx.lineWidth = 0.85;
    for (let y = 34; y < h; y += step) {
      for (let x = 34; x < w; x += step) {
        const px1 = potential(x + eps, y, time, scrollY);
        const px0 = potential(x - eps, y, time, scrollY);
        const py1 = potential(x, y + eps, time, scrollY);
        const py0 = potential(x, y - eps, time, scrollY);
        const vx = (py1 - py0) / (2 * eps);
        const vy = -(px1 - px0) / (2 * eps);
        const mag = Math.hypot(vx, vy) + 1e-6;
        const nx = (vx / mag) * 14;
        const ny = (vy / mag) * 14;

        let boost = 0;
        if (mouse.active) {
          const d = Math.hypot(x - mouse.x, y - mouse.y);
          if (d < 240) boost = 1 - d / 240;
        }
        ctx.strokeStyle = boost > 0.35
          ? `rgba(${thermal}, ${(0.18 + boost * 0.34).toFixed(3)})`
          : `rgba(${ink}, ${(light ? 0.10 : 0.11 + boost * 0.22).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(x - nx * 0.4, y - ny * 0.4);
        ctx.lineTo(x + nx * 0.6, y + ny * 0.6);
        ctx.stroke();
      }
    }

    // Animated streamlines advected by divergence-free curl
    for (let i = 0; i < streamlines.length; i++) {
      const s = streamlines[i];
      const px1 = potential(s.x + 5, s.y, time, scrollY);
      const px0 = potential(s.x - 5, s.y, time, scrollY);
      const py1 = potential(s.x, s.y + 5, time, scrollY);
      const py0 = potential(s.x, s.y - 5, time, scrollY);
      const vx = (py1 - py0);
      const vy = -(px1 - px0);
      const mag = Math.hypot(vx, vy) + 1e-5;
      s.x += (vx / mag) * 2.1;
      s.y += (vy / mag) * 2.1;
      s.life++;
      s.trail.push([s.x, s.y]);
      if (s.trail.length > 26) s.trail.shift();

      if (s.life > s.maxLife || s.x < -20 || s.x > w + 20 || s.y < -20 || s.y > h + 20) {
        s.x = Math.random() * w;
        s.y = Math.random() * h;
        s.life = 0;
        s.trail.length = 0;
        continue;
      }

      const fade = Math.sin((s.life / s.maxLife) * Math.PI);
      if (s.trail.length > 2) {
        ctx.strokeStyle = s.warm
          ? `rgba(${thermal}, ${(fade * (light ? 0.36 : 0.44)).toFixed(3)})`
          : `rgba(${optical}, ${(fade * (light ? 0.32 : 0.42)).toFixed(3)})`;
        ctx.lineWidth = s.warm ? 1.35 : 1.1;
        ctx.beginPath();
        ctx.moveTo(s.trail[0][0], s.trail[0][1]);
        for (let k = 1; k < s.trail.length; k++) {
          ctx.lineTo(s.trail[k][0], s.trail[k][1]);
        }
        ctx.stroke();
      }
    }
  }

  function drawContours(light, optical, thermal, scrollY) {
    const time = t * 0.015;
    const cell = w > 1100 ? 34 : 38;
    const cols = Math.ceil(w / cell) + 1;
    const rows = Math.ceil(h / cell) + 1;
    const grid = new Float32Array(cols * rows);

    for (let r = 0; r < rows; r++) {
      const py = r * cell;
      for (let c = 0; c < cols; c++) {
        grid[r * cols + c] = potential(c * cell, py, time, scrollY);
      }
    }

    const levels = [-1.05, -0.65, -0.25, 0.15, 0.55, 0.95, 1.35];
    if (telemetryEl && t % 18 === 0) {
      telemetryEl.textContent = `ISO-CONTOUR · ${levels.length} LVL`;
    }

    for (let lv = 0; lv < levels.length; lv++) {
      const iso = levels[lv];
      const isWarm = lv >= 5;
      ctx.strokeStyle = isWarm
        ? `rgba(${thermal}, ${(light ? 0.32 : 0.40).toFixed(3)})`
        : `rgba(${optical}, ${(light ? 0.18 + lv * 0.025 : 0.18 + lv * 0.038).toFixed(3)})`;
      ctx.lineWidth = isWarm ? 1.35 : 0.95;
      ctx.beginPath();

      for (let r = 0; r < rows - 1; r++) {
        const y0 = r * cell;
        const y1 = y0 + cell;
        for (let c = 0; c < cols - 1; c++) {
          const x0 = c * cell;
          const x1 = x0 + cell;
          const v0 = grid[r * cols + c];
          const v1 = grid[r * cols + c + 1];
          const v2 = grid[(r + 1) * cols + c + 1];
          const v3 = grid[(r + 1) * cols + c];

          const pts = [];
          if ((v0 < iso) !== (v1 < iso)) pts.push([x0 + ((iso - v0) / (v1 - v0)) * cell, y0]);
          if ((v1 < iso) !== (v2 < iso)) pts.push([x1, y0 + ((iso - v1) / (v2 - v1)) * cell]);
          if ((v2 < iso) !== (v3 < iso)) pts.push([x1 - ((iso - v2) / (v3 - v2)) * cell, y1]);
          if ((v3 < iso) !== (v0 < iso)) pts.push([x0, y1 - ((iso - v3) / (v0 - v3)) * cell]);

          if (pts.length >= 2) {
            ctx.moveTo(pts[0][0], pts[0][1]);
            ctx.lineTo(pts[1][0], pts[1][1]);
          }
          if (pts.length === 4) {
            ctx.moveTo(pts[2][0], pts[2][1]);
            ctx.lineTo(pts[3][0], pts[3][1]);
          }
        }
      }
      ctx.stroke();
    }
  }

  function tick() {
    if (!running) return;
    t++;
    ctx.clearRect(0, 0, w, h);

    if (mouse.active) {
      if (mouse.x < -1000) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
      mouse.x += (mouse.tx - mouse.x) * 0.11;
      mouse.y += (mouse.ty - mouse.y) * 0.11;
    }

    const light = isLightMode();
    const ink = light ? "18, 20, 26" : "239, 236, 228";
    const optical = light ? "22, 122, 114" : "79, 209, 197";
    const thermal = light ? "212, 77, 29" : "232, 106, 51";
    const scrollY = window.scrollY || 0;

    // Subtle precision coordinate grid dots
    const gp = 48;
    ctx.fillStyle = `rgba(${ink}, ${light ? 0.065 : 0.06})`;
    for (let gy = 24; gy < h; gy += gp) {
      for (let gx = 24; gx < w; gx += gp) {
        ctx.fillRect(gx, gy, 1.1, 1.1);
      }
    }

    if (mode === "delaunay") {
      drawDelaunay(light, optical, thermal, ink, scrollY);
    } else if (mode === "vector") {
      drawVectorField(light, optical, thermal, ink, scrollY);
    } else {
      drawContours(light, optical, thermal, scrollY);
    }

    // Active topological click waves
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += 5.5;
      rp.life--;
      const k = rp.life / rp.maxLife;
      ctx.strokeStyle = `rgba(${thermal}, ${(k * 0.42).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      if (rp.life <= 0) ripples.splice(i, 1);
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

/* ---------- 3. CNC SPECULAR RIM POINTER LIGHTING ON GLASS CARDS ---------- */
function initSpecularCards() {
  document.querySelectorAll(".glass-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
      card.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
    }, { passive: true });
  });
}

/* ---------- 4. GRAPHICAL INDUSTRIAL & PRODUCT DESIGN SPEC INSPECTOR ---------- */
const INDUSTRIAL_PLATES = [
  {
    idx: "01 / 06",
    category: "Clinical Hardware / Parto Medical Co.",
    title: "Infrared Therapy Lamp Redesign",
    desc: "Sheet-metal and machined aluminum clinical physiotherapy lamp engineered with a dynamic articulation joint, directional thermal shielding, and modular chassis tolerances.",
    img: "/assets/media/id_lamp_triptych.jpg",
    cap: "Infrared Therapy Lamp · Dark Studio Triptych (Chassis Variants & Thermal Beam)",
    studioPlate: false,
    method: "Fusion 360, Rhino 3D, KeyShot",
    fabrication: "Sheet-Metal & CNC Milling",
    focus: "Thermal Airflow & Articulation",
    year: "2024 · Production DFM",
    cmf: [
      { label: "Matte Obsidian", hex: "#1B1D22" },
      { label: "Bead-Blasted Al", hex: "#C8C9C4" },
      { label: "Infrared Quartz", hex: "#E85A33" },
    ],
  },
  {
    idx: "02 / 06",
    category: "Clinical Hardware / Orthographic CAD & DFM",
    title: "Hydrocollator Hot-Pack Unit",
    desc: "Redesign of a clinical hydrocollator heating cabinet with nurse-tested ergonomic lid geometry, precision sheet-metal enclosures, and full exploded assembly documentation.",
    img: "/assets/media/id_hydrocollator_cad.jpg",
    cap: "Hydrocollator Hot-Pack Unit · Orthographic Dimensions (35.62 × 60.06 × 22.12 cm) & Exploded CAD",
    studioPlate: true,
    method: "Rhino 3D, Fusion 360, Technical CAD",
    fabrication: "Stainless Steel & Polymer Housing",
    focus: "Clinical Ergonomics & Serviceability",
    year: "2024 · Parto Medical Co.",
    cmf: [
      { label: "Clinical White", hex: "#F0EFEA" },
      { label: "Anodized Slate", hex: "#383D47" },
      { label: "Thermal Seal", hex: "#154160" },
    ],
  },
  {
    idx: "03 / 06",
    category: "Speculative Wearable Hardware / AI Interface",
    title: "Olfactory Headwear Concept",
    desc: "Wearable synthetic scent-delivery hardware exploring micro-cartridge actuation and AI-driven sensory modulation inside a faceted cobalt-slate and brushed alloy chassis.",
    img: "/assets/media/id_olfactory_headwear.jpg",
    cap: "Olfactory Headwear Concept · Front & Three-Quarter Hardware Renders",
    studioPlate: true,
    method: "Rhino 3D, SubD Surfacing, KeyShot",
    fabrication: "Multi-Part Injection & Alloy Shell",
    focus: "Wearable Ergonomics & Micro-Fluidics",
    year: "2024 · Speculative Concept",
    cmf: [
      { label: "Cobalt Slate", hex: "#2D4268" },
      { label: "Brushed Chrome", hex: "#C8C6BC" },
      { label: "Signal Lime Tube", hex: "#76D12E" },
    ],
  },
  {
    idx: "04 / 06",
    category: "Bionic Industrial Design / Optical Systems",
    title: "Bionic Optical Headgear",
    desc: "Biomimetic wearable optics translating owl-vision geometry and articulated sensor placement into a compact dual-lens titanium-finish housing.",
    img: "/assets/media/id_bionic_optics.jpg",
    cap: "Bionic Optical Headgear · Dual-Lens Sensor Housing Study",
    studioPlate: true,
    method: "Rhino 3D, Blender, KeyShot",
    fabrication: "Composite Dome & Optical Glass",
    focus: "Bionic Kinematics & Optics Packaging",
    year: "2024 · Bionic Study",
    cmf: [
      { label: "Gunmetal Titanium", hex: "#545D68" },
      { label: "Optical Sapphire", hex: "#154C79" },
      { label: "Olive Polymer", hex: "#6F7033" },
    ],
  },
  {
    idx: "05 / 06",
    category: "Compact Appliance Architecture / CMF",
    title: "Spherical Perforated Cooling Unit",
    desc: "Sculptural portable cooling unit pairing an acoustic-inspired perforated ventilation shell with a flush smoked-glass cylindrical door and minimalist internal shelving.",
    img: "/assets/media/id_mini_fridge.jpg",
    cap: "Spherical Cooling Unit · Perforated Ventilation Shell & Smoked Glass Door",
    studioPlate: true,
    method: "Rhino 3D, Parametric Perforation, KeyShot",
    fabrication: "Perforated Alloy & Curved Acrylic",
    focus: "Compact Thermal Volume & CMF",
    year: "2024 · Appliance Concept",
    cmf: [
      { label: "Brushed Nickel", hex: "#A8A79F" },
      { label: "Perforated Lime", hex: "#7CB342" },
      { label: "Smoked Glass", hex: "#212328" },
    ],
  },
  {
    idx: "06 / 06",
    category: "Architectural Furniture & Bionic Glassware",
    title: "Arg-e Alishah Urban Bench & Bionic Vessel",
    desc: "Public double-sided slatted timber and precast concrete seating integrated with custom luminaire geometry for Tabriz, paired with biomimetic fluted obsidian glass studies.",
    img: "/assets/media/id_urban_bench.jpg",
    cap: "Tabriz Arg-e Alishah Urban Furniture · Slatted Timber, Precast Concrete & Luminaire",
    studioPlate: false,
    method: "Rhino 3D, Architectural Visualization",
    fabrication: "Precast Concrete, Timber & Steel",
    focus: "Public Space Systems & Materiality",
    year: "2023 · Urban & Form Study",
    cmf: [
      { label: "Precast Concrete", hex: "#B8BABD" },
      { label: "Thermo-Timber", hex: "#5C3D28" },
      { label: "Brushed Steel", hex: "#767A82" },
    ],
  },
];

let openLightboxFn = () => {};

function initIndustrialInspector() {
  const bay = document.getElementById("idVisualBay");
  const img = document.getElementById("idMainImg");
  const cap = document.getElementById("idBayLabel");
  const idxEl = document.getElementById("idSpecIdx");
  const catEl = document.getElementById("idSpecCat");
  const titleEl = document.getElementById("idSpecTitle");
  const descEl = document.getElementById("idSpecDesc");
  const methodEl = document.getElementById("idSpecMethod");
  const fabEl = document.getElementById("idSpecFab");
  const focusEl = document.getElementById("idSpecFocus");
  const yearEl = document.getElementById("idSpecYear");
  const cmfEl = document.getElementById("idSpecCmf");
  const cards = document.querySelectorAll(".id-plate-card[data-id-idx]");

  if (!bay || !img || !cards.length) return;

  let current = 0;

  function renderPlate(i, animate = true) {
    const item = INDUSTRIAL_PLATES[i];
    if (!item) return;
    current = i;

    cards.forEach((c) => {
      c.classList.toggle("is-active", Number(c.getAttribute("data-id-idx")) === i);
    });

    const apply = () => {
      img.src = item.img;
      img.alt = item.cap;
      img.classList.toggle("is-studio-plate", Boolean(item.studioPlate));
      if (cap) cap.textContent = item.cap;
      if (idxEl) idxEl.textContent = item.idx;
      if (catEl) catEl.textContent = item.category;
      if (titleEl) titleEl.textContent = item.title;
      if (descEl) descEl.textContent = item.desc;
      if (methodEl) methodEl.textContent = item.method;
      if (fabEl) fabEl.textContent = item.fabrication;
      if (focusEl) focusEl.textContent = item.focus;
      if (yearEl) yearEl.textContent = item.year;
      if (cmfEl) {
        cmfEl.innerHTML = item.cmf
          .map((s) => `<span class="cmf-swatch"><span class="cmf-dot" style="background:${s.hex}"></span>${s.label}</span>`)
          .join("");
      }
      img.style.opacity = "1";
    };

    if (animate) {
      img.style.opacity = "0";
      setTimeout(apply, 120);
    } else {
      apply();
    }
  }

  cards.forEach((card) => {
    card.addEventListener("click", () => {
      renderPlate(Number(card.getAttribute("data-id-idx")), true);
    });
  });

  bay.addEventListener("click", () => {
    const item = INDUSTRIAL_PLATES[current];
    if (item) openLightboxFn(item.img, item.cap, false);
  });

  renderPlate(0, false);
}

/* ---------- 5. DARKROOM LIGHTBOX & ZERO-LAG HD CAPTURE MODAL ---------- */
function initModals() {
  const lb = document.getElementById("pxlLightbox");
  const lbImg = document.getElementById("pxlLightboxImg");
  const lbCap = document.getElementById("pxlLightboxCap");
  const lbClose = document.getElementById("pxlLightboxClose");

  openLightboxFn = (src, cap, isCadInvert = false) => {
    if (!lb || !lbImg || !src) return;
    lbImg.src = src;
    lbImg.alt = cap || "Expanded specimen";
    lbImg.style.filter = isCadInvert && !isLightMode()
      ? "invert(0.925) hue-rotate(180deg) contrast(1.06)"
      : "none";
    lbImg.style.background = isCadInvert && !isLightMode() ? "#ffffff" : "transparent";
    if (lbCap) lbCap.textContent = cap || "";
    lb.classList.add("is-open");
  };

  function closeLightbox() {
    if (lb) lb.classList.remove("is-open");
  }

  if (lb) {
    document.querySelectorAll("[data-lightbox]").forEach((el) => {
      el.addEventListener("click", () => {
        openLightboxFn(
          el.getAttribute("data-lightbox"),
          el.getAttribute("data-caption") || "",
          el.hasAttribute("data-cad-invert")
        );
      });
    });
    lb.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
  }

  // On-demand HD Interactive Capture Modal
  const capModal = document.getElementById("captureModal");
  const embedBox = document.getElementById("captureEmbedBox");
  const capTitle = document.getElementById("captureTitle");
  const capClose = document.getElementById("captureClose");

  function closeCapture() {
    if (!capModal || !embedBox) return;
    capModal.classList.remove("is-open");
    embedBox.innerHTML = "";
  }

  if (capModal && embedBox) {
    document.querySelectorAll("[data-vimeo-id]").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const id = trigger.getAttribute("data-vimeo-id");
        const hash = trigger.getAttribute("data-vimeo-hash") || "";
        const title = trigger.getAttribute("data-vimeo-title") || "";
        const portrait = trigger.getAttribute("data-vimeo-ratio") === "portrait";
        if (!id) return;

        embedBox.innerHTML = "";
        embedBox.classList.toggle("is-portrait", portrait);
        const iframe = document.createElement("iframe");
        const params = new URLSearchParams({
          h: hash,
          autoplay: "1",
          dnt: "1",
          color: "e86a33",
          title: "0",
          byline: "0",
          portrait: "0",
        });
        iframe.src = `https://player.vimeo.com/video/${id}?${params.toString()}`;
        iframe.allow = "autoplay; fullscreen; picture-in-picture";
        iframe.allowFullscreen = true;
        iframe.title = title || "Real-Time Simulation Capture";
        embedBox.appendChild(iframe);

        if (capTitle) capTitle.textContent = title;
        capModal.classList.add("is-open");
      });
    });

    capModal.addEventListener("click", (e) => { if (e.target === capModal) closeCapture(); });
    if (capClose) capClose.addEventListener("click", closeCapture);
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeLightbox();
      closeCapture();
    }
  });
}

/* ---------- 6. KEYBOARD COMMAND DECK (CTRL+K / ⌘K) ---------- */
function initCommandDeck() {
  const modal = document.getElementById("cmdModal");
  const input = document.getElementById("cmdInput");
  const list = document.getElementById("cmdList");
  const trigger = document.getElementById("cmdTrigger");
  if (!modal || !input || !list) return;

  const COMMANDS = [
    { label: "Engineered AI & Computational Systems", meta: "Section #work", action: () => location.assign("/#work") },
    { label: "Industrial & Product Design Inspector", meta: "Section #industrial", action: () => location.assign("/#industrial") },
    { label: "ForgeCAD 3D OpenCascade Studio", meta: "Section #cad-lab", action: () => location.assign("/#cad-lab") },
    { label: "Real-Time Graphics & Procedural Solvers", meta: "Section #realtime", action: () => location.assign("/#realtime") },
    { label: "Experience, Education & Technical Stack", meta: "Section #background", action: () => location.assign("/#background") },
    { label: "Case Study: Prompt-to-CAD Agent (Sphere Forge #1)", meta: "/projects/prompt-to-cad/", action: () => location.assign("/projects/prompt-to-cad/") },
    { label: "Case Study: Prompt Mixing in Diffusion Models", meta: "/projects/prompt-mixing/", action: () => location.assign("/projects/prompt-mixing/") },
    { label: "Case Study: Seeing Machines Multimodal RAG", meta: "/projects/seeing-machines/", action: () => location.assign("/projects/seeing-machines/") },
    { label: "Case Study: MCBW 2026 Multimodal HCI & Vision", meta: "/projects/mcbw-hci/", action: () => location.assign("/projects/mcbw-hci/") },
    { label: "Open CV (PDF)", meta: "/cv/Amin_Rasti_Pour_CV.pdf", action: () => window.open("/cv/Amin_Rasti_Pour_CV.pdf", "_blank", "noopener") },
    { label: "Solver Mode: Bowyer-Watson Delaunay Mesh", meta: "Background Canvas", action: () => setSolverModeGlobal("delaunay") },
    { label: "Solver Mode: Divergence-Free Curl Vector Field", meta: "Background Canvas", action: () => setSolverModeGlobal("vector") },
    { label: "Solver Mode: Marching-Squares Iso-Contours", meta: "Background Canvas", action: () => setSolverModeGlobal("contour") },
    { label: "GitHub Profile (pxlphase)", meta: "External", action: () => window.open("https://github.com/pxlphase", "_blank", "noopener") },
    { label: "Legacy Archive (Behance)", meta: "External", action: () => window.open("https://www.behance.net/aminrastipour", "_blank", "noopener") },
  ];

  function close() {
    modal.classList.remove("is-open");
    input.value = "";
  }

  function render(query) {
    const q = (query || "").trim().toLowerCase();
    const hits = COMMANDS.filter((c) => !q || c.label.toLowerCase().includes(q) || c.meta.toLowerCase().includes(q));
    list.innerHTML = "";
    hits.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cmd-item" + (idx === 0 ? " is-focused" : "");
      btn.innerHTML = `<span>${item.label}</span><small>${item.meta}</small>`;
      btn.addEventListener("click", () => {
        close();
        item.action();
      });
      list.appendChild(btn);
    });
  }

  function open() {
    modal.classList.add("is-open");
    render("");
    setTimeout(() => input.focus(), 20);
  }

  if (trigger) trigger.addEventListener("click", open);
  input.addEventListener("input", () => render(input.value));
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });

  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (modal.classList.contains("is-open")) close();
      else open();
    } else if (e.key === "Escape" && modal.classList.contains("is-open")) {
      close();
    } else if (e.key === "Enter" && modal.classList.contains("is-open")) {
      const first = list.querySelector(".cmd-item");
      if (first) first.click();
    }
  });
}

/* ---------- 7. STUDIO THREE.JS OPENCASCADE B-REP LAB ---------- */
function initThreeCadLab() {
  const container = document.getElementById("cadThreeStage");
  if (!container) return;

  const captionEl = document.getElementById("cadStageCaption");
  const partBank = document.getElementById("cadPartBank");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(2.5, 1.95, 2.6);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.minDistance = 2.0;
  controls.maxDistance = 6.0;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.72;

  const hemiLight = new THREE.HemisphereLight(0xf2f4f8, 0x1e2433, 1.05);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
  keyLight.position.set(4.5, 6.2, 4.8);
  scene.add(keyLight);

  const tealFill = new THREE.DirectionalLight(0x4fd1c5, 0.62);
  tealFill.position.set(-5.0, 2.2, -3.0);
  scene.add(tealFill);

  const amberRim = new THREE.DirectionalLight(0xe86a33, 0.45);
  amberRim.position.set(-2.4, -3.5, 4.2);
  scene.add(amberRim);

  let gridHelper = null;
  function buildGrid() {
    if (gridHelper) scene.remove(gridHelper);
    gridHelper = isLightMode()
      ? new THREE.GridHelper(3.8, 16, 0x9ea2ac, 0xd4d2c9)
      : new THREE.GridHelper(3.8, 16, 0x333c4f, 0x1a1f2b);
    gridHelper.position.y = -1.04;
    scene.add(gridHelper);
  }
  buildGrid();

  const modelRoot = new THREE.Group();
  scene.add(modelRoot);

  let specimens = [];
  let activeIdx = 0;
  let shadeMode = "anodized";
  let targetCamPos = null;
  const shortLabels = ["Spur Gear", "Coupling", "Manifold", "Heatsink", "Clevis"];

  function buildSpecimenMesh(idx) {
    while (modelRoot.children.length > 0) {
      const ch = modelRoot.children.pop();
      if (ch.geometry) ch.geometry.dispose();
      if (ch.material) ch.material.dispose();
    }

    const spec = specimens[idx];
    if (!spec) return;

    const nV = spec.verts.length;
    const pos = new Float32Array(nV * 3);
    for (let i = 0; i < nV; i++) {
      const v = spec.verts[i];
      pos[i * 3] = v[0];
      pos[i * 3 + 1] = v[2];
      pos[i * 3 + 2] = -v[1];
    }

    const indices = new Uint32Array(spec.faces.length * 3);
    for (let f = 0; f < spec.faces.length; f++) {
      const t = spec.faces[f];
      indices[f * 3] = t[0];
      indices[f * 3 + 1] = t[1];
      indices[f * 3 + 2] = t[2];
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geom.setIndex(new THREE.BufferAttribute(indices, 1));
    geom.computeVertexNormals();
    geom.computeBoundingBox();
    const bb = geom.boundingBox;
    geom.translate(0, -(bb.min.y + bb.max.y) * 0.5, 0);

    const light = isLightMode();

    if (shadeMode !== "wire") {
      const solidMat =
        shadeMode === "anodized"
          ? new THREE.MeshStandardMaterial({
              color: light ? 0xcac8c0 : 0x3b4456,
              metalness: 0.72,
              roughness: 0.28,
              polygonOffset: true,
              polygonOffsetFactor: 1,
              polygonOffsetUnits: 1,
            })
          : new THREE.MeshStandardMaterial({
              color: light ? 0xeae7de : 0x262c38,
              metalness: 0.08,
              roughness: 0.74,
              polygonOffset: true,
              polygonOffsetFactor: 1,
              polygonOffsetUnits: 1,
            });
      modelRoot.add(new THREE.Mesh(geom, solidMat));
    }

    const edgeGeom = new THREE.EdgesGeometry(geom, 24);
    const edgeMat = new THREE.LineBasicMaterial({
      color: shadeMode === "wire" ? 0x4fd1c5 : light ? 0x17191f : 0xdbe2ef,
      transparent: true,
      opacity: shadeMode === "wire" ? 0.92 : light ? 0.72 : 0.45,
    });
    modelRoot.add(new THREE.LineSegments(edgeGeom, edgeMat));

    if (captionEl) captionEl.textContent = `${spec.label}  ·  ${spec.meta}`;
  }

  fetch("/assets/data/cad_specimens.json")
    .then((r) => r.json())
    .then((data) => {
      specimens = data;
      if (partBank) {
        partBank.innerHTML = "";
        specimens.forEach((sp, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "detent" + (i === 0 ? " is-active" : "");
          btn.textContent = shortLabels[i] || sp.label.split("//")[0].trim();
          btn.addEventListener("click", () => {
            activeIdx = i;
            partBank.querySelectorAll(".detent").forEach((b) => b.classList.remove("is-active"));
            btn.classList.add("is-active");
            buildSpecimenMesh(activeIdx);
          });
          partBank.appendChild(btn);
        });
      }
      buildSpecimenMesh(0);
    })
    .catch(() => {});

  document.querySelectorAll("[data-cad-shade]").forEach((btn) => {
    btn.addEventListener("click", () => {
      shadeMode = btn.getAttribute("data-cad-shade") || "anodized";
      document.querySelectorAll("[data-cad-shade]").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      if (specimens.length) buildSpecimenMesh(activeIdx);
    });
  });

  document.querySelectorAll("[data-cad-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      controls.autoRotate = false;
      const v = btn.getAttribute("data-cad-view");
      if (v === "iso") targetCamPos = new THREE.Vector3(2.5, 1.95, 2.6);
      if (v === "top") targetCamPos = new THREE.Vector3(0.01, 3.85, 0.01);
      if (v === "front") targetCamPos = new THREE.Vector3(0.0, 0.22, 3.7);
      if (v === "right") targetCamPos = new THREE.Vector3(3.7, 0.22, 0.0);
    });
  });

  controls.addEventListener("start", () => {
    targetCamPos = null;
    controls.autoRotate = false;
  });

  window.addEventListener("pxl-theme-change", () => {
    buildGrid();
    if (specimens.length) buildSpecimenMesh(activeIdx);
  });

  function resize() {
    const r = container.getBoundingClientRect();
    const w = Math.max(240, Math.floor(r.width));
    const h = Math.max(260, Math.floor(r.height));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener("resize", resize);

  function animate() {
    requestAnimationFrame(animate);
    if (targetCamPos) {
      camera.position.lerp(targetCamPos, 0.14);
      if (camera.position.distanceTo(targetCamPos) < 0.02) {
        camera.position.copy(targetCamPos);
        targetCamPos = null;
      }
    }
    controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

/* ---------- 8. SINGLE-FIRE REVEAL ---------- */
function initReveal() {
  const els = document.querySelectorAll(".reveal");
  if (!els.length) return;
  if (!("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
  );
  els.forEach((el) => obs.observe(el));
}

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initComputationalField();
  initSpecularCards();
  initIndustrialInspector();
  initModals();
  initCommandDeck();
  initThreeCadLab();
  initReveal();
});
