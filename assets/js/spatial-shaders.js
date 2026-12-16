/* ==========================================================================
   pxlphase.github.io : Painterly Oil-Impasto B-Rep, Mineral Pigment Cloud
   & Soft Gallery Wash GLSL Shaders
   100% original graphics code authored for Amin Rasti Pour (pxlphase)
   ========================================================================== */
import * as THREE from "/assets/vendor/three.module.min.js";

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Converts a raw cad_specimens.json entry (Z-up CAD space) into a centered
 * Three.js BufferGeometry (Y-up space) + sharp EdgesGeometry.
 */
export function buildBRepGeometry(spec) {
  const nV = spec.verts.length;
  const pos = new Float32Array(nV * 3);
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < nV; i++) {
    const v = spec.verts[i];
    const x = v[0];
    const y = v[2];
    const z = -v[1];
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const yMid = (minY + maxY) * 0.5;
  for (let i = 0; i < nV; i++) {
    pos[i * 3 + 1] -= yMid;
  }

  const nF = spec.faces.length;
  const indices = new Uint32Array(nF * 3);
  for (let f = 0; f < nF; f++) {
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

  const edgeGeom = new THREE.EdgesGeometry(geom, 24);
  return { geom, edgeGeom, pos, indices };
}

/**
 * Uniformly samples `count` 3D surface points & face normals across a B-Rep
 * triangle mesh weighted by exact triangle area, sorted by cylindrical key
 * so cross-part morphs sweep coherently like a stroke of mineral pigment.
 */
export function sampleSurfacePointCloud(pos, indices, count = 18000, seed = 2027) {
  const rand = mulberry32(seed);
  const triCount = indices.length / 3;
  const cdf = new Float64Array(triCount);
  const normals = new Float32Array(triCount * 3);
  let totalArea = 0;

  for (let t = 0; t < triCount; t++) {
    const i0 = indices[t * 3] * 3;
    const i1 = indices[t * 3 + 1] * 3;
    const i2 = indices[t * 3 + 2] * 3;

    const abx = pos[i1] - pos[i0];
    const aby = pos[i1 + 1] - pos[i0 + 1];
    const abz = pos[i1 + 2] - pos[i0 + 2];

    const acx = pos[i2] - pos[i0];
    const acy = pos[i2 + 1] - pos[i0 + 1];
    const acz = pos[i2 + 2] - pos[i0 + 2];

    const cx = aby * acz - abz * acy;
    const cy = abz * acx - abx * acz;
    const cz = abx * acy - aby * acx;

    const len = Math.hypot(cx, cy, cz);
    const area = 0.5 * len;
    totalArea += area;
    cdf[t] = totalArea;

    if (len > 1e-9) {
      normals[t * 3] = cx / len;
      normals[t * 3 + 1] = cy / len;
      normals[t * 3 + 2] = cz / len;
    } else {
      normals[t * 3 + 1] = 1;
    }
  }

  const rawPts = new Array(count);

  for (let p = 0; p < count; p++) {
    const target = rand() * totalArea;
    let lo = 0;
    let hi = triCount - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (cdf[mid] < target) lo = mid + 1;
      else hi = mid;
    }

    const i0 = indices[lo * 3] * 3;
    const i1 = indices[lo * 3 + 1] * 3;
    const i2 = indices[lo * 3 + 2] * 3;

    const r1 = Math.sqrt(rand());
    const r2 = rand();
    const u = 1 - r1;
    const v = r1 * (1 - r2);
    const w = r1 * r2;

    const px = u * pos[i0] + v * pos[i1] + w * pos[i2];
    const py = u * pos[i0 + 1] + v * pos[i1 + 1] + w * pos[i2 + 1];
    const pz = u * pos[i0 + 2] + v * pos[i1 + 2] + w * pos[i2 + 2];

    const nx = normals[lo * 3];
    const ny = normals[lo * 3 + 1];
    const nz = normals[lo * 3 + 2];

    const theta = Math.atan2(pz, px);
    const key = theta * 10.0 + py * 1.85;

    rawPts[p] = { px, py, pz, nx, ny, nz, key };
  }

  rawPts.sort((a, b) => a.key - b.key);

  const outPos = new Float32Array(count * 3);
  const outNorm = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const item = rawPts[i];
    outPos[i * 3] = item.px;
    outPos[i * 3 + 1] = item.py;
    outPos[i * 3 + 2] = item.pz;
    outNorm[i * 3] = item.nx;
    outNorm[i * 3 + 1] = item.ny;
    outNorm[i * 3 + 2] = item.nz;
  }

  return { positions: outPos, normals: outNorm };
}

