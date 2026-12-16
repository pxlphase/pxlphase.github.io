/* ==========================================================================
   pxlphase.github.io : Spatial 3D WebGL Director, Kinematics & UI Engine
   100% original code authored for Amin Rasti Pour (pxlphase)
   ========================================================================== */
import * as THREE from "/assets/vendor/three.module.min.js";
import { OrbitControls } from "/assets/vendor/OrbitControls.js";
import {
  buildBRepGeometry,
  sampleSurfacePointCloud,
  createBRepStippleMaterial,
  createMorphCloudMaterial,
  createPainterlyWashMaterial,
} from "/assets/js/spatial-shaders.js?v=202709";

const REDUCED_MOTION =
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function isLightMode() {
  return document.documentElement.getAttribute("data-theme") !== "dark";
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/* ---------- 1. THEME & VERTICAL SPINE SWITCHES (LIGHT GALLERY DEFAULT) ---------- */
function initTheme() {
  const saved = localStorage.getItem("pxl_theme_gallery_2027");
  const initial = saved === "dark" || saved === "light" ? saved : "light";
  document.documentElement.setAttribute("data-theme", initial);

  function syncButtons() {
    const mode = isLightMode() ? "light" : "dark";
    document.querySelectorAll("[data-theme-set]").forEach((btn) => {
      const active = btn.getAttribute("data-theme-set") === mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function applyTheme(next) {
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("pxl_theme_gallery_2027", next);
    syncButtons();
    window.dispatchEvent(new CustomEvent("pxl-theme-change"));
  }

  document.querySelectorAll("[data-theme-set]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-theme-set");
      if (target === "light" || target === "dark") applyTheme(target);
    });
  });

  syncButtons();
}

/* ---------- 2. LIVE NUREMBERG TELEMETRY CLOCK (EUROPE/BERLIN) ---------- */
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
  setInterval(update, 15000);
}

