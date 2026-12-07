// Hjälmmodell för sponsorsidans vridbara hjälm. Renderas till bildrutor (se LÄS MIG.md).
import * as THREE from './node_modules/three/build/three.module.js';

const D2R = Math.PI / 180;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// mjuk "platå": 1 inne i [lo,hi], 0 utanför, kant e
const band = (x, lo, hi, e) => sm(lo - e, lo + e, x) * (1 - sm(hi - e, hi + e, x));
// rundad rektangel i (phi, theta), värde 0..1
const rrect = (p, t, p0, p1, t0, t1, e) => band(p, p0, p1, e) * band(t, t0, t1, e);

export const P = { a: 1.0, b: 1.04, cf: 1.30, cb: 1.24 };

// Skalets form. phi: 0 = fram, +90 = höger sida. theta: höjdvinkel. Grader in.
export function shellPoint(phiDeg, thDeg, offset = 0, relief = true) {
  const ph = phiDeg * D2R, th = thDeg * D2R;
  const s = Math.sin(ph), c = Math.cos(ph);
  const cz = c > 0 ? P.cf : P.cb;
  const rh = 1 / Math.sqrt((s * s) / (P.a * P.a) + (c * c) / (cz * cz)); // horisontell radie
  let x, y, z;
  if (th >= 0) {
    const ct = Math.cos(th), st = Math.sin(th);
    const dx = s * ct, dy = st, dz = c * ct;
    // lite "lådigare" än en ellipsoid: superellips
    const n = 2.5;
    const r = Math.pow(Math.pow(Math.abs(dx) / P.a, n) + Math.pow(Math.abs(dy) / P.b, n) + Math.pow(Math.abs(dz) / cz, n), -1 / n);
    x = dx * r; y = dy * r; z = dz * r;
  } else {
    const t = -th;
    const n = 2.5;
    const r0 = Math.pow(Math.pow(Math.abs(s) / P.a, n) + Math.pow(Math.abs(c) / cz, n), -1 / n);
    const m = 1 - 0.16 * Math.pow(t / (60 * D2R), 1.6);
    x = s * r0 * m; z = c * r0 * m; y = -1.02 * Math.sin(t);
  }
  let d = offset;
  if (relief) d += reliefAt(Math.abs(phiDeg), thDeg, phiDeg);
  if (d) {
    // förskjut längs ungefärlig normal (radiellt räcker här)
    const l = Math.hypot(x, y * 0.6, z) || 1;
    x += (x / l) * d; y += (y * 0.6 / l) * d; z += (z / l) * d;
  }
  return new THREE.Vector3(x, y, z);
}

// Relief: paneler, åsar och spår. ap = |phi|
export function reliefAt(ap, th) {
  let d = 0;
  // pannplatta
  d += 0.030 * rrect(ap, th, -1, 40, 1, 27, 2.5);
  // ås över hjässan (lateral vinkel liten)
  const lat = Math.asin(Math.min(1, Math.abs(Math.sin(ap * D2R) * Math.cos(th * D2R)))) / D2R;
  d += 0.035 * (1 - sm(9, 13, lat)) * sm(30, 40, th + (ap > 90 ? 60 : 0));
  // sidopanel
  d += 0.028 * rrect(ap, th, 46, 128, -20, 17, 2.5);
  // övre kant runt om (ett litet steg)
  d += 0.018 * band(th, 27, 33, 1.5) * sm(38, 46, ap);
  // nackparti
  d += 0.022 * rrect(ap, th, 136, 200, -30, 12, 3);
  d -= 0.022 * slotDip(ap, th);
  return d;
}

// Ventiler: [phi0, phi1, th0, th1, skew]
const SLOTS = [
  [56, 88, 9.5, 13.5, 0.12], [56, 92, 2.5, 6.5, 0.12], [58, 96, -4.5, -0.5, 0.12],   // sida fram
  [136, 150, 14, 24, 0], [138, 152, 1, 10, 0], [140, 154, -12, -3, 0],               // sida bak
  [20, 46, 50, 55, -0.1], [112, 140, 44, 49, 0.1],                                    // uppe
];
const inSlot = (ap, th, grow = 0) => {
  for (const [p0, p1, t0, t1, skew] of SLOTS) {
    const tt = th - skew * (ap - (p0 + p1) / 2);
    if (ap > p0 - grow && ap < p1 + grow && tt > t0 - grow && tt < t1 + grow) return true;
  }
  return false;
};
// mjuk försänkning runt ventilerna
function slotDip(ap, th) {
  let v = 0;
  for (const [p0, p1, t0, t1, skew] of SLOTS) {
    const tt = th - skew * (ap - (p0 + p1) / 2);
    v = Math.max(v, band(ap, p0 - 1.2, p1 + 1.2, 1.6) * band(tt, t0 - 1.0, t1 + 1.0, 1.4));
  }
  return v;
}
const lowerEdge = (ap) => {
  if (ap < 58) return -4;
  if (ap < 84) return -4 - 24 * sm(58, 84, ap);
  if (ap < 132) return -28;
  return -28 - 8 * sm(132, 160, ap);
};
const earGuard = (ap, th) => ap > 93 && ap < 127 && th < -24 && th > -52;