/**
 * Custom GLSL Painterly Oil-Impasto & Palette-Knife B-Rep Material.
 * Maps OpenCascade solid geometry into layered mineral oil pigments
 * (warm gesso, cerulean sky, celadon sage, apricot ochre, periwinkle, blush)
 * with analytic palette-knife impasto normal relief and fine dark paint-edge lips.
 */
export function createBRepStippleMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    uniforms: {
      uTime: { value: 0 },
      uLightMode: { value: 1.0 },
      uOpacity: { value: 1.0 },
      uDissolve: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uLightMode;
      uniform float uOpacity;
      uniform float uDissolve;

      varying vec3 vWorldNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      float ign(vec2 p) {
        vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
        return fract(magic.z * fract(dot(p, magic.xy)));
      }

      // Layered palette-knife stroke scalar field in object space
      float strokeField(vec3 p) {
        vec3 w = p * 2.75 + 0.36 * vec3(
          sin(p.y * 3.8 + p.z * 2.1),
          cos(p.z * 3.5 - p.x * 2.4),
          sin(p.x * 3.6 + p.y * 2.2)
        );
        float broad = sin(w.x * 1.9 + w.y * 1.45) * cos(w.z * 1.75 - w.x * 1.15);
        float knife = sin((w.x - w.z) * 4.4 + broad * 2.2) * 0.35;
        float bristle = sin(w.y * 18.0 + w.x * 7.5 + broad * 4.0) * 0.055;
        return broad * 0.62 + knife + bristle;
      }

      void main() {
        if (uOpacity <= 0.004) discard;

        float grain = ign(gl_FragCoord.xy);

        // Organic dry-brush stipple dissolve during part transitions
        if (uDissolve > 0.001) {
          float wave = clamp(uDissolve * 1.24 - (vLocalPos.y + 0.72) * 0.16, 0.0, 1.0);
          if (grain < wave) discard;
        }

        // Analytic impasto height gradient for real palette-knife paint relief
        float eps = 0.016;
        float h0 = strokeField(vLocalPos);
        float hx = strokeField(vLocalPos + vec3(eps, 0.0, 0.0)) - h0;
        float hy = strokeField(vLocalPos + vec3(0.0, eps, 0.0)) - h0;
        float hz = strokeField(vLocalPos + vec3(0.0, 0.0, eps)) - h0;
        vec3 impastoGrad = vec3(hx, hy, hz) / eps;

        vec3 Nraw = normalize(vWorldNormal);
        vec3 N = normalize(Nraw - impastoGrad * 0.14);
        vec3 V = normalize(vViewDir);

        vec3 keyDir  = normalize(vec3(0.55, 0.78, 0.48));
        vec3 fillDir = normalize(vec3(-0.75, 0.32, 0.38));

        float ndl  = dot(N, keyDir) * 0.5 + 0.5;
        float fill = max(dot(N, fillDir), 0.0);
        float fres = pow(1.0 - max(dot(N, V), 0.0), 2.5);

        vec3 H = normalize(keyDir + V);
        // Thick oil paint satin sheen (broad soft glaze + crisp ridge glint)
        float oilSheen = pow(max(dot(N, H), 0.0), 22.0);

        // Raised palette-knife ridge contours where overlapping strokes meet
        float contourBand = fract(h0 * 1.65 + 0.5);
        float paintLip = smoothstep(0.42, 0.50, abs(contourBand - 0.5));
        float darkCrease = smoothstep(0.455, 0.498, abs(contourBand - 0.5));

        // Mineral oil-impasto pigment palette (sampled from reference painting)
        vec3 cGesso    = vec3(0.955, 0.942, 0.916); // Warm cream porcelain gesso
        vec3 cSkyBlue  = vec3(0.435, 0.718, 0.875); // Mineral cerulean sky
        vec3 cPaleBlue = vec3(0.725, 0.858, 0.928); // Glacier mist glaze
        vec3 cSage     = vec3(0.718, 0.812, 0.642); // Soft celadon / pistachio
        vec3 cApricot  = vec3(0.882, 0.568, 0.398); // Warm terracotta / ochre glaze
        vec3 cLavender = vec3(0.785, 0.768, 0.886); // Periwinkle mist
        vec3 cBlush    = vec3(0.922, 0.722, 0.686); // Warm dusty rose
        vec3 cInkRim   = vec3(0.145, 0.175, 0.210); // Palette-knife dark mineral lip

        // Spatial pigment lobe weights across geometry & stroke field
        float warmZone = smoothstep(-0.25, 0.65, -vLocalPos.x * 0.75 + vLocalPos.y * 0.65 + h0 * 0.48);
        float skyZone  = smoothstep(-0.30, 0.65,  vLocalPos.x * 0.78 - vLocalPos.y * 0.25 - h0 * 0.42);
        float lavZone  = smoothstep(0.15, 0.85,   vLocalPos.z * 0.75 + vLocalPos.y * 0.55 + h0 * 0.30);

        vec3 basePigment = mix(cSage, cPaleBlue, skyZone);
        basePigment = mix(basePigment, cSkyBlue, smoothstep(0.32, 0.88, skyZone) * 0.78);
        basePigment = mix(basePigment, cApricot, smoothstep(0.42, 0.92, warmZone) * 0.72);
        basePigment = mix(basePigment, cLavender, lavZone * 0.52);
        basePigment = mix(basePigment, cBlush, fill * warmZone * 0.36);

        // Light gallery canvas rendering: luminous impasto glaze + creamy highlights + dark knife lip
        vec3 colLight = mix(basePigment * 0.84, mix(basePigment, cGesso, 0.54), smoothstep(0.18, 0.88, ndl));
        colLight = mix(colLight, cGesso, paintLip * 0.32 + oilSheen * 0.42);
        colLight = mix(colLight, cSkyBlue * 0.82, fres * 0.34);
        colLight = mix(colLight, cInkRim, darkCrease * 0.26);
        // Subtle tactile matte paper/canvas grain
        colLight += (grain - 0.5) * 0.032;

        // Optional dark gallery mode: deep oil-ground mineral pigments (zero cyber neon)
        vec3 darkUnder = vec3(0.115, 0.125, 0.148);
        vec3 colDark = mix(darkUnder, basePigment * 0.64, smoothstep(0.16, 0.92, ndl));
        colDark += basePigment * (fres * 0.34 + oilSheen * 0.26);
        colDark = mix(colDark, cGesso * 0.78, paintLip * 0.20);
        colDark += (grain - 0.5) * 0.036;

        vec3 finalCol = mix(colDark, colLight, uLightMode);
        gl_FragColor = vec4(finalCol, uOpacity);
      }
    `,
  });
}

/**
 * 18,000-Particle Mineral Pigment & Sumi-Ink Morph Cloud Material.
 * Particles carry soft cerulean, sage, apricot, lavender, and crisp Sumi-black
 * pigment flecks that curl-disperse and re-converge when switching CAD parts.
 */
export function createMorphCloudMaterial(pixelRatio = 1) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uDispersion: { value: 0 },
      uCloudMode: { value: 0 },
      uHaloAmp: { value: 1.0 },
      uLightMode: { value: 1.0 },
      uOpacity: { value: 0.82 },
      uPixelRatio: { value: pixelRatio },
      uPointerLocal: { value: new THREE.Vector3(99, 99, 99) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aPosTo;
      attribute vec3 aNormFrom;
      attribute vec3 aNormTo;
      attribute vec2 aSeed;

      uniform float uTime;
      uniform float uMorph;
      uniform float uDispersion;
      uniform float uCloudMode;
      uniform float uHaloAmp;
      uniform float uPixelRatio;
      uniform vec3 uPointerLocal;

      varying float vAlpha;
      varying float vPaletteKey;
      varying float vIsInkDot;

      vec3 curlField(vec3 p, float t) {
        float x = sin(p.y * 3.8 + t * 1.15) + cos(p.z * 3.4 - t * 0.95);
        float y = sin(p.z * 4.0 + t * 1.05) + cos(p.x * 3.6 + t * 0.88);
        float z = sin(p.x * 3.7 - t * 1.10) + cos(p.y * 3.3 + t * 1.00);
        return vec3(x, y, z) * 0.5;
      }

      void main() {
        float localT = clamp((uMorph * 1.24) - aSeed.x * 0.24, 0.0, 1.0);
        float smoothT = localT * localT * (3.0 - 2.0 * localT);

        vec3 basePos = mix(position, aPosTo, smoothT);
        vec3 baseNorm = normalize(mix(aNormFrom, aNormTo, smoothT) + vec3(0.0001));

        float morphBurst = sin(localT * 3.14159265) * uDispersion;

        float isHalo = step(0.70, aSeed.x);
        float breath = 0.5 + 0.5 * sin(uTime * 1.0 + aSeed.y * 6.2831);
        float ambientLift = isHalo * (0.022 + aSeed.y * 0.14 * breath) * uHaloAmp;
        float cloudLift = uCloudMode * (0.012 + aSeed.y * 0.055 * breath);

        vec3 curl = curlField(basePos * 1.45, uTime * 0.72 + aSeed.x * 2.0);
        vec3 displaced = basePos
          + baseNorm * (ambientLift + cloudLift + morphBurst * (0.24 + aSeed.y * 0.28))
          + curl * (morphBurst * 0.26 + isHalo * 0.032 * uHaloAmp + uCloudMode * 0.022);

        vec3 toPtr = displaced - uPointerLocal;
        float distPtr = length(toPtr);
        if (distPtr < 0.58) {
          float push = (1.0 - distPtr / 0.58);
          displaced += normalize(toPtr + vec3(0.0001)) * (push * push * 0.13);
        }

        vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        // ~6% of outer flecks become crisp Sumi-black / gesso registration dots
        vIsInkDot = step(0.94, aSeed.y);
        float baseSize = mix(1.35, 2.8, aSeed.y) + morphBurst * 0.9 + vIsInkDot * 1.1;
        float ptSize = baseSize * uPixelRatio * (3.25 / max(1.35, -mvPosition.z));
        gl_PointSize = clamp(ptSize, 1.1, 6.2);

        vAlpha = mix(0.44, 0.90, aSeed.y) * mix(1.0, 0.70, isHalo * (1.0 - uCloudMode));
        vPaletteKey = clamp(0.5 + basePos.x * 0.42 - basePos.y * 0.28 + (aSeed.x - 0.5) * 0.35, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uLightMode;
      uniform float uOpacity;

      varying float vAlpha;
      varying float vPaletteKey;
      varying float vIsInkDot;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;

        float disc = smoothstep(0.5, 0.18, d);

        vec3 cApricot  = vec3(0.855, 0.515, 0.355);
        vec3 cSage     = vec3(0.565, 0.695, 0.495);
        vec3 cCerulean = vec3(0.325, 0.635, 0.815);
        vec3 cLavender = vec3(0.665, 0.645, 0.815);

        vec3 pigment = vPaletteKey < 0.33
          ? mix(cApricot, cSage, vPaletteKey / 0.33)
          : (vPaletteKey < 0.68
              ? mix(cSage, cCerulean, (vPaletteKey - 0.33) / 0.35)
              : mix(cCerulean, cLavender, (vPaletteKey - 0.68) / 0.32));

        vec3 lightInk = vec3(0.11, 0.12, 0.14);
        vec3 darkChalk = vec3(0.93, 0.92, 0.89);

        vec3 colLight = mix(pigment, lightInk, vIsInkDot * 0.88);
        vec3 colDark  = mix(pigment * 1.08, darkChalk, vIsInkDot * 0.85);
        vec3 col = mix(colDark, colLight, uLightMode);

        gl_FragColor = vec4(col, disc * vAlpha * uOpacity);
      }
    `,
  });
}