/* ---------- 3. FULL-VIEWPORT UNBOXED GLSL + 18K-PARTICLE B-REP DIRECTOR ---------- */
function initSpatialStage() {
  const stageEl = document.getElementById("spatialStage");
  if (!stageEl) return;

  const orbitZone = document.getElementById("heroOrbitZone");
  const partBank = document.getElementById("cadPartBank");
  const captionEl = document.getElementById("cadStageCaption");
  const teleSpecEl = document.getElementById("activeSpecimenReadout");
  const modeButtons = Array.from(document.querySelectorAll("[data-render-mode]"));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.set(0, 0, 4.45);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch (_) {
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  stageEl.appendChild(renderer.domElement);

  // Full-viewport painterly oil-wash backdrop quad
  const washMat = createPainterlyWashMaterial();
  washMat.uniforms.uLightMode.value = isLightMode() ? 1.0 : 0.0;
  washMat.uniforms.uAspect.value = window.innerWidth / Math.max(1, window.innerHeight);
  const washQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), washMat);
  washQuad.frustumCulled = false;
  washQuad.renderOrder = -10;
  scene.add(washQuad);

  const sculptureRoot = new THREE.Group();
  scene.add(sculptureRoot);

  const tiltGroup = new THREE.Group();
  tiltGroup.rotation.set(0.42, -0.52, 0.08);
  sculptureRoot.add(tiltGroup);

  // Subtle architectural blush-rose measurement ring around the painted B-Rep sculpture
  const ringPts = [];
  const RING_SEG = 96;
  for (let i = 0; i <= RING_SEG; i++) {
    const a = (i / RING_SEG) * Math.PI * 2;
    ringPts.push(new THREE.Vector3(Math.cos(a) * 1.18, -0.52, Math.sin(a) * 1.18));
  }
  const ringGeom = new THREE.BufferGeometry().setFromPoints(ringPts);
  const ringMat = new THREE.LineBasicMaterial({
    color: isLightMode() ? 0xd99288 : 0xc4877e,
    transparent: true,
    opacity: 0.42,
  });
  const measureRing = new THREE.Line(ringGeom, ringMat);
  tiltGroup.add(measureRing);

  const solidMat = createBRepStippleMaterial();
  solidMat.uniforms.uLightMode.value = isLightMode() ? 1.0 : 0.0;

  const edgeMat = new THREE.LineBasicMaterial({
    color: isLightMode() ? 0x1e252e : 0xe8e4db,
    transparent: true,
    opacity: 0.36,
  });

  const POINT_COUNT = 18000;
  const cloudMat = createMorphCloudMaterial(dpr);
  cloudMat.uniforms.uLightMode.value = isLightMode() ? 1.0 : 0.0;

  let solidMesh = null;
  let edgeSegments = null;
  let pointCloud = null;
  let cloudGeom = null;

  const compiled = [];
  const shortNames = ["Gear", "Coupling", "Manifold", "Heatsink", "Clevis"];
  let activeIdx = 0;
  let renderMode = "solid"; // Explicit user-selected shading mode (smoothly interpolated)

  // Weighted morph animation & calm autonomous specimen cycle
  let morphActive = false;
  let morphStart = 0;
  const MORPH_DURATION = 1650;
  let swappedMidpoint = false;
  let pendingIdx = 0;
  let lastAutoMorphAt = performance.now();
  let lastManualPickAt = 0;

  // Intro convergence animation on initial arrival
  let introStart = performance.now();

  // Interactive orbit state (dragging orbits smoothly; hovering never snaps shading modes)
  let isDragging = false;
  let lastPtrX = 0;
  let lastPtrY = 0;
  let rotY = -0.52;
  let rotX = 0.42;
  let velY = 0;
  let velX = 0;

  const pointerNDC = new THREE.Vector2(99, 99);
  let targetParallaxX = 0;
  let targetParallaxY = 0;
  let curParallaxX = 0;
  let curParallaxY = 0;
  const raycaster = new THREE.Raycaster();
  const hitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const worldHit = new THREE.Vector3();

  // Smoothly interpolated material states (zero 1-frame snapping)
  let curEdgeOpacity = isLightMode() ? 0.34 : 0.30;
  const curEdgeColor = new THREE.Color(isLightMode() ? 0x1e252e : 0xe8e4db);
  const targetEdgeColor = new THREE.Color(isLightMode() ? 0x1e252e : 0xe8e4db);
  let curRingOpacity = isLightMode() ? 0.40 : 0.28;
  const targetRingColor = new THREE.Color(isLightMode() ? 0xd99288 : 0xc4877e);

  function setActiveRenderMode(nextMode) {
    if (nextMode !== "solid" && nextMode !== "wire" && nextMode !== "cloud") return;
    renderMode = nextMode;
    modeButtons.forEach((btn) => {
      const active = btn.getAttribute("data-render-mode") === renderMode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-render-mode");
      if (target) {
        lastManualPickAt = performance.now();
        setActiveRenderMode(target);
      }
    });
  });
  setActiveRenderMode("solid");

  function syncPartTabs(idx) {
    if (!partBank) return;
    const btns = partBank.querySelectorAll(".spec-tab");
    btns.forEach((b, bi) => b.classList.toggle("is-active", bi === idx));
  }

  function mountSolidAndEdges(idx) {
    if (solidMesh) tiltGroup.remove(solidMesh);
    if (edgeSegments) tiltGroup.remove(edgeSegments);
    const entry = compiled[idx];
    if (!entry) return;
    solidMesh = new THREE.Mesh(entry.geom, solidMat);
    edgeSegments = new THREE.LineSegments(entry.edgeGeom, edgeMat);
    tiltGroup.add(solidMesh);
    tiltGroup.add(edgeSegments);
  }

  function updateReadouts(idx) {
    const entry = compiled[idx];
    if (!entry) return;
    const cleanName = entry.label.split("//")[0].trim();
    if (captionEl) {
      captionEl.innerHTML = `<strong>${entry.label}</strong> · ${entry.meta}`;
    }
    if (teleSpecEl) {
      teleSpecEl.textContent = `B-REP // ${cleanName}`;
    }
  }

  function triggerMorph(nextIdx) {
    if (!compiled[nextIdx] || !cloudGeom) return;
    if (nextIdx === activeIdx && !morphActive) return;

    // Snapshot current interpolated positions as the new "from" state
    const curT = cloudMat.uniforms.uMorph.value;
    const smoothT = curT * curT * (3 - 2 * curT);
    const fromPos = cloudGeom.getAttribute("position").array;
    const toPos = cloudGeom.getAttribute("aPosTo").array;
    const fromNorm = cloudGeom.getAttribute("aNormFrom").array;
    const toNorm = cloudGeom.getAttribute("aNormTo").array;

    for (let i = 0; i < fromPos.length; i++) {
      fromPos[i] = fromPos[i] + (toPos[i] - fromPos[i]) * smoothT;
      fromNorm[i] = fromNorm[i] + (toNorm[i] - fromNorm[i]) * smoothT;
    }

    const nextCloud = compiled[nextIdx].cloud;
    toPos.set(nextCloud.positions);
    toNorm.set(nextCloud.normals);

    cloudGeom.getAttribute("position").needsUpdate = true;
    cloudGeom.getAttribute("aPosTo").needsUpdate = true;
    cloudGeom.getAttribute("aNormFrom").needsUpdate = true;
    cloudGeom.getAttribute("aNormTo").needsUpdate = true;

    activeIdx = nextIdx;
    pendingIdx = nextIdx;
    morphActive = true;
    swappedMidpoint = false;
    morphStart = performance.now();
    cloudMat.uniforms.uMorph.value = 0;
    cloudMat.uniforms.uDispersion.value = 1.0;

    updateReadouts(nextIdx);
  }

  fetch("/assets/data/cad_specimens.json")
    .then((r) => r.json())
    .then((data) => {
      data.forEach((sp, i) => {
        const built = buildBRepGeometry(sp);
        const cloud = sampleSurfacePointCloud(built.pos, built.indices, POINT_COUNT, 2027 + i * 37);
        compiled.push({
          label: sp.label,
          meta: sp.meta,
          geom: built.geom,
          edgeGeom: built.edgeGeom,
          cloud,
        });
      });

      if (!compiled.length) return;

      // Initialize 18,000-particle geometry on Specimen 0
      const c0 = compiled[0].cloud;
      cloudGeom = new THREE.BufferGeometry();
      cloudGeom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(c0.positions), 3));
      cloudGeom.setAttribute("aPosTo", new THREE.BufferAttribute(new Float32Array(c0.positions), 3));
      cloudGeom.setAttribute("aNormFrom", new THREE.BufferAttribute(new Float32Array(c0.normals), 3));
      cloudGeom.setAttribute("aNormTo", new THREE.BufferAttribute(new Float32Array(c0.normals), 3));

      const seeds = new Float32Array(POINT_COUNT * 2);
      for (let i = 0; i < POINT_COUNT; i++) {
        seeds[i * 2] = (i * 0.61803398875) % 1;
        seeds[i * 2 + 1] = ((i * 0.38196601125 + 0.17) % 1);
      }
      cloudGeom.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 2));

      pointCloud = new THREE.Points(cloudGeom, cloudMat);
      tiltGroup.add(pointCloud);

      mountSolidAndEdges(0);
      updateReadouts(0);
      introStart = performance.now();

      // Build Hero Specimen Tabs (01 Gear .. 05 Clevis)
      if (partBank) {
        partBank.innerHTML = "";
        compiled.forEach((sp, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "spec-tab" + (i === 0 ? " is-active" : "");
          btn.setAttribute("data-cursor", "MORPH");
          const idxStr = String(i + 1).padStart(2, "0");
          btn.innerHTML = `<span class="st-idx">${idxStr}</span><span>${shortNames[i] || sp.label}</span>`;
          btn.addEventListener("click", () => {
            lastManualPickAt = performance.now();
            lastAutoMorphAt = performance.now();
            syncPartTabs(i);
            triggerMorph(i);
          });
          partBank.appendChild(btn);
        });
      }
    })
    .catch(() => {});

  // Calm drag-to-orbit interaction on Hero open stage (no sudden mode switching on hover)
  if (orbitZone) {
    orbitZone.addEventListener("pointerdown", (e) => {
      isDragging = true;
      lastManualPickAt = performance.now();
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      orbitZone.setPointerCapture(e.pointerId);
      orbitZone.setAttribute("data-cursor", "ORBITING");
    });

    orbitZone.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      velY = dx * 0.0062;
      velX = dy * 0.0050;
      rotY += velY;
      rotX = clamp(rotX + velX, -1.15, 1.25);
    });

    const endDrag = () => {
      isDragging = false;
      orbitZone.setAttribute("data-cursor", "DRAG TO ORBIT");
    };
    orbitZone.addEventListener("pointerup", endDrag);
    orbitZone.addEventListener("pointercancel", endDrag);
  }

  window.addEventListener(
    "pointermove",
    (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      pointerNDC.set(nx, ny);
      targetParallaxX = nx * 0.09;
      targetParallaxY = -ny * 0.065;
    },
    { passive: true }
  );

  let targetLightMode = isLightMode() ? 1.0 : 0.0;
  let curLightMode = targetLightMode;

  window.addEventListener("pxl-theme-change", () => {
    const light = isLightMode();
    targetLightMode = light ? 1.0 : 0.0;
    targetRingColor.setHex(light ? 0xd99288 : 0xc4877e);
  });

  function computeTargetPlacement(scrollNorm) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const vFov = (camera.fov * Math.PI) / 180;
    const visibleH = 2 * Math.tan(vFov / 2) * camera.position.z;
    const visibleW = visibleH * (w / h);

    // Measure exact document-anchored bounding box of #heroOrbitZone at scrollY = 0
    if (orbitZone) {
      const r = orbitZone.getBoundingClientRect();
      const docTop = r.top + window.scrollY;
      const centerX = r.left + r.width * 0.5;
      const centerYAtZero = docTop + r.height * 0.5;

      const ndcX = (centerX / w) * 2 - 1;
      const ndcY = -((centerYAtZero / h) * 2 - 1);

      const zoneWorldW = (r.width / w) * visibleW;
      const zoneWorldH = (r.height / h) * visibleH;

      if (w >= 1024) {
        // Desktop: fit cleanly inside right #heroOrbitZone with balanced Full HD gallery proportion
        const heroX = ndcX * (visibleW * 0.5);
        const heroY = clamp(ndcY * (visibleH * 0.5), -0.20, 0.22);
        const heroScale = clamp(Math.min(zoneWorldW * 0.84, visibleH * 0.64) / 2.22, 0.50, 0.78);

        const scrolledX = w >= 1680 ? visibleW * 0.31 : visibleW * 0.26;
        const scrolledY = -0.04;
        const scrolledScale = heroScale * 1.12;

        return {
          x: heroX + (scrolledX - heroX) * scrollNorm,
          y: heroY + (scrolledY - heroY) * scrollNorm,
          scale: heroScale + (scrolledScale - heroScale) * scrollNorm,
        };
      }

      // Tablet & Mobile: fit strictly inside #heroOrbitZone so gear never overlaps bio or tabs
      const heroY = clamp(ndcY * (visibleH * 0.5), -0.92, 0.65);
      const fitDia = Math.min(zoneWorldW * 0.82, zoneWorldH * 0.86);
      const heroScale = clamp(fitDia / 2.24, 0.25, 0.56);
      const scrolledY = 0.0;
      return {
        x: 0.0,
        y: heroY + (scrolledY - heroY) * scrollNorm,
        scale: heroScale,
      };
    }

    return { x: w >= 1024 ? visibleW * 0.22 : 0.0, y: 0.0, scale: w >= 1024 ? 0.76 : 0.36 };
  }

  const initPlace = computeTargetPlacement(0);
  let curPosX = initPlace.x;
  let curPosY = initPlace.y;
  let curScale = initPlace.scale;
  sculptureRoot.position.set(curPosX, curPosY, 0);
  sculptureRoot.scale.setScalar(curScale);
  let running = true;

  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    if (running) requestAnimationFrame(animate);
  });

  window.addEventListener(
    "resize",
    () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      washMat.uniforms.uAspect.value = window.innerWidth / Math.max(1, window.innerHeight);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    },
    { passive: true }
  );

  function animate(now) {
    if (!running) return;
    requestAnimationFrame(animate);

    const tSec = now * 0.001;
    solidMat.uniforms.uTime.value = tSec;
    cloudMat.uniforms.uTime.value = tSec;
    washMat.uniforms.uTime.value = tSec;

    // Smoothly cross-fade WebGL theme uniform in sync with CSS 280ms transition
    curLightMode += (targetLightMode - curLightMode) * 0.16;
    solidMat.uniforms.uLightMode.value = curLightMode;
    cloudMat.uniforms.uLightMode.value = curLightMode;
    washMat.uniforms.uLightMode.value = curLightMode;

    // Scroll choreography: 0 in Hero -> 1 once scrolled into content chapters
    const vh = Math.max(window.innerHeight, 600);
    const rawScroll = clamp(window.scrollY / (vh * 0.88), 0, 1);
    const scrollSmooth = rawScroll * rawScroll * (3 - 2 * rawScroll);
    const heroPresence = 1.0 - scrollSmooth; // 1.0 at Hero, 0.0 in deep reading chapters
    const docMax = Math.max(1, document.documentElement.scrollHeight - vh);
    washMat.uniforms.uScroll.value = clamp(window.scrollY / docMax, 0, 1);
    if (pointerNDC.x < 10) {
      washMat.uniforms.uPointer.value.lerp(
        new THREE.Vector2(pointerNDC.x * 0.5 + 0.5, pointerNDC.y * 0.5 + 0.5),
        0.05
      );
    }

    // Smooth placement & scale (weighted luxury easing)
    const targetPlace = computeTargetPlacement(scrollSmooth);
    curPosX += (targetPlace.x - curPosX) * 0.075;
    curPosY += (targetPlace.y - curPosY) * 0.075;
    curScale += (targetPlace.scale - curScale) * 0.075;
    sculptureRoot.position.set(curPosX, curPosY, 0);
    sculptureRoot.scale.setScalar(curScale);

    // Rotation: calm continuous gallery turntable + drag inertia + scroll spin
    if (!isDragging) {
      rotY += velY + (REDUCED_MOTION ? 0 : 0.0024);
      rotX = clamp(rotX + velX, -1.15, 1.25);
      velY *= 0.92;
      velX *= 0.92;
    }
    curParallaxX += (targetParallaxX - curParallaxX) * 0.055;
    curParallaxY += (targetParallaxY - curParallaxY) * 0.055;

    const scrollSpin = window.scrollY * 0.0007;
    tiltGroup.rotation.y = rotY + scrollSpin + curParallaxX;
    tiltGroup.rotation.x = rotX + curParallaxY;

    // Calm autonomous specimen morphing across the 5 OpenCascade parts (both in Hero & background)
    if (
      !REDUCED_MOTION &&
      compiled.length > 1 &&
      !morphActive &&
      !isDragging &&
      now - lastAutoMorphAt > 11000 &&
      now - lastManualPickAt > 14000
    ) {
      const nextIdx = (activeIdx + 1) % compiled.length;
      lastAutoMorphAt = now;
      syncPartTabs(nextIdx);
      triggerMorph(nextIdx);
    }

    // Weighted S-curve morph & intro convergence (zero sudden cuts or snaps)
    const light = isLightMode();
    let dissolveTarget = renderMode === "solid" ? 0.0 : renderMode === "wire" ? 0.92 : 1.0;
    let morphSolidMask = 1.0;
    let morphEdgeMask = 1.0;
    let morphCloudBoost = 0.0;
    let targetDispersion = 0.0;

    if (morphActive) {
      const p = clamp((now - morphStart) / MORPH_DURATION, 0, 1);
      const bell = Math.sin(p * Math.PI);
      cloudMat.uniforms.uMorph.value = p;
      targetDispersion = bell * 0.92;
      morphEdgeMask = 1.0 - bell * 0.86;
      morphCloudBoost = bell * (0.42 + 0.48 * heroPresence);

      if (p < 0.46) {
        const outT = p / 0.46;
        morphSolidMask = Math.pow(1.0 - outT, 1.5);
        dissolveTarget = Math.max(dissolveTarget, outT);
      } else if (p < 0.54) {
        morphSolidMask = 0.0;
        dissolveTarget = 1.0;
        if (!swappedMidpoint) {
          swappedMidpoint = true;
          mountSolidAndEdges(pendingIdx);
        }
      } else {
        if (!swappedMidpoint) {
          swappedMidpoint = true;
          mountSolidAndEdges(pendingIdx);
        }
        const inT = (p - 0.54) / 0.46;
        morphSolidMask = Math.pow(inT, 1.5);
        if (renderMode === "solid") {
          dissolveTarget = 1.0 - inT;
        }
      }

      if (p >= 1.0) {
        morphActive = false;
      }
    } else {
      const introElapsed = clamp((now - introStart) / 1300, 0, 1);
      if (introElapsed < 1 && !REDUCED_MOTION) {
        const inv = 1.0 - introElapsed;
        targetDispersion = inv * inv * 0.72;
        if (renderMode === "solid") dissolveTarget = inv * 0.85;
      }
    }

    // Silky, uniform 60fps exponential damping across ALL materials (no sudden type jumps)
    const ease = 0.055;
    solidMat.uniforms.uDissolve.value += (dissolveTarget - solidMat.uniforms.uDissolve.value) * 0.065;

    const baseSolidOp = renderMode === "solid" ? (0.16 + 0.84 * heroPresence) : 0.0;
    const targetSolidOp = baseSolidOp * morphSolidMask;
    solidMat.uniforms.uOpacity.value += (targetSolidOp - solidMat.uniforms.uOpacity.value) * ease;

    const targetCloudMode = renderMode === "cloud" ? 1.0 : 0.0;
    cloudMat.uniforms.uCloudMode.value += (targetCloudMode - cloudMat.uniforms.uCloudMode.value) * ease;

    const baseCloudOp =
      renderMode === "cloud"
        ? 0.28 + 0.66 * heroPresence
        : renderMode === "wire"
          ? 0.14 + 0.28 * heroPresence
          : 0.12 + 0.36 * heroPresence;
    const targetCloudOp = Math.min(0.95, Math.max(baseCloudOp, morphCloudBoost));
    cloudMat.uniforms.uOpacity.value += (targetCloudOp - cloudMat.uniforms.uOpacity.value) * ease;

    cloudMat.uniforms.uDispersion.value += (targetDispersion - cloudMat.uniforms.uDispersion.value) * 0.085;

    const targetHalo = 1.0 + scrollSmooth * 1.15;
    cloudMat.uniforms.uHaloAmp.value += (targetHalo - cloudMat.uniforms.uHaloAmp.value) * 0.06;

    // Smoothly interpolate B-Rep edges (color + opacity) so Solid <-> Wire <-> Cloud never snaps
    if (renderMode === "wire") {
      targetEdgeColor.setHex(light ? 0x2c78a3 : 0x74b9df);
    } else if (renderMode === "cloud") {
      targetEdgeColor.setHex(light ? 0x317da8 : 0x74b9df);
    } else {
      targetEdgeColor.setHex(light ? 0x1e252e : 0xe8e4db);
    }
    curEdgeColor.lerp(targetEdgeColor, ease);
    edgeMat.color.copy(curEdgeColor);

    const baseEdgeOp =
      renderMode === "cloud" ? 0.04 : renderMode === "wire" ? (light ? 0.78 : 0.82) : light ? 0.34 : 0.30;
    const targetEdgeOp = baseEdgeOp * (0.28 + 0.72 * heroPresence) * morphEdgeMask;
    curEdgeOpacity += (targetEdgeOp - curEdgeOpacity) * ease;
    edgeMat.opacity = curEdgeOpacity;

    const targetRingOp = (light ? 0.40 : 0.28) * (0.22 + 0.78 * heroPresence);
    curRingOpacity += (targetRingOp - curRingOpacity) * ease;
    ringMat.opacity = curRingOpacity;
    ringMat.color.lerp(targetRingColor, 0.06);

    // Project cursor ray into sculpture local coordinates for subtle particle drift
    if (pointerNDC.x < 10 && heroPresence > 0.25) {
      raycaster.setFromCamera(pointerNDC, camera);
      hitPlane.constant = -sculptureRoot.position.z;
      if (raycaster.ray.intersectPlane(hitPlane, worldHit)) {
        tiltGroup.worldToLocal(worldHit);
        cloudMat.uniforms.uPointerLocal.value.lerp(worldHit, 0.16);
      }
    } else {
      cloudMat.uniforms.uPointerLocal.value.set(99, 99, 99);
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}

/* ---------- 4. SUBPAGE PAINTERLY WASH & DEDICATED CAD LAB ---------- */
function initSubpageAmbientAndCad() {
  const ambientCanvas = document.getElementById("ambientField");
  if (ambientCanvas) {
    const ctx = ambientCanvas.getContext("2d");
    if (ctx) {
      let w = 0;
      let h = 0;
      let dpr = 1;

      const drawWash = () => {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = window.innerWidth;
        h = window.innerHeight;
        ambientCanvas.width = Math.floor(w * dpr);
        ambientCanvas.height = Math.floor(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const light = isLightMode();
        const lobes = light
          ? [
              { x: w * 0.82, y: h * 0.38, r: w * 0.36, c: "rgba(116, 185, 223, 0.22)" },
              { x: w * 0.54, y: h * 0.24, r: w * 0.32, c: "rgba(186, 208, 168, 0.20)" },
              { x: w * 0.36, y: h * 0.14, r: w * 0.26, c: "rgba(226, 150, 108, 0.15)" },
              { x: w * 0.78, y: h * 0.16, r: w * 0.24, c: "rgba(199, 194, 223, 0.20)" },
              { x: w * 0.14, y: h * 0.76, r: w * 0.28, c: "rgba(236, 185, 176, 0.16)" },
            ]
          : [
              { x: w * 0.82, y: h * 0.38, r: w * 0.36, c: "rgba(74, 130, 166, 0.14)" },
              { x: w * 0.54, y: h * 0.24, r: w * 0.32, c: "rgba(112, 138, 102, 0.12)" },
              { x: w * 0.36, y: h * 0.14, r: w * 0.26, c: "rgba(166, 98, 68, 0.10)" },
            ];

        lobes.forEach((l) => {
          const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
          g.addColorStop(0, l.c);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        });
      };

      drawWash();
      window.addEventListener("resize", drawWash, { passive: true });
      window.addEventListener("pxl-theme-change", drawWash);
    }
  }

  // Dedicated subpage CAD Lab (on /projects/prompt-to-cad/)
  const container = document.getElementById("cadThreeStage");
  if (!container) return;

  const captionEl = document.getElementById("cadStageCaption");
  const partBank = document.getElementById("cadPartBank");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(2.45, 1.92, 2.55);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (_) {
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.minDistance = 1.9;
  controls.maxDistance = 5.8;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.85;

  const solidMat = createBRepStippleMaterial();
  solidMat.uniforms.uLightMode.value = isLightMode() ? 1.0 : 0.0;

  let gridHelper = null;
  function buildGrid() {
    if (gridHelper) scene.remove(gridHelper);
    gridHelper = isLightMode()
      ? new THREE.GridHelper(3.8, 16, 0xd4968c, 0xd8d5cc)
      : new THREE.GridHelper(3.8, 16, 0x5c6270, 0x262a33);
    gridHelper.position.y = -0.82;
    scene.add(gridHelper);
  }
  buildGrid();

  const root = new THREE.Group();
  scene.add(root);

  let specs = [];
  let activeIdx = 0;
  let shadeMode = "anodized";
  let targetCamPos = null;
  const shortLabels = ["Gear", "Coupling", "Manifold", "Heatsink", "Clevis"];

  function mountPart(idx) {
    while (root.children.length > 0) root.remove(root.children[0]);
    const sp = specs[idx];
    if (!sp) return;
    const light = isLightMode();

    if (shadeMode !== "wire") {
      solidMat.uniforms.uLightMode.value = light ? 1.0 : 0.0;
      solidMat.uniforms.uOpacity.value = 1.0;
      solidMat.uniforms.uDissolve.value = shadeMode === "clay" ? 0.18 : 0.0;
      root.add(new THREE.Mesh(sp.geom, solidMat));
    }
    const edgeMat = new THREE.LineBasicMaterial({
      color: shadeMode === "wire" ? (light ? 0x2c78a3 : 0x74b9df) : light ? 0x1e252e : 0xe8e4db,
      transparent: true,
      opacity: shadeMode === "wire" ? 0.90 : 0.38,
    });
    root.add(new THREE.LineSegments(sp.edgeGeom, edgeMat));
    if (captionEl) captionEl.textContent = `${sp.label} · ${sp.meta}`;
  }

  fetch("/assets/data/cad_specimens.json")
    .then((r) => r.json())
    .then((data) => {
      specs = data.map((d) => ({ ...d, ...buildBRepGeometry(d) }));
      if (partBank) {
        partBank.innerHTML = "";
        specs.forEach((sp, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "detent" + (i === 0 ? " is-active" : "");
          btn.textContent = shortLabels[i] || sp.label;
          btn.addEventListener("click", () => {
            activeIdx = i;
            partBank.querySelectorAll("button").forEach((b) => b.classList.remove("is-active"));
            btn.classList.add("is-active");
            mountPart(activeIdx);
          });
          partBank.appendChild(btn);
        });
      }
      mountPart(0);
    })
    .catch(() => {});

  document.querySelectorAll("[data-cad-shade]").forEach((btn) => {
    btn.addEventListener("click", () => {
      shadeMode = btn.getAttribute("data-cad-shade") || "anodized";
      document.querySelectorAll("[data-cad-shade]").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      if (specs.length) mountPart(activeIdx);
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
    if (specs.length) mountPart(activeIdx);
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
  window.addEventListener("resize", resize, { passive: true });

  function loop() {
    requestAnimationFrame(loop);
    if (targetCamPos) {
      camera.position.lerp(targetCamPos, 0.14);
      if (camera.position.distanceTo(targetCamPos) < 0.02) targetCamPos = null;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  loop();
}

/* ---------- 5. SPINE SCROLL-SPY, VERNIER RULER, PARALLAX & LEDGER MATRIX ---------- */
function initSpineAndKinematics() {
  const rulerThumb = document.getElementById("rulerThumb");
  const rulerReadout = document.getElementById("rulerReadout");
  const arcsSvg = document.querySelector(".optical-arcs");
  const navLinks = Array.from(document.querySelectorAll(".spine-nav a[href^='#']"));
  const sections = navLinks
    .map((a) => document.getElementById(a.getAttribute("href").slice(1)))
    .filter(Boolean);

  const parallaxImgs = Array.from(
    document.querySelectorAll(".parallax-window img, .cinema-frame img, .archive-banner img")
  );

  const shutters = Array.from(document.querySelectorAll(".shutter"));

  function sweepVisibleShutters() {
    const triggerBottom = window.innerHeight + 120;
    for (let i = 0; i < shutters.length; i++) {
      const el = shutters[i];
      if (el.classList.contains("is-visible")) continue;
      const r = el.getBoundingClientRect();
      if (r.top <= triggerBottom && r.bottom >= -120) {
        el.classList.add("is-visible");
      }
    }
  }

  function revealTargetHash(hashStr) {
    if (!hashStr || hashStr.length < 2) return;
    const target = document.getElementById(hashStr.slice(1));
    if (!target) return;
    if (target.classList.contains("shutter")) target.classList.add("is-visible");
    target.querySelectorAll(".shutter").forEach((el) => el.classList.add("is-visible"));
    requestAnimationFrame(sweepVisibleShutters);
  }

  function updateScrollState() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = clamp(window.scrollY / maxScroll, 0, 1);

    if (rulerThumb) {
      rulerThumb.style.top = `${(pct * 96).toFixed(2)}%`;
    }
    if (rulerReadout) {
      const mm = Math.round(pct * 100);
      rulerReadout.textContent = `Z ${String(mm).padStart(3, "0")}`;
    }
    if (arcsSvg && !REDUCED_MOTION) {
      arcsSvg.style.transform = `translate3d(0, ${(-pct * 34).toFixed(1)}px, 0)`;
    }

    document.body.classList.toggle("is-scrolled", window.scrollY > 140);

    // Active chapter spy using exact viewport bounding rect
    if (sections.length) {
      const triggerY = window.innerHeight * 0.38;
      let currentId = sections[0].id;
      for (const sec of sections) {
        if (sec.getBoundingClientRect().top <= triggerY) currentId = sec.id;
      }
      navLinks.forEach((a) => {
        a.classList.toggle("is-active", a.getAttribute("href") === `#${currentId}`);
      });
    }

    sweepVisibleShutters();

    // Differential window parallax
    if (!REDUCED_MOTION) {
      const vh = window.innerHeight;
      for (let i = 0; i < parallaxImgs.length; i++) {
        const img = parallaxImgs[i];
        const parent = img.parentElement;
        if (!parent) continue;
        const r = parent.getBoundingClientRect();
        if (r.bottom < -80 || r.top > vh + 80) continue;
        const centerOffset = (r.top + r.height * 0.5 - vh * 0.5) / (vh * 0.65);
        const py = clamp(-centerOffset * 16, -20, 20);
        img.style.setProperty("--py", `${py.toFixed(1)}px`);
      }
    }
  }

  let ticking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => {
          updateScrollState();
          ticking = false;
        });
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", updateScrollState, { passive: true });
  window.addEventListener("hashchange", () => revealTargetHash(window.location.hash));
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", () => revealTargetHash(link.getAttribute("href")));
  });
  updateScrollState();
  if (window.location.hash) revealTargetHash(window.location.hash);

  // Shutter clip-path reveals (generous margin + scroll sweep guarantees zero blank sections)
  if (shutters.length) {
    if (!("IntersectionObserver" in window) || REDUCED_MOTION) {
      shutters.forEach((el) => el.classList.add("is-visible"));
    } else {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.01, rootMargin: "120px 0px 120px 0px" }
      );
      shutters.forEach((el) => obs.observe(el));
    }
  }

  // Chapter 01 Ledger Cross-Highlight (Trajectory Row -> Technical Stack Cells)
  const stackCells = document.querySelectorAll(".stack-cell[data-stack-id]");
  document.querySelectorAll(".cv-row[data-domains]").forEach((row) => {
    row.addEventListener("pointerenter", () => {
      const list = (row.getAttribute("data-domains") || "").split(",");
      stackCells.forEach((cell) => {
        cell.classList.toggle("is-highlighted", list.includes(cell.getAttribute("data-stack-id")));
      });
    });
    row.addEventListener("pointerleave", () => {
      stackCells.forEach((cell) => cell.classList.remove("is-highlighted"));
    });
  });
}

/* ---------- 6. INTERACTIVE PROMPT-MIXING LAMBDA PHASE CANVAS ---------- */
function initLambdaPhaseCanvas() {
  const canvas = document.getElementById("lambdaPhaseCanvas");
  const readout = document.getElementById("lambdaReadout");
  const plate = canvas && canvas.closest(".lambda-plate");
  if (!canvas || !plate) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let targetLambda = 0.64;
  let curLambda = 0.64;
  let hovering = false;

  function sigmoid(x) {
    return 1 / (1 + Math.exp(-x));
  }

  // Asymmetric transition boundary centered at lambda* = 0.64 (strong prior holds layout past 0.50)
  function evalWeak(l) {
    return sigmoid((l - 0.64) * 14.5);
  }

  function evalStrong(l) {
    return 1 - sigmoid((l - 0.61) * 13.0) * 0.96;
  }

  plate.addEventListener("pointerenter", () => {
    hovering = true;
  });

  plate.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    if (r.width <= 0) return;
    targetLambda = clamp((e.clientX - r.left) / r.width, 0, 1);
  });

  plate.addEventListener("pointerleave", () => {
    hovering = false;
    targetLambda = 0.64;
  });

  function draw(now) {
    requestAnimationFrame(draw);
    const r = canvas.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(r.width);
    const h = Math.floor(r.height);
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (!hovering && !REDUCED_MOTION) {
      targetLambda = 0.64 + Math.sin(now * 0.0014) * 0.07;
    }
    curLambda += (targetLambda - curLambda) * 0.14;

    const light = isLightMode();
    const gridCol = light ? "rgba(218, 144, 134, 0.34)" : "rgba(226, 158, 148, 0.18)";
    const strongCol = light ? "#ce6b47" : "#e29168";
    const weakCol = light ? "#317da8" : "#74b9df";
    const textCol = light ? "rgba(24, 25, 27, 0.55)" : "rgba(240, 237, 230, 0.52)";

    const padX = 8;
    const padY = 12;
    const plotW = w - padX * 2;
    const plotH = h - padY * 2;

    // Coordinate hairlines (lambda = 0.25, 0.50, 0.64*, 0.75)
    ctx.lineWidth = 1;
    [0.25, 0.5, 0.75].forEach((tick) => {
      const tx = padX + tick * plotW;
      ctx.strokeStyle = gridCol;
      ctx.beginPath();
      ctx.moveTo(tx, padY);
      ctx.lineTo(tx, h - padY);
      ctx.stroke();
    });

    // Midline y = 0.50
    ctx.strokeStyle = gridCol;
    ctx.beginPath();
    ctx.moveTo(padX, padY + plotH * 0.5);
    ctx.lineTo(w - padX, padY + plotH * 0.5);
    ctx.stroke();

    // Strong prior curve
    ctx.strokeStyle = strongCol;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const l = i / 72;
      const x = padX + l * plotW;
      const y = padY + (1 - evalStrong(l)) * plotH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Weak prompt curve
    ctx.strokeStyle = weakCol;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const l = i / 72;
      const x = padX + l * plotW;
      const y = padY + (1 - evalWeak(l)) * plotH;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Active cursor scanline at curLambda
    const cx = padX + curLambda * plotW;
    const sVal = evalStrong(curLambda);
    const wVal = evalWeak(curLambda);
    const sy = padY + (1 - sVal) * plotH;
    const wy = padY + (1 - wVal) * plotH;

    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = textCol;
    ctx.beginPath();
    ctx.moveTo(cx, padY - 4);
    ctx.lineTo(cx, h - padY + 4);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = strongCol;
    ctx.beginPath();
    ctx.arc(cx, sy, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = weakCol;
    ctx.beginPath();
    ctx.arc(cx, wy, 3.2, 0, Math.PI * 2);
    ctx.fill();

    if (readout) {
      readout.textContent = `λ = ${curLambda.toFixed(2)} · Strong ${sVal.toFixed(2)} / Weak ${wVal.toFixed(2)}`;
    }
  }

  requestAnimationFrame(draw);
}

/* ---------- 7. FLOATING INDUSTRIAL PREVIEW PORTAL & MAGNETIC RETICLE ---------- */
function initFloatingPortalAndCursor() {
  const portal = document.getElementById("industrialPreviewPortal");
  const portalImg = document.getElementById("fpImg");
  const portalCode = document.getElementById("fpCode");
  const portalYear = document.getElementById("fpYear");

  const reticle = document.getElementById("cursorReticle");
  const reticleTag = document.getElementById("cursorReticleTag");

  const finePointer =
    window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!finePointer) return;

  let mouseX = window.innerWidth * 0.5;
  let mouseY = window.innerHeight * 0.5;
  let retX = mouseX;
  let retY = mouseY;
  let portX = mouseX;
  let portY = mouseY;
  let prevPortX = mouseX;
  let portalOpen = false;
  let pointerMoved = false;

  window.addEventListener(
    "pointermove",
    (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!pointerMoved) {
        pointerMoved = true;
        retX = mouseX;
        retY = mouseY;
        portX = mouseX;
        portY = mouseY;
        if (reticle) reticle.classList.add("is-ready");
      }

      if (reticle && reticleTag) {
        const tagged = e.target && e.target.closest ? e.target.closest("[data-cursor]") : null;
        if (tagged) {
          reticle.classList.add("has-tag");
          reticleTag.textContent = tagged.getAttribute("data-cursor") || "";
        } else {
          reticle.classList.remove("has-tag");
        }
      }
    },
    { passive: true }
  );

  function syncCursorTagAtPoint() {
    if (!pointerMoved) return;
    const under = document.elementFromPoint(mouseX, mouseY);
    if (reticle && reticleTag) {
      const tagged = under && under.closest ? under.closest("[data-cursor]") : null;
      if (tagged) {
        reticle.classList.add("has-tag");
        reticleTag.textContent = tagged.getAttribute("data-cursor") || "";
      } else {
        reticle.classList.remove("has-tag");
      }
    }
    if (portal && portalOpen) {
      const stillOverRow = under && under.closest ? under.closest(".catalog-row[data-lightbox]") : null;
      if (!stillOverRow) {
        portalOpen = false;
        portal.classList.remove("is-active");
      }
    }
  }

  window.addEventListener("scroll", syncCursorTagAtPoint, { passive: true });

  document.addEventListener("pointerleave", () => {
    if (reticle) reticle.classList.remove("is-ready");
  });

  if (portal && portalImg) {
    document.querySelectorAll(".catalog-row[data-lightbox]").forEach((row) => {
      row.addEventListener("pointerenter", () => {
        const src = row.getAttribute("data-lightbox");
        const noEl = row.querySelector(".cat-no");
        const yrEl = row.querySelector(".cat-year");
        const isInvert = row.hasAttribute("data-cad-invert");

        if (src) {
          portalImg.src = src;
          const invertNow = isInvert && !isLightMode();
          portalImg.style.filter = invertNow
            ? "invert(0.92) hue-rotate(180deg) contrast(1.05)"
            : "none";
          portalImg.style.background = invertNow ? "#ffffff" : "transparent";
        }
        if (portalCode && noEl) portalCode.textContent = `PLATE ${noEl.textContent.trim()}`;
        if (portalYear && yrEl) portalYear.textContent = yrEl.textContent.trim();
        portalOpen = true;
        portal.classList.add("is-active");
      });

      row.addEventListener("pointerleave", () => {
        portalOpen = false;
        portal.classList.remove("is-active");
      });
    });
  }

  function tickCursor() {
    requestAnimationFrame(tickCursor);
    if (!pointerMoved) return;

    retX += (mouseX - retX) * 0.24;
    retY += (mouseY - retY) * 0.24;
    if (reticle) {
      reticle.style.transform = `translate3d(${retX.toFixed(1)}px, ${retY.toFixed(1)}px, 0)`;
    }

    if (portal && portalOpen) {
      const targetX = clamp(mouseX + 28, 24, window.innerWidth - 320);
      const targetY = clamp(mouseY - 110, 24, window.innerHeight - 256);
      prevPortX = portX;
      portX += (targetX - portX) * 0.14;
      portY += (targetY - portY) * 0.14;
      const vx = clamp((portX - prevPortX) * 0.22, -4.5, 4.5);
      portal.style.transform = `translate3d(${portX.toFixed(1)}px, ${portY.toFixed(1)}px, 0) rotate(${vx.toFixed(2)}deg)`;
    }
  }

  requestAnimationFrame(tickCursor);
}

