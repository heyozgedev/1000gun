// 3B'nin açılmadığı cihazlar için sade liste görünümü (?liste=1). Veriler parkla aynı dosyadan gelir.
import { DURAKLAR } from './duraklar.js';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const etiket = v => v[2] || (v[1][0].toLocaleUpperCase('tr') + v[1].slice(1));
const satir = v => `<li><span>${esc(etiket(v))}</span><b>${esc(v[0])}<small>${esc(v[1])}</small></b></li>`;
const L = DURAKLAR, neden = new URLSearchParams(location.search).get('neden');
document.getElementById('liste').innerHTML = `
  <div class="liste-bas"><p class="ust-yazi">OSMANGAZİ BELEDİYESİ</p><h1>Bursa'nın Kalbinde <em>1000 Gün</em> Birlikte Her Gün</h1>
    <p>${neden ? 'Cihazınızda 3B park açılamadı. ' : ''}${L.length} durağın rakamları aşağıda.</p>
    ${neden === 'destek' ? '' : '<a class="basla" href="./">3B parkta gez</a>'} <a class="basla" href="${new URL('../../sunum.pdf', import.meta.url).href}" target="_blank" rel="noopener">Sunumu aç (PDF)</a></div>
  <div class="liste-kartlar">${L.map((m, i) => `<section class="liste-kart"><p class="sira"><b>${String(i + 1).padStart(2, '0')}</b> / ${L.length}</p><h2>${esc(m.ad)}</h2>
    <div class="bas">${esc(etiket(m.veri[0]).toLocaleUpperCase('tr'))}</div><div class="dev">${esc(m.veri[0][0])} <small>${esc(m.veri[0][1])}</small></div>
    <ul>${m.veri.slice(1, 3).map(satir).join('')}</ul>${m.veri.length > 3 ? `<details><summary>Diğer rakamlar (${m.veri.length - 3})</summary><ul>${m.veri.slice(3).map(satir).join('')}</ul></details>` : ''}</section>`).join('')}</div>`;
window.parkHazir();
if (new URLSearchParams(location.search).has('shot')) document.title = 'ready';   // ekran görüntüsü aracı