/**
 * Subtle Full-Viewport Impasto Oil-Wash Background Plane.
 * Renders soft, organic overlapping brushstrokes of cerulean, celadon sage,
 * warm apricot, blush rose, and periwinkle with delicate paper tooth and
 * palette-knife edge arcs, keeping typography effortlessly readable.
 */
export function createPainterlyWashMaterial() {
  return new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uLightMode: { value: 1.0 },
      uAspect: { value: 1.6 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.999, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uScroll;
      uniform float uLightMode;
      uniform float uAspect;
      uniform vec2 uPointer;

      varying vec2 vUv;

      float ign(vec2 p) {
        vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
        return fract(magic.z * fract(dot(p, magic.xy)));
      }

      // Soft sculpted palette-knife lobe SDF (elliptical arched oil smear)
      float paintLobe(vec2 p, vec2 c, vec2 rad, float ang) {
        vec2 d = p - c;
        float ca = cos(ang);
        float sa = sin(ang);
        vec2 r = vec2(d.x * ca - d.y * sa, d.x * sa + d.y * ca);
        r.y += sin(r.x * 2.4) * 0.08;
        return length(r / rad);
      }

      void main() {
        vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);
        float t = uTime * 0.11;
        vec2 ptrShift = (uPointer - 0.5) * 0.045;
        vec2 sp = p + vec2(0.0, uScroll * 0.22) - ptrShift;

        // Five broad overlapping oil-impasto washes positioned around the open gallery space
        float dSky  = paintLobe(sp, vec2(0.46 + sin(t) * 0.03, -0.06 + cos(t * 0.8) * 0.025), vec2(0.46, 0.36), -0.32);
        float dSage = paintLobe(sp, vec2(0.18 + cos(t * 0.9) * 0.025, 0.14 + sin(t * 0.7) * 0.02), vec2(0.42, 0.30), 0.26);
        float dApri = paintLobe(sp, vec2(-0.08 + sin(t * 0.7) * 0.02, 0.34), vec2(0.34, 0.22), 0.42);
        float dLav  = paintLobe(sp, vec2(0.36, 0.26 + cos(t * 0.6) * 0.02), vec2(0.30, 0.20), -0.58);
        float dBlush = paintLobe(sp, vec2(-0.56, -0.26 + sin(t * 0.8) * 0.02), vec2(0.38, 0.28), 0.18);

        float mSky   = smoothstep(1.06, 0.34, dSky);
        float mSage  = smoothstep(1.04, 0.36, dSage);
        float mApri  = smoothstep(1.04, 0.34, dApri);
        float mLav   = smoothstep(1.02, 0.32, dLav);
        float mBlush = smoothstep(1.06, 0.38, dBlush);

        // Delicate raised paint-edge ridges along the rims of the washes
        float rimSky  = smoothstep(0.065, 0.0, abs(dSky - 0.88));
        float rimSage = smoothstep(0.060, 0.0, abs(dSage - 0.86));
        float rimLav  = smoothstep(0.055, 0.0, abs(dLav - 0.84));
        float rims = clamp(rimSky + rimSage + rimLav, 0.0, 1.0);

        // Light gallery gesso paper ground + luminous oil-wash pigments
        vec3 paperLight = vec3(0.961, 0.953, 0.933); // #F5F3EE
        vec3 colLight = paperLight;
        colLight = mix(colLight, vec3(0.928, 0.845, 0.822), mBlush * 0.36);
        colLight = mix(colLight, vec3(0.790, 0.858, 0.735), mSage * 0.42);
        colLight = mix(colLight, vec3(0.915, 0.708, 0.588), mApri * 0.34);
        colLight = mix(colLight, vec3(0.618, 0.822, 0.922), mSky * 0.44);
        colLight = mix(colLight, vec3(0.818, 0.805, 0.905), mLav * 0.40);
        // Whisper-soft impasto ridge shadow + warm white ridge glint
        colLight = mix(colLight, vec3(0.34, 0.46, 0.54), rims * 0.09);

        // Optional Dark museum-charcoal oil ground
        vec3 paperDark = vec3(0.094, 0.098, 0.112); // #18191D
        vec3 colDark = paperDark;
        colDark = mix(colDark, vec3(0.24, 0.17, 0.16), mBlush * 0.22);
        colDark = mix(colDark, vec3(0.16, 0.22, 0.17), mSage * 0.26);
        colDark = mix(colDark, vec3(0.27, 0.17, 0.13), mApri * 0.24);
        colDark = mix(colDark, vec3(0.13, 0.22, 0.29), mSky * 0.30);
        colDark = mix(colDark, vec3(0.20, 0.19, 0.27), mLav * 0.26);
        colDark = mix(colDark, vec3(0.74, 0.80, 0.84), rims * 0.06);

        vec3 col = mix(colDark, colLight, uLightMode);
        // Subtle tactile cold-press cotton paper grain
        float grain = (ign(gl_FragCoord.xy) - 0.5) * 0.022;
        col += grain;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
