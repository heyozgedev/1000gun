// Detaylı (HD) parçalar: belediye binası, ağaç, araba, bayrak. Malzemeler dışarıdan "look" ile gelir.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import * as D from '../sehir/doku.js';
import { hipRoof } from '../sehir/bina.js';

const rnd = D.rnd;
const sh = o => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

// Dünya ölçekli UV (tile metre başına bir doku)
export function uvBox(w, h, d, tile = 4, base = true) {
  const g = new THREE.BoxGeometry(w, h, d); if (base) g.translate(0, h / 2, 0);
  const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return g;
}
export function rbox(w, h, d, r = 0.2, seg = 2) { return new RoundedBoxGeometry(w, h, d, seg, r).translate(0, h / 2, 0); }
function add(p, geo, m, x = 0, y = 0, z = 0) { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); p.add(me); return sh(me); }

// ----- kanat: sıva gövde + rustik zemin + kornişler + gerçek pencereler -----
export function wing(L, parent, { w, d, floors, fh = 3.6, baseH = 4.2, x = 0, z = 0, ry = 0, roofH = 5, pl, roofless = false }) {
  const g = new THREE.Group(); g.position.set(x, 0.3, z); g.rotation.y = ry; parent.add(g);
  const H = baseH + floors * fh;
  add(g, uvBox(w, baseH, d, 3), L.base);
  add(g, uvBox(w, H - baseH, d, 3), pl || L.plaster, 0, baseH, 0);
  // kornişler
  add(g, rbox(w + 0.6, 0.45, d + 0.6, 0.12), L.trim, 0, baseH - 0.1, 0);
  for (let f = 1; f < floors; f++) add(g, new THREE.BoxGeometry(w + 0.2, 0.18, d + 0.2).translate(0, 0.09, 0), L.trim, 0, baseH + f * fh - 0.5, 0);
  add(g, rbox(w + 1.4, 0.9, d + 1.4, 0.2), L.trim, 0, H - 0.2, 0);
  // köşe pilastrları
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, new THREE.BoxGeometry(1, H - baseH, 1).translate(0, (H - baseH) / 2, 0), L.trimSoft, sx * (w / 2 - 0.3), baseH, sz * (d / 2 - 0.3));
  // çatı
  if (!roofless) { const roof = new THREE.Mesh(hipRoof(w, d, roofH, 1.0), L.roof); roof.position.y = H + 0.6; g.add(sh(roof)); }
  else add(g, uvBox(w - 0.4, 0.5, d - 0.4, 4), L.roofFlat, 0, H + 0.3, 0);
  // pencereler
  const slots = [];
  const faces = [[0, d / 2, 0, w], [0, -d / 2, Math.PI, w], [w / 2, 0, Math.PI / 2, d], [-w / 2, 0, -Math.PI / 2, d]];
  for (const [fx, fz, rot, len] of faces) {
    const n = Math.max(1, Math.floor((len - 2) / 3.3)), step = (len - 2) / n;
    for (let i = 0; i < n; i++) {
      const t = -len / 2 + 1 + step * (i + 0.5);
      for (let f = -1; f < floors; f++) {
        const y = f < 0 ? 1.4 : baseH + f * fh + 0.75;
        const hgt = f < 0 ? 2.2 : 2.3;
        const lx = rot === 0 || rot === Math.PI ? t : 0, lz = rot === 0 || rot === Math.PI ? 0 : t;
        slots.push({ x: fx + (rot === 0 ? lx : rot === Math.PI ? -lx : 0), z: fz + (rot === Math.PI / 2 ? -lz : rot === -Math.PI / 2 ? lz : 0), rot, y, hgt });
      }
    }
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const frame = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 1, 0.12).translate(0, 0.5, 0), L.trim, slots.length);
  const glass = new THREE.InstancedMesh(new THREE.BoxGeometry(1.25, 1, 0.1).translate(0, 0.5, 0), L.winGlass, slots.length);
  const sill = new THREE.InstancedMesh(new THREE.BoxGeometry(2.0, 0.18, 0.5), L.trim, slots.length);
  const mull = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 1, 0.14).translate(0, 0.5, 0), L.trim, slots.length);
  slots.forEach((s, i) => {
    Q.setFromAxisAngle(up, s.rot);
    const nrm = new THREE.Vector3(0, 0, 1).applyQuaternion(Q);
    M.compose(V.set(s.x, s.y - 0.2, s.z).addScaledVector(nrm, 0.06), Q, S.set(1, s.hgt + 0.4, 1)); frame.setMatrixAt(i, M);
    M.compose(V.set(s.x, s.y, s.z).addScaledVector(nrm, 0.16), Q, S.set(1, s.hgt, 1)); glass.setMatrixAt(i, M);
    M.compose(V.set(s.x, s.y - 0.25, s.z).addScaledVector(nrm, 0.25), Q, S.set(1, 1, 1)); sill.setMatrixAt(i, M);
    M.compose(V.set(s.x, s.y, s.z).addScaledVector(nrm, 0.2), Q, S.set(1, s.hgt, 1)); mull.setMatrixAt(i, M);
  });
  if (L.winColor) { const c = new THREE.Color(); slots.forEach((s, i) => glass.setColorAt(i, L.winColor(c, s))); }
  for (const im of [frame, glass, sill, mull]) { im.castShadow = true; im.receiveShadow = true; g.add(im); }
  return g;
}

