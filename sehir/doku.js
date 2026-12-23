// Prosedürel dokular (canvas). Dış görsel kullanılmıyor; hepsi kodla çiziliyor.
import * as THREE from 'three';

let seed = 7;
export const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const cache = new Map();
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function toTex(c, repeat = true) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8; return t;
}
function grain(g, w, h, amt) {
  const id = g.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(id, 0, 0);
}
function memo(key, fn) { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); }

function glass(g, x, y, w, h, tint = ['#cfe0ea', '#7f9fb6', '#5d7f99']) {
  const gr = g.createLinearGradient(x, y, x + w * 0.4, y + h);
  gr.addColorStop(0, tint[0]); gr.addColorStop(0.45, tint[1]); gr.addColorStop(1, tint[2]);
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(x, y + h * 0.7); g.lineTo(x + w * 0.5, y); g.lineTo(x + w * 0.7, y); g.lineTo(x, y + h); g.fill();
}

// Bir pencere aksı (1 bay × 1 kat) = 128×128 px
export function facade(style, wall = '#efe6d2') {
  return memo('f:' + style + wall, () => {
    const [c, g] = cv(128, 128); g.fillStyle = wall; g.fillRect(0, 0, 128, 128); grain(g, 128, 128, 9);
    const W = '#fbf8f1';
    switch (style) {
      case 'apartman':
        g.fillStyle = W; g.fillRect(28, 24, 72, 62); glass(g, 33, 29, 62, 52);
        g.fillStyle = W; g.fillRect(62, 29, 4, 52);
        g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(14, 92, 100, 7);
        g.fillStyle = '#e9e4da'; g.fillRect(14, 88, 100, 5);
        g.strokeStyle = 'rgba(60,60,60,.55)'; g.lineWidth = 2;
        for (let x = 18; x < 112; x += 8) { g.beginPath(); g.moveTo(x, 70); g.lineTo(x, 88); g.stroke(); }
        g.beginPath(); g.moveTo(14, 70); g.lineTo(114, 70); g.stroke();
        break;
      case 'klasik':
        g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, 0, 128, 7);
        g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 7, 128, 3);
        g.fillStyle = W; g.fillRect(36, 22, 56, 82); glass(g, 42, 28, 44, 70, ['#dbe6ee', '#8aa6bb', '#6c8aa2']);
        g.fillStyle = W; g.fillRect(62, 28, 4, 70); g.fillRect(42, 52, 44, 4);
        g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(32, 104, 64, 6); g.fillRect(32, 16, 64, 6);
        break;
      case 'rustik':
        for (let y = 0; y < 128; y += 16) { g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(0, y, 128, 2); }
        g.fillStyle = W; g.fillRect(40, 30, 48, 74); glass(g, 45, 35, 38, 64);
        break;
      case 'ofis':
        g.fillStyle = '#f2f2f0'; g.fillRect(0, 0, 128, 128); grain(g, 128, 128, 6);
        glass(g, 0, 30, 128, 70, ['#d5e4ee', '#86a5bd', '#58778f']);
        g.fillStyle = '#e6e6e3'; for (let x = 0; x < 128; x += 32) g.fillRect(x, 30, 3, 70);
        break;
      case 'cam':
        glass(g, 0, 0, 128, 128, ['#cfe3ef', '#7ea3bd', '#4c6e88']);
        g.fillStyle = 'rgba(235,240,244,.9)'; g.fillRect(0, 0, 128, 4); g.fillRect(0, 0, 4, 128); g.fillRect(62, 0, 3, 128);
        break;
      case 'yesilcam':
        glass(g, 0, 0, 128, 128, ['#bfe7df', '#4fa596', '#2f7469']);
        g.fillStyle = 'rgba(230,245,240,.85)'; g.fillRect(0, 0, 128, 4); g.fillRect(0, 0, 4, 128); g.fillRect(0, 62, 128, 3);
        break;
      case 'tugla':
        g.fillStyle = wall; g.fillRect(0, 0, 128, 128);
        for (let y = 0, r = 0; y < 128; y += 8, r++) for (let x = (r % 2) * -10; x < 128; x += 20) {
          const v = 0.9 + rnd() * 0.2; g.fillStyle = `rgba(${150 * v | 0},${78 * v | 0},${58 * v | 0},1)`; g.fillRect(x + 1, y + 1, 18, 6);
        }
        g.fillStyle = '#efe7da'; g.fillRect(34, 26, 60, 66); glass(g, 39, 31, 50, 56);
        g.fillStyle = '#efe7da'; g.fillRect(30, 92, 68, 6);
        break;
      case 'depo':
        for (let x = 0; x < 128; x += 8) { g.fillStyle = x % 16 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.18)'; g.fillRect(x, 0, 4, 128); }
        glass(g, 8, 12, 112, 16);
        break;
      case 'dukkan':
        g.fillStyle = '#3d4a57'; g.fillRect(0, 0, 128, 18);
        glass(g, 8, 30, 112, 86, ['#e4edf2', '#9db4c4', '#6f8a9e']);
        g.fillStyle = '#fbf8f1'; g.fillRect(62, 30, 4, 86);
        break;
      case 'garaj':
        g.fillStyle = '#d8dadd'; g.fillRect(10, 20, 108, 108);
        for (let y = 24; y < 128; y += 7) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(10, y, 108, 2); }
        break;
    }
    return toTex(c);
  });
}

