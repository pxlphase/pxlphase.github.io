/* ==========================================================================
   pxlphase.github.io : Minimalist Ambient Field, Hero 3D CAD & Media Engine
   100% original code authored for Amin Rasti Pour (pxlphase)
   ========================================================================== */
import * as THREE from "/assets/vendor/three.module.min.js";
import { OrbitControls } from "/assets/vendor/OrbitControls.js";

function isLightMode() {
  return document.documentElement.getAttribute("data-theme") === "light";
}

/* ---------- 1. THEME PERSISTENCE ---------- */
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
      ? '<span class="dot is-warm" aria-hidden="true"></span>Light'
      : '<span class="dot" aria-hidden="true"></span>Dark';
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

/* ---------- 2. LIVE NUREMBERG LOCAL TIMECODE (EUROPE/BERLIN) ---------- */
function initNurembergClock() {
  const el = document.getElementById("nurembergClock");
  if (!el) return;

  function update() {
    try {
      const fmt = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Berlin",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZoneName: "short",
      });
      el.textContent = fmt.format(new Date());
    } catch (_) {
      el.textContent = "CET";
    }
  }
  update();
  setInterval(update, 30000);
}

/* ---------- 3. SUBTLE AMBIENT SPATIAL FIELD ---------- */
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
  const nodes = [];
  const reticles = [];
  const pulses = [];

  const TAGS = [
    "B-REP · SE(3)",
    "STEP · MANIFOLD",
    "FLUX · SD3.5",
    "SIGLIP2 · NF4",
    "60 HZ · UDP",
    "OPENCASCADE"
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
    nodes.length = 0;
    const count = Math.min(130, Math.max(65, Math.floor((w * h) / 11000)));
    for (let i = 0; i < count; i++) {
      nodes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.16,
        vy: -0.05 - Math.random() * 0.14,
        r: Math.random() > 0.72 ? 1.5 : 1.0,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function spawnReticle() {
    if (reticles.length >= 3 || w < 960) return;
    const onLeft = Math.random() > 0.5;
    const gutter = Math.max(64, (w - 1120) * 0.5);
    const x = onLeft
      ? Math.max(42, Math.random() * Math.min(170, gutter + 40))
      : w - Math.max(42, Math.random() * Math.min(170, gutter + 40));
    const y = 90 + Math.random() * (h - 180);

    reticles.push({
      x,
      y,
      w: 0,
      h: 0,
      tw: 56 + Math.random() * 42,
      th: 38 + Math.random() * 26,
      life: 0,
      maxLife: 340 + Math.random() * 140,
      tag: TAGS[Math.floor(Math.random() * TAGS.length)],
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

  window.addEventListener("click", (e) => {
    if (e.target.closest("a, button, .is-3d-stage, .cad-stage, .work-media, .archive-banner, .modal-backdrop, .site-header")) return;
    pulses.push({ x: e.clientX, y: e.clientY, r: 4, life: 48, maxLife: 48 });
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
    const dotBase = light ? "20, 22, 27" : "236, 233, 225";
    const optical = light ? "24, 122, 114" : "82, 209, 196";
    const warm = light ? "201, 82, 30" : "232, 122, 66";

    const pitch = 40;
    const cols = Math.ceil(w / pitch);
    const rows = Math.ceil(h / pitch);
    const radius = 230;

    for (let r = 0; r <= rows; r++) {
      const py = r * pitch;
      for (let c = 0; c <= cols; c++) {
        const px = c * pitch;
        if (mouse.active) {
          const dx = px - mouse.x;
          const dy = py - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < radius * radius) {
            const k = 1 - Math.sqrt(d2) / radius;
            const a = (light ? 0.09 : 0.08) + k * k * (light ? 0.24 : 0.34);
            ctx.fillStyle = `rgba(${optical}, ${a.toFixed(3)})`;
            ctx.fillRect(px - 0.9, py - 0.9, 1.8, 1.8);
            continue;
          }
        }
        ctx.fillStyle = `rgba(${dotBase}, ${light ? 0.08 : 0.075})`;
        ctx.fillRect(px - 0.6, py - 0.6, 1.2, 1.2);
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      n.x += n.vx + Math.sin(frame * 0.004 + n.phase) * 0.09;
      n.y += n.vy;
      if (n.y < -12) n.y = h + 12;
      if (n.x < -12) n.x = w + 12;
      if (n.x > w + 12) n.x = -12;

      let alpha = light ? 0.22 : 0.27;
      if (mouse.active) {
        const dx = n.x - mouse.x;
        const dy = n.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 185) {
          const k = 1 - dist / 185;
          alpha += k * 0.44;
          ctx.strokeStyle = `rgba(${optical}, ${(k * 0.26).toFixed(3)})`;
          ctx.lineWidth = 0.85;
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

    if (Math.random() < 0.008) spawnReticle();
    for (let i = reticles.length - 1; i >= 0; i--) {
      const b = reticles[i];
      b.life++;
      b.w += (b.tw - b.w) * 0.04;
      b.h += (b.th - b.h) * 0.04;
      const fade = Math.sin((b.life / b.maxLife) * Math.PI);
      const a = fade * (light ? 0.28 : 0.30);
      const w2 = b.w * 0.5, h2 = b.h * 0.5, s = 8;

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

      ctx.fillStyle = `rgba(${dotBase}, ${(fade * 0.42).toFixed(3)})`;
      ctx.font = '9.5px "IBM Plex Mono", monospace';
      ctx.textAlign = b.alignLeft ? "left" : "right";
      ctx.fillText(b.tag, b.alignLeft ? -w2 : w2, h2 + 13);
      ctx.restore();

      if (b.life >= b.maxLife) reticles.splice(i, 1);
    }

    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      p.r += 4.2;
      p.life--;
      const k = p.life / p.maxLife;
      ctx.strokeStyle = `rgba(${warm}, ${(k * 0.32).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
      if (p.life <= 0) pulses.splice(i, 1);
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

/* ---------- 4. LIGHTBOX & ON-DEMAND HD SIMULATION CAPTURE MODAL ---------- */
function initModals() {
  const lb = document.getElementById("pxlLightbox");
  const lbImg = document.getElementById("pxlLightboxImg");
  const lbCap = document.getElementById("pxlLightboxCap");
  const lbClose = document.getElementById("pxlLightboxClose");

  function openLightbox(src, cap, isCadInvert = false) {
    if (!lb || !lbImg || !src) return;
    lbImg.src = src;
    lbImg.alt = cap || "Visual specimen";
    lbImg.style.filter = isCadInvert && !isLightMode()
      ? "invert(0.93) hue-rotate(180deg) contrast(1.06)"
      : "none";
    lbImg.style.background = isCadInvert && !isLightMode() ? "#ffffff" : "transparent";
    if (lbCap) lbCap.textContent = cap || "";
    lb.classList.add("is-open");
  }

  function closeLightbox() {
    if (lb) lb.classList.remove("is-open");
  }

  if (lb) {
    document.querySelectorAll("[data-lightbox]").forEach((el) => {
      el.addEventListener("click", () => {
        openLightbox(
          el.getAttribute("data-lightbox"),
          el.getAttribute("data-caption") || "",
          el.hasAttribute("data-cad-invert")
        );
      });
    });
    lb.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
  }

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
          color: "e87a42",
          title: "0",
          byline: "0",
          portrait: "0",
        });
        iframe.src = `https://player.vimeo.com/video/${id}?${params.toString()}`;
        iframe.allow = "autoplay; fullscreen; picture-in-picture";
        iframe.allowFullscreen = true;
        iframe.title = title || "Live Capture";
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

/* ---------- 5. THREE.JS OPENCASCADE B-REP VIEWER (HERO LEAD & CASE STUDY) ---------- */
function initCadLab() {
  const container = document.getElementById("cadThreeStage");
  if (!container) return;

  const isHeroCompact = container.classList.contains("is-3d-stage");
  const captionEl = document.getElementById("cadStageCaption");
  const partBank = document.getElementById("cadPartBank");
  const wireToggle = document.getElementById("heroWireToggle");

  // Prevent HUD button clicks from initiating OrbitControls drag
  container.querySelectorAll(".hero-cad-bar").forEach((bar) => {
    bar.addEventListener("pointerdown", (e) => e.stopPropagation());
    bar.addEventListener("click", (e) => e.stopPropagation());
  });

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(isHeroCompact ? 30 : 32, 1, 0.1, 100);
  camera.position.set(2.45, 1.92, 2.55);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.enableZoom = !isHeroCompact;
  controls.minDistance = 1.9;
  controls.maxDistance = 5.8;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.85;

  scene.add(new THREE.HemisphereLight(0xf2f4f8, 0x1e2433, 1.08));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.58);
  keyLight.position.set(4.5, 6.2, 4.8);
  scene.add(keyLight);

  const tealFill = new THREE.DirectionalLight(0x52d1c4, 0.62);
  tealFill.position.set(-5.0, 2.2, -3.0);
  scene.add(tealFill);

  const warmRim = new THREE.DirectionalLight(0xe87a42, 0.45);
  warmRim.position.set(-2.4, -3.5, 4.2);
  scene.add(warmRim);

  let gridHelper = null;
  function buildGrid() {
    if (gridHelper) scene.remove(gridHelper);
    gridHelper = isLightMode()
      ? new THREE.GridHelper(3.8, 16, 0x9ea2ac, 0xd4d2c9)
      : new THREE.GridHelper(3.8, 16, 0x333c4f, 0x181d29);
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
  const shortLabels = ["Gear", "Coupling", "Manifold", "Heatsink", "Clevis"];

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
      color: shadeMode === "wire" ? 0x52d1c4 : light ? 0x17191f : 0xdbe2ef,
      transparent: true,
      opacity: shadeMode === "wire" ? 0.92 : light ? 0.72 : 0.46,
    });
    modelRoot.add(new THREE.LineSegments(edgeGeom, edgeMat));

    if (captionEl) {
      captionEl.textContent = isHeroCompact
        ? `ForgeCAD · ${spec.label.split("//")[0].trim()}`
        : `${spec.label}  ·  ${spec.meta}`;
    }
  }

  fetch("/assets/data/cad_specimens.json")
    .then((r) => r.json())
    .then((data) => {
      specimens = data;
      if (partBank) {
        partBank.innerHTML = "";
        const btnClass = isHeroCompact ? "hero-pill" : "detent";
        specimens.forEach((sp, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = btnClass + (i === 0 ? " is-active" : "");
          btn.textContent = shortLabels[i] || sp.label.split("//")[0].trim();
          btn.addEventListener("click", () => {
            activeIdx = i;
            partBank.querySelectorAll("button").forEach((b) => b.classList.remove("is-active"));
            btn.classList.add("is-active");
            buildSpecimenMesh(activeIdx);
          });
          partBank.appendChild(btn);
        });
      }
      buildSpecimenMesh(0);
    })
    .catch(() => {});

  if (wireToggle) {
    wireToggle.addEventListener("click", () => {
      shadeMode = shadeMode === "wire" ? "anodized" : "wire";
      wireToggle.classList.toggle("is-active", shadeMode === "wire");
      wireToggle.textContent = shadeMode === "wire" ? "Shaded" : "Wire";
      if (specimens.length) buildSpecimenMesh(activeIdx);
    });
  }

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
      if (v === "iso") targetCamPos = new THREE.Vector3(2.45, 1.92, 2.55);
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
    const w = Math.max(220, Math.floor(r.width));
    const h = Math.max(200, Math.floor(r.height));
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

/* ---------- 6. INSTANT & SCROLL REVEAL ---------- */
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
    { threshold: 0.05, rootMargin: "0px 0px -20px 0px" }
  );
  els.forEach((el) => obs.observe(el));

  window.addEventListener("hashchange", () => {
    const id = location.hash.slice(1);
    const target = id && document.getElementById(id);
    if (target && target.classList.contains("reveal")) target.classList.add("is-visible");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initNurembergClock();
  initAmbientField();
  initModals();
  initCadLab();
  initReveal();
});
