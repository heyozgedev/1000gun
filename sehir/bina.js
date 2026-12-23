// Bina kütüphanesi: belediye, 18 müdürlük binası, dolgu yapılar
import * as THREE from 'three';
import * as D from './doku.js';
const { rnd } = D;

export const world = { trees: [], cypress: [], lamps: [], spin: [], cars: [] };

const matCache = new Map();
export function mat(key, make) { if (!matCache.has(key)) matCache.set(key, make()); return matCache.get(key); }
export const C = (color, o = {}) => mat('c' + color + JSON.stringify(o), () => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o }));
const sideMat = (style, wall) => mat('s' + style + wall, () => new THREE.MeshStandardMaterial({ map: D.facade(style, wall), roughness: 0.82 }));
const roofFlat = () => mat('rf', () => new THREE.MeshStandardMaterial({ map: D.flatRoof(), roughness: 0.95 }));
const roofTile = () => mat('rt', () => new THREE.MeshStandardMaterial({ map: D.roofTiles(), roughness: 0.8 }));

function shade(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }

// Dünya ölçekli UV'li kutu: her pencere aksı bir doku karosu
export function boxUV(w, h, d, bay = 3.6, fl = 3.4) {
  const g = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
  const uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) {
    let su, sv;
    if (f < 2) { su = Math.max(1, Math.round(d / bay)); sv = Math.max(1, Math.round(h / fl)); }
    else if (f < 4) { su = w / 12; sv = d / 12; }
    else { su = Math.max(1, Math.round(w / bay)); sv = Math.max(1, Math.round(h / fl)); }
    for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); }
  }
  return g;
}

export function hipRoof(w, d, h, over = 0.9) {
  w += over * 2; d += over * 2; const hw = w / 2, hd = d / 2;
  const A = [-hw, 0, -hd], B = [hw, 0, -hd], Cc = [hw, 0, hd], Dd = [-hw, 0, hd];
  let tris;
  if (w >= d) { const R1 = [-(hw - hd), h, 0], R2 = [hw - hd, h, 0]; tris = [[Dd, Cc, R2], [Dd, R2, R1], [B, A, R1], [B, R1, R2], [A, Dd, R1], [Cc, B, R2]]; }
  else { const R1 = [0, h, -(hd - hw)], R2 = [0, h, hd - hw]; tris = [[Dd, Cc, R2], [B, A, R1], [A, Dd, R2], [A, R2, R1], [Cc, B, R1], [Cc, R1, R2]]; }
  const pos = [], uv = [];
  const cen = new THREE.Vector3(0, h / 3, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let t of tris) {
    a.fromArray(t[0]); b.fromArray(t[1]); c.fromArray(t[2]);
    n.crossVectors(b.clone().sub(a), c.clone().sub(a));
    const centroid = a.clone().add(b).add(c).divideScalar(3);
    if (n.dot(centroid.sub(cen)) < 0) t = [t[0], t[2], t[1]];
    const nx = Math.abs(n.x) > Math.abs(n.z);
    for (const p of t) { pos.push(...p); uv.push((nx ? p[2] : p[0]) * 0.16, p[1] * 0.45); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}

// Genel bina: gövde + çatı
export function bld(parent, { w, h, d, style = 'apartman', wall = '#efe6d2', x = 0, z = 0, y = 0, ry = 0, roof = 'flat', roofH, ground }) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  let top = 0;
  if (ground) { const gm = new THREE.Mesh(boxUV(w, 4, d, 3.6, 4), [sideMat(ground, wall), sideMat(ground, wall), roofFlat(), roofFlat(), sideMat(ground, wall), sideMat(ground, wall)]); g.add(gm); top = 4; }
  const s = sideMat(style, wall);
  const body = new THREE.Mesh(boxUV(w, h - top, d), [s, s, roofFlat(), roofFlat(), s, s]); body.position.y = top; g.add(body);
  if (roof === 'hip') { const r = new THREE.Mesh(hipRoof(w, d, roofH ?? Math.min(w, d) * 0.32), roofTile()); r.position.y = h; g.add(r); }
  else if (roof === 'flat') {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.8, d + 0.4).translate(0, 0.4, 0), C(0xe9e5dc)); p.position.y = h; g.add(p);
    if (rnd() < 0.7) { const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.8, 10).translate(0, 0.9, 0), C(0xf2f2f2, { metalness: 0.3, roughness: 0.4 })); tk.position.set(w * 0.25, h + 0.8, -d * 0.2); g.add(tk); }
  }
  return shade(g);
}