export function roofTiles() {
  return memo('kiremit', () => {
    const [c, g] = cv(128, 128); g.fillStyle = '#b5533c'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 12) for (let x = (y / 12 % 2) * 8; x < 136; x += 16) {
      const v = 0.85 + rnd() * 0.25; g.fillStyle = `rgb(${190 * v | 0},${90 * v | 0},${64 * v | 0})`;
      g.beginPath(); g.ellipse(x, y + 6, 8, 7, 0, 0, Math.PI); g.fill();
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x - 8, y + 11, 16, 1.5);
    }
    grain(g, 128, 128, 10); return toTex(c);
  });
}
export function flatRoof() {
  return memo('dam', () => { const [c, g] = cv(128, 128); g.fillStyle = '#cfccc6'; g.fillRect(0, 0, 128, 128); grain(g, 128, 128, 22); g.strokeStyle = 'rgba(0,0,0,.08)'; g.strokeRect(2, 2, 124, 124); return toTex(c); });
}
export function grass() {
  return memo('cim', () => {
    const [c, g] = cv(256, 256); g.fillStyle = '#97b878'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${60 + rnd() * 40},${120 + rnd() * 40},${40 + rnd() * 20},.18)`; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 8 + rnd() * 30, 0, 7); g.fill(); }
    grain(g, 256, 256, 18); return toTex(c);
  });
}
export function asphalt() {
  return memo('asfalt', () => { const [c, g] = cv(256, 256); g.fillStyle = '#62666d'; g.fillRect(0, 0, 256, 256); grain(g, 256, 256, 20); for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(rnd() * 256, rnd() * 256, 40 + rnd() * 60, 3 + rnd() * 8); } return toTex(c); });
}
export function pavers(col = '#dcd6ca') {
  return memo('kaldirim' + col, () => {
    const [c, g] = cv(128, 128); g.fillStyle = col; g.fillRect(0, 0, 128, 128); grain(g, 128, 128, 12);
    g.fillStyle = 'rgba(0,0,0,.09)'; for (let i = 0; i < 128; i += 16) { g.fillRect(i, 0, 1.5, 128); g.fillRect(0, i, 128, 1.5); }
    return toTex(c);
  });
}
export function laneDash() {
  return memo('serit', () => { const [c, g] = cv(16, 128); g.clearRect(0, 0, 16, 128); g.fillStyle = '#f4f1e8'; g.fillRect(4, 0, 8, 64); return toTex(c); });
}
export function zebra() {
  return memo('zebra', () => { const [c, g] = cv(128, 32); g.clearRect(0, 0, 128, 32); g.fillStyle = '#f4f1e8'; for (let x = 0; x < 128; x += 16) g.fillRect(x + 2, 0, 9, 32); return toTex(c, false); });
}
export function field() {
  return memo('saha', () => {
    const [c, g] = cv(512, 320); for (let x = 0; x < 512; x += 32) { g.fillStyle = (x / 32) % 2 ? '#5fa04a' : '#6aab52'; g.fillRect(x, 0, 32, 320); }
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(16, 16, 480, 288); g.beginPath(); g.moveTo(256, 16); g.lineTo(256, 304); g.stroke();
    g.beginPath(); g.arc(256, 160, 40, 0, 7); g.stroke(); g.strokeRect(16, 100, 60, 120); g.strokeRect(436, 100, 60, 120);
    return toTex(c, false);
  });
}
export function flowers() {
  return memo('cicek', () => {
    const [c, g] = cv(256, 256); g.fillStyle = '#6f9a4a'; g.fillRect(0, 0, 256, 256);
    const cols = ['#e2456a', '#f4c430', '#f08a24', '#b05ad8', '#ffffff', '#e2456a'];
    for (let r = 0; r < 8; r++) { g.fillStyle = '#5b3d28'; g.fillRect(0, r * 32 + 26, 256, 6); for (let i = 0; i < 90; i++) { g.fillStyle = cols[r % cols.length]; g.beginPath(); g.arc(rnd() * 256, r * 32 + 4 + rnd() * 20, 2.5, 0, 7); g.fill(); } }
    return toTex(c);
  });
}
export function stripes(a, b = '#ffffff') {
  return memo('cizgi' + a + b, () => { const [c, g] = cv(64, 16); for (let x = 0; x < 64; x += 16) { g.fillStyle = a; g.fillRect(x, 0, 8, 16); g.fillStyle = b; g.fillRect(x + 8, 0, 8, 16); } return toTex(c); });
}

// Tabelalar — kısa ve sade
export function sign(text, color, opts = {}) {
  const { w = 512, h = 128, bg = '#ffffff', fg = '#1b2430', size = 54 } = opts;
  const [c, g] = cv(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = color; g.fillRect(0, 0, 18, h);
  g.fillStyle = fg; g.font = `600 ${size}px -apple-system, "SF Pro Display", system-ui, sans-serif`; g.textBaseline = 'middle';
  g.fillText(text, 44, h / 2 + 2);
  const t = toTex(c, false); t.anisotropy = 16; return t;
}
export function clockFace() {
  return memo('saat', () => {
    const [c, g] = cv(128, 128); g.fillStyle = '#fbfaf6'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill();
    g.strokeStyle = '#26323f'; g.lineWidth = 4; g.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(64 + Math.sin(a) * 48, 64 - Math.cos(a) * 48); g.lineTo(64 + Math.sin(a) * 56, 64 - Math.cos(a) * 56); g.stroke(); }
    g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 26); g.stroke(); g.beginPath(); g.moveTo(64, 64); g.lineTo(92, 74); g.stroke();
    return toTex(c, false);
  });
}
export function verticalText(text, color = '#1f8a4c') {
  return memo('dik' + text, () => {
    const [c, g] = cv(96, 768); g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, 96, 768);
    g.save(); g.translate(60, 740); g.rotate(-Math.PI / 2); g.fillStyle = color; g.font = '700 54px -apple-system, system-ui, sans-serif'; g.fillText(text, 0, 0); g.restore();
    return toTex(c, false);
  });
}
export function flagTR() {
  return memo('bayrak', () => {
    const [c, g] = cv(192, 128); g.fillStyle = '#e30a17'; g.fillRect(0, 0, 192, 128);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(70, 64, 32, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(78, 64, 26, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.save(); g.translate(114, 64); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 7 : 16, a = i / 10 * Math.PI * 2 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore();
    return toTex(c, false);
  });
}
export function screenTex() {
  const [c, g] = cv(512, 256); const gr = g.createLinearGradient(0, 0, 512, 256); gr.addColorStop(0, '#2aa4e6'); gr.addColorStop(1, '#2fbf9f');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256); g.fillStyle = '#fff'; g.font = '200 150px -apple-system, system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText('1000', 40, 128);
  g.font = '600 44px -apple-system, system-ui, sans-serif'; g.fillText('gün', 400, 150); return toTex(c, false);
}
