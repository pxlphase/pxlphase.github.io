/* pxlphase.github.io — Three.js WebGL B-Rep CAD Studio + Hardware Theme + Lightbox */
import * as THREE from "/assets/vendor/three.module.min.js";
import { OrbitControls } from "/assets/vendor/OrbitControls.js";

function isDark() {
  return document.documentElement.getAttribute("data-theme") === "dark";
}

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
  if (lb && lbImg) {
    document.querySelectorAll("[data-lightbox]").forEach((el) => {
      el.addEventListener("click", () => {
        const src = el.getAttribute("data-lightbox") || (el.querySelector("img") && el.querySelector("img").src);
        const cap = el.getAttribute("data-caption") || "";
        if (!src) return;
        lbImg.src = src;
        if (lbCap) lbCap.textContent = cap;
        lb.classList.add("is-open");
      });
    });
    lb.addEventListener("click", () => lb.classList.remove("is-open"));
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") lb.classList.remove("is-open");
    });
  }
}

function initThreeCadStudio() {
  const container = document.getElementById("cadThreeStage");
  if (!container) return;

  const captionEl = document.getElementById("cadStageCaption");
  const partBank = document.getElementById("cadPartBank");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(2.55, 2.05, 2.65);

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
  controls.autoRotateSpeed = 1.15;

  // Crisp 3-point industrial studio lighting (Braun product studio feel)
  const hemiLight = new THREE.HemisphereLight(0xfcfbf7, 0x9c9990, 1.05);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
  keyLight.position.set(4.5, 6.0, 5.0);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xeae6dc, 0.55);
  fillLight.position.set(-5.0, 2.0, -3.5);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xdc4b24, 0.25);
  rimLight.position.set(-2.5, -4.0, 4.0);
  scene.add(rimLight);

  // Subtle machined drafting pedestal grid
  let gridHelper = new THREE.GridHelper(3.4, 16, 0x9e9b93, 0xd4d1c8);
  gridHelper.position.y = -1.02;
  scene.add(gridHelper);

  const modelRoot = new THREE.Group();
  scene.add(modelRoot);

  let specimens = [];
  let activeIdx = 0;
  let shadeMode = "clay"; // clay | anodized | wire
  let targetCamPos = null;

  const shortLabels = ["Gear", "Coupling", "Manifold", "Heatsink", "Clevis"];

  function syncThemeColors() {
    scene.remove(gridHelper);
    gridHelper = isDark()
      ? new THREE.GridHelper(3.4, 16, 0x4b4f58, 0x262930)
      : new THREE.GridHelper(3.4, 16, 0x9e9b93, 0xd5d2c9);
    gridHelper.position.y = -1.02;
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

    // Convert Z-up CAD coordinates into Y-up Three.js studio coordinates: (x, z, -y)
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

    // Compute tight bounding box to rest cleanly above drafting grid
    geom.computeBoundingBox();
    const bb = geom.boundingBox;
    const cy = (bb.min.y + bb.max.y) * 0.5;
    geom.translate(0, -cy, 0);

    const dark = isDark();

    if (shadeMode !== "wire") {
      const solidMat =
        shadeMode === "anodized"
          ? new THREE.MeshStandardMaterial({
              color: dark ? 0x343840 : 0xd0cec6,
              metalness: 0.62,
              roughness: 0.36,
              polygonOffset: true,
              polygonOffsetFactor: 1,
              polygonOffsetUnits: 1,
            })
          : new THREE.MeshStandardMaterial({
              color: dark ? 0x262930 : 0xe9e6dd,
              metalness: 0.08,
              roughness: 0.72,
              polygonOffset: true,
              polygonOffsetFactor: 1,
              polygonOffsetUnits: 1,
            });
      const solidMesh = new THREE.Mesh(geom, solidMat);
      modelRoot.add(solidMesh);
    }

    // Razor-sharp B-Rep dihedral edge extraction directly via Three.js EdgesGeometry
    const edgeGeom = new THREE.EdgesGeometry(geom, 24);
    const edgeMat = new THREE.LineBasicMaterial({
      color: shadeMode === "wire" ? 0xdc4b24 : dark ? 0xeae8e1 : 0x161719,
      transparent: true,
      opacity: shadeMode === "wire" ? 0.92 : 0.78,
    });
    const edgeLines = new THREE.LineSegments(edgeGeom, edgeMat);
    modelRoot.add(edgeLines);

    if (captionEl) {
      captionEl.textContent = `${spec.label}  ·  ${spec.meta}`;
    }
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
      if (v === "iso") targetCamPos = new THREE.Vector3(2.55, 2.05, 2.65);
      if (v === "top") targetCamPos = new THREE.Vector3(0.01, 3.85, 0.01);
      if (v === "front") targetCamPos = new THREE.Vector3(0.0, 0.25, 3.75);
      if (v === "right") targetCamPos = new THREE.Vector3(3.75, 0.25, 0.0);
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
  initThemeAndLightbox();
  initThreeCadStudio();
});
