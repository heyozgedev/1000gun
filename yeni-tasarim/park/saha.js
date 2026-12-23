// Yol kenarındaki saha işleri: müdürlüklerin parkta görülebilen işleri, insan ölçeğinde.
// Her kurucu yerel koordinatta çizer: merkez (0,0,0), +z yola bakan ön yüz.
import * as THREE from 'three';
import { clone as cogalt } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function sahaKur({ std, tuval, logoUrl, fidanTac, yukle, hayvanYolu = '', cafeLogoUrl, kalpLogoUrl }) {
  const kisit = (x, a, b) => Math.min(b, Math.max(a, x));
  const ag = (o) => { o.traverse(m => { if (m.isMesh && !m.userData.golgesiz) m.castShadow = m.receiveShadow = true; }); return o; };
  const kutu = (w, h, d, m, x = 0, y = 0, z = 0, p) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), m); o.position.set(x, y, z); p?.add(o); return o; };
  const silindir = (r1, r2, h, m, x = 0, y = 0, z = 0, p, s = 14) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, s).translate(0, h / 2, 0), m); o.position.set(x, y, z); p?.add(o); return o; };
  const boru = (a, b, r, m, p) => { const v = new THREE.Vector3().subVectors(b, a), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, v.length(), 10), m);
    o.position.copy(a).addScaledVector(v, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); p.add(o); return o; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const M = {
    beton: std(0xcfc9bd, { roughness: 0.95 }), metal: std(0x3a4045, { roughness: 0.45, metalness: 0.6 }), celik: std(0xb9c0c4, { roughness: 0.3, metalness: 0.8 }),
    ahsap: std(0x9a6a40, { roughness: 0.75 }), ahsapAcik: std(0xc39a6b, { roughness: 0.8 }), kauçuk: std(0xa65a3e, { roughness: 0.95 }), sari: std(0xe3b23c, { roughness: 0.45, metalness: 0.2 }), okyanus: std(0x144d6e, { roughness: 0.45, metalness: 0.2 }),
    zeytin: std(0x6f8e15, { roughness: 0.5, metalness: 0.2 }), zumrut: std(0x00463a, { roughness: 0.5, metalness: 0.2 }), beyaz: std(0xf2efe8, { roughness: 0.6 }),
    malc: std(0x5a3c26, { roughness: 1 }), karmin: std(0xb3122e, { roughness: 0.55, metalness: 0.25 }), yaprak: std(0x7fae4e, { roughness: 0.9 }),
  };
  // logo: yüklenince ilgili kanvaslar yeniden çizilir
  const logo = new Image(); const logoBekleyen = []; logo.onload = () => logoBekleyen.forEach(f => f()); logo.src = logoUrl;
  const yaziDoku = (w, h, ciz) => { const t = tuval(w, h, ciz); if (!logo.complete) logoBekleyen.push(() => { ciz(t.image.getContext('2d'), w, h); t.needsUpdate = true; }); return t; };

  /* ---------- Afet: müdahale konteyneri + toplanma alanı tabelası ---------- */
  function afet() {
    const g = new THREE.Group();
    kutu(7.4, 0.14, 3.6, M.beton, 0, 0, 0, g);
    // oluklu yan yüz dokusu
    const oluk = tuval(512, 64, (c, w, h) => { c.fillStyle = '#b3122e'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, 0, 5, h); c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(x + 8, 0, 3, h); } });
    oluk.wrapS = THREE.RepeatWrapping;
    const on = yaziDoku(1024, 440, (c, w, h) => {
      c.drawImage(oluk.image, 0, 0, w, h); c.drawImage(oluk.image, 0, 0, w / 2, h); c.drawImage(oluk.image, w / 2, 0, w / 2, h);
      for (const x of [70, w - 250]) { c.fillStyle = '#fff'; c.fillRect(x, 95, 180, 250); if (logo.complete && logo.naturalWidth) c.drawImage(logo, x + 25, 120, 130, 130);
        c.fillStyle = '#00463A'; c.font = '700 22px Kurum, sans-serif'; c.textAlign = 'center'; c.fillText('OSMANGAZİ', x + 90, 290); c.font = '400 18px Kurum, sans-serif'; c.fillText('BELEDİYESİ', x + 90, 316); }
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 40px Kurum, sans-serif';
      c.fillText('OSMANGAZİ BELEDİYESİ', w / 2, 160); c.fillText('AFET VE ACİL DURUM', w / 2, 225); c.fillText('MÜDAHALE İSTASYONU', w / 2, 290);
    });
    const yan = new THREE.MeshStandardMaterial({ map: oluk, roughness: 0.55, metalness: 0.25 });
    const onM = new THREE.MeshStandardMaterial({ map: on, roughness: 0.55, metalness: 0.25 });
    // BoxGeometry yüz sırası: +x, -x, +y, -y, +z, -z
    const k = new THREE.Mesh(new THREE.BoxGeometry(6.06, 2.59, 2.44).translate(0, 1.295, 0), [M.karmin, M.karmin, M.karmin, M.metal, onM, yan]);
    k.position.y = 0.14; g.add(k);
    // köşe direkleri ve kapı kolları
    for (const x of [-3.0, 3.0]) for (const z of [-1.19, 1.19]) kutu(0.12, 2.62, 0.12, M.karmin, x, 0.13, z, g);
    for (const z of [-0.6, -0.2, 0.2, 0.6]) kutu(0.04, 1.6, 0.04, M.celik, 3.05, 0.6, z, g);
    for (const x of [-1.6, 1.6]) { const l = kutu(0.36, 0.2, 0.18, M.metal, x, 2.62, 1.1, g); }
    // toplanma alanı tabelası (yeşil, beyaz yazı)
    const lev = tuval(256, 320, (c, w, h) => {
      c.fillStyle = '#0a8a3a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, h - 20);
      c.fillStyle = '#fff'; const ins = (x, s) => { c.beginPath(); c.arc(x, 70, 14 * s, 0, 7); c.fill(); c.fillRect(x - 14 * s, 90, 28 * s, 60 * s); };
      ins(85, 1); ins(128, 1.15); ins(171, 1);
      c.textAlign = 'center'; c.font = '700 34px Kurum, sans-serif'; c.fillText('TOPLANMA', w / 2, 235); c.fillText('ALANI', w / 2, 275);
    });
    const tg = new THREE.Group(); tg.position.set(-4.6, 0, 1.2); tg.rotation.y = 0.35; g.add(tg);
    silindir(0.05, 0.05, 2.6, M.celik, 0, 0, 0, tg);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), new THREE.MeshStandardMaterial({ map: lev, roughness: 0.5 })); pl.position.set(0, 2.25, 0.06); tg.add(pl);
    kutu(0.82, 1.02, 0.04, M.metal, 0, 1.74, 0.02, tg);
    return { g: ag(g), r: 4.8, bak: V(0, 1.6, 0) };
  }

  /* ---------- Veteriner: kedi evleri + mama ve su noktası ---------- */
  function veteriner() {
    const g = new THREE.Group();
    const ev = (x, z, ry, renk) => {
      const e = new THREE.Group(); e.position.set(x, 0, z); e.rotation.y = ry; g.add(e);
      kutu(0.7, 0.55, 0.6, std(renk, { roughness: 0.8 }), 0, 0.08, 0, e);
      kutu(0.76, 0.08, 0.66, M.ahsap, 0, 0, 0, e);
      const cati = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.52, 0.34, 4, 1).rotateY(Math.PI / 4).scale(1.05, 1, 0.9).translate(0, 0.17, 0), M.ahsap); cati.position.y = 0.63; e.add(cati);
      const delik = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), std(0x1a1410)); delik.position.set(0, 0.33, 0.301); e.add(delik);
    };
    ev(-1.1, 0, 0.25, 0xe7d3b0); ev(-0.1, -0.5, -0.1, 0xd8b98c);
    // mama noktası: direk + küçük çatı + iki kap
    const m = new THREE.Group(); m.position.set(1.2, 0, 0.3); g.add(m);
    silindir(0.05, 0.05, 1.1, M.ahsap, 0, 0, 0, m);
    kutu(0.9, 0.05, 0.5, M.ahsap, 0, 0.35, 0, m);
    const cati = kutu(1.1, 0.06, 0.7, M.zumrut, 0, 1.1, 0, m); cati.rotation.x = 0.15;
    for (const x of [-0.22, 0.22]) { silindir(0.15, 0.11, 0.08, M.celik, x, 0.4, 0, m, 20); const ic = silindir(0.12, 0.12, 0.01, std(x < 0 ? 0x7a4e2a : 0x6fb6d8, { roughness: 0.3 }), x, 0.47, 0, m, 20); }
    const lev = tuval(256, 96, (c, w, h) => { c.fillStyle = '#00463A'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 30px Kurum, sans-serif'; c.fillText('MAMA VE SU', w / 2, 44); c.font = '400 22px Kurum, sans-serif'; c.fillText('Sokak hayvanları için', w / 2, 76); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.23), new THREE.MeshStandardMaterial({ map: lev })); p.position.set(0, 0.85, 0.06); m.add(p);
    // --- hayvanlar: Quaternius CC0 modelleri (varlik/hayvan/), iskeletli animasyonla ---
    const topM = std(0xd11c3d, { roughness: 0.5 }); const tp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), topM); tp.castShadow = true; g.add(tp);
    const kopek = new THREE.Group(), kedi1 = new THREE.Group(), kedi2 = new THREE.Group(); g.add(kopek, kedi1, kedi2);
    kedi1.position.set(1.45, 0, 1.08); kedi1.rotation.y = Math.PI / 2;     // yerdeki mama kabından yemek yiyor
    { const kp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.06, 20).translate(0, 0.03, 0), M.celik); kp.position.set(1.45, 0, 0.8); g.add(kp);
      const ic = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.01, 20), std(0x7a4e2a)); ic.position.set(1.45, 0.055, 0.8); g.add(ic); }
    kedi2.position.set(-1.0, 0, 0.62); kedi2.rotation.y = 0.5;               // kulübenin önünde oturup köpeği izliyor
    const mikserler = [];
    const koy = (kap, gltf, boy, klip, hiz = 1) => {
      const m = cogalt(gltf.scene); m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
      m.updateMatrixWorld(true);
      const kutu = new THREE.Box3().setFromObject(m), olc = kutu.getSize(new THREE.Vector3()); const k = boy / Math.max(olc.x, olc.z);
      m.scale.setScalar(k); m.position.y = -kutu.min.y * k;
      const ic = new THREE.Group(); ic.rotation.y = olc.x > olc.z ? 0 : Math.PI / 2; ic.add(m); kap.add(ic);   // burun +x yönüne
      const mx = new THREE.AnimationMixer(m), c = gltf.animations.find(a => a.name.endsWith(klip)) || gltf.animations[0];
      const e = mx.clipAction(c); e.timeScale = hiz; e.time = Math.random() * c.duration; e.play(); mikserler.push(mx);
    };
    yukle?.(hayvanYolu + 'kopek-shiba.glb', gl => koy(kopek, gl, 0.85, 'Gallop', 0.8));
    yukle?.(hayvanYolu + 'kedi.glb', gl => { koy(kedi1, gl, 0.5, 'Idle_Eating'); koy(kedi2, gl, 0.5, 'Idle'); });
    ag(g);
    const O = V(-0.1, 0, 1.75), R = 1.05; let onceki = null;
    const anim = (t) => {
      const dt = onceki == null ? 0 : Math.min(0.05, t - onceki); onceki = t; mikserler.forEach(m => m.update(dt));
      const a = t * 1.25, x = O.x + Math.cos(a) * R, z = O.z + Math.sin(a) * R * 0.65;
      kopek.position.set(x, 0, z); kopek.rotation.y = -Math.atan2(Math.cos(a) * R * 0.65, -Math.sin(a) * R);
      const at = a + 0.6; tp.position.set(O.x + Math.cos(at) * R, 0.075 + Math.abs(Math.sin(t * 5)) * 0.3, O.z + Math.sin(at) * R * 0.65);
      const dx = x - kedi2.position.x, dz = z - kedi2.position.z; const hedef = -Math.atan2(dz, dx); kedi2.rotation.y += (hedef - kedi2.rotation.y) * 0.02;   // yavaşça köpeğe döner
    };
    return { g, r: 2.6, bak: V(0, 0.4, 0.8), anim };
  }

  /* ---------- İklim ve Sıfır Atık: ayrıştırma kutuları ---------- */
  function iklim() {
    const g = new THREE.Group();
    kutu(4.6, 0.1, 1.6, M.beton, 0, 0, 0, g);
    const turler = [['KAĞIT', '#1e63b8'], ['PLASTİK', '#e8b21f'], ['CAM', '#2e8b4a'], ['METAL', '#8d959b'], ['ORGANİK', '#7a5230']];
    turler.forEach(([ad, renk], i) => {
      const x = -1.8 + i * 0.9, c = new THREE.Group(); c.position.set(x, 0.1, 0); g.add(c);
      const et = tuval(128, 160, (k, w, h) => { k.fillStyle = renk; k.fillRect(0, 0, w, h); k.fillStyle = '#fff'; k.fillRect(10, 18, w - 20, 44); k.fillStyle = '#1d2a26'; k.textAlign = 'center'; k.font = `700 ${ad.length > 6 ? 19 : 24}px Kurum, sans-serif`; k.fillText(ad, w / 2, 49);
        k.strokeStyle = '#fff'; k.lineWidth = 6; k.beginPath(); for (let a = 0; a < 3; a++) { const r = 26, b = a * 2.094 - 1.57; k.moveTo(w / 2 + Math.cos(b) * r, 112 + Math.sin(b) * r); k.lineTo(w / 2 + Math.cos(b + 1.6) * r, 112 + Math.sin(b + 1.6) * r); } k.stroke(); });
      const rm = std(new THREE.Color(renk).getHex(), { roughness: 0.5 });
      const govde = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.15, 0.7).translate(0, 0.575, 0), [rm, rm, rm, rm, new THREE.MeshStandardMaterial({ map: et, color: 0xb4b4b0, roughness: 0.8 }), rm]); c.add(govde);
      const kap = kutu(0.82, 0.08, 0.74, rm, 0, 1.15, 0, c); kap.rotation.x = -0.04;
      kutu(0.36, 0.05, 0.12, M.metal, 0, 1.0, 0.36, c);
    });
    // atık pil kutusu
    const pil = tuval(128, 128, (k, w, h) => { k.fillStyle = '#d11c3d'; k.fillRect(0, 0, w, h); k.fillStyle = '#fff'; k.textAlign = 'center'; k.font = '700 26px Kurum, sans-serif'; k.fillText('ATIK', w / 2, 58); k.fillText('PİL', w / 2, 92); });
    const pm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.3).translate(0, 0.25, 0), [M.karmin, M.karmin, M.karmin, M.karmin, new THREE.MeshStandardMaterial({ map: pil }), M.karmin]);
    pm.position.set(2.15, 0.85, 0.35); g.add(pm); silindir(0.04, 0.04, 0.85, M.metal, 2.15, 0, 0.35, g);
    return { g: ag(g), r: 2.8, bak: V(0, 0.8, 0) };
  }

  /* ---------- Gençlik ve Spor: çok amaçlı kort + masa tenisi ---------- */
  function spor() {
    const g = new THREE.Group();
    const CX = -0.9, W = 8.2, D = 4.6;   // kort zemini (dış), uzun kenar yola paralel
    // zemin: yeşil dış alan, mavi oyun alanı, beyaz çizgiler (tek kanvas)
    const zem = tuval(1024, 576, (c, w, h) => {
      c.fillStyle = '#3e7a4c'; c.fillRect(0, 0, w, h);
      const m = 0.12, x0 = w * m, y0 = h * m, x1 = w * (1 - m), y1 = h * (1 - m);
      c.fillStyle = '#2b6a96'; c.fillRect(x0, y0, x1 - x0, y1 - y0);
      c.strokeStyle = '#f4f1ea'; c.lineWidth = 6; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
      const t = (y1 - y0) * 0.13; c.beginPath(); c.moveTo(x0, y0 + t); c.lineTo(x1, y0 + t); c.moveTo(x0, y1 - t); c.lineTo(x1, y1 - t);
      const sx = (x1 - x0) * 0.23; c.moveTo(x0 + sx, y0 + t); c.lineTo(x0 + sx, y1 - t); c.moveTo(x1 - sx, y0 + t); c.lineTo(x1 - sx, y1 - t);
      c.moveTo(x0 + sx, h / 2); c.lineTo(x1 - sx, h / 2); c.stroke();
    });
    kutu(W + 0.3, 0.05, D + 0.3, M.beton, CX, 0, 0, g);
    const zp = new THREE.Mesh(new THREE.PlaneGeometry(W, D), std(0xffffff, { map: zem, roughness: 0.85 })); zp.rotation.x = -Math.PI / 2; zp.position.set(CX, 0.055, 0); g.add(zp);
    // file: kortun ortasında, kısa eksen boyunca
    const ag2 = tuval(256, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(30,30,30,.9)'; c.lineWidth = 2;
      for (let x = 0; x <= w; x += 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 8) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, w, 7); });
    const fd = D * 0.88, fileM = new THREE.MeshStandardMaterial({ map: ag2, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9 });
    const fp = new THREE.Mesh(new THREE.PlaneGeometry(fd, 0.9), fileM); fp.rotation.y = Math.PI / 2; fp.position.set(CX, 0.5, 0); g.add(fp);
    for (const z of [-fd / 2, fd / 2]) silindir(0.04, 0.04, 1.07, M.metal, CX, 0.05, z, g, 8);
    // arka tel örgü (yolun karşı tarafı) ve kısa yan teller
    const tel = tuval(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(40,70,50,.95)'; c.lineWidth = 3;
      for (let i = -h; i < w; i += 22) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); } });
    tel.wrapS = tel.wrapT = THREE.RepeatWrapping;
    const cit = (x0, z0, x1, z1, hh) => { const L = Math.hypot(x1 - x0, z1 - z0), t = tel.clone(); t.repeat.set(L / 1.2, hh / 1.2); t.needsUpdate = true;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(L, hh), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.8 }));
      m.position.set((x0 + x1) / 2, 0.05 + hh / 2, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); g.add(m);
      const n = Math.max(1, Math.round(L / 2.05)); for (let i = 0; i <= n; i++) { const f = i / n; silindir(0.035, 0.035, hh, M.zumrut, x0 + (x1 - x0) * f, 0.05, z0 + (z1 - z0) * f, g, 8); }
      boru(V(x0, 0.05 + hh, z0), V(x1, 0.05 + hh, z1), 0.03, M.zumrut, g); };
    const xa = CX - W / 2, xb = CX + W / 2, za = -D / 2, zb = D / 2;
    cit(xa, za, xb, za, 2.6); cit(xa, za, xa, zb - 1.4, 2.6); cit(xb, za, xb, zb - 1.4, 2.6);
    // raketler ve top: kort kenarında
    const raket = (x, z, ry, renk) => { const q = new THREE.Group(); q.position.set(x, 0.07, z); q.rotation.y = ry; g.add(q);
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 6, 22), std(renk, { roughness: 0.5 })); h.scale.set(1, 1.25, 1); h.rotation.x = -Math.PI / 2; h.position.set(0, 0.02, 0); q.add(h);
      const ic = new THREE.Mesh(new THREE.CircleGeometry(0.15, 18), std(0xe8e4da, { roughness: 0.9 })); ic.scale.set(1, 1.25, 1); ic.rotation.x = -Math.PI / 2; ic.position.y = 0.015; q.add(ic);
      boru(V(0, 0.02, 0.19), V(0, 0.02, 0.5), 0.018, M.metal, q); };
    raket(CX + 1.6, 1.4, 0.4, 0xb3122e); raket(CX - 2.2, -1.1, -0.9, 0x6f8e15);
    const top = std(0xd8e030, { roughness: 0.7 });
    for (const [x, z] of [[CX + 1.9, 1.55], [CX - 0.6, 0.9], [CX - 3.3, -1.5]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), top); b.position.set(x, 0.09, z); g.add(b); }
    // masa tenisi: kortun sağında beton masa
    { const a = new THREE.Group(); a.position.set(CX + W / 2 + 1.8, 0, 0.5); a.rotation.y = Math.PI / 2; g.add(a);
      kutu(3.2, 0.05, 2.1, M.beton, 0, 0, 0, a);
      for (const x of [-0.75, 0.75]) kutu(0.18, 0.7, 1.1, M.beton, x, 0.05, 0, a);
      const ust = tuval(512, 288, (c, w, h) => { c.fillStyle = '#144d6e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f4f1ea'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); c.lineWidth = 3; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); });
      const tm = std(0xffffff, { map: ust, roughness: 0.6 }), m = kutu(2.74, 0.05, 1.525, [M.beton, M.beton, tm, M.beton, M.beton, M.beton], 0, 0.75, 0, a);
      kutu(0.04, 0.16, 1.7, M.metal, 0, 0.8, 0, a);
      const pal = (x, z, renk) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.015, 16), std(renk, { roughness: 0.6 })); k.position.set(x, 0.81, z); a.add(k);
        const s = kutu(0.03, 0.012, 0.1, M.ahsapAcik, x, 0.805, z + 0.12, a); };
      pal(-0.9, 0.3, 0xb3122e); pal(0.85, -0.35, 0x1a1a1a);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), M.beyaz); b.position.set(0.3, 0.8, 0.2); a.add(b); }
    // bilgi levhası
    const lev = tuval(256, 160, (c, w, h) => { c.fillStyle = '#6F8E15'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 30px Kurum, sans-serif'; c.fillText('SPOR ALANI', w / 2, 62); c.font = '400 22px Kurum, sans-serif'; c.fillText('Kort · Masa tenisi', w / 2, 104); });
    silindir(0.04, 0.04, 1.6, M.metal, xa - 0.5, 0, zb + 0.2, g);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.47), new THREE.MeshStandardMaterial({ map: lev })); p.position.set(xa - 0.5, 1.45, zb + 0.25); g.add(p);
    return { g: ag(g), r: 5.2, bak: V(0.4, 0.6, 0) };
  }

  /* ---------- Park ve Bahçeler: kazıklı genç fidanlar ---------- */
  function park() {
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const x = -4 + i * 2, z = (i % 2) * 0.6 - 0.3, f = new THREE.Group(); f.position.set(x, 0, z); g.add(f);
      const malc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.06, 20), M.malc); malc.position.y = 0.03; f.add(malc);
      silindir(0.025, 0.035, 1.9, M.ahsap, 0, 0, 0, f, 7);
      for (const s of [-1, 1]) { silindir(0.03, 0.03, 1.5, M.ahsapAcik, s * 0.28, 0, 0, f, 6); }
      boru(V(-0.28, 1.1, 0), V(0.28, 1.1, 0), 0.015, M.ahsapAcik, f);
      const tac = fidanTac ? fidanTac() : new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), M.yaprak); tac.position.y = fidanTac ? 0 : 1.95; tac.rotation.y = i * 1.3; f.add(tac);
    }
    const lev = tuval(256, 128, (c, w, h) => { c.fillStyle = '#00463A'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 28px Kurum, sans-serif'; c.fillText('YENİ FİDANLAR', w / 2, 56); c.font = '400 22px Kurum, sans-serif'; c.fillText('Park ve Bahçeler', w / 2, 92); });
    silindir(0.04, 0.04, 0.9, M.metal, 0, 0, 1.4, g);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.35), new THREE.MeshStandardMaterial({ map: lev })); p.position.set(0, 0.95, 1.43); p.rotation.x = -0.2; g.add(p);
    return { g: ag(g), r: 4.8, bak: V(0, 1.2, 0) };
  }

  /* ---------- Kültür ve Sanat: açık hava sahnesi + taş basamaklar + afiş kolonu ---------- */
  function kultur() {
    const g = new THREE.Group();
    const SZ = -2.6;   // sahne merkezi (yoldan uzak taraf)
    // sahne: taş kaide + ahşap döşeme
    kutu(5.4, 0.5, 2.6, M.beton, 0, 0, SZ, g);
    kutu(5.2, 0.06, 2.4, M.ahsap, 0, 0.5, SZ, g);
    for (const x of [-1.2, 1.2]) kutu(0.9, 0.17, 0.35, M.beton, x, 0, SZ + 1.45, g), kutu(0.9, 0.17, 0.35, M.beton, x, 0.17, SZ + 1.35, g), kutu(0.9, 0.17, 0.3, M.beton, x, 0.34, SZ + 1.25, g);
    // arka duvar ve yazı
    kutu(5.4, 3.4, 0.25, M.zumrut, 0, 0, SZ - 1.3, g);
    const pano = yaziDoku(1024, 512, (c, w, h) => {
      c.fillStyle = '#00463A'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(w / 2, h * 1.25, 180 + i * 46, Math.PI, 2 * Math.PI); c.stroke(); }
      if (logo.complete && logo.naturalWidth) c.drawImage(logo, w / 2 - 60, 46, 120, 120);
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 74px Kurum, sans-serif'; c.fillText('KÜLTÜR  SANAT', w / 2, 270);
      c.fillStyle = '#c9d98a'; c.font = '500 40px Kurum, sans-serif'; c.fillText('Açık Hava Sahnesi', w / 2, 335);
      c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '400 30px Kurum, sans-serif'; c.fillText('Osmangazi Belediyesi', w / 2, 400); });
    const pm = new THREE.MeshStandardMaterial({ map: pano, roughness: 0.7, emissive: 0xffffff, emissiveMap: pano, emissiveIntensity: 0 });
    const pp = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.3), pm); pp.position.set(0, 2.05, SZ - 1.17); pp.userData.geceTabela = true; g.add(pp);
    // ışık kafesi: iki direk + kiriş + spotlar
    const kiris = M.metal;
    for (const x of [-2.55, 2.55]) { boru(V(x, 0.5, SZ + 1.05), V(x, 4.1, SZ + 1.05), 0.07, kiris, g); boru(V(x, 4.1, SZ + 1.05), V(x, 4.1, SZ - 1.2), 0.05, kiris, g); }
    for (const dz of [0, 0.4]) boru(V(-2.55, 4.1 - dz * 0.5, SZ + 1.05 - dz), V(2.55, 4.1 - dz * 0.5, SZ + 1.05 - dz), 0.05, kiris, g);
    const spM = new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffd98a, emissiveIntensity: 0, roughness: 0.3 });
    // ışık hüzmesi ve döşeme halkası: siyah taban + toplamalı karışım, gece emissive ile belirir
    const huzDoku = tuval(16, 128, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#444'); gr.addColorStop(0.15, '#fff'); gr.addColorStop(1, '#3a3a3a'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const halkaDoku = tuval(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const isikMat = (map, renk) => new THREE.MeshStandardMaterial({ color: 0x000000, metalness: 1, roughness: 1, fog: false, emissive: renk, emissiveMap: map, emissiveIntensity: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const huzM = isikMat(huzDoku, 0x7a6236), havuzM = isikMat(halkaDoku, 0xffd590);
    for (const x of [-1.8, -0.6, 0.6, 1.8]) { const q = new THREE.Group(); q.position.set(x, 3.95, SZ + 1.05); q.rotation.x = 0.7; g.add(q);
      silindir(0.11, 0.14, 0.3, M.metal, 0, -0.3, 0, q, 12); const cam = new THREE.Mesh(new THREE.CircleGeometry(0.12, 14), spM); cam.rotation.x = Math.PI / 2; cam.position.y = -0.305; cam.userData.geceTabela = true; q.add(cam);
      // gece hüzmesi: gündüz emissive 0 → toplamalı karışımda görünmez
      const hz = new THREE.Mesh(new THREE.ConeGeometry(0.75, 4.3, 20, 1, true).translate(0, -2.15, 0), huzM); hz.position.y = -0.3; hz.userData.geceTabela = true; hz.userData.golgesiz = true; hz.renderOrder = 2; q.add(hz); }
    // sahne döşemesinde yumuşak ışık halkaları
    for (const x of [-1.4, 0, 1.4]) { const h = new THREE.Mesh(new THREE.CircleGeometry(1.0, 28), havuzM); h.rotation.x = -Math.PI / 2; h.position.set(x, 0.565, SZ - 0.3); h.userData.geceTabela = true; h.userData.golgesiz = true; g.add(h); }
    // piyano (kuyruklu, kapağı açık)
    { const q = new THREE.Group(); q.position.set(-1.3, 0.56, SZ - 0.1); q.rotation.y = 0.35; g.add(q);
      const siyah = std(0x111111, { roughness: 0.25, metalness: 0.3 });
      const sh = new THREE.Shape(); sh.moveTo(-0.7, 0); sh.lineTo(0.7, 0); sh.lineTo(0.7, -0.5); sh.bezierCurveTo(0.6, -1.4, 0.1, -1.2, -0.1, -1.7); sh.lineTo(-0.7, -1.75); sh.lineTo(-0.7, 0);
      const gov = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.98, 0), siyah); q.add(gov);
      const kap = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }).rotateX(Math.PI / 2), siyah); kap.position.set(0.7, 0.99, 0); kap.rotation.z = 0.55; kap.geometry.translate(-0.7, 0, 0); q.add(kap);
      kutu(1.4, 0.06, 0.22, M.beyaz, 0, 0.88, 0.1, q); kutu(1.42, 0.1, 0.06, siyah, 0, 0.9, 0.24, q);
      for (const [x, z] of [[-0.6, 0.1], [0.6, 0.1], [-0.4, -1.5]]) silindir(0.05, 0.04, 0.68, siyah, x, 0, z, q, 8);
      kutu(0.6, 0.05, 0.3, siyah, 0, 0.5, 0.6, q); for (const x of [-0.25, 0.25]) kutu(0.05, 0.5, 0.25, siyah, x, 0, 0.6, q); }
    // mikrofon, nota sehpaları ve sandalyeler
    { const mx = 0.4, mz = SZ + 0.5; silindir(0.14, 0.14, 0.02, M.metal, mx, 0.56, mz, g, 12); silindir(0.012, 0.012, 1.45, M.metal, mx, 0.56, mz, g, 6);
      const mk = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), M.metal); mk.position.set(mx, 2.04, mz + 0.03); g.add(mk); }
    for (const [x, z, ry] of [[1.4, SZ - 0.2, -0.3], [2.1, SZ + 0.3, -0.6]]) { const q = new THREE.Group(); q.position.set(x, 0.56, z); q.rotation.y = ry; g.add(q);
      kutu(0.42, 0.04, 0.42, M.metal, 0, 0.45, 0, q); kutu(0.42, 0.4, 0.04, M.metal, 0, 0.49, -0.2, q); for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) silindir(0.015, 0.015, 0.45, M.metal, a, 0, b, q, 6);
      silindir(0.01, 0.01, 1.05, M.metal, 0, 0, 0.55, q, 6); const n = kutu(0.45, 0.32, 0.02, M.metal, 0, 1.0, 0.55, q); n.rotation.x = -0.35; }
    // taş oturma basamakları: sahneye bakan yaylar
    const yay = (r0, r1, h) => { const a0 = -Math.PI / 2 - 0.95, a1 = -Math.PI / 2 + 0.95, sh = new THREE.Shape();
      sh.absarc(0, 0, r1, a0, a1, false); sh.absarc(0, 0, r0, a1, a0, true);
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 28 }).rotateX(-Math.PI / 2), M.beton); m.position.set(0, 0, SZ + 1.3); g.add(m);
      const ust = new THREE.Mesh(new THREE.ExtrudeGeometry((() => { const s2 = new THREE.Shape(); s2.absarc(0, 0, r1 - 0.05, a0 + 0.02, a1 - 0.02, false); s2.absarc(0, 0, r1 - 0.45, a1 - 0.02, a0 + 0.02, true); return s2; })(), { depth: 0.04, bevelEnabled: false, curveSegments: 28 }).rotateX(-Math.PI / 2), M.ahsapAcik);
      ust.position.set(0, h, SZ + 1.3); g.add(ust); };
    yay(1.9, 2.6, 0.2); yay(2.6, 3.3, 0.34); yay(3.3, 4.0, 0.48);
    // afiş kolonu: basamakların yanında
    const afis = tuval(1024, 256, (c, w, h) => {
      const renk = ['#00463A', '#D11C3D', '#6F8E15', '#144D6E'], ad = ['KONSER', 'TİYATRO', 'ATÖLYE', 'SERGİ'];
      for (let i = 0; i < 4; i++) { const x = i * w / 4; c.fillStyle = renk[i]; c.fillRect(x + 6, 10, w / 4 - 12, h - 20);
        c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(x + w / 8, 100, 52, 0, 7); c.fill();
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 30px Kurum, sans-serif'; c.fillText(ad[i], x + w / 8, 200); c.font = '400 16px Kurum, sans-serif'; c.fillText('Osmangazi Belediyesi', x + w / 8, 228); }
    });
    afis.wrapS = THREE.RepeatWrapping;
    const K = new THREE.Group(); K.position.set(3.9, 0, 1.2); K.scale.setScalar(0.85); g.add(K);
    silindir(0.62, 0.66, 0.3, M.zumrut, 0, 0, 0, K, 28);
    const k = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.7, 28, 1, true).translate(0, 0.85, 0), new THREE.MeshStandardMaterial({ map: afis, roughness: 0.6 })); k.position.y = 0.3; K.add(k);
    silindir(0.66, 0.62, 0.12, M.zumrut, 0, 2.0, 0, K, 28);
    const kub = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 10, 0, 6.283, 0, 1.4), M.zumrut); kub.position.y = 2.1; K.add(kub);
    return { g: ag(g), r: 4.6, bak: V(0, 1.4, SZ * 0.6) };
  }


  /* ---------- Sosyal Hizmetler: erzak kolileri ve dağıtım çadırı ---------- */
  function sosyal() {
    const g = new THREE.Group();
    const karton = std(0xc39a62, { roughness: 0.9 }), bant = std(0xd8c49a, { roughness: 0.6 });
    const yuz = yaziDoku(512, 360, (c, w, h) => { c.fillStyle = '#c39a62'; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(90,60,30,.12)'; for (let i = 0; i < 40; i++) c.fillRect(0, Math.random() * h, w, 1);
      c.fillStyle = '#fff'; c.beginPath(); c.roundRect(w * 0.08, h * 0.1, w * 0.84, h * 0.8, 18); c.fill();
      if (logo.complete && logo.naturalWidth) c.drawImage(logo, w / 2 - 55, h * 0.15, 110, 110);
      c.fillStyle = '#00463A'; c.textAlign = 'center'; c.font = '700 58px Kurum, sans-serif'; c.fillText('ERZAK KOLİSİ', w / 2, h * 0.68);
      c.fillStyle = '#6F8E15'; c.font = '500 30px Kurum, sans-serif'; c.fillText('Osmangazi Belediyesi', w / 2, h * 0.81); });
    const yuzM = std(0xffffff, { map: yuz, roughness: 0.85 });
    const koli = (x, y, z, ry = 0, p = g) => { const W = 0.56, H = 0.38, D = 0.4;
      const m = kutu(W, H, D, [karton, karton, karton, karton, yuzM, yuzM], x, y, z, p); m.rotation.y = ry;
      kutu(0.08, 0.005, D + 0.004, bant, 0, H, 0, m); return m; };
    // palet üstünde koli yığını
    const palet = (x, z, ry, kat) => { const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = ry; g.add(q);
      for (const dz of [-0.5, 0, 0.5]) kutu(1.2, 0.1, 0.14, M.ahsapAcik, 0, 0, dz, q); kutu(1.2, 0.03, 1.1, M.ahsapAcik, 0, 0.1, 0, q);
      for (let k = 0; k < kat; k++) for (const dx of [-0.29, 0.29]) for (const dz of [-0.22, 0.22]) if (!(k === kat - 1 && dx > 0 && dz < 0)) koli(dx, 0.13 + k * 0.385, dz, (k % 2) * 0.03, q); };
    palet(-2.4, -0.6, 0.2, 3); palet(-1.0, -1.1, -0.1, 2);
    // çadır: dört direk, yeşil-beyaz saçak, tente
    const T = new THREE.Group(); T.position.set(1.4, 0, -0.3); g.add(T);
    for (const [x, z] of [[-1.5, -1.2], [1.5, -1.2], [-1.5, 1.2], [1.5, 1.2]]) silindir(0.04, 0.04, 2.3, M.celik, x, 0, z, T, 8);
    const tente = new THREE.Mesh(new THREE.ConeGeometry(2.25, 0.7, 4, 1).rotateY(Math.PI / 4).translate(0, 2.65, 0), M.beyaz); tente.scale.set(1.42, 1, 1.13); T.add(tente);
    const sacak = tuval(1024, 64, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f2efe8' : '#00463A'; c.fillRect(i * w / 16, 0, w / 16, h); } });
    const sm = new THREE.MeshStandardMaterial({ map: sacak, roughness: 0.8, side: THREE.DoubleSide });
    for (const [w, x, z, ry] of [[3.1, 0, 1.25, 0], [3.1, 0, -1.25, 0], [2.5, 1.55, 0, Math.PI / 2], [2.5, -1.55, 0, Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.3), sm); m.position.set(x, 2.15, z); m.rotation.y = ry; T.add(m); }
    const yazi = yaziDoku(1024, 128, (c, w, h) => { c.fillStyle = '#00463A'; c.fillRect(0, 0, w, h); if (logo.complete && logo.naturalWidth) c.drawImage(logo, 26, 14, 100, 100);
      c.fillStyle = '#fff'; c.font = '700 62px Kurum, sans-serif'; c.textAlign = 'center'; c.fillText('SOSYAL YARDIM NOKTASI', w / 2 + 50, 86); });
    const ym = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.39), new THREE.MeshStandardMaterial({ map: yazi, roughness: 0.6, emissive: 0xffffff, emissiveMap: yazi, emissiveIntensity: 0 })); ym.position.set(0, 2.15, 1.262); ym.userData.geceTabela = true; T.add(ym);
    // masa ve masadaki koliler + bez çantalar
    kutu(2.2, 0.04, 0.75, M.beyaz, 0, 0.74, 0.3, T); for (const x of [-1, 1]) for (const z of [0, 0.6]) silindir(0.02, 0.02, 0.74, M.metal, x, 0, z, T, 6);
    koli(-0.6, 0.78, 0.3, 0.1, T); koli(0.05, 0.78, 0.35, -0.08, T); koli(-0.28, 1.16, 0.32, 0.05, T);
    const torba = std(0xe9e2cf, { roughness: 0.95 });
    for (const [x, z, c] of [[0.75, 0.3, 0x6f8e15], [0.95, 0.42, 0xb3122e]]) { const b = kutu(0.3, 0.36, 0.14, torba, x, 0.78, z, T);
      const e = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 14, Math.PI), std(c)); e.position.set(0, 0.36, 0); b.add(e);
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12), std(c)); l.position.set(0, 0.18, 0.071); b.add(l); }
    // yerde birkaç koli ve el arabası
    koli(0.9, 0, -0.7, 0.3, T); koli(1.0, 0.38, -0.72, 0.15, T); koli(-1.0, 0, -0.8, -0.2, T);
    { const q = new THREE.Group(); q.position.set(-0.3, 0, 1.6); q.rotation.y = -0.5; g.add(q);
      boru(V(-0.22, 0.12, 0), V(-0.22, 1.2, -0.25), 0.02, M.metal, q); boru(V(0.22, 0.12, 0), V(0.22, 1.2, -0.25), 0.02, M.metal, q); boru(V(-0.22, 1.2, -0.25), V(0.22, 1.2, -0.25), 0.02, M.metal, q);
      kutu(0.5, 0.03, 0.3, M.metal, 0, 0.06, 0.12, q);
      for (const x of [-0.26, 0.26]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14).rotateZ(Math.PI / 2), std(0x222222)); w.position.set(x, 0.11, -0.05); q.add(w); }
      koli(0, 0.09, 0.08, 0, q); koli(0, 0.47, 0.06, 0.06, q); }
    return { g: ag(g), r: 3.8, bak: V(0, 1.0, 0) };
  }

  /* ---------- ortak yardımcılar: araç gövdesi, tekerlek, birleştirme ---------- */
  const profil = (pts, w, m, x, y, z, p, b = 0.03) => { const s = new THREE.Shape(); pts.forEach(([a, c], i) => i ? s.lineTo(a, c) : s.moveTo(a, c));
    const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -(w / 2 - b)), m); o.position.set(x, y, z); p.add(o); return o; };
  const R = { lastik: std(0x1c1e20, { roughness: 0.9 }), cam: std(0x1d2b33, { roughness: 0.12, metalness: 0.4 }), kirec: std(0xd3d3cd, { roughness: 0.45 }), asfalt: std(0x46494b, { roughness: 0.95 }), turuncu: std(0xe07b1f, { roughness: 0.55 }),
    kirmizi: std(0xc2322b, { roughness: 0.55 }), yesil: std(0x5f8f2f, { roughness: 0.8 }), simit: std(0xa9642a, { roughness: 0.85 }), lacivert: std(0x1b3f77, { roughness: 0.4 }) };
  const teker = (x, z, r, w, p) => { for (const [rr, ww, m] of [[r, w, R.lastik], [r * 0.58, w + 0.02, M.celik], [r * 0.2, w + 0.04, M.metal]]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, ww, 22).rotateX(Math.PI / 2), m); o.position.set(x, r, z); p.add(o); } };
  const levha = (w, h, doku, x, y, z, p, gece = true) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: doku, color: 0xd0d0cc, roughness: 0.7, emissive: 0xffffff, emissiveMap: doku, emissiveIntensity: 0 })); o.position.set(x, y, z); if (gece) o.userData.geceTabela = true; else o.userData.ayri = true; p.add(o); return o; };
  const amblem = (c, x, y, s) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(x + s * 0.483, y + s * 0.5, s * 0.6, 0, 7); c.fill(); if (logo.complete && logo.naturalWidth) c.drawImage(logo, 58, 112, 286, 296, x, y, s * 0.966, s); };
  // durağan parçaları malzemeye göre tek ağda toplar (telefonda çizim yükü düşsün)
  const birlestir = (g) => { g.updateMatrixWorld(true); const gr = new Map(), sil = [];
    g.traverse(m => { if (!m.isMesh || Array.isArray(m.material) || m.userData.geceTabela || m.userData.ayri) return; for (let p = m.parent; p && p !== g; p = p.parent) if (p.userData.ayri) return;
      const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a);
      q.applyMatrix4(m.matrixWorld); if (!gr.has(m.material)) gr.set(m.material, []); gr.get(m.material).push(q); sil.push(m); });
    for (const m of sil) m.parent.remove(m); for (const [mat, l] of gr) g.add(new THREE.Mesh(mergeGeometries(l), mat)); return g; };

  /* ---------- Vatandaş İletişimi: mahalle kahvaltısı ---------- */
  function iletisim() {
    const g = new THREE.Group(), kare = tuval(128, 128, (c, w, h) => { c.fillStyle = '#efe9dc'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(178,40,46,.55)'; c.fillRect(0, 0, w / 2, h); c.fillRect(0, 0, w, h / 2); });
    kare.wrapS = kare.wrapT = THREE.RepeatWrapping; const ortu = std(0xd6d6d2, { map: kare, roughness: 0.95 });
    // masa ve örtü
    const ust = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.03, 1.0), ortu); { const u = ust.geometry.attributes.uv, n = ust.geometry.attributes.normal; for (let i = 0; i < u.count; i++) if (n.getY(i) > 0.5) u.setXY(i, u.getX(i) * 16, u.getY(i) * 5); else if (Math.abs(n.getZ(i)) > 0.5) u.setXY(i, u.getX(i) * 16, 0); } ust.position.y = 0.77; g.add(ust);
    for (const z of [-0.505, 0.505]) { const s = new THREE.PlaneGeometry(3.3, 0.26); const u = s.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 16, u.getY(i) * 1.3); const o = new THREE.Mesh(s, ortu); o.position.set(0, 0.655, z); if (z < 0) o.rotation.y = Math.PI; g.add(o); }
    for (const x of [-1.4, 1.4]) for (const z of [-0.38, 0.38]) kutu(0.07, 0.75, 0.07, M.ahsap, x, 0, z, g);
    // banklar
    for (const z of [-0.98, 0.98]) { kutu(3.0, 0.05, 0.3, M.ahsapAcik, 0, 0.42, z, g); for (const x of [-1.25, 1.25]) kutu(0.08, 0.42, 0.26, M.ahsap, x, 0, z, g); }
    const Y = 0.785, camM = std(0xa23c12, { roughness: 0.15 }), altin = std(0xc9a24a, { roughness: 0.3, metalness: 0.6 });
    const bardakG = new THREE.LatheGeometry([[0.022, 0], [0.034, 0.008], [0.036, 0.03], [0.026, 0.055], [0.036, 0.09]].map(p => new THREE.Vector2(...p)), 14);
    const cay = (x, z) => { silindir(0.062, 0.045, 0.012, M.beyaz, x, Y, z, g, 18); const b = new THREE.Mesh(bardakG, camM); b.position.set(x, Y + 0.012, z); g.add(b); const h = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.004, 6, 16).rotateX(Math.PI / 2), altin); h.position.set(x, Y + 0.102, z); g.add(h); };
    const top = (r, m, x, y, z) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), m); o.position.set(x, y, z); g.add(o); };
    const simitG = new THREE.TorusGeometry(0.072, 0.024, 8, 18).rotateX(Math.PI / 2), simit = (x, y, z) => { const o = new THREE.Mesh(simitG, R.simit); o.position.set(x, y, z); g.add(o); };
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = -1.2 + i * 0.8, z = s * 0.34; silindir(0.13, 0.09, 0.016, M.beyaz, x, Y, z, g, 22); cay(x + 0.22, z - s * 0.02);
      if ((i + (s > 0)) % 2) simit(x, Y + 0.036, z); else { kutu(0.07, 0.035, 0.05, M.beyaz, x - 0.03, Y + 0.016, z, g); top(0.022, R.kirmizi, x + 0.05, Y + 0.034, z + 0.02); top(0.022, R.kirmizi, x + 0.04, Y + 0.034, z - 0.04); } }
    // ortadaki servisler: zeytin, domates, salatalık, simit kulesi
    const kase = (x, m, n, r) => { silindir(0.12, 0.07, 0.05, M.beyaz, x, Y, 0, g, 20); for (let i = 0; i < n; i++) { const a = i * 2.4, q = 0.075 * Math.sqrt((i + 0.5) / n); top(r, m, x + Math.cos(a) * q, Y + 0.055, Math.sin(a) * q); } };
    kase(-0.95, std(0x2d2a24, { roughness: 0.35 }), 12, 0.021); kase(-0.62, R.kirmizi, 9, 0.03); kase(0.78, R.yesil, 9, 0.028);
    silindir(0.17, 0.12, 0.02, M.ahsap, 1.15, Y, 0, g, 24); for (let k = 0; k < 4; k++) for (let i = 0; i < (k < 3 ? 3 : 1); i++) { const a = i * 2.094 + k; simit(1.15 + (k < 3 ? Math.cos(a) * 0.075 : 0), Y + 0.045 + k * 0.042, k < 3 ? Math.sin(a) * 0.075 : 0); }
    // çaydanlık (iki katlı)
    { const q = new THREE.Group(); q.position.set(0.12, Y, 0); q.scale.setScalar(0.95); g.add(q); const gov = (r, y) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 14), M.celik); o.scale.y = 0.72; o.position.y = y; q.add(o); };
      gov(0.15, 0.108); silindir(0.1, 0.12, 0.04, M.celik, 0, 0.2, 0, q, 20); gov(0.115, 0.31); silindir(0.055, 0.07, 0.02, M.celik, 0, 0.385, 0, q, 18); const t = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), M.metal); t.position.y = 0.415; q.add(t);
      boru(V(-0.12, 0.1, 0), V(-0.26, 0.19, 0), 0.018, M.celik, q); boru(V(-0.09, 0.3, 0), V(-0.21, 0.385, 0), 0.014, M.celik, q);
      for (const [r, y] of [[0.075, 0.13], [0.06, 0.32]]) { const h = new THREE.Mesh(new THREE.TorusGeometry(r, 0.013, 8, 16, Math.PI).rotateZ(-Math.PI / 2), M.metal); h.position.set(r === 0.075 ? 0.135 : 0.1, y, 0); q.add(h); } }
    // pankart ve flamalar
    for (const x of [-2.0, 2.0]) { silindir(0.035, 0.04, 2.75, M.ahsap, x, 0, -1.35, g, 10); top(0.055, M.ahsapAcik, x, 2.78, -1.35); }
    const pk = yaziDoku(1280, 220, (c, w, h) => { c.fillStyle = '#00463A'; c.fillRect(0, 0, w, h); amblem(c, 40, 28, 164); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 92px Kurum, sans-serif'; c.fillText('MAHALLE KAHVALTISI', w / 2 + 95, 142); });
    levha(3.3, 0.567, pk, 0, 1.95, -1.33, g); for (const y of [1.7, 2.2]) for (const s of [-1, 1]) boru(V(s * 1.65, y, -1.34), V(s * 2.0, y + (y > 2 ? 0.05 : -0.05), -1.35), 0.008, M.metal, g);
    const renk = [M.zeytin, M.karmin, M.sari, M.okyanus], ip = (u) => V(-2 + 4 * u, 2.72 - Math.sin(u * Math.PI) * 0.22, -1.35);
    for (let i = 0; i < 12; i++) { const a = ip(i / 12), b = ip((i + 1) / 12); boru(a, b, 0.007, M.beyaz, g); const s = new THREE.Shape(); s.moveTo(-0.11, 0); s.lineTo(0.11, 0); s.lineTo(0, -0.22); const f = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }), renk[i % 4]); f.position.copy(a).lerp(b, 0.5); g.add(f); }
    return { g: ag(birlestir(g)), r: 2.6, bak: V(0, 1.15, -0.2) };
  }

  /* ---------- Temizlik: yol süpürme aracı ---------- */
  function temizlik() {
    const g = new THREE.Group(); kutu(7.2, 0.06, 2.7, R.asfalt, 0.2, 0, 0, g); for (const z of [-1.4, 1.4]) kutu(7.2, 0.12, 0.14, M.beton, 0.2, 0, z, g);
    const iz = std(0x34383a, { roughness: 0.35 }); kutu(2.6, 0.006, 1.7, iz, -2.1, 0.06, 0, g);   // süpürülmüş, nemli iz
    const A = new THREE.Group(); A.position.set(-0.35, 0.06, 0); g.add(A);
    kutu(3.5, 0.18, 1.15, M.metal, 0, 0.34, 0, A);
    profil([[-1.9, 0.52], [0.42, 0.52], [0.42, 1.92], [-1.45, 1.98], [-1.92, 1.55]], 1.5, M.zumrut, 0, 0, 0, A, 0.05);
    profil([[0.52, 0.42], [1.72, 0.42], [1.84, 0.95], [1.5, 1.98], [0.52, 2.0]], 1.46, R.kirec, 0, 0, 0, A, 0.05);
    profil([[1.835, 1.02], [1.875, 1.0], [1.56, 1.9], [1.52, 1.9]], 1.24, R.cam, 0, 0, 0, A, 0.01);
    for (const s of [-1, 1]) { const sh = new THREE.Shape(); [[0.66, 1.0], [1.72, 1.0], [1.45, 1.8], [0.66, 1.82]].forEach((p, i) => i ? sh.lineTo(...p) : sh.moveTo(...p)); const c = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false }), R.cam); c.position.z = s > 0 ? 0.728 : -0.74; A.add(c);
      kutu(0.03, 0.03, 0.1, M.metal, 1.0, 0.86, s * 0.74, A); boru(V(1.62, 1.5, s * 0.72), V(1.8, 1.55, s * 0.92), 0.015, M.metal, A); kutu(0.05, 0.24, 0.13, M.metal, 1.8, 1.42, s * 0.94, A);
      kutu(0.05, 0.1, 0.2, M.sari, 1.83, 0.68, s * 0.5, A); kutu(1.5, 0.05, 0.02, M.sari, -0.75, 0.62, s * 0.755, A); }
    for (const x of [-1.25, 1.1]) for (const z of [-0.62, 0.62]) teker(x, z, 0.33, 0.24, A);
    silindir(0.085, 0.09, 0.05, M.metal, 1.0, 2.02, 0, A); const lamba = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), new THREE.MeshStandardMaterial({ color: 0xe08a1e, emissive: 0xff9a2a, emissiveIntensity: 0.2 })); lamba.position.set(1.0, 2.12, 0); lamba.userData.ayri = true; A.add(lamba);
    const yz = yaziDoku(1024, 480, (c, w, h) => { c.fillStyle = '#f5f3ec'; c.fillRect(0, 0, w, h); c.fillStyle = '#6F8E15'; c.fillRect(0, h - 46, w, 46); amblem(c, 50, 100, 240); c.fillStyle = '#00463A'; c.textAlign = 'left'; c.font = '700 118px Kurum, sans-serif'; c.fillText('TEMİZLİK', 330, 226); c.fillStyle = '#536B0C'; c.font = '700 60px Kurum, sans-serif'; c.fillText('Osmangazi Belediyesi', 332, 320); });
    levha(1.9, 0.89, yz, -0.7, 1.22, 0.757, A); levha(1.9, 0.89, yz, -0.7, 1.22, -0.757, A).rotation.y = Math.PI;
    // fırçalar: iki önde, bir ortada; döner
    const firca = []; const kil = std(0xd98f2b, { roughness: 1 });
    for (const [x, z, y] of [[2.2, 0.62, 1], [2.2, -0.62, -1], [0.0, 0.72, 1]]) { const F = new THREE.Group(); silindir(0.24, 0.24, 0.07, M.sari, 0, 0.18, 0, F, 20); silindir(0.07, 0.07, 0.14, M.metal, 0, 0.22, 0, F, 12);
      for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; boru(V(Math.cos(a) * 0.2, 0.19, Math.sin(a) * 0.2), V(Math.cos(a + 0.12) * 0.43, 0.012, Math.sin(a + 0.12) * 0.43), 0.02, i % 2 ? kil : R.lastik, F); }
      birlestir(F); F.position.set(x, 0, z); F.userData.ayri = true; F.userData.yon = y; A.add(F); firca.push(F); if (x > 1) { boru(V(1.7, 0.45, z * 0.7), V(2.2, 0.34, z), 0.04, M.metal, A); } }
    // önde yapraklar
    const yp = [std(0xc8862c, { side: THREE.DoubleSide }), std(0xa8542a, { side: THREE.DoubleSide }), std(0xb9a23a, { side: THREE.DoubleSide })];
    for (let i = 0; i < 46; i++) { const h = (k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; const o = new THREE.Mesh(new THREE.CircleGeometry(0.055 + h(1) * 0.04, 5), yp[i % 3]); o.scale.y = 0.6; o.rotation.set(-Math.PI / 2 + (h(2) - 0.5) * 0.7, 0, h(3) * 6.28); o.position.set(2.15 + h(4) * 1.5, 0.085 + h(5) * 0.02, -1.15 + h(6) * 2.3); g.add(o); }
    const anim = (t) => { for (const f of firca) f.rotation.y = t * 5 * f.userData.yon; lamba.material.emissiveIntensity = 0.3 + 1.6 * Math.max(0, Math.sin(t * 5)); };
    return { g: ag(birlestir(g)), r: 3.2, bak: V(0.1, 1.05, 0), anim };
  }

  /* ---------- İmar: yapım aşamasındaki bina, iskele, kule vinç, ruhsat levhası ---------- */
  function imar() {
    const g = new THREE.Group(); kutu(8.0, 0.06, 4.6, M.malc, 0, 0, 0, g);
    const B = new THREE.Group(); B.position.set(-0.9, 0.06, -0.5); g.add(B); const KAT = 1.32, W = 3.6, D = 2.4;
    const tugla = tuval(256, 128, (c, w, h) => { c.fillStyle = '#c9b9a4'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x++) { c.fillStyle = ['#b4593a', '#a94f33', '#bd6444'][(x * 3 + y * 5 + 9) % 3]; c.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); } }); const tM = std(0xe0e0e0, { map: tugla, roughness: 0.95 });
    for (let k = 0; k <= 3; k++) { kutu(W + 0.2, 0.14, D + 0.2, M.beton, 0, k * KAT, 0, B); if (k < 3) for (const x of [-W / 2 + 0.1, -0.6, 0.6, W / 2 - 0.1]) for (const z of [-D / 2 + 0.1, D / 2 - 0.1]) kutu(0.2, KAT - 0.14, 0.2, M.beton, x, k * KAT + 0.14, z, B); }
    for (const x of [-W / 2 + 0.1, -0.6, 0.6, W / 2 - 0.1]) for (const z of [-D / 2 + 0.1, D / 2 - 0.1]) for (const [a, b] of [[-0.06, -0.06], [0.06, 0.06], [0.06, -0.06], [-0.06, 0.06]]) silindir(0.012, 0.012, 0.42, R.simit, x + a, 3 * KAT + 0.14, z + b, B, 5);   // demir filizleri
    const zf = D / 2 - 0.09, H = KAT - 0.14;
    // zemin kat bitmiş (cam + tuğla), birinci kat tuğla örülüyor
    kutu(1.0, H, 0.12, tM, -1.2, 0.14, zf, B); kutu(0.98, H, 0.05, R.cam, 0, 0.14, zf, B); kutu(0.05, H, 0.08, R.kirec, 0, 0.14, zf + 0.01, B); kutu(0.98, H, 0.12, tM, 1.15, 0.14, zf, B);
    kutu(1.0, H, 0.12, tM, -1.2, KAT + 0.14, zf, B); kutu(0.98, 0.45, 0.12, tM, 0, KAT + 0.14, zf, B); kutu(0.5, 0.7, 0.12, tM, 0.94, KAT + 0.14, zf, B); kutu(0.5, 0.35, 0.12, tM, 1.4, KAT + 0.14, zf, B); for (const k of [0, 1]) kutu(0.12, H, D - 0.4, tM, W / 2 - 0.08, k * KAT + 0.14, 0, B);
    // iskele
    const zi = [D / 2 + 0.28, D / 2 + 0.85]; for (let i = 0; i < 4; i++) { const x = -1.9 + i * 1.25; for (const z of zi) boru(V(x, 0, z), V(x, 3.75, z), 0.024, M.celik, B); for (let k = 1; k <= 2; k++) boru(V(x, k * KAT + 0.1, zi[0]), V(x, k * KAT + 0.1, zi[1]), 0.02, M.celik, B); }
    for (let k = 1; k <= 2; k++) { kutu(3.85, 0.045, 0.5, M.ahsapAcik, -0.02, k * KAT + 0.11, (zi[0] + zi[1]) / 2, B); for (const y of [0.45, 0.85]) boru(V(-1.9, k * KAT + y, zi[1]), V(1.85, k * KAT + y, zi[1]), 0.018, M.celik, B); }
    for (let i = 0; i < 3; i++) { const x = -1.9 + i * 1.25, s = i % 2; boru(V(x, s ? KAT : 0, zi[1]), V(x + 1.25, s ? 0 : KAT, zi[1]), 0.016, M.celik, B); }
    // kule vinç
    const vx = 2.55, vz = -0.9, yk = 6.0, sari = M.sari; kutu(1.1, 0.25, 1.1, M.beton, vx, 0.06, vz, g);
    for (const a of [-0.17, 0.17]) for (const b of [-0.17, 0.17]) boru(V(vx + a, 0.3, vz + b), V(vx + a, yk, vz + b), 0.026, sari, g);
    for (let i = 0; i < 15; i++) { const y = 0.35 + i * 0.375, s = i % 2 ? 1 : -1; for (const q of [-0.17, 0.17]) { boru(V(vx - 0.17 * s, y, vz + q), V(vx + 0.17 * s, y + 0.375, vz + q), 0.014, sari, g); boru(V(vx + q, y, vz - 0.17 * s), V(vx + q, y + 0.375, vz + 0.17 * s), 0.014, sari, g); } }
    const J = new THREE.Group(), L = 4.1; for (const z of [-0.13, 0.13]) boru(V(-1.3, 0.2, z), V(L, 0.2, z), 0.024, sari, J); boru(V(0, 0.48, 0), V(L - 0.1, 0.42, 0), 0.024, sari, J);
    for (let i = 0; i < 14; i++) { const x = i * L / 14; for (const z of [-0.13, 0.13]) { boru(V(x, 0.2, z), V(x + L / 28, 0.46, 0), 0.012, sari, J); boru(V(x + L / 28, 0.46, 0), V(x + L / 14, 0.2, z), 0.012, sari, J); } }
    boru(V(0, 0.2, 0), V(0, 1.15, 0), 0.05, sari, J); boru(V(0, 1.12, 0), V(L * 0.7, 0.45, 0), 0.012, M.metal, J); boru(V(0, 1.12, 0), V(-1.2, 0.2, 0), 0.012, M.metal, J); kutu(0.5, 0.5, 0.4, M.beton, -1.1, -0.28, 0, J); kutu(0.42, 0.5, 0.38, R.kirec, 0.32, -0.34, 0.22, J); kutu(0.3, 0.26, 0.4, R.cam, 0.4, -0.18, 0.225, J);
    boru(V(2.9, 0.2, 0), V(2.9, -1.5, 0), 0.01, M.metal, J); kutu(0.22, 0.1, 0.24, M.metal, 2.9, 0.1, 0, J); for (const a of [-0.3, 0.3]) boru(V(2.9, -1.5, 0), V(2.9 + a, -1.85, 0), 0.008, M.metal, J); kutu(0.7, 0.05, 0.4, M.ahsap, 2.9, -1.9, 0, J); kutu(0.6, 0.26, 0.34, tM, 2.9, -1.85, 0, J);
    birlestir(J); J.position.set(vx, yk - 0.1, vz); J.userData.ayri = true; g.add(J);
    // ruhsat levhası + malzeme
    const lv = yaziDoku(800, 560, (c, w, h) => { c.fillStyle = '#f5f3ec'; c.fillRect(0, 0, w, h); c.fillStyle = '#00463A'; c.fillRect(0, 0, w, 170); amblem(c, 34, 22, 126); c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = '700 84px Kurum, sans-serif'; c.fillText('YAPI RUHSATI', 186, 116);
      c.fillStyle = '#00463A'; c.font = '700 44px Kurum, sans-serif'; ['Proje onaylı', 'Zemin etüdü tamam', 'Denetim altında'].forEach((s, i) => { const y = 262 + i * 92; c.fillStyle = '#6F8E15'; c.beginPath(); c.arc(80, y - 15, 28, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.moveTo(67, y - 15); c.lineTo(77, y - 4); c.lineTo(94, y - 27); c.stroke(); c.fillStyle = '#163029'; c.fillText(s, 134, y); }); });
    for (const x of [1.65, 2.95]) kutu(0.07, 1.75, 0.07, M.ahsap, x, 0.06, 1.5, g); kutu(1.62, 1.14, 0.05, M.metal, 2.3, 0.72, 1.55, g); levha(1.56, 1.09, lv, 2.3, 1.29, 1.58, g);
    kutu(0.9, 0.1, 0.6, M.ahsap, 3.3, 0.06, 0.55, g); for (let k = 0; k < 3; k++) kutu(0.8, 0.18, 0.5, tM, 3.3, 0.16 + k * 0.19, 0.55, g);
    const anim = (t) => { J.rotation.y = 2.6 + Math.sin(t * 0.16) * 0.5; };
    anim(0); return { g: ag(birlestir(g)), r: 4.2, bak: V(0.1, 2.3, 0), anim };
  }

  /* ---------- Kentsel Tasarım: eski ve yeni mahalle maketi ---------- */
  function kentsel() {
    const g = new THREE.Group(); kutu(4.4, 0.07, 2.7, M.beton, 0, 0, 0.1, g);
    const h = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    for (const x of [-1.3, 1.3]) { kutu(0.12, 0.62, 1.3, M.zumrut, x, 0.07, 0.25, g); } kutu(3.7, 0.12, 1.9, M.ahsapAcik, 0, 0.68, 0.25, g);
    const Y = 0.8, T = new THREE.Group(); T.position.set(0, Y, 0.25); g.add(T); kutu(1.76, 0.015, 1.8, std(0xa39278), -0.92, 0, 0, T); kutu(1.76, 0.015, 1.8, R.yesil, 0.92, 0, 0, T);
    const yol = std(0x55585a), cizgi = M.beyaz;
    // bugün: sıkışık, çarpık, çatılı evler
    const ev = [std(0xb98d62), std(0xa77a58), std(0xc7a77d), std(0x9c8a78)], cati = [std(0x8a3d2a), std(0x74402f), std(0x6b5a4e)];
    for (let i = 0; i < 30; i++) { const c = i % 6, r = Math.floor(i / 6), w = 0.17 + h(i, 1) * 0.07, d = 0.17 + h(i, 2) * 0.07, b = 0.13 + h(i, 3) * 0.17, q = new THREE.Group(); q.position.set(-1.66 + c * 0.288 + (h(i, 4) - 0.5) * 0.08, 0.015, -0.7 + r * 0.35 + (h(i, 5) - 0.5) * 0.1); q.rotation.set((h(i, 7) - 0.5) * 0.08, (h(i, 6) - 0.5) * 0.9, (h(i, 8) - 0.5) * 0.1); T.add(q);
      kutu(w, b, d, ev[i % 4], 0, 0, 0, q); const k = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), cati[i % 3]); k.scale.set(w * 1.05, 0.08 + h(i, 9) * 0.04, d * 1.05); k.position.y = b; q.add(k); }
    // yarın: düzenli bloklar, geniş yol, park, ağaç
    const cep = tuval(64, 128, (c, w, hh) => { c.fillStyle = '#e6e4dc'; c.fillRect(0, 0, w, hh); c.fillStyle = '#4d7f8f'; for (let y = 0; y < 6; y++) for (let x = 0; x < 3; x++) c.fillRect(7 + x * 19, 9 + y * 20, 12, 11); }), cM = std(0xdededa, { map: cep, roughness: 0.6 });
    kutu(0.13, 0.004, 1.8, yol, 0.98, 0.015, 0, T); kutu(1.76, 0.004, 0.13, yol, 0.92, 0.016, 0.12, T); for (let i = 0; i < 9; i++) kutu(0.012, 0.003, 0.08, cizgi, 0.98, 0.02, -0.8 + i * 0.2, T);
    for (const [x, z, b, w] of [[0.32, -0.62, 0.62, 0.3], [0.7, -0.62, 0.48, 0.26], [1.28, -0.62, 0.7, 0.3], [1.62, -0.62, 0.5, 0.24], [0.32, -0.18, 0.4, 0.3], [0.7, -0.18, 0.52, 0.26], [1.32, 0.52, 0.44, 0.34], [1.62, -0.18, 0.4, 0.24]]) { kutu(w, b, 0.24, cM, x, 0.015, z, T); kutu(w + 0.02, 0.02, 0.26, M.zeytin, x, 0.015 + b, z, T); }
    silindir(0.17, 0.17, 0.006, std(0x4aa0b8, { roughness: 0.15 }), 0.48, 0.016, 0.56, T, 28); { const o = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.25, 30).rotateX(-Math.PI / 2), M.beton); o.position.set(0.48, 0.021, 0.56); T.add(o); }
    const agac = std(0x3f7d34, { roughness: 1 }); const ag2 = (x, z, r) => { silindir(0.008, 0.01, 0.06, M.ahsap, x, 0.015, z, T, 5); const o = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), agac); o.position.set(x, 0.07 + r * 0.8, z); T.add(o); };
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; ag2(0.48 + Math.cos(a) * 0.32, 0.56 + Math.sin(a) * 0.29, 0.045 + h(i, 3) * 0.015); } for (let i = 0; i < 5; i++) { ag2(0.87, -0.8 + i * 0.19, 0.036); ag2(1.09, -0.8 + i * 0.19, 0.036); } for (const [x, z] of [[1.15, 0.8], [1.35, 0.82], [1.6, 0.78], [1.66, 0.42]]) ag2(x, z, 0.05);
    // aradaki ok
    { const s = new THREE.Shape(); [[-0.16, 0.05], [0.04, 0.05], [0.04, 0.12], [0.2, 0], [0.04, -0.12], [0.04, -0.05], [-0.16, -0.05]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }).rotateX(-Math.PI / 2), M.sari); o.position.set(0, 0.05, 0.72); T.add(o); }
    // masa önü yazıları + arkadaki pano
    const et = (s, r) => tuval(512, 72, (c, w, hh) => { c.fillStyle = r; c.fillRect(0, 0, w, hh); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 48px Kurum, sans-serif'; c.fillText(s, w / 2, 53); });
    levha(0.8, 0.1125, et('BUGÜN', '#7a5230'), -0.92, 0.74, 1.206, g); levha(0.8, 0.1125, et('YARIN', '#00463A'), 0.92, 0.74, 1.206, g);
    const pn = yaziDoku(1280, 400, (c, w, hh) => { c.fillStyle = '#00463A'; c.fillRect(0, 0, w, hh); c.strokeStyle = 'rgba(183,207,106,.22)'; c.lineWidth = 3; for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(i * 110 - 200, 0); c.lineTo(i * 110 + 120, hh); c.stroke(); } for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(0, i * 100 + 30); c.lineTo(w, i * 100 - 20); c.stroke(); }
      amblem(c, 50, 90, 220); c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = '700 96px Kurum, sans-serif'; c.fillText('KENTSEL DÖNÜŞÜM', 310, 196); c.fillStyle = '#b7cf6a'; c.font = '700 58px Kurum, sans-serif'; c.fillText('Güvenli, planlı, yeşil mahalleler', 312, 290); });
    for (const x of [-1.6, 1.6]) kutu(0.08, 2.5, 0.08, M.metal, x, 0.07, -1.05, g); kutu(3.3, 1.04, 0.06, M.metal, 0, 1.55, -1.03, g); levha(3.2, 1.0, pn, 0, 2.07, -0.99, g);
    return { g: ag(birlestir(g)), r: 2.8, bak: V(0, 1.3, 0) };
  }

  /* ---------- Zabıta: devriye aracı + pazar tezgâhı ---------- */
  function zabita() {
    const g = new THREE.Group(); kutu(7.6, 0.06, 3.3, R.asfalt, 0, 0, 0, g); for (const z of [-1.7, 1.7]) kutu(7.6, 0.12, 0.14, M.beton, 0, 0, z, g);
    const A = new THREE.Group(); A.position.set(-1.45, 0.06, -0.1); A.rotation.y = 0.16; g.add(A);
    profil([[-1.98, 0.3], [1.95, 0.3], [2.06, 0.55], [2.0, 0.84], [1.05, 1.0], [-1.95, 1.04], [-2.08, 0.75]], 1.72, R.kirec, 0, 0, 0, A, 0.06);
    profil([[-1.88, 1.05], [0.98, 1.02], [0.3, 1.56], [-1.62, 1.6]], 1.5, R.cam, 0, 0, 0, A, 0.04); profil([[-1.66, 1.6], [0.32, 1.56], [0.2, 1.65], [-1.5, 1.7]], 1.46, R.kirec, 0, 0, 0, A, 0.03);
    for (const s of [-1, 1]) { for (const [a, b, c, d] of [[0.98, 1.04, 0.3, 1.6], [-0.42, 1.04, -0.42, 1.62], [-1.88, 1.06, -1.62, 1.62]]) boru(V(a, b, s * 0.765), V(c, d, s * 0.735), 0.035, R.kirec, A);
      for (const x of [-1.3, 1.3]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 24, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 * 0), R.lastik); k.rotation.z = Math.PI / 2; k.position.set(x, 0.34, s * 0.866); A.add(k); teker(x, s * 0.76, 0.34, 0.24, A); }
      kutu(3.4, 0.05, 0.012, M.sari, 0, 0.9, s * 0.864, A); kutu(0.16, 0.03, 0.03, M.metal, -0.62, 0.84, s * 0.87, A); kutu(0.16, 0.03, 0.03, M.metal, 0.42, 0.84, s * 0.87, A); kutu(0.12, 0.13, 0.17, R.kirec, 0.82, 1.06, s * 0.92, A);
      kutu(0.05, 0.12, 0.34, std(0xf3efdc, { roughness: 0.2 }), 2.05, 0.68, s * 0.6, A); kutu(0.05, 0.14, 0.24, R.kirmizi, -2.1, 0.8, s * 0.66, A); }
    kutu(0.06, 0.16, 0.66, R.lastik, 2.07, 0.56, 0, A); kutu(0.05, 0.11, 0.42, M.beyaz, 2.11, 0.36, 0, A);
    const yz = yaziDoku(900, 220, (c, w, h) => { c.fillStyle = '#1b3f77'; c.fillRect(0, 0, w, h); amblem(c, 26, 26, 168); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 150px Kurum, sans-serif'; c.fillText('ZABITA', w / 2 + 90, 164); });
    levha(1.7, 0.4155, yz, 0, 0.62, 0.868, A); levha(1.7, 0.4155, yz, 0, 0.62, -0.868, A).rotation.y = Math.PI;
    kutu(0.2, 0.04, 1.1, M.metal, -0.4, 1.68, 0, A); const tepe = []; for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.48), new THREE.MeshStandardMaterial({ color: 0x1f5fd0, emissive: 0x3b86ff, emissiveIntensity: 0.3, roughness: 0.25 })); o.position.set(-0.4, 1.775, s * 0.28); o.userData.ayri = true; A.add(o); tepe.push(o.material); }
    // pazar tezgâhı
    const P = new THREE.Group(); P.position.set(2.25, 0.06, -0.15); P.rotation.y = -0.12; g.add(P);
    for (const x of [-1.05, 1.05]) { silindir(0.03, 0.03, 2.1, M.ahsap, x, 0, 0.62, P, 8); silindir(0.03, 0.03, 2.45, M.ahsap, x, 0, -0.62, P, 8); }
    kutu(2.2, 0.05, 0.95, M.ahsapAcik, 0, 0.72, 0.05, P); kutu(2.2, 0.62, 0.03, M.zumrut, 0, 0.1, 0.5, P);
    const cz = tuval(512, 64, (c, w, h) => { for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#efe9dc' : '#6F8E15'; c.fillRect(i * w / 12, 0, w / 12 + 1, h); } }), cM = std(0xd6d6d2, { map: cz, side: THREE.DoubleSide, roughness: 0.9 });
    { const o = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.62), cM); o.rotation.x = -Math.PI / 2 + 0.24; o.position.set(0, 2.29, 0.02); P.add(o); const v = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.2), cM); v.position.set(0, 1.99, 0.81); P.add(v); }
    const mey = [[R.kirmizi, 0.062], [R.turuncu, 0.068], [std(0x86a93a, { roughness: 0.5 }), 0.064]]; mey.forEach(([m, r], i) => { const q = new THREE.Group(); q.position.set(-0.7 + i * 0.7, 0.78, 0.1); q.rotation.x = 0.28; P.add(q); kutu(0.62, 0.03, 0.62, M.ahsap, 0, 0, 0, q); for (const s of [-1, 1]) { kutu(0.62, 0.13, 0.025, M.ahsap, 0, 0, s * 0.31, q); kutu(0.025, 0.13, 0.62, M.ahsap, s * 0.31, 0, 0, q); }
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), m); o.position.set(-0.21 + a * 0.14, 0.12 + ((a + b) % 2) * 0.02, -0.21 + b * 0.14); q.add(o); } });
    const dn = tuval(512, 200, (c, w, h) => { c.fillStyle = '#f5f3ec'; c.fillRect(0, 0, w, h); c.fillStyle = '#6F8E15'; c.beginPath(); c.arc(92, 100, 58, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(66, 102); c.lineTo(86, 122); c.lineTo(120, 78); c.stroke(); c.fillStyle = '#00463A'; c.textAlign = 'left'; c.font = '700 58px Kurum, sans-serif'; c.fillText('Denetlendi', 172, 121); });
    levha(1.1, 0.43, dn, 0, 0.42, 0.518, P);
    const anim = (t) => { const f = Math.sin(t * 3.2); tepe[0].emissiveIntensity = 0.25 + 1.9 * Math.max(0, f); tepe[1].emissiveIntensity = 0.25 + 1.9 * Math.max(0, -f); };
    return { g: ag(birlestir(g)), r: 4.0, bak: V(0.1, 1.05, 0), anim };
  }

  /* ---------- Akıllı Şehir: ücretsiz Wi-Fi noktası + akıllı bank ---------- */
  function akilli() {
    const g = new THREE.Group();
    kutu(3.9, 0.08, 1.9, M.beton, 0.1, 0, 0, g);
    const y0 = 0.08, dx = -0.9;
    // direk, erişim noktası kutusu
    silindir(0.2, 0.24, 0.12, M.metal, dx, y0, 0, g, 20); silindir(0.055, 0.065, 2.3, M.metal, dx, y0, 0, g, 16);
    kutu(0.34, 0.2, 0.14, M.beton, dx, 2.0, 0.02, g); for (const x of [-0.12, 0.12]) silindir(0.012, 0.012, 0.2, M.metal, dx + x, 2.2, 0.02, g, 6);
    // tepedeki Wi-Fi simgesi: nokta + üç yay, içten dışa sırayla parlar
    const S = new THREE.Group(); S.position.set(dx, 2.5, 0); S.scale.setScalar(0.9); g.add(S);
    const koyu = new THREE.Color(0x00604e), parlak = new THREE.Color(0x9ccf3a), dalga = [];
    const parca = (geo) => { const m = new THREE.MeshStandardMaterial({ color: koyu.clone(), emissive: koyu.clone(), emissiveIntensity: 0, roughness: 0.45 }), o = new THREE.Mesh(geo, m); o.userData.geceTabela = true; S.add(o); dalga.push(m); };
    parca(new THREE.SphereGeometry(0.085, 18, 12));
    for (const r of [0.27, 0.48, 0.69]) parca(new THREE.TorusGeometry(r, 0.05, 10, 32, 1.75).rotateZ(Math.PI / 2 - 0.875));
    // tabela
    const lev = yaziDoku(768, 480, (c, w, h) => { c.fillStyle = '#00463A'; c.fillRect(0, 0, w, h);
      const wx = 150, wy = 268; c.strokeStyle = c.fillStyle = '#b7cf6a'; c.lineWidth = 22; c.lineCap = 'round';
      for (const r of [52, 94, 136]) { c.beginPath(); c.arc(wx, wy, r, -Math.PI * 0.77, -Math.PI * 0.23); c.stroke(); } c.beginPath(); c.arc(wx, wy, 17, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = '700 92px Kurum, sans-serif'; c.fillText('Wi-Fi', 330, 190); c.fillStyle = '#b7cf6a'; c.font = '700 66px Kurum, sans-serif'; c.fillText('ÜCRETSİZ', 330, 280);
      c.fillStyle = '#f7f5ef'; c.fillRect(0, h - 120, w, 120); if (logo.complete && logo.naturalWidth) c.drawImage(logo, 58, 112, 286, 296, 40, h - 110, 97, 100);
      c.fillStyle = '#00463A'; c.font = '700 44px Kurum, sans-serif'; c.fillText('Osmangazi Belediyesi', 160, h - 44); });
    kutu(1.3, 0.82, 0.05, M.metal, dx, 1.05, 0.06, g);
    const lp = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.775), new THREE.MeshStandardMaterial({ map: lev, color: 0xd4d4d0, roughness: 0.7, emissive: 0xffffff, emissiveMap: lev, emissiveIntensity: 0 })); lp.position.set(dx, 1.46, 0.092); lp.userData.geceTabela = true; g.add(lp);
    // akıllı bank: ahşap oturak, beton ayak, gece yanan şerit
    const B = new THREE.Group(); B.position.set(0.95, y0, 0); g.add(B);
    for (const x of [-0.78, 0.78]) kutu(0.2, 0.4, 0.5, M.zumrut, x, 0, 0, B);
    for (let i = 0; i < 4; i++) kutu(1.95, 0.06, 0.115, M.ahsapAcik, 0, 0.4, -0.2 + i * 0.133, B);
    const serit = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.03, 0.03), new THREE.MeshStandardMaterial({ color: 0xdfe8c8, emissive: 0xb7e05a, emissiveIntensity: 0 })); serit.position.set(0, 0.37, 0.2); serit.userData.geceTabela = true; B.add(serit);
    // kablosuz şarj + telefon
    silindir(0.1, 0.1, 0.015, M.metal, -0.6, 0.46, 0.02, B, 24);
    const tel = kutu(0.085, 0.012, 0.17, std(0x15181a, { roughness: 0.25 }), -0.6, 0.476, 0.02, B); tel.rotation.y = 0.5;
    // dizüstü bilgisayar
    const D = new THREE.Group(); D.position.set(0.35, 0.462, 0); D.rotation.y = -0.18; B.add(D);
    kutu(0.42, 0.018, 0.28, M.celik, 0, 0, 0.02, D);
    const ek = tuval(256, 160, (c, w, h) => { c.fillStyle = '#f4f6ef'; c.fillRect(0, 0, w, h); c.fillStyle = '#00463A'; c.fillRect(0, 0, w, 26); c.strokeStyle = c.fillStyle = '#6F8E15'; c.lineWidth = 9; c.lineCap = 'round';
      for (const r of [22, 40, 58]) { c.beginPath(); c.arc(w / 2, 112, r, -Math.PI * 0.77, -Math.PI * 0.23); c.stroke(); } c.beginPath(); c.arc(w / 2, 112, 7, 0, 7); c.fill(); c.textAlign = 'center'; c.font = '700 18px Kurum, sans-serif'; c.fillText('Bağlandı', w / 2, 146); });
    const kp = new THREE.Group(); kp.position.set(0, 0.018, -0.12); kp.rotation.x = -0.32; D.add(kp); kutu(0.42, 0.27, 0.012, M.celik, 0, 0, 0, kp);
    const em = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.24), new THREE.MeshBasicMaterial({ map: ek, color: 0xcfcfcf })); em.position.set(0, 0.137, 0.008); kp.add(em);
    const anim = (t) => { for (let i = 0; i < 4; i++) { const f = kisit(1 - Math.abs(((t * 1.5) % 5.2) - i - 0.6) / 1.3, 0, 1); dalga[i].color.lerpColors(koyu, parlak, f); dalga[i].emissive.lerpColors(koyu, parlak, 0.35 + f * 0.65); } };
    return { g: ag(g), r: 2.4, bak: V(0, 1.75, 0), anim };
  }

  /* ---------- Basın Yayın: dikey dijital ekran, Bursa'nın Kalbi uygulaması ---------- */
  function basin() {
    const g = new THREE.Group();
    kutu(2.2, 0.08, 1.6, M.beton, 0, 0, 0, g);
    const govde = std(0x5d666c, { roughness: 0.45, metalness: 0.5 }), koyu = std(0x22272b, { roughness: 0.4, metalness: 0.4 });
    kutu(1.1, 0.25, 0.55, govde, 0, 0.08, 0, g);                          // ayak
    kutu(1.06, 2.3, 0.2, govde, 0, 0.33, 0, g);                           // kasa
    kutu(0.92, 1.72, 0.02, koyu, 0, 0.62, 0.1, g);                        // ekran çerçevesi
    // ekran içeriği: uygulama açılış ekranı (gerçek ekran görüntüsü gelince değiştirilecek)
    const ekranTuval = document.createElement('canvas'); ekranTuval.width = 420; ekranTuval.height = 800;
    const ekranDoku = new THREE.CanvasTexture(ekranTuval); ekranDoku.colorSpace = THREE.SRGBColorSpace;
    const kalp = new Image();
    const ciz = () => { const c = ekranTuval.getContext('2d'), w = 420, h = 800;
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#eef3ea'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.fillStyle = '#00463A'; c.fillRect(0, 0, w, 54); c.fillStyle = '#fff'; c.font = '700 22px Kurum, sans-serif'; c.textAlign = 'center'; c.fillText('OSMANGAZİ BELEDİYESİ', w / 2, 35);
      if (kalp.complete && kalp.naturalWidth) { const k = Math.min(340 / kalp.naturalWidth, 300 / kalp.naturalHeight); c.drawImage(kalp, (w - kalp.naturalWidth * k) / 2, 170, kalp.naturalWidth * k, kalp.naturalHeight * k); }
      c.fillStyle = '#163029'; c.font = '700 30px Kurum, sans-serif'; c.fillText('Mobil uygulama', w / 2, 540);
      c.fillStyle = '#5f6f69'; c.font = '400 22px Kurum, sans-serif'; c.fillText('Belediye hizmetleri cebinizde', w / 2, 576);
      c.fillStyle = '#00463A'; c.beginPath(); c.roundRect(70, 640, 280, 64, 32); c.fill(); c.fillStyle = '#fff'; c.font = '700 24px Kurum, sans-serif'; c.fillText('Hemen indirin', w / 2, 681);
      c.fillStyle = '#6F8E15'; c.font = '700 20px Kurum, sans-serif'; c.fillText('444 16 01', w / 2, 760);
      ekranDoku.needsUpdate = true; };
    kalp.onload = ciz; if (kalpLogoUrl) kalp.src = kalpLogoUrl; ciz();
    const em = new THREE.MeshBasicMaterial({ map: ekranDoku, color: 0xcfcfcf });   // ekran kendi ışığıyla görünür, güneşten etkilenmez
    const ek = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.64), em); ek.position.set(0, 1.44, 0.111); g.add(ek);
    // üst bant: logo
    const bas = yaziDoku(512, 96, (c, w, h) => { c.fillStyle = '#00463A'; c.fillRect(0, 0, w, h); if (logo.complete && logo.naturalWidth) c.drawImage(logo, 18, 10, 76, 76);
      c.fillStyle = '#fff'; c.font = '700 30px Kurum, sans-serif'; c.textAlign = 'left'; c.fillText('OSMANGAZİ', 110, 46); c.font = '400 24px Kurum, sans-serif'; c.fillText('BELEDİYESİ', 110, 78); });
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.17), new THREE.MeshStandardMaterial({ map: bas, roughness: 0.5 })); bm.position.set(0, 2.45, 0.101); g.add(bm);
    return { g: ag(g), r: 1.4, bak: V(0, 1.4, 0) };
  }

  /* ---------- Fen İşleri: yol çalışması (dozer, silindir, asfalt, dubalar) — tamamen kodla çizildi ---------- */
  function fen() {
    const g = new THREE.Group();
    const sari = std(0xe7b21f, { roughness: 0.5, metalness: 0.2 }), koyu = std(0x2b2f33, { roughness: 0.7 }), palet = std(0x1c1e20, { roughness: 0.9 });
    const camM = std(0x1d2a33, { roughness: 0.08, metalness: 0.3 }), celikM = M.celik;
    // taze asfalt şeridi ve kenarında ham zemin
    const asf = new THREE.Mesh(new THREE.BoxGeometry(9, 0.06, 2.6).translate(0, 0.03, 0), std(0x2c2d2f, { roughness: 0.95 })); asf.position.set(0, 0, -0.3); g.add(asf);
    const toprak = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.04, 3.4).translate(0, 0.02, 0), std(0x8a7058, { roughness: 1 })); toprak.position.set(0, 0, -0.3); g.add(toprak);
    for (let x = -3.6; x <= 3.6; x += 1.8) kutu(0.9, 0.015, 0.1, std(0xf2efe6), x, 0.06, -0.3, g);   // şerit çizgisi
    // yan etiket: Osmangazi Belediyesi
    const etiket = yaziDoku(512, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); if (logo.complete && logo.naturalWidth) c.drawImage(logo, 10, 10, 108, 108);
      c.fillStyle = '#00463A'; c.font = '700 44px Kurum, sans-serif'; c.textAlign = 'left'; c.fillText('OSMANGAZİ', 132, 60); c.font = '400 34px Kurum, sans-serif'; c.fillText('BELEDİYESİ', 132, 104); });
    const etM = new THREE.MeshStandardMaterial({ map: etiket, roughness: 0.5 });
    const etk = (p, w, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), etM); m.position.set(x, y, z); m.rotation.y = ry; p.add(m); };
    const kabin = (p, x, y, z, w, h, d) => { const k = kutu(w, h, d, sari, x, y, z, p);
      for (const [px, pz, ry, ww] of [[x, z + d / 2 + 0.005, 0, w * 0.8], [x, z - d / 2 - 0.005, Math.PI, w * 0.8], [x + w / 2 + 0.005, z, Math.PI / 2, d * 0.75], [x - w / 2 - 0.005, z, -Math.PI / 2, d * 0.75]]) {
        const c = new THREE.Mesh(new THREE.PlaneGeometry(ww, h * 0.55), camM); c.position.set(px, y + h * 0.58, pz); c.rotation.y = ry; p.add(c); }
      kutu(w + 0.1, 0.06, d + 0.1, koyu, x, y + h, z, p); return k; };
    // --- dozer (paletli, önde bıçak) — burun +x
    const dz = new THREE.Group(); dz.position.set(-2.2, 0.06, -0.6); dz.rotation.y = Math.PI - 0.3; g.add(dz);
    for (const z of [-0.62, 0.62]) {
      const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.5, 4, 12).rotateZ(Math.PI / 2), palet); p.position.set(0, 0.3, z); p.scale.set(1, 1, 0.9); dz.add(p);
      for (const x of [-0.65, -0.22, 0.22, 0.65]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.42, 14).rotateX(Math.PI / 2), koyu); t.position.set(x, 0.3, z); dz.add(t); }
    }
    kutu(1.9, 0.55, 1.0, sari, 0.05, 0.42, 0, dz);                    // gövde
    kutu(0.85, 0.5, 0.95, sari, 0.55, 0.97, 0, dz);                    // motor kaputu
    kutu(0.86, 0.04, 0.6, koyu, 0.55, 1.47, 0, dz);                    // ızgara
    silindir(0.05, 0.05, 0.5, koyu, 0.75, 1.47, 0.25, dz);             // egzoz
    kabin(dz, -0.45, 0.97, 0, 0.85, 0.95, 0.95);
    // bıçak: kavisli levha + kollar
    const bicak = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.75, 16, 1, true, -0.7, 1.4).rotateX(Math.PI / 2), std(0xd6a118, { roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide }));
    bicak.position.set(0.85, 0.55, 0); dz.add(bicak);
    for (const z of [-0.5, 0.5]) boru(V(0.2, 0.55, z), V(1.35, 0.4, z), 0.06, koyu, dz);
    etk(dz, 0.7, -0.45, 1.25, 0.481, 0); etk(dz, 0.7, -0.45, 1.25, -0.481, Math.PI);
    // --- yol silindiri (önde ve arkada tambur) — burun +x
    const sl = new THREE.Group(); sl.position.set(2.3, 0.06, -0.25); sl.rotation.y = Math.PI + 0.1; g.add(sl);
    for (const x of [-0.95, 0.95]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.45, 24).rotateX(Math.PI / 2), celikM); t.position.set(x, 0.48, 0); sl.add(t);
      for (const z of [-0.74, 0.74]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 20).rotateX(Math.PI / 2), sari); k.position.set(x, 0.48, z); sl.add(k); }
      kutu(0.4, 0.14, 1.6, sari, x, 0.95, 0, sl);                       // tambur çatalı
    }
    kutu(1.3, 0.5, 1.05, sari, 0, 0.62, 0, sl);                        // şasi
    kutu(0.75, 0.35, 1.0, sari, -0.35, 1.12, 0, sl);
    // açık kabin: dört direk + tavan + koltuk
    for (const [x, z] of [[0.05, 0.42], [0.05, -0.42], [0.6, 0.42], [0.6, -0.42]]) kutu(0.05, 0.95, 0.05, koyu, x, 1.12, z, sl);
    kutu(0.75, 0.06, 1.0, sari, 0.32, 2.07, 0, sl);
    kutu(0.35, 0.08, 0.4, koyu, 0.32, 1.15, 0, sl); kutu(0.08, 0.4, 0.4, koyu, 0.16, 1.2, 0, sl);
    boru(V(0.55, 1.12, 0), V(0.5, 1.55, 0), 0.025, koyu, sl); const d = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 6, 16), koyu); d.position.set(0.5, 1.56, 0); d.rotation.z = 0.3; d.rotation.y = Math.PI / 2; sl.add(d);
    const tepe = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), std(0xff9a1f, { emissive: 0xff7a00, emissiveIntensity: 0.6 })); tepe.position.set(0.32, 2.16, 0); sl.add(tepe);
    etk(sl, 0.62, -0.3, 0.75, 0.53, 0); etk(sl, 0.62, -0.3, 0.75, -0.53, Math.PI);
    // --- dubalar ve bariyer
    const dubaM = std(0xf06a1f, { roughness: 0.5 }), beyazM = std(0xf4f1ea);
    const duba = (x, z) => { const q = new THREE.Group(); q.position.set(x, 0.06, z); g.add(q); kutu(0.36, 0.04, 0.36, koyu, 0, 0, 0, q);
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.62, 16).translate(0, 0.31, 0), dubaM); c.position.y = 0.04; q.add(c);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.12, 16), beyazM); b.position.y = 0.34; q.add(b); };
    for (const [x, z] of [[-4.3, 1.1], [-2.9, 1.3], [-1.5, 1.35], [0, 1.35], [1.5, 1.35], [3.0, 1.3], [4.3, 1.1]]) duba(x, z);
    const bar = tuval(512, 128, (c, w, h) => { for (let x = -h; x < w + h; x += 64) { c.fillStyle = (x / 64) % 2 ? '#d11c3d' : '#f4f1ea'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 64, 0); c.lineTo(x + 64 - h, h); c.lineTo(x - h, h); c.fill(); }
      c.fillStyle = '#f4f1ea'; c.fillRect(150, 26, 212, 76); c.fillStyle = '#1c1c1c'; c.font = '700 34px Kurum, sans-serif'; c.textAlign = 'center'; c.fillText('ÇALIŞMA VAR', 256, 76); });
    const bg = new THREE.Group(); bg.position.set(-0.6, 0.06, 1.75); g.add(bg);
    for (const x of [-0.9, 0.9]) { kutu(0.08, 0.95, 0.08, koyu, x, 0, 0, bg); kutu(0.5, 0.06, 0.25, koyu, x, 0, 0, bg); }
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.5), new THREE.MeshStandardMaterial({ map: bar, side: THREE.DoubleSide, roughness: 0.5 })); bp.position.set(0, 0.68, 0.05); bg.add(bp);
    // paletli kilit taşı ve bordür yığını
    const kt = std(0xb7a58f, { roughness: 0.95 });
    for (const [x, z] of [[3.7, -1.6], [4.6, -1.6]]) { kutu(0.9, 0.12, 0.9, M.ahsap, x, 0.06, z, g); kutu(0.84, 0.55, 0.84, kt, x, 0.18, z, g); }
    for (let i = 0; i < 4; i++) kutu(1.0, 0.25, 0.15, std(0xd2cdc2), -4.2, 0.06 + i * 0.25, -1.7 + (i % 2) * 0.05, g);
    return { g: ag(g), r: 5, bak: V(0, 0.9, -0.3) };
  }

  /* ---------- OKİ: GençCafe takeaway büfesi ---------- */
  function oki() {
    const g = new THREE.Group();
    kutu(6.2, 0.08, 4.2, M.beton, 0, 0, 0, g);
    const zum = std(0x7f1c24, { roughness: 0.6 }), krem = std(0xf3ecdc, { roughness: 0.7 }), ahsapT = std(0xb07a4a, { roughness: 0.7 });
    const B = new THREE.Group(); B.position.set(-0.6, 0.08, -0.6); g.add(B);
    // gövde: zümrüt kutu, ahşap kaplama alt bant
    kutu(2.8, 2.5, 2.0, zum, 0, 0, 0, B);
    kutu(2.84, 0.9, 2.04, ahsapT, 0, 0, 0, B);
    kutu(3.0, 0.14, 2.2, krem, 0, 2.5, 0, B);
    // servis penceresi ve tezgah
    const cam = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.95), std(0x1d2a2a, { roughness: 0.1, metalness: 0.3 })); cam.position.set(0, 1.5, 1.006); B.add(cam);
    const ic = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.85), new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffc070, emissiveIntensity: 0.35 })); ic.position.set(0, 1.5, 1.0065); B.add(ic);
    kutu(2.1, 0.08, 0.42, krem, 0, 0.98, 1.15, B);
    // içeride bardak sırası ve kahve makinesi silueti
    for (let i = 0; i < 6; i++) silindir(0.04, 0.032, 0.11, krem, -0.55 + i * 0.13, 1.06, 1.12, B, 10);
    kutu(0.45, 0.35, 0.05, std(0x2a2e33, { metalness: 0.6, roughness: 0.3 }), 0.55, 1.15, 1.02, B);
    // çizgili tente (zümrüt/krem)
    const tente = tuval(512, 64, (c, w, h) => { for (let x = 0; x < w; x += 64) { c.fillStyle = '#7f1c24'; c.fillRect(x, 0, 32, h); c.fillStyle = '#f3ecdc'; c.fillRect(x + 32, 0, 32, h); } });
    const t = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), new THREE.MeshStandardMaterial({ map: tente, side: THREE.DoubleSide, roughness: 0.8 }));
    t.position.set(0, 2.25, 1.35); t.rotation.x = -1.0; B.add(t);
    const etek = tuval(512, 48, (c, w, h) => { for (let x = 0; x < w; x += 64) { c.fillStyle = x % 128 ? '#f3ecdc' : '#7f1c24'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 64, 0); c.lineTo(x + 64, 14); c.arc(x + 32, 14, 32, 0, Math.PI); c.fill(); } });
    const e = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.24), new THREE.MeshStandardMaterial({ map: etek, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })); e.position.set(0, 1.87, 1.72); B.add(e);
    // tabela: Osmangazi Genç Cafe logosu (kare, beyaz zemin) + bordo bant
    const bant = tuval(1024, 160, (c, w, h) => { c.fillStyle = '#7f1c24'; c.fillRect(0, 0, w, h); c.fillStyle = '#f3ecdc'; c.font = '700 64px Kurum, sans-serif'; c.textAlign = 'center'; c.fillText('AL GÖTÜR  ·  ÇAY  ·  KAHVE', w / 2, 104); });
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.42), new THREE.MeshStandardMaterial({ map: bant, roughness: 0.6 })); bm.position.set(0, 2.32, 1.007); B.add(bm);
    const lt = cafeLogoUrl ? new THREE.TextureLoader().load(cafeLogoUrl, x => { x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; x.repeat.setScalar(0.8); x.offset.setScalar(0.1); }) : null;
    const lm = new THREE.MeshStandardMaterial({ map: lt, roughness: 0.5, emissive: 0xffffff, emissiveMap: lt, emissiveIntensity: 0 });
    kutu(1.3, 1.3, 0.1, std(0xf7f5f0), 0, 2.64, 0.75, B);
    const lp = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.24), lm); lp.position.set(0, 3.29, 0.806); lp.userData.geceTabela = true; B.add(lp);
    for (const x of [-0.45, 0.45]) kutu(0.06, 0.2, 0.06, M.metal, x, 2.58, 0.75, B);
    // yan menü panosu
    const menu = tuval(256, 384, (c, w, h) => { c.fillStyle = '#3a1418'; c.fillRect(0, 0, w, h); c.fillStyle = '#f3ecdc'; c.textAlign = 'center'; c.font = '700 34px Kurum, sans-serif'; c.fillText('MENÜ', w / 2, 52);
      c.font = '400 24px Kurum, sans-serif'; c.textAlign = 'left'; ['Çay', 'Türk kahvesi', 'Filtre kahve', 'Limonata', 'Tost', 'Simit'].forEach((x, i) => c.fillText('· ' + x, 28, 110 + i * 42)); });
    const mp = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.05), new THREE.MeshStandardMaterial({ map: menu, roughness: 0.6 })); mp.position.set(1.406, 1.55, 0.2); mp.rotation.y = Math.PI / 2; B.add(mp);
    // dev kahve bardağı (çatıda)
    const bardak = new THREE.Group(); bardak.position.set(1.05, 2.64, -0.4); B.add(bardak);
    silindir(0.22, 0.16, 0.5, krem, 0, 0, 0, bardak, 20); silindir(0.235, 0.235, 0.07, zum, 0, 0.5, 0, bardak, 20); silindir(0.225, 0.19, 0.14, std(0x8a5a33), 0, 0.18, 0, bardak, 20);
    // yüksek masalar ve tabureler
    for (const [x, z] of [[1.95, 0.9], [-2.4, 1.3]]) {
      silindir(0.04, 0.04, 1.05, M.metal, x, 0.08, z, g); silindir(0.3, 0.3, 0.04, ahsapT, x, 1.13, z, g, 20); silindir(0.25, 0.25, 0.03, M.metal, x, 0.08, z, g, 16);
      for (const a of [0.6, 2.8]) { const sx = x + Math.cos(a) * 0.55, sz = z + Math.sin(a) * 0.55; silindir(0.025, 0.025, 0.72, M.metal, sx, 0.08, sz, g); silindir(0.17, 0.17, 0.05, zum, sx, 0.8, sz, g, 16); }
      silindir(0.04, 0.035, 0.1, krem, x + 0.08, 1.15, z, g, 10);
    }
    return { g: ag(g), r: 3.4, bak: V(-0.4, 1.4, 0) };
  }

  /* ---------- Osmangazi'den dünyaya: yön tabelası ve dünya küresi ---------- */
  function dunya() {
    const g = new THREE.Group();
    silindir(1.9, 2, 0.14, M.beton, 0, 0, 0, g, 40);
    silindir(0.07, 0.08, 3.5, M.metal, -0.75, 0.14, 0, g);
    silindir(0.12, 0.12, 0.08, M.metal, -0.75, 3.64, 0, g);
    const levha = (yazi, renk, y, aci) => {
      const t = tuval(768, 160, (c, w, h) => { c.fillStyle = renk; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 74px Kurum, sans-serif'; c.fillText(yazi, w / 2, h / 2 + 6); });
      const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 }), k = std(renk, { roughness: 0.6 });
      const o = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.365, 0.06), [k, k, k, k, m, m]); o.position.set(-0.75, y, 0.1); o.rotation.y = aci; g.add(o);
      const on = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.365), m); on.position.set(0, 0, 0.032); on.userData.geceTabela = true; on.userData.golgesiz = true; o.add(on);
    };
    levha('22 kardeş şehir', '#00463A', 3.3, 0.16); levha('35 ülke', '#6F8E15', 2.85, -0.14); levha('674 proje ortağı', '#144d6e', 2.4, 0.1);
    // küre: enlem ve boylam halkaları, yavaşça döner
    silindir(0.42, 0.55, 0.5, M.beton, 0.95, 0.14, 0.1, g, 28);
    const K = new THREE.Group(); K.position.set(0.95, 1.42, 0.1); K.rotation.z = 0.32; g.add(K);
    K.add(new THREE.Mesh(new THREE.SphereGeometry(0.7, 36, 24), std(0x2f86a8, { roughness: 0.35, metalness: 0.1 })));
    const D = new THREE.Group(); K.add(D);
    for (let i = 0; i < 6; i++) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.715, 0.012, 6, 60), M.beyaz); h.rotation.y = i * Math.PI / 6; D.add(h); }
    for (const e of [-0.42, 0, 0.42]) { const h = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(0.51 - e * e), 0.012, 6, 60), M.beyaz); h.rotation.x = Math.PI / 2; h.position.y = e; D.add(h); }
    for (let i = 0; i < 12; i++) { const a = i * 2.4, y = -0.45 + i * 0.082, r = Math.sqrt(0.52 - y * y), n = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.sari); n.position.set(Math.cos(a) * r, y, Math.sin(a) * r); D.add(n); }
    return { g: ag(g), r: 2.2, bak: V(0, 1.8, 0), anim: t => { D.rotation.y = t * 0.25; } };
  }

  /* ---------- Kaynaklarımız: güneş panelleri ---------- */
  function gunes() {
    const g = new THREE.Group();
    const hucre = tuval(512, 256, (c, w, h) => { c.fillStyle = '#12305c'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(214,226,240,.75)'; c.lineWidth = 3;
      for (let x = 0; x <= w; x += w / 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += h / 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } });
    const pm = new THREE.MeshStandardMaterial({ map: hucre, roughness: 0.18, metalness: 0.35 });
    for (const [x, z] of [[-1.75, 0.5], [1.75, 0.5], [-1.75, -2], [1.75, -2]]) {
      for (const dx of [-1.2, 1.2]) { silindir(0.05, 0.05, 0.75, M.metal, x + dx, 0, z + 0.55, g); silindir(0.05, 0.05, 1.75, M.metal, x + dx, 0, z - 0.6, g); }
      const p = new THREE.Group(); p.position.set(x, 1.26, z); p.rotation.x = 0.72; g.add(p);
      kutu(3.2, 0.06, 1.7, M.celik, 0, 0, 0, p); const y = new THREE.Mesh(new THREE.PlaneGeometry(3.08, 1.58).rotateX(-Math.PI / 2), pm); y.position.y = 0.066; p.add(y);
    }
    const lv = yaziDoku(900, 360, (c, w, h) => { c.fillStyle = '#00463A'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 84px Kurum, sans-serif'; c.fillText('Güneşten', w / 2, 150); c.fillStyle = '#b7cf6a'; c.fillText('elektrik', w / 2, 258); });
    for (const x of [-0.62, 0.62]) silindir(0.035, 0.035, 1.05, M.metal, x, 0, 2.2, g);
    const l = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.6), new THREE.MeshStandardMaterial({ map: lv, roughness: 0.7, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: lv, emissiveIntensity: 0 })); l.position.set(0, 1, 2.24); l.userData.geceTabela = true; g.add(l);
    return { g: ag(g), r: 3.8, bak: V(0, 1.3, 0) };
  }

  return { iletisim, temizlik, imar, kentsel, zabita, akilli, sosyal, afet, veteriner, iklim, spor, park, kultur, oki, basin, fen, dunya, gunes };
}