export function box(parent, w, h, d, m, x, y, z, ry = 0) { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), m); me.position.set(x, y, z); me.rotation.y = ry; parent.add(me); return shade(me); }
export function cyl(parent, r1, r2, h, seg, m, x, y, z) { const me = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg).translate(0, h / 2, 0), m); me.position.set(x, y, z); parent.add(me); return shade(me); }
export function cone(parent, r, h, seg, m, x, y, z) { const me = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0), m); me.position.set(x, y, z); parent.add(me); return shade(me); }
export function plane(parent, w, d, m, x, y, z, ry = 0) { const me = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); me.position.set(x, y, z); me.rotation.y = ry; me.receiveShadow = true; parent.add(me); return me; }
function prism(w, h, d) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); }
function worldPt(g, x, z) { const v = new THREE.Vector3(x, 0, z); g.updateMatrixWorld(true); return g.localToWorld(v); }
function tree(g, x, z, s = 1, y = 0) { const p = worldPt(g, x, z); world.trees.push([p.x, p.z, s, y]); }
function cypress(g, x, z, s = 1) { const p = worldPt(g, x, z); world.cypress.push([p.x, p.z, s]); }

export function signBoard(parent, text, color, x, y, z, w = 16, ry = 0) {
  const m = new THREE.MeshStandardMaterial({ map: D.sign(text, color), roughness: 0.6 });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), m); me.position.set(x, y, z); me.rotation.y = ry; parent.add(me);
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, w / 4 + 0.3, 0.3), C(0xdedad2)); back.position.set(x, y, z - 0.2); back.rotation.y = ry; parent.add(back);
  return me;
}
function car(g, x, z, ry, color, len = 4.4) {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  box(c, len, 1.2, 2, C(color, { roughness: 0.45, metalness: 0.2 }), 0, 0.45, 0);
  box(c, len * 0.55, 1, 1.8, C(0x2b3440, { roughness: 0.2, metalness: 0.4 }), -len * 0.05, 1.65, 0);
  return c;
}
function truck(g, x, z, ry, cab, bed, bedH = 2.6) {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  box(c, 2.6, 3, 2.6, C(cab, { roughness: 0.5 }), 3.2, 0.6, 0);
  box(c, 5.6, bedH, 2.6, C(bed, { roughness: 0.6 }), -1, 0.6, 0);
  for (const [wx, wz] of [[3, 1.3], [3, -1.3], [-2.4, 1.3], [-2.4, -1.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.5, 12).rotateX(Math.PI / 2), C(0x222222)); w.position.set(wx, 0.6, wz); c.add(w); }
  return c;
}
function lot(g, w, d, kind = 'mixed') {
  const gm = mat('lotgrass', () => { const t = D.grass().clone(); t.needsUpdate = true; t.repeat.set(5, 5); return new THREE.MeshStandardMaterial({ map: t, roughness: 1 }); });
  const pm = (col, rx, ry) => mat('lotp' + col + rx + ry, () => { const t = D.pavers(col).clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); });
  if (kind === 'grass') { plane(g, w, d, gm, 0, 0.32, 0); return; }
  if (kind === 'plaza') { plane(g, w, d, pm('#e7e0d3', w / 12, d / 12), 0, 0.32, 0); return; }
  plane(g, w, d, gm, 0, 0.32, 0);
  plane(g, w, 26, pm('#ddd6c9', w / 12, 26 / 12), 0, 0.36, 29);
  plane(g, w - 16, 44, pm('#d4cec2', (w - 16) / 12, 44 / 12), 0, 0.34, -12);
}
const grassMat = () => mat('cim', () => { const t = D.grass().clone(); t.needsUpdate = true; t.repeat.set(3, 3); return new THREE.MeshStandardMaterial({ map: t, roughness: 1 }); });
const glassMat = (tint = 0x9fc3d6, op = 0.55) => mat('gl' + tint + op, () => new THREE.MeshStandardMaterial({ color: tint, roughness: 0.1, metalness: 0.2, transparent: true, opacity: op }));