/* ---------- 8. DARKROOM LIGHTBOX & ON-DEMAND HD CAPTURE MODAL ---------- */
function initModals() {
  const lb = document.getElementById("pxlLightbox");
  const lbImg = document.getElementById("pxlLightboxImg");
  const lbCap = document.getElementById("pxlLightboxCap");
  const lbClose = document.getElementById("pxlLightboxClose");

  function openLightbox(src, cap, isCadInvert = false) {
    if (!lb || !lbImg || !src) return;
    lbImg.src = src;
    lbImg.alt = cap || "Visual specimen";
    const invertNow = isCadInvert && !isLightMode();
    lbImg.style.filter = invertNow
      ? "invert(0.92) hue-rotate(180deg) contrast(1.05)"
      : "none";
    lbImg.style.background = invertNow ? "#ffffff" : "transparent";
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
    lb.addEventListener("click", (e) => {
      if (e.target === lb) closeLightbox();
    });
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
    capModal.addEventListener("click", (e) => {
      if (e.target === capModal) closeCapture();
    });
    if (capClose) capClose.addEventListener("click", closeCapture);
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeLightbox();
      closeCapture();
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initNurembergClock();
  initSpatialStage();
  initSubpageAmbientAndCad();
  initSpineAndKinematics();
  initLambdaPhaseCanvas();
  initFloatingPortalAndCursor();
  initModals();
});
