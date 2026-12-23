// 1000 Gün — belediye binasının parkında yürüyüş. Her adımda bir konu kartı.
// ?adim=<k> doğrudan durağa · ?gece=1 · ?shot=1 tek kare (ekran görüntüsü aracı)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { belediyeHD, bench } from '../../sehir-test/hd.js';
import { DURAKLAR, GIRIS } from './duraklar.js';
import { sahaKur } from './saha.js';

const q = new URLSearchParams(location.search);
const SHOT = q.has('shot');
const $ = s => document.querySelector(s);
const MOBIL = innerWidth < 900;
const azalt = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad = n => String(n).padStart(2, '0');
const kisit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const yum = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
let seed = 21; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + rnd() * (b - a);

/* ---------------- veri ---------------- */
const LISTE = DURAKLAR;
const N = LISTE.length;
const ADIM = N + 2;                       // 0 açılış, 1..N konu durağı, N+1 kapanış (belediye önü)
const etiket = v => v[2] || (v[1][0].toLocaleUpperCase('tr') + v[1].slice(1));

/* ---------------- renderer ---------------- */
const W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(SHOT ? 1.5 : Math.min(devicePixelRatio, MOBIL ? 1.75 : 1.5));
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
$('#sahne').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const PUS_GUN = new THREE.Color(0xf3e9da), PUS_GECE = new THREE.Color(0x0d1a22);
scene.fog = new THREE.FogExp2(PUS_GUN.clone(), 0.0034);
const camera = new THREE.PerspectiveCamera(MOBIL && W / H < .8 ? 62 : 46, W / H, 0.1, 3000);

const mgr = new THREE.LoadingManager();
let enIleri = 0; mgr.onProgress = (_, a, b) => { enIleri = Math.max(enIleri, a / b); window.parkIlerleme?.(enIleri); };
const tl = new THREE.TextureLoader(mgr);
const aniso = renderer.capabilities.getMaxAnisotropy();
const yol = f => new URL(f, import.meta.url).href;   // dosyalar bu betiğe göre bulunur: sayfa hangi adreste olursa olsun çalışır
const VA = yol('../../sahne-park/varlik/');
const tex = (f, srgb = true) => { const t = tl.load(VA + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const T = { grass: tex('leafy_grass_diff.webp'), pave: tex('herringbone_pavement_diff.webp'), conc: tex('concrete_pavement_diff.webp'), wall: tex('beige_wall_diff.webp'), roof: tex('clay_roof_tiles_diff.webp') };

/* ---------------- gökyüzü ---------------- */
const SUN = new THREE.Vector3(-0.55, 0.42, 0.72).normalize();   // arkadan-soldan, yumuşak öğleden sonra
const gokU = { uSun: { value: SUN }, uGece: { value: 0 } };
const gok = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: gokU,
  vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
  fragmentShader: `uniform vec3 uSun; uniform float uGece; varying vec3 vD;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
    void main(){ vec3 d = normalize(vD); float e = max(d.y, 0.);
      vec3 gun = mix(vec3(.98,.90,.80), vec3(.42,.62,.90), pow(e, .42));
      float s = max(dot(d, uSun), 0.); gun += vec3(1.,.8,.55) * (pow(s, 8.) * .35 + pow(s, 300.) * 4.);
      vec3 gece = mix(vec3(.10,.15,.22), vec3(.02,.04,.09), pow(e, .5));
      vec3 sd = floor(d * 420.); float yildiz = step(.9975, h(sd)) * smoothstep(.05, .3, e);
      gece += yildiz * .9;
      gl_FragColor = vec4(mix(gun, gece, uGece), 1.); }` }));
gok.frustumCulled = false; scene.add(gok);
{
  const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 8), new THREE.MeshBasicMaterial({ color: 0xe8edf2, side: THREE.BackSide })));
  es.add(new THREE.HemisphereLight(0xffffff, 0x9a8f78, 1));
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(es, 0.04).texture; scene.environmentIntensity = 0.55;
}
const hemi = new THREE.HemisphereLight(0xfff6e8, 0x8c9a6a, 1.15); scene.add(hemi);
const gunes = new THREE.DirectionalLight(0xffe3c2, 2.9);
gunes.castShadow = true; gunes.shadow.mapSize.setScalar(MOBIL ? 2048 : 3072);
Object.assign(gunes.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 });
gunes.shadow.bias = -0.0004; gunes.shadow.normalBias = 0.04; gunes.shadow.radius = 4;
scene.add(gunes, gunes.target);

/* ---------------- malzemeler ---------------- */
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const pbr = (map, color, rep = 1, o = {}) => { const t = map.clone(); t.repeat.setScalar(rep); t.needsUpdate = true; return std(color, { map: t, ...o }); };
const L = {   // açık dünyadaki belediye binasının malzemeleri, aynen
  plaster: pbr(T.wall, 0xfff3dc), base: pbr(T.conc, 0xcfc3ae, 0.5), trim: std(0xf6f1e6, { roughness: 0.7 }), trimSoft: std(0xece2cc), trimDark: std(0x3a4148, { roughness: 0.5, metalness: 0.3 }),
  roof: pbr(T.roof, 0xe9a68a, 2.2), roofFlat: pbr(T.conc, 0x9a9690, 0.6),
  winGlass: std(0x23323d, { roughness: 0.04, metalness: 0.1, envMapIntensity: 1.6 }), plaza: pbr(T.pave, 0xe8ddcc, 1.5), grass: pbr(T.grass, 0xb5c99a), hedge: pbr(T.grass, 0x6f8f55, 0.5),
  atrium: std(0x1f6b57, { roughness: 0.05, metalness: 0.2, envMapIntensity: 1.8 }), mullion: std(0xd9dde0, { roughness: 0.35, metalness: 0.7 }), stone: pbr(T.conc, 0xe7e1d6, 0.6),
  bronze: std(0x4d3b28, { roughness: 0.35, metalness: 0.9 }), white: pbr(T.wall, 0xffffff, 0.6), metal: std(0xcfd4d8, { roughness: 0.25, metalness: 1 }), metalDark: std(0x2c3237, { roughness: 0.45, metalness: 0.8 }),
  lampGlass: std(0xfff6e0, { roughness: 0.2, emissive: 0xffc77a, emissiveIntensity: 0 }), wood: std(0x8a6240, { roughness: 0.7 }), leaf: std(0xc4d0b0, { roughness: 1 }), bark: std(0x5d4a3a), cypress: std(0x2f4a2c, { roughness: 0.9 }),
  carGlass: std(0x0e1418, { roughness: 0.05, metalness: 0.3 }), tire: std(0x1b1d1f), winColor: c => c.setHSL(0.58, 0.12, 0.55 + Math.random() * 0.3), leafL: 0.3,
};
const sh = o => { o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };

/* ---------------- belediye binası (açık dünyadaki hâliyle) ---------------- */
const bina = new THREE.Group(); scene.add(bina);
belediyeHD(L, bina); sh(bina);

/* ---------------- patika ---------------- */
// Güneyden (z≈+250) belediye meydanına (z≈+44) kıvrılarak çıkan yol
const YOL = new THREE.CatmullRomCurve3([
  [6, 262], [-4, 240], [-20, 222], [-28, 200], [-16, 178], [6, 164], [22, 146], [20, 124], [4, 108], [-14, 94], [-16, 76], [-4, 60], [2, 46], [2, 36],
].map(([x, z]) => new THREE.Vector3(x, 0, 36 + (z - 36) * 0.62)), false, 'catmullrom', 0.5);
const YG = 3.4;   // yol genişliği
const ornek = YOL.getSpacedPoints(900);
const yolMesafe = (x, z) => { let m = 1e9; for (let i = 0; i < ornek.length; i += 2) { const p = ornek[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };

/* ---------------- durak planı: duraklar, saha işleri, banklar ---------------- */
const UBAS = 0.035, USON = 0.86;
const durakU = k => k === 0 ? 0 : k === ADIM - 1 ? 1 : UBAS + (USON - UBAS) * (k - 1) / (N - 1);
const yanVek = u => { const t = YOL.getTangentAt(kisit(u)); return new THREE.Vector3(-t.z, 0, t.x).normalize(); };
const durakYan = k => k % 2 ? 1 : -1;                     // çiçek tarhı / saha işinin tarafı
// saha işi: du = duraktan ne kadar ileride, ofs = yoldan uzaklık, acik = çevresinde ağaçsız yarıçap
const SAHA_AYAR = { iletisim: { du: 0.036, ofs: 2.9, acik: 3.6 }, temizlik: { du: 0.05, ofs: 4.9, acik: 4.8 }, imar: { du: 0.058, ofs: 8, acik: 6 }, kentsel: { du: 0.04, ofs: 3.6, acik: 3.6 }, zabita: { du: 0.062, ofs: 7.2, acik: 5.4, sag: 0.27, uzak: 1.35 },
  akilli: { du: 0.038, ofs: 3.3, acik: 3 }, sosyal: { du: 0.04, ofs: 4.4, acik: 4.6 }, afet: { du: 0.06, ofs: 10, acik: 6.5, ters: true }, oki: { du: 0.05, ofs: 5.4, acik: 4.6 }, fen: { du: 0.055, ofs: 6.6, acik: 6.2 }, basin: { du: 0.032, ofs: 2.6, acik: 2.2 }, veteriner: { du: 0.034, ofs: 3.8, acik: 3.2 }, iklim: { du: 0.036, ofs: 3.9, acik: 4 },
  spor: { du: 0.046, ofs: 6.2, acik: 7 }, park: { du: 0.044, ofs: 4.2, acik: 6 }, kultur: { du: 0.044, ofs: 5.4, acik: 6.2 }, dunya: { du: 0.036, ofs: 2.9, acik: 3 }, gunes: { du: 0.046, ofs: 5, acik: 5 } };
const EK = [];   // aynı durağın ikinci, üçüncü işi: [{id, pos, ry, acik}]
const SAHA = {};   // k -> {id, pos, ry, acik}
LISTE.forEach((m, i) => {
  const a = SAHA_AYAR[m.sahne]; if (!a) return; const k = i + 1, u = Math.min(1, durakU(k) + a.du), sy = durakYan(k) * (a.ters ? -1 : 1), y = yanVek(u);
  const pos = YOL.getPointAt(u).addScaledVector(y, sy * (YG / 2 + a.ofs)), yon = YOL.getPointAt(durakU(k)).sub(pos);   // ön yüz durağa bakar
  SAHA[k] = { id: m.sahne, pos, ry: Math.atan2(yon.x, yon.z), acik: a.acik, geri: a.geri || 0, sag: a.sag || 0.32, uzak: a.uzak || 1 };
  for (const e of m.ek || []) { const b = SAHA_AYAR[e.sahne], eu = Math.min(1, durakU(k) + e.du), ey = yanVek(eu), es = (e.ayni ? 1 : -1) * sy, ep = YOL.getPointAt(eu).addScaledVector(ey, es * (YG / 2 + b.ofs)), yn = YOL.getPointAt(Math.max(0, eu - 0.03)).sub(ep);
    EK.push({ id: e.sahne, pos: ep, ry: Math.atan2(yn.x, yn.z), acik: b.acik }); }
});
const BANK = [];   // saha işi olmayan her üçüncü durakta, yola bakan bank
for (let k = 1; k <= N; k++) if (!SAHA[k] && k % 3 === 0 && k !== 18) {   // 18: bank kameranın dibine düşüyor
  const u = durakU(k) + 0.01, y = yanVek(u), sy = -durakYan(k), pos = YOL.getPointAt(u).addScaledVector(y, sy * (YG / 2 + 0.75)), yon = y.clone().multiplyScalar(-sy);
  BANK.push({ pos, ry: Math.atan2(yon.x, yon.z) });
}
const bosMu = (x, z, pay = 0) => { for (const k in SAHA) { const o = SAHA[k]; if (Math.hypot(o.pos.x - x, o.pos.z - z) < o.acik + pay) return false; }
  for (const o of EK) if (Math.hypot(o.pos.x - x, o.pos.z - z) < o.acik + pay) return false;
  for (const b of BANK) if (Math.hypot(b.pos.x - x, b.pos.z - z) < 2.2 + pay) return false; return true; };
{
  const n = ornek.length, pos = [], uv = [], idx = []; let s = 0;
  for (let i = 0; i < n; i++) {
    const p = ornek[i], t = YOL.getTangentAt(i / (n - 1)), yan = new THREE.Vector3(-t.z, 0, t.x).normalize();
    if (i) s += p.distanceTo(ornek[i - 1]);
    for (const k of [-1, 1]) { const v = p.clone().addScaledVector(yan, k * YG / 2); pos.push(v.x, 0.03, v.z); uv.push((k + 1) / 2 * YG / 1.4, s / 1.4); }
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const yol = new THREE.Mesh(g, std(0xe9dfcf, { map: T.pave, roughness: 0.8 })); yol.receiveShadow = true; scene.add(yol);
  // taş bordür
  for (const k of [-1, 1]) {
    const bp = [], bi = [];
    for (let i = 0; i < n; i++) {
      const p = ornek[i], t = YOL.getTangentAt(i / (n - 1)), yan = new THREE.Vector3(-t.z, 0, t.x).normalize();
      const a = p.clone().addScaledVector(yan, k * YG / 2), b = p.clone().addScaledVector(yan, k * (YG / 2 + 0.18));
      bp.push(a.x, 0.09, a.z, b.x, 0.09, b.z);
      if (i) { const j = (i - 1) * 2; bi.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); }
    }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setIndex(bi); bg.computeVertexNormals();
    const m = new THREE.Mesh(bg, std(0xd8d2c6, { side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m);
  }
}

/* ---------------- zemin (çim, geniş ölçekli renk oynaması) ---------------- */
{
  const g = new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(0, 0, 100);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 900 / 5, uv.getY(i) * 900 / 5);
  const m = std(0xb7c98e, { map: T.grass, roughness: 0.95 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(position,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vWp;
      float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float n1 = fbm(vWp*.035), n2 = fbm(vWp*.28+5.);
      diffuseColor.rgb *= mix(vec3(.80,.88,.66), vec3(1.08,1.05,.86), n1) * (.88 + .24*n2);`);
  };
  const zemin = new THREE.Mesh(g, m); zemin.receiveShadow = true; zemin.position.y = -0.01; scene.add(zemin);
}

/* ---------------- ağaçlar (instanced, sahne-park yaprak tekniği) ---------------- */
function tuval(w, h, ciz) { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; }
const yaprakDoku = tuval(256, 256, (g) => {
  for (let i = 0; i < 260; i++) {
    const a = rnd() * 6.283, r = Math.pow(rnd(), 0.7) * 112, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
    g.save(); g.translate(x, y); g.rotate(rnd() * 6.283); g.fillStyle = `hsl(${rr(78, 112)},${rr(30, 52)}%,${rr(26, 50)}%)`;
    g.beginPath(); g.ellipse(0, 0, rr(9, 15), rr(4, 7), 0, 0, 6.283); g.fill(); g.restore();
  }
});
const yaprakM = new THREE.MeshStandardMaterial({ map: yaprakDoku, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.8, vertexColors: true });
const kabukM = std(0x4b3d31, { roughness: 0.95 });
function tepe(cy, rx, ry, n, kart) {
  const parca = [], qq = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), c = new THREE.Vector3(0, cy, 0);
  for (let i = 0; i < n; i++) {
    const d = new THREE.Vector3(rr(-1, 1), rr(-1, 1), rr(-1, 1)); if (d.lengthSq() > 1 || d.lengthSq() < 0.01) { i--; continue; }
    d.normalize(); const rad = lerp(0.35, 1.0, Math.sqrt(rnd()));
    const s = kart * rr(0.7, 1.2), g = new THREE.PlaneGeometry(s, s);
    g.applyQuaternion(qq.setFromEuler(e.set(rr(0, 6.28), rr(0, 6.28), rr(0, 6.28)))); g.translate(d.x * rx * rad, cy + d.y * ry * rad, d.z * rx * rad);
    const pos = g.attributes.position, nor = g.attributes.normal, col = new Float32Array(pos.count * 3);
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k).sub(c); v.set(v.x / rx, v.y / ry, v.z / rx);
      const r = v.length(); v.normalize(); v.y += 0.35; v.normalize(); nor.setXYZ(k, v.x, v.y, v.z);
      col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = kisit(0.35 + 0.7 * Math.pow(r, 1.4)) * (0.8 + 0.2 * kisit(v.y));
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); parca.push(g);
  }
  return mergeGeometries(parca);
}
function govde(h) {
  const tr = 0.09 * h / 5, ps = [new THREE.CylinderGeometry(tr * 0.6, tr, h * 0.62, 8).translate(0, h * 0.31, 0)];
  for (let i = 0; i < 4; i++) { const Lb = h * rr(0.25, 0.36), b = new THREE.CylinderGeometry(tr * 0.25, tr * 0.5, Lb, 5).translate(0, Lb / 2, 0);
    b.rotateX(rr(0.5, 0.9)); b.rotateY((i / 4) * 6.28 + rr(-.3, .3)); b.translate(0, h * rr(0.42, 0.6), 0); ps.push(b); }
  return mergeGeometries(ps);
}
// prototipler: [yükseklik, dar mı]
const PROTO = [[7, false], [8.5, false], [6, false], [9.5, false], [10, true]];
const TEPE_RENK = [0xc2d27e, 0xb0cc72, 0xcadb8a, 0xa5c06a, 0x8fb05e];
const agacYer = PROTO.map(() => []);
function agacKoy(x, z, k = Math.floor(rnd() * 4)) { if (!bosMu(x, z, 1.5)) return; agacYer[k].push([x, z, rr(0.85, 1.2), rr(0, 6.28)]); }
// yol boyunca iki sıra + parkın içine dağınık
for (let i = 6; i < ornek.length - 40; i += 11) {
  const p = ornek[i]; if (p.z < 80) continue; const t = YOL.getTangentAt(i / (ornek.length - 1)), yan = new THREE.Vector3(-t.z, 0, t.x).normalize();
  for (const k of [-1, 1]) if (rnd() < 0.8) { const d = rr(6.5, 9.5); agacKoy(p.x + yan.x * k * d + rr(-1, 1), p.z + yan.z * k * d + rr(-1, 1)); }
}
for (let i = 0; i < 420; i++) {
  const x = rr(-150, 150), z = rr(40, 260);
  if (Math.abs(x) < 46 && z < 50) continue;
  if (Math.abs(x) < 30 && z < 96) continue;   // meydana bakış koridoru
  const d = yolMesafe(x, z); if (d < 9) continue;
  if (d < 26 && rnd() < 0.4) continue;
  agacKoy(x, z, rnd() < 0.12 ? 4 : undefined);
}
// binanın iki yanında ve arkasında servi/ağaç perdesi
for (let i = 0; i < 70; i++) { const a = rr(-1, 1) * 1.35, r = rr(52, 80); const x = Math.sin(a) * r, z = -Math.cos(a) * r - 8; if (z > 30) continue; agacKoy(x, z, rnd() < 0.5 ? 4 : undefined); }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0);
PROTO.forEach(([h, dar], k) => {
  const yer = agacYer[k]; if (!yer.length) return;
  const rx = dar ? h * 0.14 : h * 0.34, ry = dar ? h * 0.44 : rx * 0.85;
  const tg = tepe(dar ? h * 0.52 : h - ry * 0.95, rx, ry, dar ? 70 : Math.round(30 * rx), dar ? 1.0 : rx * 0.6);
  const ym = yaprakM.clone(); ym.color.set(TEPE_RENK[k]);
  const ti = new THREE.InstancedMesh(tg, ym, yer.length), gi = new THREE.InstancedMesh(govde(h), kabukM, yer.length);
  yer.forEach(([x, z, s, r], i) => { _m.compose(_v.set(x, 0, z), _q.setFromAxisAngle(_y, r), _s.setScalar(s)); ti.setMatrixAt(i, _m); gi.setMatrixAt(i, _m); });
  for (const im of [ti, gi]) { im.castShadow = true; im.receiveShadow = true; scene.add(im); }
});

/* ---------------- ot öbekleri ve çiçekler ---------------- */
const otDoku = tuval(128, 128, (g) => {
  for (let i = 0; i < 34; i++) { const x = rr(20, 108), hg = rr(50, 124), lean = rr(-26, 26), wd = rr(2.5, 4.5);
    g.fillStyle = `hsl(${rr(80, 105)},${rr(30, 50)}%,${rr(58, 80)}%)`;
    g.beginPath(); g.moveTo(x - wd, 128); g.quadraticCurveTo(x + lean * 0.3, 128 - hg * 0.6, x + lean, 128 - hg); g.quadraticCurveTo(x + lean * 0.3 + wd * 0.4, 128 - hg * 0.6, x + wd, 128); g.fill(); }
});
{
  const ps = []; for (let i = 0; i < 3; i++) ps.push(new THREE.PlaneGeometry(0.6, 0.5).translate(0, 0.25, 0).rotateY(i * Math.PI / 3));
  const og = mergeGeometries(ps); const nn = og.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);
  const om = new THREE.MeshStandardMaterial({ map: otDoku, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 });
  const yer = [];
  for (let i = 0; i < 26000 && yer.length < (MOBIL ? 6000 : 9000); i++) {
    const p = ornek[Math.floor(rnd() * (ornek.length - 30))], d = rr(YG / 2 + 0.35, 13), a = rr(0, 6.28);
    const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (yolMesafe(x, z) < YG / 2 + 0.3 || !bosMu(x, z, -0.6)) continue;
    yer.push([x, z, rr(0.4, 0.75), rr(0, 6.28)]);
  }
  const im = new THREE.InstancedMesh(og, om, yer.length), C = new THREE.Color();
  yer.forEach(([x, z, s, r], i) => { _m.compose(_v.set(x, 0, z), _q.setFromAxisAngle(_y, r), _s.set(s, s * rr(.8, 1.3), s)); im.setMatrixAt(i, _m); im.setColorAt(i, C.setHSL(rr(0.2, 0.27), rr(0.35, 0.5), rr(0.34, 0.46))); });
  im.receiveShadow = true; scene.add(im);
}

/* ---------------- duraklar ---------------- */
// Durak parametreleri: patika boyunca eşit aralık (açılış yukarıda, kapanış meydanda)
// her durağın önünde (yolun kenarında) çiçek tarhı + bank + lamba
const lambalar = [];
{
  const n = 520, cicek = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.075, 0), std(0xffffff, { roughness: 0.6 }), n * N), C = new THREE.Color();
  const renk = [0xd8344a, 0xf1c232, 0xf6f1e8, 0x9b59b6, 0xe67e22, 0xd11c3d];
  let j = 0;
  for (let k = 1; k <= N; k++) {
    const u = durakU(k), p = YOL.getPointAt(Math.min(1, u + 0.018)), t = YOL.getTangentAt(u), yan = new THREE.Vector3(-t.z, 0, t.x).normalize();
    const s = durakYan(k), merkez = p.clone().addScaledVector(yan, s * (YG / 2 + 3.2));
    const tarhVar = !SAHA[k] || SAHA_AYAR[SAHA[k].id].ters;   // iş karşı taraftaysa tarh kalır
    if (tarhVar) {
    const tarh = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.6, 0.22, 40), std(0x3a2a1e, { roughness: 1 })); tarh.position.copy(merkez).setY(0.05); tarh.receiveShadow = true; scene.add(tarh);
    const kenar = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.1, 6, 48), std(0xe0d9cc)); kenar.rotation.x = Math.PI / 2; kenar.position.copy(merkez).setY(0.14); scene.add(kenar);
    for (let i = 0; i < n; i++, j++) { const a = rr(0, 6.28), d = Math.sqrt(rnd()) * 2.35;
      _m.compose(_v.set(merkez.x + Math.cos(a) * d, rr(0.2, 0.42), merkez.z + Math.sin(a) * d), _q.identity(), _s.setScalar(rr(0.7, 1.3))); cicek.setMatrixAt(j, _m);
      cicek.setColorAt(j, C.set(renk[(k + Math.floor(d * 1.6)) % renk.length]).multiplyScalar(rr(0.85, 1.1))); }
    } else { for (let i = 0; i < n; i++, j++) cicek.setMatrixAt(j, _m.makeScale(0, 0, 0)); }
    // lamba ve bank (açık dünyadaki modeller)
    const lu = Math.min(1, u + 0.026), lt = YOL.getTangentAt(lu), ly = new THREE.Vector3(-lt.z, 0, lt.x).normalize(); const lp = YOL.getPointAt(lu).addScaledVector(ly, -s * (YG / 2 + 1.8));
    if (SAHA[k] && SAHA_AYAR[SAHA[k].id].ters) continue;   // iş lambanın tarafındaysa önünü kapatmasın
    const lg = parkLambasi(); lg.position.set(lp.x, 0, lp.z); scene.add(lg); lambalar.push(lp);
  }
  cicek.castShadow = true; scene.add(cicek);
}
/* binadaki iki bayraktan sağdakini belediye bayrağı yap (hd.js'e dokunmadan, yalnızca malzemesi değişir) */
{ const bayraklar = []; bina.traverse(m => { if (m.isMesh && m.geometry.type === 'PlaneGeometry' && m.geometry.parameters.width === 4.4 && Math.abs(m.position.y - 13.4) < 0.01) bayraklar.push(m); });
  bayraklar.sort((a, b) => a.position.x - b.position.x);
  const hedef = bayraklar[bayraklar.length - 1];
  if (hedef) { const lg = new Image();
    const ciz = (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
      if (lg.complete && lg.naturalWidth) { const s = h * 0.68; c.drawImage(lg, 58, 112, 286, 296, w / 2 - s * 0.483, h * 0.06, s * 0.966, s); }   // logo.png'nin boş kenarları kırpılır
      c.fillStyle = '#00463A'; c.textAlign = 'center'; c.font = '700 ' + Math.round(h * 0.18) + 'px Kurum, sans-serif'; c.fillText('OSMANGAZİ', w / 2, h * 0.92); };
    const t = tuval(768, 512, ciz); lg.onload = () => { ciz(t.image.getContext('2d'), 768, 512); t.needsUpdate = true; }; lg.src = yol('../varlik/logo.png');
    document.fonts.load('700 40px Kurum').then(() => lg.onload()).catch(() => {});
    hedef.material = new THREE.MeshStandardMaterial({ map: t, color: 0xc0c2be, side: THREE.DoubleSide, roughness: 0.95 }); } }   // gri çarpan: beyaz kumaş güneşte patlamasın

const geceTabela = [];   // gece ışıklanan tabelalar
const sahaAnim = [];   // yol kenarındaki canlı işler (oynayan hayvanlar)
// park lambası: zemine oturan beton kaide, konik direk, bilezik, topuz ve şapka
function parkLambasi() {
  const g = new THREE.Group(), y = (geo, m, h) => { const o = new THREE.Mesh(geo, m); o.position.y = h; g.add(o); return o; };
  y(new THREE.CylinderGeometry(0.26, 0.3, 0.3, 16).translate(0, 0.15, 0), L.stone, -0.02);
  y(new THREE.CylinderGeometry(0.17, 0.2, 0.5, 16).translate(0, 0.25, 0), L.metalDark, 0.26);
  y(new THREE.CylinderGeometry(0.055, 0.09, 3.6, 12).translate(0, 1.8, 0), L.metalDark, 0.7);
  y(new THREE.CylinderGeometry(0.11, 0.08, 0.16, 16).translate(0, 0.08, 0), L.metalDark, 4.25);
  y(new THREE.CylinderGeometry(0.14, 0.11, 0.08, 16), L.metalDark, 4.45);
  y(new THREE.SphereGeometry(0.3, 20, 14), L.lampGlass, 4.74);
  y(new THREE.ConeGeometry(0.2, 0.16, 16).translate(0, 0.08, 0), L.metalDark, 5.0);
  return sh(g);
}
// saha işleri ve banklar
{
  const gltfY = new GLTFLoader(mgr);
  const kur = sahaKur({ std, tuval, logoUrl: yol('../varlik/logo.png'), yukle: (u, f) => gltfY.load(u, f), hayvanYolu: yol('../varlik/hayvan/'), cafeLogoUrl: yol('../varlik/genc-cafe-logo.jpg'), kalpLogoUrl: yol('../varlik/bursanin-kalbi.png'), fidanTac: () => { const m = new THREE.Mesh(tepe(1.75, 0.5, 0.62, 26, 0.42), yaprakM.clone()); m.material.color.set(0xb4d27a); return m; } });
  for (const k in SAHA) { const o = SAHA[k], r = kur[o.id](), kt = new THREE.Box3().setFromObject(r.g).getSize(new THREE.Vector3()); o.en = kt.x; o.boy = kt.y; r.g.position.copy(o.pos); r.g.rotation.y = o.ry; scene.add(r.g); if (r.anim) sahaAnim.push(r.anim); r.g.traverse(m => { if (m.userData.geceTabela) { m.material.userData.taban = m.userData.taban || 0; geceTabela.push(m.material); } }); o.bak = r.bak.clone().applyEuler(r.g.rotation).add(o.pos); }
  for (const o of EK) { const r = kur[o.id](); r.g.position.copy(o.pos); r.g.rotation.y = o.ry; scene.add(r.g); if (r.anim) sahaAnim.push(r.anim); r.g.traverse(m => { if (m.userData.geceTabela) { m.material.userData.taban = m.userData.taban || 0; geceTabela.push(m.material); } }); }
  for (const b of BANK) { const g = new THREE.Group(); bench(L, g, 0, 0.25); g.position.set(b.pos.x, -0.3, b.pos.z); g.rotation.y = b.ry; sh(g); scene.add(g); }
}
// gece: lamba ışık havuzları (ucuz, ışık kaynağı yok)
const havuzDoku = tuval(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,205,140,1)'); r.addColorStop(.45, 'rgba(255,190,120,.45)'); r.addColorStop(1, 'rgba(255,180,110,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
const havuzM = new THREE.MeshBasicMaterial({ map: havuzDoku, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
for (const p of lambalar) { const m = new THREE.Mesh(new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), havuzM); m.position.set(p.x, 0.06, p.z); scene.add(m); }
// meydan lambaları için de havuz
for (const [x, z] of [[-4, 30], [8, 30], [-4, 8], [8, 8]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), havuzM); m.position.set(x, 0.36, z); scene.add(m); }

/* ---------------- kamera ---------------- */
const GOZ = 1.65;
// kartın boş bıraktığı alan: yc = alanın dikey ortası (-1..1), h/w = alanın ekrana oranı
const cer = {};
function cerceve(k) {
  if (cer[k]) return cer[k];
  if (!MOBIL) cer[k] = { yc: 0, h: 0.9, w: (innerWidth - 576) / innerWidth };
  else {
    const el = document.createElement('div'); el.className = 'metin'; el.style.visibility = 'hidden'; el.innerHTML = icerik(k); document.body.append(el);
    const ust = 62, alt = el.getBoundingClientRect().bottom - el.querySelector('.kart').offsetHeight - 6; el.remove();
    cer[k] = { yc: 1 - (ust + alt) / innerHeight, h: Math.max(0.08, (alt - ust) / innerHeight), w: 0.96 };
  }
  const o = SAHA[k];
  if (o) {   // iş bu alana sığana kadar patikada geri çekil
    const c = cer[k], tn = Math.tan(camera.fov * Math.PI / 360), gerek = Math.max(Math.min(o.en, 7.6) * (MOBIL ? 0.94 : 0.94 * o.uzak) / (2 * tn * camera.aspect * c.w), Math.min(o.boy, 4) / (2 * tn * c.h));
    let g = 0; while (g < 0.034 && durakU(k) - g > 0.004 && YOL.getPointAt(durakU(k) - g).distanceTo(o.pos) < gerek) g += 0.002;
    o.geri = g;
  }
  return cer[k];
}
function cerceveYenile() { for (const k in cer) delete cer[k]; if (!gecis) kamUygula(kamDurum(simdi)); }
function kamDurum(k) {   // durakta kameranın konumu ve bakışı
  if (k === 0) return MOBIL ? { p: new THREE.Vector3(10, 26, 150), b: new THREE.Vector3(0, 26, 0) } : { p: new THREE.Vector3(-30, 30, 200), b: new THREE.Vector3(-14, 14, 0) };
  if (k === ADIM - 1) return MOBIL ? { p: new THREE.Vector3(-11, 4, 49), b: new THREE.Vector3(-19, 34, -14) } : { p: new THREE.Vector3(-8, 4.5, 74), b: new THREE.Vector3(-14, 28, -14) };
  const c = cerceve(k), u = durakU(k), p = YOL.getPointAt(u).setY(GOZ), b = YOL.getPointAt(Math.min(1, u + 0.05)).setY(GOZ + (MOBIL ? 0.9 : 0.6));
  const o = SAHA[k];
  if (o && o.geri) p.copy(YOL.getPointAt(u - o.geri)).setY(GOZ);
  if (o) {   // durunca başını yol kenarındaki işe çevirir
    const hedef = o.bak.clone();
    if (MOBIL) { b.copy(hedef); b.y -= c.yc * Math.tan(camera.fov * Math.PI / 360) * Math.hypot(hedef.x - p.x, hedef.z - p.z); }   // kamera hafif aşağı eğilir: iş kartın üstünde kalır
    else { const sag = new THREE.Vector3().subVectors(hedef, p).cross(new THREE.Vector3(0, 1, 0)).normalize(); hedef.addScaledVector(sag, o.sag * hedef.distanceTo(p)); b.lerp(hedef, 0.85); b.y = GOZ * 0.75; }
  }
  return { p, b };
}
function yurumeKamerasi(u, ileri) {   // patikada yürürken
  const p = YOL.getPointAt(kisit(u)).setY(GOZ), b = YOL.getPointAt(kisit(u + 0.05)).setY(GOZ + 0.7);
  return { p, b };
}
let simdi = q.has('adim') ? Math.max(0, Math.min(ADIM - 1, +q.get('adim'))) : 0;
let gecis = null;   // {a, b, t0, sure}
const kamP = new THREE.Vector3(), kamB = new THREE.Vector3();
function kamUygula(d) { kamP.copy(d.p); kamB.copy(d.b); }

function git(hedef, hizli) {
  hedef = Math.max(0, Math.min(ADIM - 1, hedef));
  if (hedef === simdi || gecis) return;
  metinGizle();
  const uzak = Math.abs(hedef - simdi) > 1;
  if (uzak || hizli) {   // uzak atlama: perde ile
    $('#perde').classList.add('acik');
    setTimeout(() => { simdi = hedef; kamUygula(kamDurum(simdi)); $('#perde').classList.remove('acik'); setTimeout(metinGoster, 350); }, 460);
    return;
  }
  const a = simdi; simdi = hedef;
  const dA = kamDurum(a), dB = kamDurum(hedef);
  const sure = azalt ? 10 : (a === 0 || hedef === 0 ? 3200 : hedef === ADIM - 1 || a === ADIM - 1 ? 3400 : 2600);
  gecis = { a, b: hedef, dA, dB, t0: performance.now(), sure };
}
function gecisGuncelle(now) {
  if (!gecis) return;
  const x = kisit((now - gecis.t0) / gecis.sure), e = yum(x);
  const { a, b, dA, dB } = gecis;
  if (a >= 1 && b >= 1 && a <= N && b <= N) {
    // patika üstünde yürü: durak → yürüyüş → durak, bakış ileriye
    const kamU = k => durakU(k) - (SAHA[k] ? SAHA[k].geri : 0), uA = kamU(a), uB = kamU(b), u = lerp(uA, uB, e);
    const y = yurumeKamerasi(u);
    const w = Math.sin(Math.PI * x);              // ortada tam yürüyüş bakışı
    kamP.copy(y.p).setY(GOZ + Math.sin(x * Math.PI * 6) * 0.025 * w);    // hafif adım salınımı
    kamB.copy(dA.b).lerp(dB.b, e).lerp(y.b, w * 0.6);
  } else {
    // açılış/kapanış: yumuşak uçuş (yükseklik ayrı eğriyle)
    kamP.copy(dA.p).lerp(dB.p, e); kamB.copy(dA.b).lerp(dB.b, yum(kisit(x * 1.1)));
    if (a === 0 || b === 0) kamP.y = lerp(dA.p.y, dB.p.y, 1 - Math.pow(1 - e, 2.2));
  }
  if (x >= 1) { gecis = null; kamUygula(kamDurum(simdi)); metinGoster(); }
}

/* ---------------- gece / gündüz ---------------- */
let gece = q.has('gece') ? 1 : 0, geceHedef = gece;
const GUN_GUNES = new THREE.Color(0xffe3c2), GECE_AY = new THREE.Color(0x9fb4d8);
const camGece = new THREE.Color(0xffc98a);
function geceUygula(g) {
  gokU.uGece.value = g;
  scene.fog.color.copy(PUS_GUN).lerp(PUS_GECE, g); scene.fog.density = lerp(0.0034, 0.0055, g);
  gunes.intensity = lerp(2.9, 0.35, g); gunes.color.copy(GUN_GUNES).lerp(GECE_AY, g);
  hemi.intensity = lerp(1.15, 0.22, g); hemi.color.set(0xfff6e8).lerp(new THREE.Color(0x7c90b8), g);
  scene.environmentIntensity = lerp(0.55, 0.12, g);
  renderer.toneMappingExposure = lerp(1.15, 1.35, g);
  L.lampGlass.emissiveIntensity = g * 4;
  L.winGlass.emissive.copy(camGece); L.winGlass.emissiveIntensity = g * 1.6;
  L.atrium.emissive.set(0x9fe0b8); L.atrium.emissiveIntensity = g * 0.5;
  havuzM.opacity = g * 0.85;
  for (const m of geceTabela) m.emissiveIntensity = (m.userData.taban || 0) + g * 0.55;
  document.body.classList.toggle('gece', g > 0.5);
}
$('#gece').addEventListener('click', () => { geceHedef = geceHedef ? 0 : 1; $('#gece').setAttribute('aria-pressed', !!geceHedef); $('#gece').textContent = geceHedef ? '☀' : '☾'; });

/* ---------------- son işlem ---------------- */
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.12, 0.55, 0.92); composer.addPass(bloom);
composer.addPass(new OutputPass());
composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(W, H);
geceUygula(gece);
if (gece) { $('#gece').textContent = '☀'; $('#gece').setAttribute('aria-pressed', true); }

/* ---------------- metin / kart ---------------- */
const kelimeler = (s, gecikme = 0) => s.split(' ').map((w, i) => `<span class="kelime" style="transition-delay:${gecikme + i * 0.06}s">${w}</span>`).join(' ');
function icerik(k) {
  if (k === 0) return `<div class="icerik orta giris"><p class="ust">OSMANGAZİ BELEDİYESİ</p>
    <h1>${kelimeler("Bursa'nın Kalbinde")}<br><em>${kelimeler('1000 Gün', .15)}</em></h1>
    <p class="slogan">${kelimeler('Birlikte Her Gün', .3)}</p>
    <p class="alt">${kelimeler('Bu hikâye, ortak emeğin hikâyesi. Parkta yürüyün, birlikte neler yaptığımızı durak durak görün.', .4)}</p>
    <div class="ucluk">${GIRIS.map(g => `<span><b>${esc(g[0])}</b> ${esc(g[1])}</span>`).join('')}</div><div class="secim"><button class="sec dolu" data-git="1"><b>Duraklara git</b><small>Parkta 13 durak</small></button><a class="sec" href="${yol('../../sunum.pdf')}" target="_blank" rel="noopener"><b>Sunumu aç</b><small>PDF, 31 sayfa</small></a></div></div>`;
  if (k === ADIM - 1) return `<div class="icerik orta giris"><p class="ust">YÜRÜYÜŞÜN SONU</p>
    <h2>${kelimeler("Bursa'nın Kalbinde")}<br><em>${kelimeler('1000 Gün', .15)}</em></h2>
    <p class="slogan">${kelimeler('Birlikte Her Gün', .3)}</p>
    <p class="alt imza">${kelimeler('Erkan Aydın, Osmangazi Belediye Başkanı', .4)}</p>
    <button class="basla" data-git="0">Başa dön</button></div>`;
  const m = LISTE[k - 1], v = m.veri;
  return `<div class="icerik"><div class="kart">
      <div class="kart-bas"><p class="sira"><b>${pad(k)}</b> / ${N}</p><h2>${kelimeler(esc(m.kisa))}</h2><p class="yazi">${esc(m.yazi)}</p></div>${v.length ? `
      <div class="bas">${esc(etiket(v[0]).toLocaleUpperCase('tr'))}</div>
      <div class="dev" data-say="${esc(v[0][0])}"><span>${esc(v[0][0])}</span></div>
      <div class="birim">${esc(v[0][1])}</div>
      <div class="satirlar">${v.slice(1, 3).map(r => `<div class="r"><span>${esc(etiket(r))}</span><b>${esc(r[0])}<small>${esc(r[1])}</small></b></div>`).join('')}</div>
      ${v.length > 3 ? `<button class="tumu" data-tumu="${k}">Tüm rakamlar (${v.length})</button>` : ''}`
      : '<p class="yok">Bu durağın rakamları yakında eklenecek.</p>'}</div></div>`;
}
const metinEl = $('#metin');
kamUygula(kamDurum(simdi));
function metinGizle() { const ic = metinEl.firstElementChild; if (ic) ic.classList.remove('gor'); document.body.classList.remove('okuma'); }
function metinGoster() {
  metinEl.innerHTML = icerik(simdi);
  metinEl.classList.toggle('orta', simdi === 0 || simdi === ADIM - 1); metinEl.classList.toggle('son', simdi === ADIM - 1);
  requestAnimationFrame(() => requestAnimationFrame(() => { metinEl.firstElementChild?.classList.add('gor'); document.body.classList.add('okuma'); }));
  const dev = metinEl.querySelector('.dev'); if (dev && !azalt) sayac(dev);
  noktalar();
  $('#ipucu').style.opacity = simdi === ADIM - 1 ? 0 : 1;
}
function sayac(el) {   // "105 bin" → 0'dan sayarak
  const m = el.dataset.say.match(/^(\d{1,3}(?:\.\d{3})*|\d+)(?:,(\d+))?(.*)$/); if (!m) return;
  const hedef = parseFloat(m[1].replace(/\./g, '') + (m[2] ? '.' + m[2] : '')), d = m[2] ? m[2].length : 0, ek = m[3];
  const f = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: m[1].includes('.') ? 'always' : false });
  const t0 = performance.now() + 450, sure = 1100, yazi = el.firstElementChild;
  const adim = now => { const x = kisit((now - t0) / sure), e = 1 - Math.pow(1 - x, 3); yazi.textContent = f.format(d ? hedef * e : Math.round(hedef * e)) + ek; if (x < 1 && el.isConnected) requestAnimationFrame(adim); else el.classList.remove('sayiyor'); };
  el.classList.add('sayiyor'); requestAnimationFrame(adim);
}
function noktalar() {
  const n = $('#noktalar');
  if (!n.children.length) n.innerHTML = LISTE.map((m, i) => `<button data-git="${i + 1}" aria-label="${esc(m.kisa)}"></button>`).join('');
  [...n.children].forEach((b, i) => { b.className = i + 1 === simdi ? 'on' : i + 1 < simdi ? 'g' : ''; });
  n.style.opacity = simdi === 0 ? 0 : 1;
}
$('#menuListe').innerHTML = LISTE.map((m, i) => `<li><a href="#" data-git="${i + 1}"><span class="no">${pad(i + 1)}</span><span class="ad"><b>${esc(m.kisa)}</b><small>${m.veri[0] ? esc(`${m.veri[0][0]} ${m.veri[0][1]}`) : 'Rakamlar yakında'}</small></span><span aria-hidden="true">→</span></a></li>`).join('');

/* ---------------- girdi: kaydırma = bir adım ---------------- */
let birikim = 0, sonAdim = 0;
const kilit = () => !document.body.classList.contains('hazir') || gecis || !$('#menu').hidden || !$('#tumu').hidden;
function adimAt(yon) { const now = performance.now(); if (kilit() || now - sonAdim < 700) return; sonAdim = now; git(simdi + yon); }
addEventListener('wheel', e => { if (!$('#menu').hidden || !$('#tumu').hidden) return; e.preventDefault(); birikim += e.deltaY; if (Math.abs(birikim) > 40) { adimAt(Math.sign(birikim)); birikim = 0; } clearTimeout(adimAt._t); adimAt._t = setTimeout(() => birikim = 0, 160); }, { passive: false });
let dokY = null;
addEventListener('touchstart', e => { dokY = e.touches[0].clientY; }, { passive: true });
addEventListener('touchend', e => { if (dokY == null) return; const d = dokY - e.changedTouches[0].clientY; dokY = null; if (Math.abs(d) > 40) adimAt(Math.sign(d)); }, { passive: true });
addEventListener('keydown', e => {
  if (e.key === 'Escape') { menu(false); tumu(0); return; }
  if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); adimAt(1); }
  if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); adimAt(-1); }
});
$('#ileri').addEventListener('click', () => adimAt(1));
$('#geri').addEventListener('click', () => adimAt(-1));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-git],[data-tumu],#menuAc,#menuKapa,#tumuKapa'); if (!b) { if (e.target.id === 'tumu') tumu(0); return; }
  if (b.dataset.git !== undefined) { e.preventDefault(); menu(false); git(+b.dataset.git, Math.abs(+b.dataset.git - simdi) > 1); }
  else if (b.dataset.tumu) tumu(+b.dataset.tumu);
  else if (b.id === 'menuAc') menu(true);
  else if (b.id === 'menuKapa') menu(false);
  else if (b.id === 'tumuKapa') tumu(0);
});
function menu(ac) { $('#menu').hidden = !ac; $('#menuAc').setAttribute('aria-expanded', ac); if (ac) $('#menuKapa').focus(); }
function tumu(k) {
  $('#tumu').hidden = !k; if (!k) return;
  const m = LISTE[k - 1]; $('#tumuAd').textContent = m.ad;
  $('#tumuListe').innerHTML = m.veri.map(v => `<li><span>${esc(etiket(v))}</span><b>${esc(v[0])}<small>${esc(v[1])}</small></b></li>`).join('');
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); cerceveYenile(); });

/* ---------------- döngü ---------------- */
const nefes = new THREE.Vector3(), bakis = new THREE.Vector3();
let onceki = performance.now();
const parlaHedef = () => MOBIL && simdi === ADIM - 1 ? 0.22 : 1;   // telefonda kapanış binaya çok yakın: gece parlaması kısılır
let parla = parlaHedef();
function kare(now) {
  const dt = Math.min(0.05, (now - onceki) / 1000); onceki = now;
  if (gece !== geceHedef) { gece += Math.sign(geceHedef - gece) * dt / 1.2; gece = kisit(gece); geceUygula(gece); }
  gecisGuncelle(now);
  parla += (parlaHedef() - parla) * Math.min(1, dt * 2); bloom.strength = lerp(0.12, 0.75 * parla, gece);
  const s = now / 1000, dur = gecis || azalt ? 0 : 1;
  if (!azalt) for (const f of sahaAnim) f(s);
  nefes.set(Math.sin(s * 0.31) * 0.06, Math.sin(s * 0.47) * 0.035, 0).multiplyScalar(dur);
  camera.position.copy(kamP).add(nefes);
  bakis.copy(kamB); bakis.x += Math.sin(s * 0.23) * 0.08 * dur;
  camera.lookAt(bakis);
  // gölge kamerası kamerayı takip eder
  const odak = kamP.clone().add(kamB.clone().sub(kamP).setY(0).normalize().multiplyScalar(20)); odak.y = 0;
  gunes.target.position.copy(odak); gunes.position.copy(odak).addScaledVector(SUN, 120);
  composer.render();
}
mgr.onLoad = () => {
  cerceveYenile();
  renderer.compile(scene, camera);
  if (SHOT) { kare(performance.now()); window.parkHazir?.(); metinGoster(); requestAnimationFrame(() => { kare(performance.now()); setTimeout(() => { kare(performance.now()); document.title = 'ready'; }, 1700); }); return; }
  kare(performance.now()); window.parkHazir?.();
  metinGoster();
  renderer.setAnimationLoop(kare);
};
// ekran kartı bağlantısı koparsa: 5 sn içinde geri gelmezse listeye geç
{ let z; const c = renderer.domElement; c.addEventListener('webglcontextlost', () => { z = setTimeout(() => { if (!document.hidden) window.parkListe?.('hata'); }, 5000); }); c.addEventListener('webglcontextrestored', () => clearTimeout(z)); }