export function belediyeHD(L, parent) {
  const g = new THREE.Group(); parent.add(g);
  // zemin: meydan + çim
  const plaza = new THREE.Mesh(uvBox(84, 0.3, 84, 6), L.plaza); g.add(sh(plaza));
  const lawn = new THREE.Shape(); lawn.moveTo(-40, 40); lawn.lineTo(-40, 6); lawn.quadraticCurveTo(-12, 2, -6, 18); lawn.lineTo(-6, 40); lawn.closePath();
  const lawn2 = new THREE.Shape(); lawn2.moveTo(40, 40); lawn2.lineTo(40, 8); lawn2.quadraticCurveTo(18, 6, 12, 22); lawn2.lineTo(12, 40); lawn2.closePath();
  for (const s of [lawn, lawn2]) {
    const lg = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.15, bevelSegments: 2 }).rotateX(Math.PI / 2);
    const uv = lg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 6, uv.getY(i) / 6);
    const m = new THREE.Mesh(lg, L.grass); m.position.y = 0.66; g.add(sh(m));
  }
  // çit bordürleri
  for (const [x, z, w, d] of [[-23, 39, 34, 1.4], [26, 39, 28, 1.4]]) add(g, rbox(w, 1.1, d, 0.5, 3), L.hedge, x, 0.3, z);
  // kanatlar (referans fotoğraf düzeni)
  wing(L, g, { w: 40, d: 14, floors: 3, x: -17.5, z: -12, ry: 0.32, roofH: 5 });
  wing(L, g, { w: 24, d: 15, floors: 4, x: 17.5, z: -14, ry: -0.38, roofH: 5.5 });
  wing(L, g, { w: 46, d: 12, floors: 3, x: -4, z: -31, ry: 0, roofH: 4.5 });
  // atrium: yeşil cam üçgen prizma + kayıtlar
  const atr = new THREE.Group(); atr.position.set(1.5, 0.3, -17); g.add(atr);
  const tri = new THREE.Shape(); tri.moveTo(-9, 6); tri.lineTo(9, 6); tri.lineTo(0, -8.5); tri.closePath();
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 19.5, bevelEnabled: false }).rotateX(-Math.PI / 2), L.atrium); atr.add(sh(body));
  for (let y = 0; y <= 19.5; y += 2.8) {
    const ring = new THREE.Shape(); ring.moveTo(-9.15, 6.1); ring.lineTo(9.15, 6.1); ring.lineTo(0, -8.7); ring.closePath();
    const hole = new THREE.Path(); hole.moveTo(-8.8, 5.9); hole.lineTo(0, -8.3); hole.lineTo(8.8, 5.9); hole.closePath(); ring.holes.push(hole);
    const r = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.22, bevelEnabled: false }).rotateX(-Math.PI / 2), L.mullion); r.position.y = y; atr.add(r);
  }
  for (const [px, pz] of [[0, 8.5], [-4.5, 1.25], [4.5, 1.25], [-2.25, 4.9], [2.25, 4.9], [-6.75, -2.4], [6.75, -2.4]]) add(atr, new THREE.BoxGeometry(0.22, 19.6, 0.22).translate(0, 9.8, 0), L.mullion, px, 0, pz);
  add(g, rbox(7, 3.6, 2.6, 0.2), L.mullion, 1.5, 0.3, -8.2);
  add(g, rbox(9, 0.4, 4.5, 0.15), L.trim, 1.5, 4.2, -7.4);
  // giriş merdiveni
  for (let k = 0; k < 3; k++) add(g, uvBox(10 - k, 0.25, 3 - k * 0.7, 2), L.stone, 1.5, 0.3 + k * 0.25, -6.2 - k * 0.35);
  // anıt
  add(g, rbox(3.6, 3.2, 3.6, 0.12), L.stone, -6, 0.3, 20);
  add(g, rbox(2.6, 0.5, 2.6, 0.1), L.stone, -6, 3.5, 20);
  const fig = new THREE.Group(); fig.position.set(-6, 4, 20); g.add(fig);
  add(fig, new THREE.CylinderGeometry(0.5, 0.75, 2.6, 16).translate(0, 1.3, 0), L.bronze);
  add(fig, new THREE.CylinderGeometry(0.62, 0.5, 0.9, 16).translate(0, 0.45, 0), L.bronze, 0, 2.4, 0);
  add(fig, new THREE.SphereGeometry(0.38, 16, 12), L.bronze, 0, 3.7, 0);
  // saatli totem
  const T = new THREE.Group(); T.position.set(20, 0.3, 26); g.add(T);
  add(T, rbox(4.6, 1.2, 4.6, 0.15), L.stone);
  const txt = new THREE.MeshStandardMaterial({ map: D.verticalText('OSMANGAZİ BELEDİYESİ'), roughness: 0.6 });
  const shaft = new THREE.Mesh(rbox(3.2, 24, 3.2, 0.18, 3), L.white); shaft.position.y = 1.2; T.add(sh(shaft));
  for (const r of [0, Math.PI / 2]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 20), txt); p.position.set(Math.sin(r) * 1.62, 12.6, Math.cos(r) * 1.62); p.rotation.y = r; T.add(p); }
  add(T, rbox(4.2, 4.4, 4.2, 0.2, 3), L.white, 0, 25, 0);
  const face = new THREE.MeshStandardMaterial({ map: D.clockFace(), roughness: 0.4 });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; const f = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), face); f.position.set(Math.sin(a) * 2.13, 27.2, Math.cos(a) * 2.13); f.rotation.y = a; T.add(f); const ring = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.1, 8, 40), L.trimDark); ring.position.copy(f.position); ring.rotation.y = a; T.add(ring); }
  const cap = add(T, new THREE.ConeGeometry(3.2, 2.6, 4).translate(0, 1.3, 0), L.trimDark, 0, 29.4, 0); cap.rotation.y = Math.PI / 4;
  // bayraklar
  for (const fx of [-24, -19]) {
    add(g, new THREE.CylinderGeometry(0.1, 0.14, 15, 10).translate(0, 7.5, 0), L.metal, fx, 0.3, 14);
    add(g, new THREE.SphereGeometry(0.22, 10, 8), L.metal, fx, 15.4, 14);
    const fg = new THREE.PlaneGeometry(4.4, 2.9, 24, 8); const p = fg.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 2.2) / 4.4; p.setZ(i, Math.sin(u * 7 + p.getY(i) * 0.4) * 0.28 * u); }
    fg.computeVertexNormals();
    const fl = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: D.flagTR(), side: THREE.DoubleSide, roughness: 0.7 })); fl.position.set(fx + 2.3, 13.4, 14); g.add(sh(fl));
  }
  // lambalar ve banklar
  for (const [x, z] of [[-4, 30], [8, 30], [-4, 8], [8, 8]]) lamp(L, g, x, z);
  for (const [x, z] of [[-14, 28], [16, 30]]) bench(L, g, x, z);
  return g;
}
export function lamp(L, p, x, z) {
  add(p, new THREE.CylinderGeometry(0.09, 0.14, 6, 10).translate(0, 3, 0), L.metalDark, x, 0.3, z);
  add(p, new THREE.SphereGeometry(0.42, 16, 12), L.lampGlass, x, 6.5, z);
}
export function bench(L, p, x, z) {
  add(p, rbox(3, 0.18, 0.9, 0.06), L.wood, x, 0.85, z);
  add(p, rbox(3, 0.7, 0.14, 0.05), L.wood, x, 1.05, z - 0.4);
  for (const s of [-1.2, 1.2]) add(p, new THREE.BoxGeometry(0.12, 0.85, 0.8).translate(0, 0.42, 0), L.metalDark, x + s, 0.3, z);
}