// =================== BELEDİYE HİZMET BİNASI ===================
// Referans: iki krem kanat + kırmızı kırma çatı, ortada yeşil camlı üçgen atrium, önde çim, anıt ve saatli totem.
export function belediye(parent) {
  const g = new THREE.Group(); parent.add(g);
  lot(g, 84, 84, 'plaza');
  for (const sx of [-1, 1]) plane(g, 16, 40, grassMat(), sx * 34, 0.36, 18);
  const cream = '#efe2bf';
  // sol uzun kanat
  const L = new THREE.Group(); L.position.set(-17, 0.3, -12); L.rotation.y = 0.32; g.add(L);
  bld(L, { w: 40, h: 4, d: 14, style: 'rustik', wall: '#e6d6ae' });
  bld(L, { w: 40, h: 11, d: 14, style: 'klasik', wall: cream, y: 4, roof: 'hip', roofH: 5 });
  // sağ kısa kanat
  const R = new THREE.Group(); R.position.set(17, 0.3, -14); R.rotation.y = -0.38; g.add(R);
  bld(R, { w: 24, h: 4, d: 15, style: 'rustik', wall: '#e6d6ae' });
  bld(R, { w: 24, h: 14.5, d: 15, style: 'klasik', wall: cream, y: 4, roof: 'hip', roofH: 5.5 });
  // arka kanat
  bld(g, { w: 46, h: 15, d: 12, style: 'klasik', wall: '#ece0c0', x: -4, z: -30, roof: 'hip', roofH: 4.5 });
  // yeşil camlı atrium (üçgen prizma)
  const atr = new THREE.Group(); atr.position.set(1.5, 0.3, -17); g.add(atr);
  const s = new THREE.Shape(); s.moveTo(-9, 6); s.lineTo(9, 6); s.lineTo(0, -8); s.closePath();
  const ag = new THREE.ExtrudeGeometry(s, { depth: 19, bevelEnabled: false }).rotateX(-Math.PI / 2);
  const gm = new THREE.MeshStandardMaterial({ map: D.facade('yesilcam'), roughness: 0.15, metalness: 0.3 }); gm.map.repeat.set(0.25, 0.25);
  const am = new THREE.Mesh(ag, gm); atr.add(am); shade(am);
  const rs = new THREE.Mesh(new THREE.PlaneGeometry(19, 16), gm); rs.position.set(0, 19.6, -1); rs.rotation.x = -Math.PI / 2 + 0.25; atr.add(rs);
  box(g, 6, 3.6, 2.5, C(0x3d6f66, { roughness: 0.3 }), 1.5, 0.3, -9.4); // giriş
  // ön çim ve kavisli yol
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(30, 48, Math.PI * 0.08, Math.PI * 0.84).rotateX(-Math.PI / 2), grassMat()); lawn.position.set(-4, 0.36, 40); lawn.rotation.y = Math.PI; lawn.receiveShadow = true; g.add(lawn);
  const road = new THREE.Mesh(new THREE.RingGeometry(26, 32, 48, 1, Math.PI * 0.05, Math.PI * 0.42).rotateX(-Math.PI / 2), C(0x8b8e93)); road.position.set(-4, 0.38, 40); road.rotation.y = Math.PI; road.receiveShadow = true; g.add(road);
  // anıt
  box(g, 3, 2.6, 3, C(0x9a958c), -6, 0.3, 20); cyl(g, 0.7, 0.8, 3.4, 10, C(0x5a5650, { metalness: 0.5, roughness: 0.4 }), -6, 2.9, 20); cyl(g, 0.55, 0.55, 0.8, 10, C(0x5a5650), -6, 6.3, 20);
  // saatli totem kule
  const T = new THREE.Group(); T.position.set(20, 0.3, 26); g.add(T);
  box(T, 4.2, 1.2, 4.2, C(0xe8e6e0), 0, 0, 0);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.2, 24, 3.2).translate(0, 12, 0), [C(0xf6f5f1), C(0xf6f5f1), C(0xf6f5f1), C(0xf6f5f1), new THREE.MeshStandardMaterial({ map: D.verticalText('OSMANGAZİ BELEDİYESİ') }), C(0xf6f5f1)]);
  shaft.position.y = 1.2; T.add(shade(shaft));
  box(T, 4, 4, 4, C(0xf6f5f1), 0, 25.2, 0);
  for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), new THREE.MeshStandardMaterial({ map: D.clockFace() })); const a = k * Math.PI / 2; f.position.set(Math.sin(a) * 2.02, 27.2, Math.cos(a) * 2.02); f.rotation.y = a; T.add(f); }
  cone(T, 3.1, 2.6, 4, C(0xb9b4aa), 0, 29.2, 0).rotation.y = Math.PI / 4;
  // bayraklar
  for (const [fx, tex] of [[-22, D.flagTR()], [-18, D.flagTR()]]) {
    cyl(g, 0.15, 0.15, 14, 6, C(0xdddddd, { metalness: 0.6, roughness: 0.3 }), fx, 0.3, 14);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.8), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide })); fl.position.set(fx + 2.1, 12.4, 14); g.add(fl);
  }
  // ağaçlar
  for (const [tx, tz] of [[-36, 24], [-34, 36], [-26, 34], [34, 14], [36, 34], [-38, -2], [38, -36], [-38, -38], [28, 36], [8, 38]]) tree(g, tx, tz, 1.1 + rnd() * 0.4);
  for (let i = 0; i < 6; i++) cypress(g, -40 + i * 4, -40, 1);
  return g;
}

