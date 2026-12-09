/* pxlphase.github.io — Kuhlmann Vernier Drafting Rulers + Three.js WebGL Studio + Sticky Exhibition Engine */
import * as THREE from "/assets/vendor/three.module.min.js";
import { OrbitControls } from "/assets/vendor/OrbitControls.js";

function isDark() {
  return document.documentElement.getAttribute("data-theme") === "dark";
}

/* ---------- 1. LIVE KUHLMANN MILLIMETER VERNIER RULERS ---------- */
function initDraftingRulers() {
  const vx = document.getElementById("vernierX");
  const vy = document.getElementById("vernierY");
  const coord = document.getElementById("railCoord");
  if (!vx && !vy) return;

  let tx = 280, ty = 180;
  let cx = 280, cy = 180;

  window.addEventListener("pointermove", (e) => {
    tx = e.clientX;
    ty = e.clientY;
  }, { passive: true });

  function tick() {
    cx += (tx - cx) * 0.22;
    cy += (ty - cy) * 0.22;
    if (vx) vx.style.left = `${Math.max(0, cx - 34).toFixed(1)}px`;
    if (vy) vy.style.top = `${Math.max(0, cy).toFixed(1)}px`;
    if (coord) {
      const mmX = Math.round(cx * 0.264);
      const mmY = Math.round((cy + window.scrollY) * 0.264);
      coord.textContent = `X ${String(mmX).padStart(3, "0")} · Y ${String(mmY).padStart(4, "0")} MM`;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* ---------- 2. THEME SWITCH & DARKROOM LIGHTBOX ---------- */
let openLightboxFn = () => {};

function initThemeAndLightbox() {
  const saved = localStorage.getItem("pxl_theme");
  if (saved === "dark" || saved === "light") {
    document.documentElement.setAttribute("data-theme", saved);
  }

  const toggle = document.getElementById("themeToggle");
  function syncLabel() {
    if (!toggle) return;
    toggle.innerHTML = isDark()
      ? '<span class="dot dot-orange"></span>Atelier Dark'
      : '<span class="dot dot-green"></span>Paper Light';
  }
  syncLabel();

  if (toggle) {
    toggle.addEventListener("click", () => {
      const next = isDark() ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("pxl_theme", next);
      syncLabel();
      window.dispatchEvent(new CustomEvent("pxl-theme-change"));
    });
  }

  const lb = document.getElementById("pxlLightbox");
  const lbImg = document.getElementById("pxlLightboxImg");
  const lbCap = document.getElementById("pxlLightboxCap");

  openLightboxFn = (src, cap) => {
    if (!lb || !lbImg || !src) return;
    lbImg.src = src;
    if (lbCap) lbCap.textContent = cap || "";
    lb.classList.add("is-open");
  };

  if (lb && lbImg) {
    document.querySelectorAll("[data-lightbox]").forEach((el) => {
      el.addEventListener("click", () => {
        const src = el.getAttribute("data-lightbox") || (el.querySelector("img") && el.querySelector("img").src);
        const cap = el.getAttribute("data-caption") || "";
        openLightboxFn(src, cap);
      });
    });
    lb.addEventListener("click", () => lb.classList.remove("is-open"));
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") lb.classList.remove("is-open");
    });
  }
}

/* ---------- 3. STICKY MUSEUM EXHIBITION CATALOG (ZERO DUPLICATION) ---------- */
const EXHIBITION_FOLIOS = {
  cad: {
    code: "FOLIO 01 // AUTONOMOUS 3D B-REP CAD",
    plates: [
      { src: "/assets/media/sf_xray_crankshaft.png", cap: "Sphere Forge #1 · Part 04 Three-Throw Crankshaft in V6 Context (0.913)", multiply: true },
      { src: "/assets/media/sf_part_pump.png", cap: "Sphere Forge #1 · Part 08 Hydraulic Pump Main Body — 152 Faces (0.937)", multiply: true },
      { src: "/assets/media/sf_part_v6block.png", cap: "Sphere Forge #1 · Part 09 V6 Engine Block — 180 Faces (0.844)", multiply: true },
    ],
  },
  seeing: {
    code: "FOLIO 02 // SEEING MACHINES PROCEDURAL CORPUS (346 FRAMES)",
    plates: [
      { src: "/assets/media/gen_02_filament.jpg", cap: "Specimen 01/06 · Crystalline Particle Filament Solver (TouchDesigner / GLSL)" },
      { src: "/assets/media/gen_05_cellular.jpg", cap: "Specimen 02/06 · Voronoi & Cellular Reaction-Diffusion Surface Relief" },
      { src: "/assets/media/gen_04_matrix.png", cap: "Specimen 03/06 · Discrete Sub-Grid Algorithmic Pixel Matrix" },
      { src: "/assets/media/gen_06_interference.jpg", cap: "Specimen 04/06 · Radial Feedback Interference Displacement" },
      { src: "/assets/media/gen_01_fluid.jpg", cap: "Specimen 05/06 · Multi-Phase 2D Fluid Chromatography Solver" },
      { src: "/assets/media/gen_03_rings.jpg", cap: "Specimen 06/06 · Parametric Concentric Spectral Cylinders" },
    ],
  },
  hardware: {
    code: "FOLIO 03 // CLINICAL & INDUSTRIAL HARDWARE DESIGN (PARTO MEDICAL & ARCH)",
    plates: [
      { src: "/assets/media/id_lamp_studio_dark.jpg", cap: "Parto Medical · Infrared Therapy Lamp — Matte Obsidian Chassis & Emitter" },
      { src: "/assets/media/id_lamp_head_closeup.jpg", cap: "Parto Medical · Articulated Optical Emitter Housing (KeyShot / Rhino)" },
      { src: "/assets/media/id_lamp_cad_exploded.jpg", cap: "Parto Medical · Exploded Mechanical CAD Wireframe & Tolerances", multiply: true },
      { src: "/assets/media/id_hydrocollator_solo.jpg", cap: "Parto Medical · Clinical Hydrocollator Hot-Pack Enclosure Redesign" },
      { src: "/assets/media/id_urban_bench.jpg", cap: "Tabriz Urban Architecture · Slatted Timber & Precast Concrete Bench" },
    ],
  },
  fluid: {
    code: "FOLIO 04 // REAL-TIME SPATIAL INTERACTION & FLUID SHADERS",
    plates: [
      { src: "/assets/media/fluid_pearl.jpg", cap: "Fluid Canvas · Real-Time Webcam Hand-Tracked Champagne-Pearl Silk Solver" },
      { src: "/assets/media/fluid_molten.jpg", cap: "Fluid Canvas · Molten Vermilion-Slate Velocity Advection Study" },
      { src: "/assets/media/fluid_obsidian.jpg", cap: "Fluid Canvas · Obsidian & Oxide Metallic Displacement Field" },
    ],
  },
  diffusion: {
    code: "FOLIO 05 // TH NÜRNBERG DIFFUSION CONDITIONING RESEARCH",
    monograph: true,
    plates: [{ src: "", cap: "Private TH Nürnberg Research Repo · Calibrated OWLv2 + VLM Judge (κ = 0.88)" }],
  },
};

function initExhibitionCatalog() {
  const entries = document.querySelectorAll(".ex-entry[data-folio]");
  const stageImg = document.getElementById("exStageImg");
  const stageMono = document.getElementById("exStageMonograph");
  const stageCode = document.getElementById("exStageCode");
  const stageCounter = document.getElementById("exStageCounter");
  const stageCap = document.getElementById("exStageCaption");
  const prevBtn = document.getElementById("exPrevBtn");
  const nextBtn = document.getElementById("exNextBtn");
  const expandBtn = document.getElementById("exExpandBtn");
  const stageFrame = document.getElementById("exStageFrame");

  if (!entries.length || !stageImg) return;

  let activeKey = "cad";
  let plateIdx = 0;

  function renderStage(animate = true) {
    const folio = EXHIBITION_FOLIOS[activeKey];
    if (!folio) return;
    const total = folio.plates.length;
    plateIdx = ((plateIdx % total) + total) % total;
    const plate = folio.plates[plateIdx];

    if (stageCode) stageCode.textContent = folio.code;
    if (stageCounter) stageCounter.textContent = `${String(plateIdx + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
    if (stageCap) stageCap.textContent = plate.cap;

    if (folio.monograph) {
      stageImg.style.display = "none";
      if (stageMono) stageMono.style.display = "grid";
      if (expandBtn) expandBtn.style.display = "none";
      return;
    }

    if (stageMono) stageMono.style.display = "none";
    stageImg.style.display = "block";
    if (expandBtn) expandBtn.style.display = "inline-flex";

    const applySrc = () => {
      stageImg.src = plate.src;
      stageImg.alt = plate.cap;
      stageImg.classList.toggle("is-multiply", Boolean(plate.multiply));
      requestAnimationFrame(() => stageImg.classList.remove("is-switching"));
    };

    if (animate && stageImg.getAttribute("src") !== plate.src) {
      stageImg.classList.add("is-switching");
      setTimeout(applySrc, 110);
    } else {
      applySrc();
    }
  }

  function selectFolio(key) {
    if (activeKey === key) return;
    activeKey = key;
    plateIdx = 0;
    entries.forEach((el) => el.classList.toggle("is-selected", el.getAttribute("data-folio") === key));
    renderStage(true);
  }

  entries.forEach((el) => {
    const key = el.getAttribute("data-folio");
    el.addEventListener("mouseenter", () => selectFolio(key));
    el.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      selectFolio(key);
    });
  });

  if (prevBtn) prevBtn.addEventListener("click", (e) => { e.stopPropagation(); plateIdx--; renderStage(true); });
  if (nextBtn) nextBtn.addEventListener("click", (e) => { e.stopPropagation(); plateIdx++; renderStage(true); });
  if (expandBtn) {
    expandBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const p = EXHIBITION_FOLIOS[activeKey].plates[plateIdx];
      if (p && p.src) openLightboxFn(p.src, p.cap);
    });
  }
  if (stageFrame) {
    stageFrame.addEventListener("click", () => {
      const f = EXHIBITION_FOLIOS[activeKey];
      if (f.monograph) return;
      const p = f.plates[plateIdx];
      if (p && p.src) openLightboxFn(p.src, p.cap);
    });
  }

  renderStage(false);
}

/* ---------- 4. THREE.JS WEBGL B-REP CAD STUDIO WITH POINTER PARALLAX ---------- */
function initThreeCadStudio() {
  const container = document.getElementById("cadThreeStage");
  if (!container) return;

  const captionEl = document.getElementById("cadStageCaption");
  const partBank = document.getElementById("cadPartBank");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 100);
  camera.position.set(2.55, 2.0, 2.65);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.minDistance = 2.0;
  controls.maxDistance = 6.2;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.05;

  const hemiLight = new THREE.HemisphereLight(0xfcfbf7, 0x99968d, 1.08);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
  keyLight.position.set(4.5, 6.2, 5.0);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xeae6dc, 0.58);
  fillLight.position.set(-5.0, 2.0, -3.5);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xdc4b24, 0.28);
  rimLight.position.set(-2.5, -4.0, 4.0);
  scene.add(rimLight);

  let gridHelper = new THREE.GridHelper(3.6, 16, 0x9e9b93, 0xd4d1c8);
  gridHelper.position.y = -1.04;
  scene.add(gridHelper);

  const modelRoot = new THREE.Group();
  scene.add(modelRoot);

  let specimens = [];
  let activeIdx = 0;
  let shadeMode = "clay";
  let targetCamPos = null;
  let hoverTiltX = 0, hoverTiltY = 0;

  container.addEventListener("pointermove", (e) => {
    const r = container.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    hoverTiltY = nx * 0.14;
    hoverTiltX = ny * 0.09;
  }, { passive: true });
  container.addEventListener("pointerleave", () => { hoverTiltX = 0; hoverTiltY = 0; });

  const shortLabels = ["Gear", "Coupling", "Manifold", "Heatsink", "Clevis"];

  function syncThemeColors() {
    scene.remove(gridHelper);
    gridHelper = isDark()
      ? new THREE.GridHelper(3.6, 16, 0x4b4f58, 0x262930)
      : new THREE.GridHelper(3.6, 16, 0x9e9b93, 0xd4d1c8);
    gridHelper.position.y = -1.04;
    scene.add(gridHelper);
    if (specimens.length) buildSpecimenMesh(activeIdx);
  }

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

    const dark = isDark();

    if (shadeMode !== "wire") {
      const solidMat =
        shadeMode === "anodized"
          ? new THREE.MeshStandardMaterial({
              color: dark ? 0x353941 : 0xd0cec6,
              metalness: 0.65,
              roughness: 0.34,
              polygonOffset: true,
              polygonOffsetFactor: 1,
              polygonOffsetUnits: 1,
            })
          : new THREE.MeshStandardMaterial({
              color: dark ? 0x262930 : 0xeae7de,
              metalness: 0.06,
              roughness: 0.72,
              polygonOffset: true,
              polygonOffsetFactor: 1,
              polygonOffsetUnits: 1,
            });
      modelRoot.add(new THREE.Mesh(geom, solidMat));
    }

    const edgeGeom = new THREE.EdgesGeometry(geom, 24);
    const edgeMat = new THREE.LineBasicMaterial({
      color: shadeMode === "wire" ? 0xdc4b24 : dark ? 0xeae8e1 : 0x151618,
      transparent: true,
      opacity: shadeMode === "wire" ? 0.92 : 0.8,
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
      shadeMode = btn.getAttribute("data-cad-shade") || "clay";
      document.querySelectorAll("[data-cad-shade]").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      if (specimens.length) buildSpecimenMesh(activeIdx);
    });
  });

  document.querySelectorAll("[data-cad-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      controls.autoRotate = false;
      const v = btn.getAttribute("data-cad-view");
      if (v === "iso") targetCamPos = new THREE.Vector3(2.55, 2.0, 2.65);
      if (v === "top") targetCamPos = new THREE.Vector3(0.01, 3.85, 0.01);
      if (v === "front") targetCamPos = new THREE.Vector3(0.0, 0.22, 3.75);
      if (v === "right") targetCamPos = new THREE.Vector3(3.75, 0.22, 0.0);
    });
  });

  controls.addEventListener("start", () => {
    targetCamPos = null;
    controls.autoRotate = false;
  });

  window.addEventListener("pxl-theme-change", syncThemeColors);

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
    modelRoot.rotation.x += (hoverTiltX - modelRoot.rotation.x) * 0.06;
    modelRoot.rotation.y += (hoverTiltY - modelRoot.rotation.y) * 0.06;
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

document.addEventListener("DOMContentLoaded", () => {
  initDraftingRulers();
  initThemeAndLightbox();
  initExhibitionCatalog();
  initThreeCadStudio();
});
