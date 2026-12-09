/* ==========================================================================
   pxlphase.github.io — Obsidian Computational Atelier Interactive Engines
   1. Calm Living Spatial Field Canvas (evolved from Seeing Machines)
   2. Studio Three.js OpenCascade B-Rep Lab (vendored local Three.js, orbit-only)
   3. Click-Only Multi-Plate Galleries & Darkroom Lightbox (zero hover hijack)
   4. Zero-Lag High-Res Vimeo Cinema Modal (on-demand iframe mount/teardown)
   5. Theme Persistence (Dark Default) & Single-Fire Scroll Reveal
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
    if (isLightMode()) {
      toggle.innerHTML = '<span class="status-dot thermal" aria-hidden="true"></span>Light';
    } else {
      toggle.innerHTML = '<span class="status-dot optical" aria-hidden="true"></span>Obsidian';
    }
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

/* ---------- 2. LIVING AMBIENT SPATIAL FIELD CANVAS ---------- */
function initAmbientField() {
  const canvas = document.getElementById("ambientField");
  if (!canvas) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1;
  let running = true;
  let frame = 0;

  const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };
  const NODES = [];
  const RETICLES = [];
  const PULSES = [];

  const TELEMETRY_TAGS = [
    "B-REP · SE(3)",
    "ICP-24 · 95.5%",
    "κ = 0.88",
    "SIGLIP2 · NF4",
    "P@5 · 0.31",
    "60 HZ · UDP",
    "STEP · MANIFOLD",
    "FLUX · SD3.5"
  ];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seedNodes() {
    NODES.length = 0;
    const count = Math.min(95, Math.max(48, Math.floor((w * h) / 15500)));
    for (let i = 0; i < count; i++) {
      NODES.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.14,
        vy: -0.04 - Math.random() * 0.12,
        r: Math.random() > 0.78 ? 1.4 : 0.9,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function spawnReticle() {
    if (RETICLES.length >= 3 || w < 900) return;
    // Keep telemetry reticles strictly in calm peripheral margins away from body prose
    const onLeft = Math.random() > 0.5;
    const margin = Math.max(70, (w - 1240) * 0.5);
    const x = onLeft
      ? Math.max(44, Math.random() * Math.min(180, margin + 60))
      : w - Math.max(44, Math.random() * Math.min(180, margin + 60));
    const y = 90 + Math.random() * (h - 180);

    RETICLES.push({
      x,
      y,
      w: 0,
      h: 0,
      tw: 54 + Math.random() * 44,
      th: 36 + Math.random() * 28,
      life: 0,
      maxLife: 340 + Math.random() * 140,
      tag: TELEMETRY_TAGS[Math.floor(Math.random() * TELEMETRY_TAGS.length)],
      alignLeft: onLeft,
    });
  }

  window.addEventListener("resize", () => {
    resize();
    seedNodes();
  }, { passive: true });

  window.addEventListener("pointermove", (e) => {
    mouse.tx = e.clientX;
    mouse.ty = e.clientY;
    mouse.active = true;
  }, { passive: true });

  window.addEventListener("pointerleave", () => {
    mouse.active = false;
  });

  // Gentle telemetry pulse only when clicking calm empty canvas background
  window.addEventListener("click", (e) => {
    if (e.target.closest("a, button, .glass-card, .modal-backdrop, .site-header, .cad-viewport-col")) return;
    PULSES.push({ x: e.clientX, y: e.clientY, r: 4, life: 42, maxLife: 42 });
  });

  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    if (running) requestAnimationFrame(tick);
  });

  resize();
  seedNodes();

  function tick() {
    if (!running) return;
    frame++;
    ctx.clearRect(0, 0, w, h);

    if (mouse.active) {
      if (mouse.x < -1000) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
      mouse.x += (mouse.tx - mouse.x) * 0.09;
      mouse.y += (mouse.ty - mouse.y) * 0.09;
    }

    const light = isLightMode();
    const dotBase = light ? "18, 20, 26" : "239, 236, 228";
    const optical = light ? "23, 123, 115" : "79, 209, 197";
    const thermal = light ? "212, 77, 29" : "232, 106, 51";

    // 1. Subtle architectural 40px dot-lattice illuminated gently around cursor
    const pitch = 40;
    const cols = Math.ceil(w / pitch);
    const rows = Math.ceil(h / pitch);
    const radius = 210;

    for (let r = 0; r <= rows; r++) {
      const py = r * pitch;
      for (let c = 0; c <= cols; c++) {
        const px = c * pitch;
        let alpha = light ? 0.05 : 0.042;
        if (mouse.active) {
          const dx = px - mouse.x;
          const dy = py - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < radius * radius) {
            const k = 1 - Math.sqrt(d2) / radius;
            alpha += k * k * (light ? 0.16 : 0.22);
            ctx.fillStyle = `rgba(${optical}, ${alpha.toFixed(3)})`;
            ctx.fillRect(px - 0.75, py - 0.75, 1.5, 1.5);
            continue;
          }
        }
        ctx.fillStyle = `rgba(${dotBase}, ${alpha.toFixed(3)})`;
        ctx.fillRect(px - 0.5, py - 0.5, 1, 1);
      }
    }

    // 2. Calm drifting spatial nodes + delicate cursor-local proximity hairlines
    for (let i = 0; i < NODES.length; i++) {
      const n = NODES[i];
      n.x += n.vx + Math.sin(frame * 0.004 + n.phase) * 0.08;
      n.y += n.vy;
      if (n.y < -12) n.y = h + 12;
      if (n.x < -12) n.x = w + 12;
      if (n.x > w + 12) n.x = -12;

      let alpha = light ? 0.14 : 0.16;
      if (mouse.active) {
        const dx = n.x - mouse.x;
        const dy = n.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 170) {
          const k = 1 - dist / 170;
          alpha += k * 0.34;
          ctx.strokeStyle = `rgba(${optical}, ${(k * 0.16).toFixed(3)})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }

      ctx.fillStyle = `rgba(${dotBase}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Faint outer-margin spatial reticles (restrained Seeing Machines signature)
    if (Math.random() < 0.0065) spawnReticle();
    for (let i = RETICLES.length - 1; i >= 0; i--) {
      const b = RETICLES[i];
      b.life++;
      b.w += (b.tw - b.w) * 0.04;
      b.h += (b.th - b.h) * 0.04;
      const fade = Math.sin((b.life / b.maxLife) * Math.PI);
      const a = fade * (light ? 0.22 : 0.20);
      const w2 = b.w * 0.5, h2 = b.h * 0.5, s = 7;

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.strokeStyle = `rgba(${optical}, ${a.toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-w2, -h2 + s); ctx.lineTo(-w2, -h2); ctx.lineTo(-w2 + s, -h2);
      ctx.moveTo(w2 - s, -h2); ctx.lineTo(w2, -h2); ctx.lineTo(w2, -h2 + s);
      ctx.moveTo(w2, h2 - s); ctx.lineTo(w2, h2); ctx.lineTo(w2 - s, h2);
      ctx.moveTo(-w2 + s, h2); ctx.lineTo(-w2, h2); ctx.lineTo(-w2, h2 - s);
      ctx.stroke();

      ctx.fillStyle = `rgba(${dotBase}, ${(fade * 0.34).toFixed(3)})`;
      ctx.font = '9.5px "IBM Plex Mono", monospace';
      ctx.textAlign = b.alignLeft ? "left" : "right";
      ctx.fillText(b.tag, b.alignLeft ? -w2 : w2, h2 + 13);
      ctx.restore();

      if (b.life >= b.maxLife) RETICLES.splice(i, 1);
    }

    // 4. Calm background click pulses
    for (let i = PULSES.length - 1; i >= 0; i--) {
      const p = PULSES[i];
      p.r += 3.8;
      p.life--;
      const k = p.life / p.maxLife;
      ctx.strokeStyle = `rgba(${thermal}, ${(k * 0.24).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
      if (p.life <= 0) PULSES.splice(i, 1);
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

/* ---------- 3. DARKROOM LIGHTBOX & CLICK-ONLY HARDWARE GALLERY ---------- */
let openLightboxFn = () => {};

function initLightboxAndGalleries() {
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
        const src = el.getAttribute("data-lightbox");
        const cap = el.getAttribute("data-caption") || "";
        const inv = el.hasAttribute("data-cad-invert");
        openLightboxFn(src, cap, inv);
      });
    });

    lb.addEventListener("click", (e) => {
      if (e.target === lb) closeLightbox();
    });
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeLightbox();
    });
  }

  // Click-only Parto Medical Hardware Plate Switcher (zero hover hijacking)
  const hwStage = document.getElementById("hwMainStage");
  const hwImg = document.getElementById("hwMainImg");
  const hwCap = document.getElementById("hwMainCap");
  const hwThumbs = document.querySelectorAll(".hw-thumb[data-hw-src]");

  if (hwStage && hwImg && hwThumbs.length) {
    let activeSrc = hwImg.getAttribute("src");
    let activeCap = hwCap ? hwCap.textContent : "";
    let activeInvert = false;

    hwThumbs.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextSrc = btn.getAttribute("data-hw-src");
        const nextCap = btn.getAttribute("data-hw-cap") || "";
        const nextInv = btn.hasAttribute("data-hw-invert");
        if (!nextSrc) return;

        hwThumbs.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");

        activeSrc = nextSrc;
        activeCap = nextCap;
        activeInvert = nextInv;

        hwImg.style.opacity = "0";
        setTimeout(() => {
          hwImg.src = nextSrc;
          hwImg.alt = nextCap;
          hwImg.classList.toggle("is-cad-invert", nextInv);
          if (hwCap) hwCap.textContent = nextCap;
          hwImg.style.opacity = "1";
        }, 120);
      });
    });

    hwStage.addEventListener("click", () => {
      openLightboxFn(activeSrc, activeCap, activeInvert);
    });
  }
}