// =================== MÜDÜRLÜK BİNALARI ===================
// Her fonksiyon 84×84'lük arsada, önü +z yönüne bakacak şekilde kurar.
export const TIP = {
  teknoloji(g, col) {
    lot(g, 84, 84);
    bld(g, { w: 30, h: 22, d: 26, style: 'cam', z: -6 });
    box(g, 30.6, 1.4, 26.6, C(col, { emissive: col, emissiveIntensity: 0.5 }), 0, 15.2, -6);
    cyl(g, 0.25, 0.25, 12, 6, C(0xcfcfcf, { metalness: 0.7 }), 8, 22.8, -10); cyl(g, 0.25, 0.25, 8, 6, C(0xcfcfcf, { metalness: 0.7 }), 11, 22.8, -4);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), C(0xf4f4f4, { side: THREE.DoubleSide })); dish.position.set(-8, 25, -8); dish.rotation.x = -0.9; g.add(shade(dish));
    box(g, 0.6, 2.4, 0.6, C(0xdddddd), -8, 22.8, -8);
    for (let i = 0; i < 6; i++) box(g, 4, 1.2, 2.4, C(0x3d4f6a, { metalness: 0.3 }), -18 + i * 7, 0.3, 20);
    for (const p of [[-30, 28], [30, 28], [-30, -30], [30, -30]]) tree(g, ...p);
  },
  iletisim(g, col) {
    lot(g, 84, 84);
    bld(g, { w: 42, h: 9, d: 20, style: 'ofis', z: -8 });
    box(g, 14, 0.6, 6, C(col), 0, 4, 4.5); cyl(g, 0.3, 0.3, 4, 6, C(0xffffff), -6, 0.3, 7); cyl(g, 0.3, 0.3, 4, 6, C(0xffffff), 6, 0.3, 7);
    const big = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.5), new THREE.MeshStandardMaterial({ map: D.sign('444 16 01', col, { size: 72 }) })); big.position.set(0, 13.2, 1.8); g.add(big);
    box(g, 22.4, 6, 0.4, C(0xeeeeee), 0, 10.2, 1.5);
    for (let i = 0; i < 5; i++) { cyl(g, 1.2, 1.2, 0.1, 16, C(0xffffff), -20 + i * 10, 1.2, 22); cyl(g, 0.12, 0.12, 0.9, 6, C(0x888888), -20 + i * 10, 0.3, 22); }
    for (const p of [[-34, 30], [34, 30], [-34, 10], [34, 10], [0, 34]]) tree(g, ...p);
  },
  kafe(g, col) {
    lot(g, 84, 84, 'grass');
    plane(g, 50, 30, mat('pz', () => { const m = new THREE.MeshStandardMaterial({ map: D.pavers('#e9dfcd') }); m.map.repeat.set(4, 3); return m; }), 0, 0.4, 10);
    bld(g, { w: 32, h: 7, d: 16, style: 'tugla', wall: '#a85f45', z: -10, roof: 'hip', roofH: 3.5 });
    const aw = new THREE.Mesh(new THREE.PlaneGeometry(32, 4), new THREE.MeshStandardMaterial({ map: D.stripes('#e0245e'), side: THREE.DoubleSide })); aw.material.map.repeat.set(8, 1); aw.position.set(0, 5.6, -0.6); aw.rotation.x = -1.1; g.add(aw);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const x = -15 + i * 10, z = 8 + j * 10;
      cyl(g, 1.3, 1.3, 0.12, 14, C(0xffffff), x, 1.4, z); cyl(g, 0.12, 0.12, 1.1, 6, C(0x777777), x, 0.3, z);
      cyl(g, 0.1, 0.1, 4, 6, C(0x888888), x, 0.3, z); cone(g, 3.3, 1.3, 8, C(j ? 0xffffff : col), x, 3.6, z);
    }
    for (const p of [[-34, 32], [-24, 36], [34, 32], [24, 36], [-36, -30], [36, -30]]) tree(g, ...p);
  },
  santiye(g, col) {
    lot(g, 84, 84);
    plane(g, 40, 22, C(0x4d5157), 10, 0.36, 18);
    bld(g, { w: 36, h: 10, d: 22, style: 'depo', wall: '#d7d0c4', x: -8, z: -14 });
    for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(prism(9, 3.5, 22), C(0x9aa3ad)); p.position.set(-21.5 + i * 9, 10.3, -14); g.add(shade(p)); }
    box(g, 36.2, 1, 22.2, C(col), -8, 7.6, -14);
    truck(g, -4, 18, 0.1, 0xf26b1d, 0xd9d2c3); truck(g, 12, 24, -0.2, 0xf26b1d, 0x8a8f96);
    const rol = new THREE.Group(); rol.position.set(24, 0, 12); g.add(rol);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 3, 16).rotateX(Math.PI / 2), C(0xf2b134)); drum.position.set(2, 1.7, 0); rol.add(shade(drum));
    box(rol, 3, 2.4, 2.4, C(0xf2b134), -1, 0.3, 0); box(rol, 1.6, 1.6, 2, C(0x333333), -1, 2.7, 0);
    for (let i = 0; i < 3; i++) cone(g, 4 + i, 3 + i * 0.6, 10, C([0x9e9487, 0x6e6a66, 0xb8ad9b][i]), 26 - i * 9, 0.3, -24);
    for (let i = 0; i < 7; i++) { cone(g, 0.45, 1.1, 10, C(0xff7a1a), -30 + i * 3, 0.3, 32); }
    box(g, 0.4, 2, 16, C(0xffffff), -36, 0.3, 20);
  },
  asevi(g, col) {
    lot(g, 84, 84);
    bld(g, { w: 34, h: 10, d: 18, style: 'tugla', wall: '#b06b4f', z: -10, roof: 'hip', roofH: 4.5 });
    box(g, 2, 6, 2, C(0x8b4b36), 10, 13, -14);
    box(g, 12, 0.5, 5, C(col), 0, 4.2, 0.8);
    for (let i = 0; i < 4; i++) box(g, 4, 0.6, 1.2, C(0x8a5a3c), -18 + i * 12, 1, 22);
    box(g, 10, 1.2, 3, C(0xf1e6d2), 14, 0.3, 14); for (let i = 0; i < 6; i++) cyl(g, 0.5, 0.5, 0.4, 10, C(0xd99a4e), 10 + i * 1.6, 1.5, 14);
    for (const p of [[-32, 30], [-20, 34], [32, 30], [20, 34], [-34, -30], [34, -30]]) tree(g, ...p);
  },
  afet(g, col) {
    lot(g, 84, 84);
    bld(g, { w: 30, h: 11, d: 18, style: 'ofis', x: -16, z: -16 });
    box(g, 30.2, 1.6, 18.2, C(0xe5484d), -16, 8, -16);
    bld(g, { w: 26, h: 8, d: 16, style: 'garaj', wall: '#f2f2f2', x: 18, z: -16 });
    truck(g, 18, 6, Math.PI / 2, 0xe5484d, 0xf2f2f2, 2.8);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(9, 40).rotateX(-Math.PI / 2), mat('hp', () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#3d4550'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#f2c230'; x.lineWidth = 10; x.beginPath(); x.arc(128, 128, 110, 0, 7); x.stroke(); x.fillStyle = '#fff'; x.font = '700 150px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('H', 128, 136); const t = new THREE.CanvasTexture(x.canvas); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t }); }));
    pad.position.set(-18, 0.4, 18); g.add(pad); pad.receiveShadow = true;
    const dr = new THREE.Group(); dr.position.set(-18, 3, 18); g.add(dr); box(dr, 1.4, 0.4, 1.4, C(0x222222), 0, 0, 0); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) cyl(dr, 0.6, 0.6, 0.05, 12, C(0x666666), a, 0.3, b);
    box(g, 12, 5, 5, C(0xe5484d, { roughness: 0.6 }), 30, 0.3, 26);
    cyl(g, 0.4, 0.5, 20, 8, C(0xcccccc, { metalness: 0.5 }), 36, 0.3, -32); box(g, 2, 1.4, 2, C(0xe5484d), 36, 20, -32);
  },
  stadyum(g, col) {
    lot(g, 84, 84);
    plane(g, 56, 34, new THREE.MeshStandardMaterial({ map: D.field() }), 0, 0.42, 4);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) box(g, 58, 1.6, 2.2, C(k % 2 ? 0x9b4de0 : 0xb98be8), 0, 0.3 + k * 1.6, 4 + s * (19 + k * 2.2));
    for (const [x, z] of [[-30, -18], [30, -18], [-30, 26], [30, 26]]) { cyl(g, 0.35, 0.45, 22, 8, C(0xbfbfbf, { metalness: 0.5 }), x, 0.3, z); box(g, 4, 2, 1, C(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 }), x, 22, z); }
    bld(g, { w: 30, h: 8, d: 8, style: 'ofis', z: -34 });
  },
  klinik(g, col) {
    lot(g, 84, 84);
    bld(g, { w: 28, h: 8, d: 16, style: 'ofis', x: -10, z: -16 });
    const cross = mat('crs' + col, () => C(col, { emissive: col, emissiveIntensity: 0.25 }));
    box(g, 6, 2, 1, cross, -10, 9, -7.6); box(g, 2, 6, 1, cross, -10, 7, -7.6);
    plane(g, 36, 30, grassMat(), 16, 0.38, 14);
    for (const [x1, z1, x2, z2] of [[-2, -1, 34, -1], [34, -1, 34, 29], [34, 29, -2, 29], [-2, 29, -2, -1]]) { const len = Math.hypot(x2 - x1, z2 - z1); const f = box(g, len, 1.4, 0.2, C(0xf4f4f4), (x1 + x2) / 2, 0.3, (z1 + z2) / 2, -Math.atan2(z2 - z1, x2 - x1)); }
    for (let i = 0; i < 4; i++) { const dh = new THREE.Group(); dh.position.set(4 + i * 8, 0.3, 4); g.add(dh); box(dh, 3, 2, 3, C([0xd9822b, 0x3aa8e0, 0xe2456a, 0x2fae58][i]), 0, 0, 0); const r = new THREE.Mesh(prism(3.6, 1.4, 3.4), C(0x6b4a33)); r.position.y = 2; dh.add(shade(r)); }
    for (let i = 0; i < 5; i++) { const dg = new THREE.Group(); dg.position.set(6 + rnd() * 24, 0.3, 12 + rnd() * 14); dg.rotation.y = rnd() * 6; g.add(dg); const cl = C([0x8a5a3c, 0xe8d8b8, 0x2b2b2b][i % 3]); box(dg, 1.6, 0.8, 0.7, cl, 0, 0.5, 0); box(dg, 0.6, 0.6, 0.6, cl, 0.9, 1.1, 0); for (const [a, b] of [[0.6, 0.25], [0.6, -0.25], [-0.6, 0.25], [-0.6, -0.25]]) box(dg, 0.18, 0.5, 0.18, cl, a, 0, b); }
    for (const p of [[-34, 30], [-24, 30], [-36, -32], [36, -32]]) tree(g, ...p);
  },
  garaj(g, col) {
    lot(g, 84, 84);
    bld(g, { w: 42, h: 9, d: 20, style: 'garaj', wall: '#eef0f1', z: -16 });
    box(g, 42.2, 1.2, 20.2, C(col), 0, 7.6, -16);
    for (let i = 0; i < 4; i++) truck(g, -18 + i * 12, 10, Math.PI / 2, 0xffffff, col, 3);
    for (let i = 0; i < 8; i++) box(g, 1.6, 2, 1.6, C([0x2f7d4a, 0x4a6fa5, 0x777777, 0xd2a32b][i % 4]), -26 + i * 3, 0.3, 30);
    const sw = new THREE.Group(); sw.position.set(26, 0, 26); sw.rotation.y = 0.4; g.add(sw); box(sw, 3.4, 2.4, 2, C(0xf26b1d), 0, 0.5, 0); cyl(sw, 0.8, 0.8, 0.2, 12, C(0x333333), 2.2, 0.2, 0.8);
    for (const p of [[-36, 34], [36, 34]]) tree(g, ...p);
  },
  sera(g, col) {
    lot(g, 84, 84, 'grass');
    const gh = new THREE.Group(); gh.position.set(-12, 0.3, -16); g.add(gh);
    box(gh, 30, 6, 16, glassMat(0xd6ece4, 0.45), 0, 0, 0);
    const r = new THREE.Mesh(prism(16, 5, 30), glassMat(0xd6ece4, 0.45)); r.rotation.y = Math.PI / 2; r.position.y = 6; gh.add(r);
    const fr = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(30, 6, 16, 6, 2, 3).translate(0, 3, 0)), new THREE.LineBasicMaterial({ color: 0xffffff })); gh.add(fr);
    for (let i = 0; i < 6; i++) box(gh, 3, 1, 12, C(0x6f9a4a), -12.5 + i * 5, 0, 0);
    plane(g, 40, 26, mat('fl', () => { const m = new THREE.MeshStandardMaterial({ map: D.flowers() }); m.map.repeat.set(2, 1.4); return m; }), 8, 0.42, 20);
    for (let i = 0; i < 12; i++) tree(g, 30 + (i % 2) * 6, -34 + i * 5.5, 0.55);
    for (let i = 0; i < 7; i++) cypress(g, -36, -30 + i * 9, 0.9);
  },
  geridonusum(g, col) {
    lot(g, 84, 84);
    bld(g, { w: 30, h: 8, d: 18, style: 'ofis', x: -14, z: -16 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const p = box(g, 6, 0.25, 4, C(0x1f3a63, { metalness: 0.5, roughness: 0.25 }), -24 + i * 7, 9.4 + j * 0.0, -21 + j * 8); p.rotation.x = -0.35; }
    const bins = [0x2f6fb5, 0xf2c230, 0x2fae58, 0x8a8f96, 0xe5484d];
    for (let i = 0; i < 5; i++) box(g, 3.2, 3, 3, C(bins[i]), -20 + i * 5, 0.3, 14);
    // rüzgâr türbini (döner)
    const tw = cyl(g, 0.6, 1.1, 34, 12, C(0xf6f6f6), 22, 0.3, -12);
    const hub = new THREE.Group(); hub.position.set(22, 34.5, -10.6); g.add(hub);
    hub.add(shade(new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), C(0xf6f6f6))));
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 14, 0.25).translate(0, 7, 0), C(0xf6f6f6)); b.rotation.z = k * Math.PI * 2 / 3; hub.add(shade(b)); }
    hub.rotation.z = 0.3; world.spin.push(hub);
    for (const p of [[-34, 32], [-22, 32], [34, 32]]) tree(g, ...p);
  },
  tiyatro(g, col) {
    lot(g, 84, 84, 'plaza');
    bld(g, { w: 36, h: 14, d: 22, style: 'klasik', wall: '#ece3cf', z: -14 });
    box(g, 20, 22, 14, C(0xe2d7bf), 0, 0.3, -18);
    box(g, 30, 1.2, 8, C(0xf3ede0), 0, 0.3, 1.5); box(g, 28, 1.2, 6, C(0xf3ede0), 0, 1.5, 0.5);
    for (let i = 0; i < 6; i++) cyl(g, 0.8, 0.9, 11, 14, C(0xf7f3ea), -11 + i * 4.4, 2.7, 1);
    box(g, 26, 1.4, 6, C(0xf3ede0), 0, 13.7, 0); const p = new THREE.Mesh(prism(26, 4, 6), C(0xf3ede0)); p.position.set(0, 15.1, 0); g.add(shade(p));
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7), C(col)); b.position.set(-15 + i * 15, 8, -2.9); g.add(b); }
    for (const p2 of [[-34, 30], [34, 30], [-34, 12], [34, 12]]) tree(g, ...p2);
  },
  ofis(g, col) {
    lot(g, 84, 84);
    bld(g, { w: 24, h: 30, d: 22, style: 'ofis', z: -10, ground: 'dukkan' });
    box(g, 24.4, 1.2, 22.4, C(col), 0, 30.4, -10);
    for (const p of [[-30, 24], [30, 24], [-30, 0], [30, 0], [0, 32]]) tree(g, ...p);
  },
  cam(g, col) {
    lot(g, 84, 84);
    bld(g, { w: 22, h: 40, d: 20, style: 'cam', z: -10 });
    bld(g, { w: 16, h: 8, d: 14, style: 'cam', z: -10, y: 40 });
    box(g, 22.4, 0.8, 20.4, C(col), 0, 39.6, -10);
    bld(g, { w: 34, h: 5, d: 10, style: 'dukkan', wall: '#efefef', z: 8 });
    for (const p of [[-32, 30], [32, 30], [-32, -30], [32, -30]]) tree(g, ...p);
  },
  atolye(g, col) {
    lot(g, 84, 84, 'grass');
    plane(g, 60, 40, mat('pz2', () => { const m = new THREE.MeshStandardMaterial({ map: D.pavers('#e4ded2') }); m.map.repeat.set(5, 3); return m; }), 0, 0.4, -6);
    bld(g, { w: 26, h: 7, d: 16, style: 'ofis', z: -12 });
    bld(g, { w: 22, h: 7, d: 14, style: 'ofis', x: 7, z: -8, y: 7, ry: 0.35 });
    bld(g, { w: 16, h: 6, d: 12, style: 'cam', x: -5, z: -14, y: 14, ry: -0.2 });
    box(g, 22.2, 0.8, 14.2, C(col), 7, 13.6, -8, 0.35);
    for (let i = 0; i < 6; i++) tree(g, -32 + i * 12.8, 30, 0.9);
  },
  karakol(g, col) {
    lot(g, 84, 84);
    bld(g, { w: 30, h: 9, d: 16, style: 'klasik', wall: '#e9ecef', z: -14, roof: 'hip', roofH: 3.5 });
    box(g, 30.2, 1.2, 16.2, C(0x1f3a63), 0, 3.4, -14);
    for (let i = 0; i < 3; i++) { const c = car(g, -12 + i * 8, 10, Math.PI / 2, 0xf8f8f8); box(c, 4.4, 0.35, 2.05, C(0x1f3a63), 0, 1.0, 0); box(c, 1.2, 0.3, 0.6, C(0x2f7de0, { emissive: 0x2f7de0, emissiveIntensity: 0.6 }), -0.4, 2.15, 0); }
    for (const p of [[-32, 30], [32, 30], [32, 4]]) tree(g, ...p);
  },
  medya(g, col) {
    lot(g, 84, 84, 'plaza');
    bld(g, { w: 28, h: 18, d: 20, style: 'cam', z: -12 });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), new THREE.MeshStandardMaterial({ map: D.screenTex(), emissive: 0xffffff, emissiveMap: D.screenTex(), emissiveIntensity: 0.55 })); scr.position.set(0, 11, -1.8); g.add(scr);
    // kafes anten
    const m = new THREE.Group(); m.position.set(9, 18, -16); g.add(m);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 22, 4).translate(0, 11, 0), C(0xd23b3b)); leg.position.set(Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2); leg.rotation.set(Math.sin(a) * 0.05, 0, -Math.cos(a) * 0.05); m.add(leg); }
    for (let k = 1; k < 7; k++) box(m, 2.6 - k * 0.25, 0.15, 2.6 - k * 0.25, C(k % 2 ? 0xd23b3b : 0xffffff), 0, k * 3.2, 0);
    for (const p of [[-32, 30], [32, 30], [-32, 6], [32, 6]]) tree(g, ...p);
  },
  adliye(g, col) {
    lot(g, 84, 84, 'plaza');
    bld(g, { w: 40, h: 14, d: 22, style: 'klasik', wall: '#ebe6dc', z: -14 });
    for (let k = 0; k < 4; k++) box(g, 32 - k * 0.8, 0.7, 8 - k * 1.4, C(0xf0ece4), 0, 0.3 + k * 0.7, 2 - k * 0.7);
    for (let i = 0; i < 8; i++) cyl(g, 0.75, 0.85, 11, 14, C(0xf6f3ec), -12.25 + i * 3.5, 3.1, -1);
    box(g, 30, 1.4, 6, C(0xf0ece4), 0, 14, -1.6); const p = new THREE.Mesh(prism(30, 4, 6), C(0xf0ece4)); p.position.set(0, 15.4, -1.6); g.add(shade(p));
    for (const p2 of [[-34, 28], [34, 28]]) cypress(g, ...p2, 1.3);
    for (let i = 0; i < 5; i++) tree(g, -30 + i * 15, 36, 0.8);
  },
};