// ----- ağaçlar: gürültülü çok küreli taç, 3 varyant -----
export function treeGeos() {
  const out = [];
  for (let v = 0; v < 3; v++) {
    const parts = [];
    const n = 5 + v * 2;
    for (let i = 0; i < n; i++) {
      const r = 1.3 + rnd() * 1.1;
      const s = new THREE.IcosahedronGeometry(r, 3);
      const p = s.attributes.position;
      for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k); const f = 1 + (Math.sin(x * 3.1 + y * 2.3) * Math.cos(z * 2.7 - y) ) * 0.12; p.setXYZ(k, x * f, y * f, z * f); }
      const a = rnd() * Math.PI * 2, rr = i === 0 ? 0 : 1 + rnd() * 1.3;
      s.translate(Math.cos(a) * rr, 4.6 + rnd() * 2.2 + (i === 0 ? 1 : 0), Math.sin(a) * rr);
      parts.push(s);
    }
    let crown = mergeGeometries(parts.map(p => { p.deleteAttribute('uv'); p.deleteAttribute('normal'); return mergeVertices(p); })); crown.computeVertexNormals();
    const trunk = new THREE.CylinderGeometry(0.22, 0.38, 5, 8).translate(0, 2.5, 0);
    out.push({ crown, trunk });
  }
  return out;
}
export function plantTrees(L, parent, list) {
  const geos = treeGeos(); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color();
  const buckets = [[], [], []]; list.forEach(t => buckets[Math.floor(rnd() * 3)].push(t));
  buckets.forEach((b, v) => {
    if (!b.length) return;
    const cr = new THREE.InstancedMesh(geos[v].crown, L.leaf, b.length), tr = new THREE.InstancedMesh(geos[v].trunk, L.bark, b.length);
    b.forEach(([x, z, s, y = 0], i) => {
      M.compose(V.set(x, y + 0.3, z), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28), S.setScalar(s * 0.95)); cr.setMatrixAt(i, M); tr.setMatrixAt(i, M);
      cr.setColorAt(i, C.setHSL(0.22 + rnd() * 0.06, 0.34 + rnd() * 0.16, (L.leafL ?? 0.22) + rnd() * 0.07));
    });
    cr.castShadow = cr.receiveShadow = tr.castShadow = true; parent.add(cr, tr);
  });
}
export function cypresses(L, parent, list) {
  const g = new THREE.CylinderGeometry(0.05, 1.5, 11, 12, 6).translate(0, 6, 0);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const f = Math.sin((y / 12) * Math.PI) * 1.15 + 0.2; p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
  g.computeVertexNormals();
  const im = new THREE.InstancedMesh(g, L.cypress, list.length); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3();
  list.forEach(([x, z, s], i) => { M.compose(V.set(x, 0.3, z), Q, S.setScalar(s)); im.setMatrixAt(i, M); }); im.castShadow = true; parent.add(im);
}

// ----- arabalar: yuvarlatılmış gövde + cam kabin + tekerlek -----
const carCols = [0xf4f4f2, 0x1d2329, 0x8a9199, 0xb23a2e, 0x2e5fa8, 0xd8d2c4, 0x3d6b52, 0xf4f4f2, 0x4a4f57];
export function car(L, parent, x, z, ry, col) {
  const c = new THREE.Group(); c.position.set(x, 0.05, z); c.rotation.y = ry; parent.add(c);
  const paint = new THREE.MeshPhysicalMaterial({ color: col ?? carCols[Math.floor(rnd() * carCols.length)], metalness: 0.4, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 });
  add(c, rbox(4.5, 1.0, 1.95, 0.35, 3), paint, 0, 0.45, 0);
  add(c, rbox(2.5, 0.85, 1.75, 0.3, 3), L.carGlass, -0.25, 1.3, 0);
  for (const [wx, wz] of [[1.45, 0.9], [1.45, -0.9], [-1.45, 0.9], [-1.45, -0.9]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 18).rotateX(Math.PI / 2), L.tire); w.position.set(wx, 0.42, wz); c.add(sh(w)); }
  return c;
}