/* ---------- 4. ZERO-LAG HIGH-RES VIMEO CINEMA MODAL ---------- */
function initVimeoCinema() {
  const modal = document.getElementById("cinemaModal");
  const embedBox = document.getElementById("cinemaEmbedBox");
  const titleEl = document.getElementById("cinemaTitle");
  const closeBtn = document.getElementById("cinemaClose");
  if (!modal || !embedBox) return;

  function openReel(vimeoId, hash, title, portrait) {
    if (!vimeoId) return;
    embedBox.innerHTML = "";
    embedBox.classList.toggle("is-portrait", portrait);

    const iframe = document.createElement("iframe");
    const params = new URLSearchParams({
      h: hash || "",
      autoplay: "1",
      dnt: "1",
      color: "e86a33",
      title: "0",
      byline: "0",
      portrait: "0",
    });
    iframe.src = `https://player.vimeo.com/video/${vimeoId}?${params.toString()}`;
    iframe.allow = "autoplay; fullscreen; picture-in-picture";
    iframe.allowFullscreen = true;
    iframe.title = title || "Vimeo Motion Reel";
    embedBox.appendChild(iframe);

    if (titleEl) titleEl.textContent = title || "";
    modal.classList.add("is-open");
  }

  function closeReel() {
    modal.classList.remove("is-open");
    embedBox.innerHTML = "";
  }

  document.querySelectorAll("[data-vimeo-id]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const id = trigger.getAttribute("data-vimeo-id");
      const hash = trigger.getAttribute("data-vimeo-hash") || "";
      const title = trigger.getAttribute("data-vimeo-title") || "";
      const portrait = trigger.getAttribute("data-vimeo-ratio") === "portrait";
      openReel(id, hash, title, portrait);
    });
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeReel();
  });
  if (closeBtn) closeBtn.addEventListener("click", closeReel);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("is-open")) closeReel();
  });
}

/* ---------- 5. STUDIO THREE.JS OPENCASCADE B-REP LAB (ORBIT-ONLY) ---------- */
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

  // Obsidian studio 3-point hardware lighting (key + optical teal fill + thermal amber rim)
  const hemiLight = new THREE.HemisphereLight(0xf2f4f8, 0x1e2433, 1.05);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
  keyLight.position.set(4.5, 6.2, 4.8);
  scene.add(keyLight);

  const tealFill = new THREE.DirectionalLight(0x4fd1c5, 0.58);
  tealFill.position.set(-5.0, 2.2, -3.0);
  scene.add(tealFill);

  const amberRim = new THREE.DirectionalLight(0xe86a33, 0.42);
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

/* ---------- 6. SINGLE-FIRE REVEAL ---------- */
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
  initAmbientField();
  initLightboxAndGalleries();
  initVimeoCinema();
  initThreeCadLab();
  initReveal();
});