// Var skalet finns (1) eller är öppet (0)
export function shellMask(ap, th, vents = true) {
  let m = th > lowerEdge(ap) ? 1 : 0;
  if (earGuard(ap, th)) m = 1;
  if (vents && inSlot(ap, th)) m = 0;
  return m;
}

export function buildHelmet() {
  const g = new THREE.Group();

  // ---------- skal ----------
  const T0 = -60, T1 = 90;
  const grid = (NP, NT, fn) => {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= NT; j++) {
      const th = T0 + (T1 - T0) * j / NT;
      for (let i = 0; i <= NP; i++) {
        const ph = -180 + 360 * i / NP;
        const p = fn(ph, th);
        pos.push(p.x, p.y, p.z); uv.push(i / NP, j / NT);
      }
    }
    for (let j = 0; j < NT; j++) for (let i = 0; i < NP; i++) {
      const a = j * (NP + 1) + i, b = a + 1, c = a + NP + 1, d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  };

  // texturer i (phi, theta)-rymd
  const W = 4096, H = 1706;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const aC = mk(), cC = mk(), lA = mk(), lC = mk();
  const ctxs = [aC, cC, lA, lC].map(c => c.getContext('2d'));
  const imgs = ctxs.map(c => c.createImageData(W, H));
  const navy = [23, 31, 58];
  const put = (img, o, r, g2, b) => { img.data[o] = r; img.data[o + 1] = g2; img.data[o + 2] = b; img.data[o + 3] = 255; };
  for (let y = 0; y < H; y++) {
    const th = T0 + (T1 - T0) * (1 - (y + 0.5) / H);
    for (let x = 0; x < W; x++) {
      const ph = -180 + 360 * (x + 0.5) / W, ap = Math.abs(ph);
      const o = (y * W + x) * 4;
      const m = shellMask(ap, th) * 255;
      put(imgs[0], o, m, m, m);
      let col = navy;
      if (ap > 100 && ap < 120 && th < -30 && th > -46) col = [14, 15, 20];   // mörk skumplatta i öronskyddet
      put(imgs[1], o, col[0], col[1], col[2]);
      // insida: stoppning i kuddar med mörka skarvar
      const lm = shellMask(ap, th + 2.5, false) * 255;
      put(imgs[2], o, lm, lm, lm);
      const cell = (v, n) => { const f = (v / n) % 1; return Math.min(f, 1 - f) * n; };
      const seam = Math.min(cell(ph + 180, 30), cell(th + 60, 22));
      const k = 0.55 + 0.45 * sm(0.6, 3.5, seam);
      put(imgs[3], o, 34 * k, 36 * k, 42 * k);
    }
  }
  ctxs.forEach((c, i) => c.putImageData(imgs[i], 0, 0));
  const texs = [aC, cC, lA, lC].map(c => new THREE.CanvasTexture(c));
  const [aTex, cTex, lATex, lCTex] = texs;
  cTex.colorSpace = THREE.SRGBColorSpace; lCTex.colorSpace = THREE.SRGBColorSpace;
  for (const t of texs) { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; }

  const shellMat = new THREE.MeshPhysicalMaterial({
    map: cTex, alphaMap: aTex, alphaTest: 0.5, side: THREE.DoubleSide,
    roughness: 0.42, metalness: 0.0, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 0.75,
  });
  g.add(new THREE.Mesh(grid(720, 300, (ph, th) => shellPoint(ph, th)), shellMat));
  // godstjocklek: några lager innanför ytan
  const wallMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(navy[0] / 255, navy[1] / 255, navy[2] / 255).convertSRGBToLinear().multiplyScalar(0.8), alphaMap: aTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, envMapIntensity: 0.6 });
  for (let k = 1; k <= 7; k++) g.add(new THREE.Mesh(grid(540, 220, (ph, th) => shellPoint(ph, th, -0.008 * k)), wallMat));

  // ---------- insida (mörk stoppning) ----------
  const linerMat = new THREE.MeshStandardMaterial({ map: lCTex, alphaMap: lATex, alphaTest: 0.5, roughness: 1, envMapIntensity: 0.55, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(grid(360, 150, (ph, th) => shellPoint(ph, th, -0.085, false)), linerMat));

  // ---------- skruvar i pannan ----------
  const screwMat = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.4, metalness: 0.6 });
  for (const ph of [-11, 11]) {
    const p = shellPoint(ph, 6.5, 0.004);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.038, 24, 16), screwMat); s.position.copy(p); s.scale.set(1, 1, 0.45); g.add(s);
  }

  // ---------- visir ----------
  const vpos = [], vidx = [];
  const VP = 120, VT = 40;
  const vBottom = ph => -44 + 12 * Math.pow(Math.abs(ph) / 76, 2.4);     // nederkant, högre ut mot sidorna
  for (let j = 0; j <= VT; j++) for (let i = 0; i <= VP; i++) {
    const ph = -76 + 152 * i / VP;
    const th = -3.5 + (vBottom(ph) + 3.5) * j / VT;
    const p = shellPoint(ph, th, 0.05 + 0.05 * (j / VT), false);
    vpos.push(p.x, p.y, p.z);
  }
  for (let j = 0; j < VT; j++) for (let i = 0; i < VP; i++) { const a = j * (VP + 1) + i, b = a + 1, c = a + VP + 1, d = c + 1; vidx.push(a, b, d, a, d, c); }
  const vgeo = new THREE.BufferGeometry(); vgeo.setAttribute('position', new THREE.Float32BufferAttribute(vpos, 3)); vgeo.setIndex(vidx); vgeo.computeVertexNormals();
  const visorMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.13, roughness: 0.03, metalness: 0, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.2 });
  const visor = new THREE.Mesh(vgeo, visorMat); visor.renderOrder = 5; g.add(visor);
  // visirets kant
  const edgePts = [];
  for (let i = 0; i <= VP; i++) { const ph = -76 + 152 * i / VP; edgePts.push(shellPoint(ph, vBottom(ph), 0.10, false)); }
  for (let j = VT; j >= 0; j--) edgePts.push(shellPoint(76, -3.5 + (vBottom(76) + 3.5) * j / VT, 0.05 + 0.05 * (j / VT), false));
  for (let i = VP; i >= 0; i--) { const ph = -76 + 152 * i / VP; edgePts.push(shellPoint(ph, -3.5, 0.05, false)); }
  for (let j = 0; j <= VT; j++) edgePts.push(shellPoint(-76, -3.5 + (vBottom(-76) + 3.5) * j / VT, 0.05 + 0.05 * (j / VT), false));
  const edge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edgePts, true, 'catmullrom', 0.1), 600, 0.006, 6, true),
    new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, roughness: 0.2 }));
  edge.renderOrder = 6; g.add(edge);
  // visirfästen med skruvar
  const navyMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(navy[0] / 255, navy[1] / 255, navy[2] / 255).convertSRGBToLinear(), roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.5 });
  for (const sgn of [-1, 1]) for (const th of [-10, -19]) {
    const p = shellPoint(sgn * 71, th, 0.085, false);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.04, 24, 16), navyMat); s.position.copy(p); s.scale.set(0.5, 1, 1); g.add(s);
  }

  // ---------- remmar ----------
  const strapMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.012, 0.016, 0.035), roughness: 0.9, envMapIntensity: 0.5 });
  const tube = (pts, r = 0.024) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, r, 10, false), strapMat); m.scale.set(1, 1, 1); g.add(m); };
  for (const sgn of [-1, 1]) {
    const earF = shellPoint(sgn * 96, -50, -0.02, false), earB = shellPoint(sgn * 124, -48, -0.02, false);
    const join = new THREE.Vector3(sgn * 0.78, -1.18, 0.30);
    const chin = new THREE.Vector3(sgn * 0.30, -1.58, 0.62);
    tube([earF, earF.clone().lerp(join, 0.5).add(new THREE.Vector3(sgn * 0.03, 0, 0.02)), join]);
    tube([earB, earB.clone().lerp(join, 0.5).add(new THREE.Vector3(sgn * 0.04, 0, -0.02)), join]);
    tube([join, new THREE.Vector3(sgn * 0.62, -1.42, 0.48), chin, new THREE.Vector3(0, -1.63, 0.70)]);
  }
  return g;
}

// Symmetrisk studiomiljö (ljuslådor), så att spegelvända rutor stämmer
export function buildEnvScene() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x15171b);
  const box = (w, h, x, y, z, rx, ry, e) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(e, e, e), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m);
  };
  box(9, 7, 0, 7, 1.5, Math.PI / 2, 0, 9);          // stor ljuslåda ovanför
  box(2.2, 7, -6.5, 1.5, 2.5, 0, Math.PI / 2.6, 5);   // sidoljus
  box(2.2, 7, 6.5, 1.5, 2.5, 0, -Math.PI / 2.6, 5);
  box(8, 3, 0, 0.5, 9, 0, Math.PI, 2.2);            // mjukt framljus
  box(14, 14, 0, -6, 0, -Math.PI / 2, 0, 1.2);      // ljust golv (studsljus)
  box(10, 5, 0, 2.5, -8, 0, 0, 1.6);                // bakljus
  return s;
}
