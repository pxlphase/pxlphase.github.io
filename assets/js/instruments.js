/* pxlphase.github.io — Live Computational Instruments
   1. Hardware Theme Controller (Paper <-> Darkroom CRT) & Artwork Lightbox
   2. WebGL GLSL Scalar-Field Isoline & Halftone Instrument (Hero)
   3. 60 FPS 3D B-Rep CAD Crease-Edge & Technical Clay Viewport (Real ForgeCAD solids)
   4. 346-Frame Procrustes-Aligned Multimodal Latent Oscilloscope (Real SigLIP 2 + Gemma 3 vectors)
   5. Diffusion Prompt-Mixing Phase-Ridge Simulator (Fixed Latent z_T + Asymmetric Priors)
   6. 60 FPS Optical-Flow & 3-Channel Ultrasonic/IR UDP Telemetry Arena (MCBW 2026) */

(function () {
  "use strict";

  function getPalette() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    return dark
      ? {
          dark: true,
          bg: "#0B0C0E",
          surface: "#121418",
          well: "#181B20",
          ink: "#ECEBE6",
          ink2: "#A0A5B0",
          ink3: "#606570",
          rule: "#262A32",
          accent: "#E55832",
          bgRgb: [0.043, 0.047, 0.055],
          inkRgb: [0.925, 0.922, 0.902],
          accRgb: [0.898, 0.345, 0.196],
        }
      : {
          dark: false,
          bg: "#F3F2EE",
          surface: "#FAF9F6",
          well: "#E8E7E1",
          ink: "#111214",
          ink2: "#3A3D44",
          ink3: "#7A7E87",
          rule: "#CECDC6",
          accent: "#D94E28",
          bgRgb: [0.980, 0.976, 0.965],
          inkRgb: [0.067, 0.071, 0.078],
          accRgb: [0.851, 0.306, 0.157],
        };
  }

  /* ---------- 1. THEME SWITCH & LIGHTBOX ---------- */
  function initThemeAndLightbox() {
    const saved = localStorage.getItem("pxl_theme");
    if (saved === "dark" || saved === "light") {
      document.documentElement.setAttribute("data-theme", saved);
    }

    const btn = document.getElementById("themeToggle");
    function syncBtn() {
      if (!btn) return;
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      btn.textContent = dark ? "MODE // DARKROOM" : "MODE // PAPER";
    }
    syncBtn();

    if (btn) {
      btn.addEventListener("click", () => {
        const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", cur);
        localStorage.setItem("pxl_theme", cur);
        syncBtn();
        window.dispatchEvent(new CustomEvent("pxl-theme-change"));
      });
    }

    // Lightbox for generative specimens & technical plates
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

  /* ---------- 2. HERO WEBGL GLSL SCALAR-FIELD ISOLINE SHADER ---------- */
  function initHeroShader() {
    const canvas = document.getElementById("heroShaderCanvas");
    if (!canvas) return;

    const readoutEl = document.getElementById("shaderReadout");
    const gl = canvas.getContext("webgl", { antialias: true, premultipliedAlpha: false });
    if (!gl) return;

    gl.getExtension("OES_standard_derivatives");

    const vsSrc = `
      attribute vec2 a_pos;
      void main() {
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fsSrc = `
      #ifdef GL_OES_standard_derivatives
      #extension GL_OES_standard_derivatives : enable
      #endif
      precision highp float;

      uniform vec2 u_res;
      uniform float u_time;
      uniform vec2 u_mouse;
      uniform vec2 u_vel;
      uniform float u_pulse;
      uniform int u_mode;
      uniform vec3 u_bg;
      uniform vec3 u_ink;
      uniform vec3 u_acc;

      vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

      float snoise(vec2 v) {
        const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                           -0.577350269189626, 0.024390243902439);
        vec2 i  = floor(v + dot(v, C.yy));
        vec2 x0 = v - i + dot(i, C.xx);
        vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
        vec4 x12 = x0.xyxy + C.xxzz;
        x12.xy -= i1;
        i = mod289(i);
        vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
        vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
        m = m * m;
        m = m * m;
        vec3 x = 2.0 * fract(p * C.www) - 1.0;
        vec3 h = abs(x) - 0.5;
        vec3 ox = floor(x + 0.5);
        vec3 a0 = x - ox;
        m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
        vec3 g;
        g.x  = a0.x  * x0.x  + h.x  * x0.y;
        g.yz = a0.yz * x12.xz + h.yz * x12.yw;
        return 130.0 * dot(m, g);
      }

      float field(vec2 p, vec2 m) {
        float t = u_time * 0.16;
        vec2 d = p - m;
        float r2 = dot(d, d);
        vec2 warp = u_vel * exp(-r2 * 5.5) * 1.35;
        float n1 = snoise((p + warp) * 2.15 + vec2(t, -t * 0.6));
        float n2 = 0.5 * snoise((p - warp * 0.6) * 4.6 - vec2(t * 0.8, t * 0.4));
        float ripple = u_pulse * 0.42 * cos(18.0 * sqrt(r2 + 0.002) - u_time * 5.0) * exp(-r2 * 4.0);
        float well = -0.55 * exp(-r2 * 7.5);
        return n1 + n2 + ripple + well;
      }

      void main() {
        vec2 uv = gl_FragCoord.xy / u_res.xy;
        float aspect = u_res.x / max(u_res.y, 1.0);
        vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 2.0;
        vec2 m = (u_mouse - 0.5) * vec2(aspect, 1.0) * 2.0;

        float psi = field(p, m);
        vec3 col = u_bg;

        // Subtle Braun 28px calibration micro-crosshairs
        vec2 cell = mod(gl_FragCoord.xy, 36.0) - 18.0;
        float crossH = step(abs(cell.y), 0.6) * step(abs(cell.x), 3.0);
        float crossV = step(abs(cell.x), 0.6) * step(abs(cell.y), 3.0);
        float crossMask = clamp(crossH + crossV, 0.0, 1.0) * 0.18;
        col = mix(col, u_ink, crossMask);

        if (u_mode == 0) {
          // Mode 0: Topographic Marching Isolines + Critical Zero-Phase Ridge
          float bands = psi * 7.0;
          float fw = 0.06;
          #ifdef GL_OES_standard_derivatives
          fw = max(fwidth(bands), 0.001);
          #endif
          float dist = abs(fract(bands - 0.5) - 0.5) / fw;
          float lineAlpha = 1.0 - smoothstep(0.45, 1.45, dist);
          col = mix(col, u_ink, lineAlpha * 0.78);

          // Highlight psi == 0 critical saddle ridge in Braun Signal Accent
          float zeroFw = 0.015;
          #ifdef GL_OES_standard_derivatives
          zeroFw = max(fwidth(psi), 0.0005);
          #endif
          float zeroDist = abs(psi) / zeroFw;
          float zeroAlpha = 1.0 - smoothstep(0.6, 2.0, zeroDist);
          col = mix(col, u_acc, zeroAlpha);
        } else if (u_mode == 1) {
          // Mode 1: Quantized Braun Halftone Matrix
          vec2 g = floor(gl_FragCoord.xy / 10.0);
          vec2 local = fract(gl_FragCoord.xy / 10.0) - 0.5;
          vec2 gp = ((g * 10.0 + 5.0) / u_res.xy - 0.5) * vec2(aspect, 1.0) * 2.0;
          float val = clamp(0.5 + 0.5 * field(gp, m), 0.0, 1.0);
          float rad = 0.44 * pow(val, 0.85);
          float d = length(local);
          float dotMask = 1.0 - smoothstep(rad - 0.06, rad + 0.06, d);
          vec3 dotCol = abs(val - 0.5) < 0.055 ? u_acc : u_ink;
          col = mix(col, dotCol, dotMask * 0.88);
        } else {
          // Mode 2: Moire Interference Phase Grating
          float g1 = sin((p.x * 22.0 + psi * 5.5));
          float g2 = sin((p.y * 22.0 - psi * 5.5));
          float moire = smoothstep(0.55, 0.92, g1 * g2);
          float ridge = smoothstep(0.92, 0.99, abs(sin(psi * 10.0)));
          col = mix(col, u_ink, moire * 0.75);
          col = mix(col, u_acc, ridge * 0.9);
        }

        // Precision reticle at cursor position
        float cd = length(p - m);
        float ring = 1.0 - smoothstep(0.003, 0.009, abs(cd - 0.085));
        col = mix(col, u_acc, ring * 0.85);

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    function compile(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    }
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "u_res");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uMouse = gl.getUniformLocation(prog, "u_mouse");
    const uVel = gl.getUniformLocation(prog, "u_vel");
    const uPulse = gl.getUniformLocation(prog, "u_pulse");
    const uMode = gl.getUniformLocation(prog, "u_mode");
    const uBg = gl.getUniformLocation(prog, "u_bg");
    const uInk = gl.getUniformLocation(prog, "u_ink");
    const uAcc = gl.getUniformLocation(prog, "u_acc");

    let mouse = [0.52, 0.48];
    let targetMouse = [0.52, 0.48];
    let vel = [0.0, 0.0];
    let pulse = 0.0;
    let mode = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.parentElement.getBoundingClientRect();
      const w = Math.max(200, Math.floor(rect.width * dpr));
      const h = Math.max(200, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }
    resize();
    window.addEventListener("resize", resize);

    canvas.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width;
      const ny = 1.0 - (e.clientY - r.top) / r.height;
      vel[0] = Math.max(-0.5, Math.min(0.5, (nx - targetMouse[0]) * 8.0));
      vel[1] = Math.max(-0.5, Math.min(0.5, (ny - targetMouse[1]) * 8.0));
      targetMouse = [nx, ny];
    });
    canvas.addEventListener("pointerdown", () => {
      pulse = 1.0;
    });

    document.querySelectorAll("[data-shader-mode]").forEach((chip) => {
      chip.addEventListener("click", () => {
        mode = parseInt(chip.getAttribute("data-shader-mode") || "0", 10);
        document.querySelectorAll("[data-shader-mode]").forEach((c) => c.classList.remove("is-active"));
        chip.classList.add("is-active");
      });
    });

    const t0 = performance.now();
    let frameCount = 0;
    function loop(now) {
      resize();
      const t = (now - t0) * 0.001;
      mouse[0] += (targetMouse[0] - mouse[0]) * 0.14;
      mouse[1] += (targetMouse[1] - mouse[1]) * 0.14;
      vel[0] *= 0.92;
      vel[1] *= 0.92;
      pulse *= 0.95;

      const pal = getPalette();
      gl.useProgram(prog);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform2f(uMouse, mouse[0], mouse[1]);
      gl.uniform2f(uVel, vel[0], vel[1]);
      gl.uniform1f(uPulse, pulse);
      gl.uniform1i(uMode, mode);
      gl.uniform3fv(uBg, pal.bgRgb);
      gl.uniform3fv(uInk, pal.inkRgb);
      gl.uniform3fv(uAcc, pal.accRgb);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      frameCount++;
      if (readoutEl && frameCount % 4 === 0) {
        const spd = Math.hypot(vel[0], vel[1]).toFixed(3);
        readoutEl.textContent = `UV (${mouse[0].toFixed(2)}, ${mouse[1].toFixed(2)}) · |∇ψ| ${spd} · ψ=0 RIDGE ACTIVE`;
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ---------- 3. LIVE 3D B-REP CAD SPECIMEN VIEWPORT ---------- */
  function initCadViewport() {
    const canvas = document.getElementById("cadViewportCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const hud = document.getElementById("cadViewportHud");
    const selWrap = document.getElementById("cadPartButtons");

    let parts = [];
    let activeIdx = 0;
    let renderStyle = "clay"; // clay | xray | normal
    let yaw = 0.68;
    let pitch = 0.48;
    let targetYaw = null;
    let targetPitch = null;
    let dragging = false;
    let autoSpin = true;
    let lastX = 0;
    let lastY = 0;

    fetch("/assets/data/cad_specimens.json")
      .then((r) => r.json())
      .then((data) => {
        parts = data;
        if (selWrap) {
          selWrap.innerHTML = "";
          const shortNames = ["GEAR", "COUPLING", "MANIFOLD", "HEATSINK", "CLEVIS"];
          parts.forEach((p, idx) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "hw-chip" + (idx === 0 ? " is-active" : "");
            b.textContent = shortNames[idx] || p.label.split("//")[0].trim();
            b.addEventListener("click", () => {
              activeIdx = idx;
              selWrap.querySelectorAll(".hw-chip").forEach((c) => c.classList.remove("is-active"));
              b.classList.add("is-active");
              updateHud();
            });
            selWrap.appendChild(b);
          });
        }
        updateHud();
      })
      .catch(() => {});

    document.querySelectorAll("[data-cad-style]").forEach((btn) => {
      btn.addEventListener("click", () => {
        renderStyle = btn.getAttribute("data-cad-style") || "clay";
        document.querySelectorAll("[data-cad-style]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
      });
    });

    document.querySelectorAll("[data-cad-cam]").forEach((btn) => {
      btn.addEventListener("click", () => {
        autoSpin = false;
        const cam = btn.getAttribute("data-cad-cam");
        if (cam === "iso") {
          targetYaw = 0.785;
          targetPitch = 0.615;
        } else if (cam === "top") {
          targetYaw = 0.0;
          targetPitch = 1.55;
        } else if (cam === "front") {
          targetYaw = 0.0;
          targetPitch = 0.0;
        } else if (cam === "right") {
          targetYaw = 1.5708;
          targetPitch = 0.0;
        }
      });
    });

    function updateHud() {
      if (!hud || !parts[activeIdx]) return;
      const p = parts[activeIdx];
      hud.textContent = `${p.label} · ${p.meta} · ${p.num_creases} B-REP CREASES`;
    }

    canvas.addEventListener("pointerdown", (e) => {
      dragging = true;
      autoSpin = false;
      targetYaw = null;
      targetPitch = null;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      yaw += (e.clientX - lastX) * 0.011;
      pitch = Math.max(-1.55, Math.min(1.55, pitch + (e.clientY - lastY) * 0.011));
      lastX = e.clientX;
      lastY = e.clientY;
    });
    canvas.addEventListener("pointerup", () => {
      dragging = false;
    });

    function draw() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.parentElement.getBoundingClientRect();
      const W = Math.max(200, Math.floor(rect.width));
      const H = Math.max(200, Math.floor(rect.height));
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const pal = getPalette();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, W, H);

      // Subtle drafting crosshair axes
      ctx.strokeStyle = pal.rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.5);
      ctx.lineTo(W, H * 0.5);
      ctx.moveTo(W * 0.5, 0);
      ctx.lineTo(W * 0.5, H);
      ctx.stroke();

      if (parts.length > 0) {
        if (targetYaw !== null && targetPitch !== null) {
          yaw += (targetYaw - yaw) * 0.16;
          pitch += (targetPitch - pitch) * 0.16;
          if (Math.abs(targetYaw - yaw) < 0.002 && Math.abs(targetPitch - pitch) < 0.002) {
            targetYaw = null;
            targetPitch = null;
          }
        } else if (autoSpin && !dragging) {
          yaw += 0.0065;
        }

        const part = parts[activeIdx];
        const cy = Math.cos(yaw), sy = Math.sin(yaw);
        const cp = Math.cos(pitch), sp = Math.sin(pitch);
        const scale = Math.min(W, H) * 0.36;
        const cx = W * 0.5;
        const cyScreen = H * 0.5;

        const verts = part.verts;
        const nV = verts.length;
        const px = new Float32Array(nV);
        const py = new Float32Array(nV);
        const pz = new Float32Array(nV);

        for (let i = 0; i < nV; i++) {
          const v = verts[i];
          // Z-up CAD solid -> rotate around Z by yaw, then tilt by pitch
          const x1 = v[0] * cy - v[1] * sy;
          const y1 = v[0] * sy + v[1] * cy;
          const z1 = v[2];

          const y2 = y1 * cp - z1 * sp;
          const z2 = y1 * sp + z1 * cp;

          const persp = 4.2 / (4.2 + y2 * 0.32);
          px[i] = cx + x1 * scale * persp;
          py[i] = cyScreen - z2 * scale * persp;
          pz[i] = y2;
        }

        if (renderStyle !== "xray") {
          const faces = part.faces;
          const normals = part.normals;
          const drawList = [];

          for (let f = 0; f < faces.length; f++) {
            const tri = faces[f];
            const i0 = tri[0], i1 = tri[1], i2 = tri[2];
            const ax = px[i1] - px[i0], ay = py[i1] - py[i0];
            const bx = px[i2] - px[i0], by = py[i2] - py[i0];
            // Screen-space backface culling (counter-clockwise front faces)
            if (ax * by - ay * bx >= 0) continue;

            const n = normals[f];
            const nx1 = n[0] * cy - n[1] * sy;
            const ny1 = n[0] * sy + n[1] * cy;
            const nz1 = n[2];
            const ny2 = ny1 * cp - nz1 * sp;
            const nz2 = ny1 * sp + nz1 * cp;

            const zAvg = (pz[i0] + pz[i1] + pz[i2]) * 0.3333;
            drawList.push({ i0, i1, i2, z: zAvg, nx: nx1, ny: ny2, nz: nz2 });
          }

          // Painter's sort back-to-front (farther y2 > 0 drawn first)
          drawList.sort((a, b) => b.z - a.z);

          for (let k = 0; k < drawList.length; k++) {
            const d = drawList[k];
            if (renderStyle === "normal") {
              const r = Math.floor((d.nx * 0.5 + 0.5) * 215 + 25);
              const g = Math.floor((d.nz * 0.5 + 0.5) * 215 + 25);
              const b = Math.floor((-d.ny * 0.5 + 0.5) * 215 + 25);
              ctx.fillStyle = `rgb(${r},${g},${b})`;
            } else {
              // Technical architectural clay lighting
              const light = Math.max(0.0, Math.min(1.0, 0.52 + 0.34 * d.nx + 0.38 * d.nz - 0.25 * d.ny));
              if (pal.dark) {
                const v = Math.floor(24 + light * 58);
                ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
              } else {
                const v = Math.floor(196 + light * 52);
                ctx.fillStyle = `rgb(${v},${v - 1},${v - 5})`;
              }
            }
            ctx.beginPath();
            ctx.moveTo(px[d.i0], py[d.i0]);
            ctx.lineTo(px[d.i1], py[d.i1]);
            ctx.lineTo(px[d.i2], py[d.i2]);
            ctx.closePath();
            ctx.fill();
            // Fill 0.4px hair-seam to prevent subpixel triangle gaps
            ctx.strokeStyle = ctx.fillStyle;
            ctx.lineWidth = 0.55;
            ctx.stroke();
          }
        }

        // Draw sharp B-Rep topological feature creases
        const creases = part.creases;
        ctx.beginPath();
        for (let e = 0; e < creases.length; e++) {
          const a = creases[e][0], b = creases[e][1];
          if (renderStyle !== "xray" && (pz[a] + pz[b]) * 0.5 > 0.38) continue;
          ctx.moveTo(px[a], py[a]);
          ctx.lineTo(px[b], py[b]);
        }
        ctx.strokeStyle = renderStyle === "xray" ? pal.accent : pal.ink;
        ctx.lineWidth = renderStyle === "xray" ? 1.05 : 1.15;
        ctx.globalAlpha = renderStyle === "xray" ? 0.82 : 0.9;
        ctx.stroke();
        ctx.globalAlpha = 1.0;
      }

      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  /* ---------- 4. 346-FRAME MULTIMODAL LATENT OSCILLOSCOPE ---------- */
  function initLatentScope() {
    const canvas = document.getElementById("latentScopeCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const slider = document.getElementById("alphaFader");
    const alphaValEl = document.getElementById("alphaFaderVal");
    const readout = document.getElementById("latentReadout");
    const queryWrap = document.getElementById("latentQueryChips");

    let pts = [];
    let alpha = 0.5;
    let targetAlpha = 0.5;
    let activeQuery = "ALL";
    let hovered = null;
    let pinned = null;

    const featuredQueries = [
      "ALL",
      "a human figure",
      "cool blue tones",
      "a grid or lattice structure",
      "dark and shadowy composition",
      "an explosion or burst",
      "a symmetrical mirrored pattern",
    ];

    fetch("/assets/data/seeing_latent.json")
      .then((r) => r.json())
      .then((data) => {
        pts = data.points || [];
        // Default inspect a vivid pareidolia frame
        pinned = pts.find((p) => p.qs && p.qs.length > 0 && p.conf !== "abstract") || pts[0];
        renderReadout(pinned);

        if (queryWrap) {
          queryWrap.innerHTML = "";
          featuredQueries.forEach((q) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "hw-chip" + (q === "ALL" ? " is-active" : "");
            b.textContent = q === "ALL" ? "ALL 346" : q;
            b.addEventListener("click", () => {
              activeQuery = q;
              queryWrap.querySelectorAll(".hw-chip").forEach((c) => c.classList.remove("is-active"));
              b.classList.add("is-active");
              if (q !== "ALL") {
                const match = pts.find((p) => p.qs && p.qs.includes(q));
                if (match) {
                  pinned = match;
                  renderReadout(match);
                }
              }
            });
            queryWrap.appendChild(b);
          });
        }
      })
      .catch(() => {});

    if (slider) {
      slider.addEventListener("input", () => {
        targetAlpha = parseFloat(slider.value);
        if (alphaValEl) {
          const tag = targetAlpha > 0.8 ? "SIGLIP-2" : targetAlpha < 0.2 ? "GEMMA-3" : "HYBRID";
          alphaValEl.textContent = `α = ${targetAlpha.toFixed(2)} (${tag})`;
        }
      });
    }

    function renderReadout(p) {
      if (!readout || !p) return;
      const qTag = p.qs && p.qs.length ? ` · GOLD QUERY: "${p.qs[0]}"` : "";
      readout.innerHTML =
        `<strong>FRAME #${String(p.i).padStart(3, "0")} [${p.conf.toUpperCase()} CONFIDENCE]</strong>${qTag}<br>` +
        `<strong>PERCEIVED (GEMMA 3):</strong> ${p.subj} &nbsp;|&nbsp; <strong>LITERAL:</strong> ${p.lit}`;
    }

    canvas.addEventListener("pointermove", (e) => {
      if (!pts.length) return;
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      let best = null;
      let bestD2 = 196;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const dx = p._sx - mx;
        const dy = p._sy - my;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = p;
        }
      }
      hovered = best;
      if (hovered) renderReadout(hovered);
    });

    canvas.addEventListener("pointerdown", () => {
      if (hovered) {
        pinned = hovered;
        renderReadout(pinned);
      }
    });

    function draw() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.parentElement.getBoundingClientRect();
      const W = Math.max(200, Math.floor(rect.width));
      const H = Math.max(200, Math.floor(rect.height));
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      alpha += (targetAlpha - alpha) * 0.18;
      const pal = getPalette();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, W, H);

      // Oscilloscope graticule
      ctx.strokeStyle = pal.rule;
      ctx.lineWidth = 1;
      for (let g = 1; g < 4; g++) {
        ctx.beginPath();
        ctx.moveTo((W * g) / 4, 0);
        ctx.lineTo((W * g) / 4, H);
        ctx.moveTo(0, (H * g) / 4);
        ctx.lineTo(W, (H * g) / 4);
        ctx.stroke();
      }

      const padX = W * 0.42;
      const padY = H * 0.42;
      const cx = W * 0.5;
      const cy = H * 0.5;

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const xVis = cx + p.vx * padX;
        const yVis = cy - p.vy * padY;
        const xCap = cx + p.cx * padX;
        const yCap = cy - p.cy * padY;
        const sx = alpha * xVis + (1.0 - alpha) * xCap;
        const sy = alpha * yVis + (1.0 - alpha) * yCap;
        p._sx = sx;
        p._sy = sy;

        const isMatch = activeQuery === "ALL" ? p.conf === "high" || p.conf === "medium" : p.qs && p.qs.includes(activeQuery);
        const isFocus = p === hovered || p === pinned;

        // Draw pareidolia shift vector on highlighted points
        if ((activeQuery !== "ALL" && isMatch) || isFocus) {
          ctx.strokeStyle = pal.accent;
          ctx.globalAlpha = isFocus ? 0.65 : 0.32;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(xCap, yCap);
          ctx.lineTo(xVis, yVis);
          ctx.stroke();
          ctx.globalAlpha = 1.0;
        }

        ctx.beginPath();
        const rad = isFocus ? 5.5 : isMatch ? 3.4 : 2.1;
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        if (isFocus || (activeQuery !== "ALL" && isMatch)) {
          ctx.fillStyle = pal.accent;
          ctx.globalAlpha = 1.0;
        } else if (isMatch) {
          ctx.fillStyle = pal.ink;
          ctx.globalAlpha = 0.78;
        } else {
          ctx.fillStyle = pal.ink3;
          ctx.globalAlpha = activeQuery === "ALL" ? 0.36 : 0.16;
        }
        ctx.fill();
        ctx.globalAlpha = 1.0;

        if (isFocus) {
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = 1.25;
          ctx.strokeRect(sx - 8, sy - 8, 16, 16);
        }
      }

      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  /* ---------- 5. PROMPT-MIXING PHASE-RIDGE SIMULATOR (/projects/prompt-mixing/) ---------- */
  function initPromptRidgeSim() {
    const fieldCanvas = document.getElementById("ridgeFieldCanvas");
    const curveCanvas = document.getElementById("ridgeCurveCanvas");
    if (!fieldCanvas || !curveCanvas) return;

    const fCtx = fieldCanvas.getContext("2d");
    const cCtx = curveCanvas.getContext("2d");
    const lamSlider = document.getElementById("lambdaFader");
    const asymSlider = document.getElementById("asymFader");
    const seedBtn = document.getElementById("reseedBtn");
    const hud = document.getElementById("ridgeReadout");

    let lambda = 0.5;
    let asym = 2.4;
    let seed = 42;
    const N = 34;
    let noiseBank = new Float32Array(N * N);

    function buildNoise(s) {
      let state = s >>> 0;
      for (let i = 0; i < N * N; i++) {
        state = (1664525 * state + 1013904223) >>> 0;
        noiseBank[i] = (state / 4294967296 - 0.5) * 2.0;
      }
    }
    buildNoise(seed);

    if (lamSlider) lamSlider.addEventListener("input", () => { lambda = parseFloat(lamSlider.value); render(); });
    if (asymSlider) asymSlider.addEventListener("input", () => { asym = parseFloat(asymSlider.value); render(); });
    if (seedBtn) {
      seedBtn.addEventListener("click", () => {
        seed = (seed * 73 + 19) % 997;
        buildNoise(seed);
        render();
      });
    }
    window.addEventListener("resize", render);
    window.addEventListener("pxl-theme-change", render);

    function weakShareAt(lam, k) {
      // Logistic competition between strong prior (weight k*(1-lam)) and weak prior (weight lam)
      const sA = k * (1.0 - lam);
      const sB = lam;
      return 1.0 / (1.0 + Math.exp(-9.5 * (sB - sA)));
    }

    function render() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pal = getPalette();

      // A. Left 2D Fixed-Seed Latent Dominance Lattice
      const r1 = fieldCanvas.parentElement.getBoundingClientRect();
      const W1 = Math.max(200, Math.floor(r1.width));
      const H1 = 320;
      fieldCanvas.width = W1 * dpr;
      fieldCanvas.height = H1 * dpr;
      fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fCtx.fillStyle = pal.surface;
      fCtx.fillRect(0, 0, W1, H1);

      const cw = W1 / N;
      const ch = H1 / N;
      let weakCells = 0;
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const zT = noiseBank[y * N + x];
          const spatialWave = 0.24 * Math.sin(x * 0.25) * Math.cos(y * 0.25);
          const margin = lambda - asym * (1.0 - lambda) + 0.34 * zT + spatialWave;
          const isWeak = margin > 0;
          if (isWeak) weakCells++;

          if (Math.abs(margin) < 0.085) {
            fCtx.fillStyle = pal.accent;
          } else if (isWeak) {
            fCtx.fillStyle = pal.ink;
          } else {
            fCtx.fillStyle = pal.well;
          }
          fCtx.fillRect(x * cw + 1, y * ch + 1, Math.max(1, cw - 2), Math.max(1, ch - 2));
        }
      }

      // B. Right Transition Ridge Curve Trace
      const r2 = curveCanvas.parentElement.getBoundingClientRect();
      const W2 = Math.max(200, Math.floor(r2.width));
      const H2 = 320;
      curveCanvas.width = W2 * dpr;
      curveCanvas.height = H2 * dpr;
      cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cCtx.fillStyle = pal.bg;
      cCtx.fillRect(0, 0, W2, H2);

      const pad = 36;
      const pw = W2 - pad * 2;
      const ph = H2 - pad * 2;

      cCtx.strokeStyle = pal.rule;
      cCtx.lineWidth = 1;
      cCtx.strokeRect(pad, pad, pw, ph);

      // Symmetric reference x = 0.50
      cCtx.setLineDash([4, 4]);
      cCtx.beginPath();
      cCtx.moveTo(pad + pw * 0.5, pad);
      cCtx.lineTo(pad + pw * 0.5, pad + ph);
      cCtx.stroke();

      // Critical ridge lambda* = k / (1 + k)
      const lamStar = asym / (1.0 + asym);
      cCtx.strokeStyle = pal.accent;
      cCtx.beginPath();
      cCtx.moveTo(pad + pw * lamStar, pad);
      cCtx.lineTo(pad + pw * lamStar, pad + ph);
      cCtx.stroke();
      cCtx.setLineDash([]);

      // Draw Weak Emergence Curve (Accent) & Strong Persistence Curve (Ink)
      cCtx.strokeStyle = pal.ink;
      cCtx.lineWidth = 1.8;
      cCtx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const val = 1.0 - weakShareAt(u, asym);
        const sx = pad + u * pw;
        const sy = pad + (1.0 - val) * ph;
        if (i === 0) cCtx.moveTo(sx, sy); else cCtx.lineTo(sx, sy);
      }
      cCtx.stroke();

      cCtx.strokeStyle = pal.accent;
      cCtx.lineWidth = 2.0;
      cCtx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const val = weakShareAt(u, asym);
        const sx = pad + u * pw;
        const sy = pad + (1.0 - val) * ph;
        if (i === 0) cCtx.moveTo(sx, sy); else cCtx.lineTo(sx, sy);
      }
      cCtx.stroke();

      // Active lambda playhead
      const curX = pad + lambda * pw;
      const curY = pad + (1.0 - weakShareAt(lambda, asym)) * ph;
      cCtx.fillStyle = pal.accent;
      cCtx.fillRect(curX - 4, curY - 4, 8, 8);

      cCtx.fillStyle = pal.ink2;
      cCtx.font = "11px 'IBM Plex Mono', monospace";
      cCtx.fillText(`λ* RIDGE = ${lamStar.toFixed(2)}`, pad + 8, pad + 18);
      cCtx.fillText("λ = 0.0 (STRONG)", pad, H2 - 12);
      cCtx.fillText("1.0 (WEAK)", W2 - pad - 72, H2 - 12);

      if (hud) {
        const pct = ((weakCells / (N * N)) * 100).toFixed(1);
        hud.textContent = `SEED z_T #${seed} · λ = ${lambda.toFixed(2)} · PRIOR RATIO ${asym.toFixed(1)}× · RIDGE λ* = ${lamStar.toFixed(2)} · WEAK ACTIVATION ${pct}%`;
      }
    }
    render();
  }

  /* ---------- 6. MCBW 2026 60 FPS VISION + ESP32 TELEMETRY ARENA ---------- */
  function initHciArena() {
    const canvas = document.getElementById("hciArenaCanvas");
    const pre = document.getElementById("hciUdpStream");
    if (!canvas || !pre) return;

    const ctx = canvas.getContext("2d");
    const filterBtn = document.getElementById("hciFilterToggle");
    let medianFilterOn = true;
    let seq = 184200;
    let pointer = { x: 0.5, y: 0.58, vx: 0.0, vy: 0.0, active: false };
    let t0 = performance.now();

    if (filterBtn) {
      filterBtn.addEventListener("click", () => {
        medianFilterOn = !medianFilterOn;
        filterBtn.textContent = medianFilterOn ? "MEDIAN-5 + EMA // ON" : "RAW ECHO SPIKES // UNFILTERED";
        filterBtn.classList.toggle("is-active", medianFilterOn);
      });
    }

    canvas.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width;
      const ny = (e.clientY - r.top) / r.height;
      pointer.vx = nx - pointer.x;
      pointer.vy = ny - pointer.y;
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;
    });
    canvas.addEventListener("pointerleave", () => {
      pointer.active = false;
    });

    function step(now) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.parentElement.getBoundingClientRect();
      const W = Math.max(220, Math.floor(r.width));
      const H = 320;
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const t = (now - t0) * 0.001;
      if (!pointer.active) {
        const ax = 0.5 + 0.28 * Math.cos(t * 1.1);
        const ay = 0.54 + 0.22 * Math.sin(t * 1.7);
        pointer.vx = (ax - pointer.x) * 0.5;
        pointer.vy = (ay - pointer.y) * 0.5;
        pointer.x = ax;
        pointer.y = ay;
      } else {
        pointer.vx *= 0.88;
        pointer.vy *= 0.88;
      }

      const pal = getPalette();
      ctx.fillStyle = pal.surface;
      ctx.fillRect(0, 0, W, H);

      // Sensor array bar at top
      const barY = 24;
      const sensorsX = [W * 0.28, W * 0.5, W * 0.72];
      ctx.fillStyle = pal.ink;
      ctx.fillRect(W * 0.2, barY - 6, W * 0.6, 10);

      // Range arcs (Far OpenCV, Mid Ultrasonic, Near IR)
      [250, 165, 85].forEach((rad, idx) => {
        ctx.beginPath();
        ctx.setLineDash(idx === 2 ? [] : [4, 4]);
        ctx.arc(W * 0.5, barY, rad, 0.12 * Math.PI, 0.88 * Math.PI);
        ctx.strokeStyle = idx === 2 ? pal.accent : pal.rule;
        ctx.lineWidth = idx === 2 ? 1.5 : 1;
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Optical flow grid advected by visitor velocity
      const cols = 16, rows = 10;
      const px = pointer.x * W, py = pointer.y * H;
      for (let gy = 1; gy < rows; gy++) {
        for (let gx = 1; gx < cols; gx++) {
          const x0 = (gx / cols) * W;
          const y0 = 42 + ((gy / rows) * (H - 54));
          const dx = x0 - px, dy = y0 - py;
          const w = Math.exp(-(dx * dx + dy * dy) / 5200);
          const fx = pointer.vx * W * 3.8 * w;
          const fy = pointer.vy * H * 3.8 * w;

          ctx.strokeStyle = w > 0.35 ? pal.accent : pal.ink3;
          ctx.globalAlpha = 0.25 + 0.75 * w;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x0 + fx, y0 + fy);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1.0;

      // 3-channel ultrasonic ToF beams + optional raw spike glitch
      const tofCm = [];
      const irGate = [];
      sensorsX.forEach((sx) => {
        let distPx = Math.hypot(px - sx, py - barY);
        if (!medianFilterOn && Math.random() < 0.16) {
          distPx *= Math.random() < 0.5 ? 0.22 : 2.1; // Multipath acoustic spike
        }
        const cm = Math.max(12, Math.min(280, (distPx / 250) * 240));
        tofCm.push(cm.toFixed(1));
        irGate.push(cm < 55 ? 1 : 0);

        ctx.strokeStyle = cm < 55 ? pal.accent : pal.ink;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.moveTo(sx, barY + 4);
        ctx.lineTo(sx + ((px - sx) / Math.max(distPx, 1)) * distPx, barY + ((py - barY) / Math.max(distPx, 1)) * distPx);
        ctx.stroke();
        ctx.globalAlpha = 1.0;
      });

      // Tracked visitor centroid reticle
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(px - 11, py - 11, 22, 22);

      seq++;
      if (seq % 3 === 0) {
        pre.textContent =
          `UDP 127.0.0.1:9005 // 60.0 HZ STREAM\n` +
          `{\n` +
          `  "seq": ${seq},\n` +
          `  "dt_ms": ${(16.2 + Math.random() * 0.5).toFixed(2)},\n` +
          `  "filter": "${medianFilterOn ? "median5_ema" : "unfiltered_raw"}",\n` +
          `  "centroid_uv": [${pointer.x.toFixed(3)}, ${pointer.y.toFixed(3)}],\n` +
          `  "optical_flow": [${(pointer.vx * 18).toFixed(3)}, ${(pointer.vy * 18).toFixed(3)}],\n` +
          `  "tof_cm": [${tofCm.join(", ")}],\n` +
          `  "ir_interrupt": [${irGate.join(", ")}]\n` +
          `}`;
      }

      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  document.addEventListener("DOMContentLoaded", () => {
    initThemeAndLightbox();
    initHeroShader();
    initCadViewport();
    initLatentScope();
    initPromptRidgeSim();
    initHciArena();
  });
})();