// =================== DOLGU ===================
const WALLS = ['#efe6d2', '#f3ede2', '#e9dcc3', '#f1e2d6', '#e3e6e8', '#f4efe6', '#e8d8bd', '#efe0cf'];
export function apartmentBlock(g) {
  lot(g, 84, 84);
  const n = rnd() < 0.5 ? 2 : 3;
  const lw = 76 / n;
  for (let i = 0; i < n; i++) for (const zz of [-1, 1]) {
    if (rnd() < 0.12) { for (let k = 0; k < 3; k++) tree(g, -38 + lw * (i + 0.5) + (rnd() - 0.5) * 14, zz * 20 + (rnd() - 0.5) * 14, 0.9); continue; }
    const w = lw - 6 - rnd() * 4, d = 16 + rnd() * 6, fl = 4 + Math.floor(rnd() * 4);
    bld(g, { w, h: 4 + fl * 3.4, d, style: 'apartman', wall: WALLS[Math.floor(rnd() * WALLS.length)], x: -38 + lw * (i + 0.5), z: zz * 19, ry: zz > 0 ? 0 : Math.PI, roof: rnd() < 0.55 ? 'hip' : 'flat', roofH: 3.2, ground: zz > 0 && rnd() < 0.7 ? 'dukkan' : undefined });
  }
  tree(g, -38, 0, 0.8); tree(g, 38, 0, 0.8);
}
export function parkBlock(g, withMosque = false) {
  lot(g, 84, 84, 'grass');
  const pm = mat('path', () => { const m = new THREE.MeshStandardMaterial({ map: D.pavers('#e6dccb') }); m.map.repeat.set(1, 8); return m; });
  plane(g, 5, 84, pm, 0, 0.4, 0); plane(g, 5, 84, pm, 0, 0.4, 0, Math.PI / 2);
  if (withMosque) {
    const mg = new THREE.Group(); mg.position.set(-18, 0.3, -18); g.add(mg);
    plane(mg, 34, 34, mat('mz', () => { const m = new THREE.MeshStandardMaterial({ map: D.pavers('#ece6da') }); m.map.repeat.set(3, 3); return m; }), 0, 0.12, 0);
    box(mg, 16, 9, 16, C(0xf3eee4), 0, 0, 0); cyl(mg, 7, 7.4, 2.4, 16, C(0xf3eee4), 0, 9, 0);
    const dm = new THREE.Mesh(new THREE.SphereGeometry(7.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), C(0x8c99a6, { metalness: 0.3, roughness: 0.5 })); dm.position.y = 11.4; mg.add(shade(dm));
    cyl(mg, 1, 1.1, 24, 12, C(0xf3eee4), 10, 0, -6); cyl(mg, 1.5, 1.3, 0.8, 12, C(0xf3eee4), 10, 19, -6); cone(mg, 1.1, 5, 12, C(0x8c99a6), 10, 24, -6);
  } else {
    cyl(g, 5, 5, 0.6, 24, C(0xd9d2c4), 0, 0.4, 0); cyl(g, 4.2, 4.2, 0.65, 24, C(0x6fb7d6, { roughness: 0.1 }), 0, 0.4, 0);
    const pg = new THREE.Group(); pg.position.set(20, 0.4, 20); g.add(pg);
    box(pg, 4, 3, 4, C(0xf2b134), 0, 0, 0); box(pg, 1.2, 0.3, 5, C(0x3aa8e0), 0, 2.2, 4); box(pg, 6, 0.3, 0.3, C(0xe25b5b), 6, 3, 0);
  }
  for (let i = 0; i < 26; i++) { const x = (rnd() - 0.5) * 76, z = (rnd() - 0.5) * 76; if (Math.abs(x) < 5 || Math.abs(z) < 5) continue; if (withMosque && x < 2 && z < 2) continue; tree(g, x, z, 0.8 + rnd() * 0.6); }
  for (let i = 0; i < 4; i++) box(g, 3, 0.5, 1, C(0x8a5a3c), 8 + i * 6, 0.4, -4);
}
