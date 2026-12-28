/* İstatistik: hepsi canlı veriden hesaplanır, sabit veri yok */
(() => {
'use strict';
const {$, AC, S, esc, num, avg, f1, sg, pd, decade, tOvr, aOvr, trackPart, tier, sleeve, rows, artistIndex, register} = P;
const empty = t => `<p class="tiny">${t}</p>`;
const albLi = (a, val) => `<li class="th" data-open="${esc(a.id)}" style="cursor:pointer"><div class="th40">${sleeve(a)}</div><span>${esc(a.title)} <small>${esc(a.artist)}${a.year ? ' · ' + esc(a.year) : ''}</small></span><b>${val}</b></li>`;
const trkLi = (x, val) => `<li><span>${esc(x.t.name)} <small>${esc(x.a.artist)} · ${esc(x.a.title)}</small></span><b>${val}</b></li>`;

function render() {
  const A = S.albums;
  const R = A.map(a => [a, aOvr(a)]).filter(x => x[1] != null);
  const TT = A.flatMap(a => (a.tracks || []).map(t => ({t, a, o:tOvr(t)})));
  const T = TT.filter(x => x.o != null);
  const AI = artistIndex();
  const cr = AC.map(([k,l]) => { const v = A.filter(a => num(a[k]) != null); const best = v.slice().sort((x,y) => y[k] - x[k])[0]; return {k, l, v:avg(v.map(a => a[k])), best, n:v.length}; });
  const crS = cr.filter(c => c.v != null).sort((a,b) => b.v - a.v);
  const ov = avg(R.map(x => x[1]));

  /* başlık: bulgu */
  const waiting = A.filter(a => aOvr(a) == null && trackPart(a) != null).length;
  const wait = waiting ? ` ${waiting} albüm harmoni, konsept ve görsel puanını bekliyor; onlar OVR listelerinde yok.` : '';
  if (!R.length) { $('lead').textContent = A.length ? 'Albüm puanlarını girdikçe istatistikler burada belirecek' : 'Arşiv boş'; $('leadP').textContent = wait.trim(); }
  else {
    const best = R.slice().sort((x,y) => y[1] - x[1])[0];
    $('lead').textContent = `Ortalaman ${f1(ov)}. Zirvede ${best[0].title} var.`;
    $('leadP').textContent = `${R.length} albümde en yüksek OVR ${f1(best[1])}.` + (crS.length > 1 ? ` Albüm puanlarında en güçlü yanın ${crS[0].l.toLocaleLowerCase('tr')} (${f1(crS[0].v)}), en zayıfı ${crS[crS.length-1].l.toLocaleLowerCase('tr')} (${f1(crS[crS.length-1].v)}).` : '') + wait;
  }
  $('big').innerHTML = `<div><b>${A.length}</b><span>albüm dinlendi</span></div><div><b>${AI.length}</b><span>sanatçı</span></div><div><b>${T.length}</b><span>şarkı puanlandı</span></div><div><b>${f1(ov)}</b><span>ortalama albüm OVR</span></div>`;

  /* kriter ortalamaları */
  $('crit3').innerHTML = cr.map(c => `<div class="${crS[0] && c.k === crS[0].k ? 'top' : ''}"><span>${c.l}</span><b>${f1(c.v)}</b><i><s style="width:${(c.v || 0) * 10}%"></s></i><small>${c.best ? 'Zirve: ' + esc(c.best.title) + ' · ' + f1(c.best[c.k]) : 'Henüz puan yok'}</small></div>`).join('');

  /* albüm ve şarkı listeleri */
  const RS = R.slice().sort((x,y) => y[1] - x[1]);
  $('sBestA').innerHTML = RS.slice(0, 10).map(([a,o]) => albLi(a, f1(o))).join('') || empty('Henüz puanlı albüm yok.');
  $('sWorstA').innerHTML = RS.length > 1 ? RS.slice().reverse().slice(0, Math.min(5, RS.length - 1)).map(([a,o]) => albLi(a, f1(o))).join('') : empty('Karşılaştırmak için en az iki puanlı albüm gerekiyor.');
  $('sTop').innerHTML = T.slice().sort((x,y) => y.o - x.o).slice(0, 10).map(x => trkLi(x, f1(x.o))).join('') || empty('Henüz puanlanmış şarkı yok.');
  for (const [k] of AC) {
    const L = A.filter(a => num(a[k]) != null).sort((x,y) => y[k] - x[k] || (aOvr(y) ?? 0) - (aOvr(x) ?? 0)).slice(0, 5);
    $('sK_' + k).innerHTML = L.map(a => albLi(a, f1(a[k]))).join('') || empty('Henüz puan yok.');
  }
  $('sArt').innerHTML = AI.filter(r => r.ovr != null).sort((a,b) => b.ovr - a.ovr || b.rated - a.rated).slice(0, 20).map(r => `<li><span>${esc(r.name)} <small>${r.rated} albüm</small></span><b>${f1(r.ovr)}</b></li>`).join('') || empty('Henüz puanlı albüm yok.');

  /* beklenti */
  const E = R.filter(([a]) => num(a.expect) != null).map(([a,o]) => [a, o - a.expect]);
  if (!E.length) $('sExp').innerHTML = empty('Albüm eklerken beklenti puanı verdikçe burada ön yargılarının ne kadar tuttuğunu göreceksin.');
  else {
    const ad = avg(E.map(x => x[1])), acc = avg(E.map(x => Math.abs(x[1])));
    const up = E.filter(x => x[1] > 0).sort((x,y) => y[1] - x[1]).slice(0, 3), dn = E.filter(x => x[1] < 0).sort((x,y) => x[1] - y[1]).slice(0, 3);
    const li = L => L.map(([a,d]) => albLi(a, sg(d)).replace('</small></span>', ` · ${f1(a.expect)} → ${f1(aOvr(a))}</small></span>`)).join('');
    $('sExp').innerHTML = `<p style="margin:0 0 10px">Albümler beklentine göre ortalama <b>${sg(ad)}</b> puan ${ad >= 0 ? 'daha iyi' : 'daha kötü'} çıkıyor. Tahminlerin ortalama <b>${f1(acc)}</b> puan şaşıyor.</p>${up.length ? '<h3 class="sub">En büyük sürprizler</h3><ol class="top">' + li(up) + '</ol>' : ''}${dn.length ? '<h3 class="sub">En büyük hayal kırıklıkları</h3><ol class="top">' + li(dn) + '</ol>' : ''}`;
  }

  /* dağılımlar */
  const count = key => { const m = new Map(); for (const a of A) { const k = key(a); if (k == null || k === '') continue; if (!m.has(k)) m.set(k, []); m.get(k).push(a); } return [...m.entries()].map(([k, L]) => [k, L.length, avg(L.map(aOvr).filter(x => x != null))]); };
  const G = count(a => a.genre).sort((a,b) => b[1] - a[1]); const gm = Math.max(0, ...G.map(x => x[1]));
  $('sGen').innerHTML = rows(G.map(([k,n,o], i) => [`${k}${o != null ? ' (' + f1(o) + ')' : ''}`, n, n, i === 0]), gm);
  const AN = AI.map(r => [r.name, r.albums.length]).sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr')).slice(0, 15); const am = Math.max(0, ...AN.map(x => x[1]));
  $('sArtN').innerHTML = rows(AN.map(([n,c], i) => [n, c, c, i === 0]), am);
  const D = count(a => decade(a.year)).sort((a,b) => b[0] - a[0]); const dm = Math.max(0, ...D.map(x => x[1]));
  $('sDec').innerHTML = rows(D.map(([k,n,o]) => [`${k}'ler${o != null ? ' (' + f1(o) + ')' : ''}`, n, n, n === dm]), dm);
  const per = fn => { const m = new Map(); for (const [a,o] of R) { const d = pd(a.listenedAt); if (!d) continue; const k = fn(d); if (!m.has(k)) m.set(k, []); m.get(k).push(o); } return [...m.entries()].sort((a,b) => b[0] - a[0]); };
  const MO = per(d => d.getFullYear()*12 + d.getMonth()).slice(0, 12);
  $('sMon').innerHTML = rows(MO.map(([k,v]) => [`${new Date(Math.floor(k/12), k%12, 1).toLocaleDateString('tr-TR', {month:'long', year:'numeric'})} (${v.length})`, avg(v), f1(avg(v)), false]), 10);
  const YR = per(d => d.getFullYear());
  $('sYr').innerHTML = rows(YR.map(([k,v]) => [`${k} (${v.length} albüm)`, avg(v), f1(avg(v)), false]), 10);

  drawScatter();
}

/* çıkış yılı – puan grafiği, kendi genişliğinde çizilir */
const svg = $('scatter');
function drawScatter() {
  if (S.view !== 'istatistik') return;
  const W = svg.clientWidth || 600, H = svg.clientHeight || 260, pl = 34, pr = 14, pt = 14, pb = 28;
  const pts = S.albums.map(a => [a, parseInt(a.year), aOvr(a)]).filter(p => p[1] > 1900 && p[2] != null);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  if (!pts.length) { svg.innerHTML = `<text x="${W/2}" y="${H/2}" text-anchor="middle" fill="currentColor" opacity=".6" font-size="14">Puanlı albüm ekledikçe noktalar belirecek</text>`; return; }
  let x0 = Math.min(...pts.map(p => p[1])), x1 = Math.max(...pts.map(p => p[1])); if (x1 - x0 < 4) { x0 -= 2; x1 += 2; }
  let y0 = Math.floor(Math.min(...pts.map(p => p[2])) - .5), y1 = Math.ceil(Math.max(...pts.map(p => p[2])) + .3); y0 = Math.max(0, y0); y1 = Math.min(10, Math.max(y1, y0 + 2));
  const X = v => pl + (v - x0) / (x1 - x0) * (W - pl - pr), Y = v => pt + (1 - (v - y0) / (y1 - y0)) * (H - pt - pb);
  let g = '';
  for (let v = y0; v <= y1; v++) g += `<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".12"/><text x="${pl-8}" y="${Y(v)+4}" text-anchor="end" font-size="12" fill="currentColor" opacity=".6">${v}</text>`;
  const step = Math.max(1, Math.ceil((x1 - x0) / Math.max(2, Math.floor((W - pl - pr) / 60))));
  for (let v = Math.ceil(x0); v <= x1; v += step) g += `<text x="${X(v)}" y="${H-8}" text-anchor="middle" font-size="12" fill="currentColor" opacity=".6">${v}</text>`;
  const sorted = pts.slice().sort((a,b) => b[2] - a[2]); const lab = new Set([sorted[0], sorted[sorted.length-1]]);
  g += pts.map(p => `<g data-open="${esc(p[0].id)}" style="cursor:pointer"><title>${esc(p[0].title)} · ${esc(p[0].artist)} · ${f1(p[2])}</title><circle cx="${X(p[1])}" cy="${Y(p[2])}" r="9" fill="${tier(p[2])}" stroke="#1f1410" stroke-width="2"/></g>`).join('');
  g += [...lab].map(p => { const x = X(p[1]), right = x > W * .6; return `<text x="${x + (right ? -14 : 14)}" y="${Y(p[2]) + 4}" text-anchor="${right ? 'end' : 'start'}" font-size="13" font-weight="700" fill="currentColor">${esc(P.cut(p[0].title, 22))}</text>`; }).join('');
  svg.innerHTML = g;
}
const ro = new ResizeObserver(drawScatter); ro.observe(svg);
register('istatistik', {render});
})();
