/* Karşılaştır: iki albüm yan yana */
(() => {
'use strict';
const {$, AC, S, esc, num, avg, f1, sg, tOvr, aOvr, trackPart, heat, rec, register} = P;
const sel = {a:null, b:null};
const sd = v => { if (v.length < 2) return null; const m = avg(v); return Math.sqrt(avg(v.map(x => (x - m) ** 2))); };
const rated = () => S.albums.filter(a => trackPart(a) != null);

function stats(a) {
  const tr = (a.tracks || []).map(t => ({t, o:tOvr(t)})).filter(x => x.o != null);
  const os = tr.map(x => x.o), s = tr.slice().sort((x,y) => y.o - x.o);
  return {ovr:aOvr(a), tp:trackPart(a), harmoni:num(a.harmoni), konsept:num(a.konsept), gorsel:num(a.gorsel), sd:sd(os), hit:os.length ? os.filter(o => o >= 8).length / os.length : null, best:s[0], worst:s[s.length - 1], n:os.length, gap:num(a.expect) != null && aOvr(a) != null ? aOvr(a) - a.expect : null, tr};
}
const M = [
  ['ovr', 'OVR', 10, 1], ['tp', 'Şarkılar', 10, 1], ['harmoni', 'Harmoni', 10, 1], ['konsept', 'Konsept', 10, 1], ['gorsel', 'Görsel', 10, 1],
  ['sd', 'Tutarlılık', 2.5, -1], ['hit', '8+ şarkı oranı', 1, 1], ['gap', 'Beklentiye göre', 3, 1],
];
const show = (k, v) => v == null ? '–' : k === 'sd' ? '± ' + f1(v) : k === 'hit' ? '%' + Math.round(v * 100) : k === 'gap' ? sg(v) : f1(v);
const opt = (a, cur) => `<option value="${esc(a.id)}"${a.id === cur ? ' selected' : ''}>${esc(a.title)} · ${esc(a.artist)} (${aOvr(a) != null ? f1(aOvr(a)) : 'OVR ?'})</option>`;

function pick() {
  const R = rated().sort(P.byListen);
  if (!R.find(a => a.id === sel.a)) sel.a = R[0]?.id || null;
  if (!R.find(a => a.id === sel.b) || sel.b === sel.a) sel.b = R.filter(a => a.id !== sel.a).sort((x,y) => (aOvr(y) ?? trackPart(y)) - (aOvr(x) ?? trackPart(x)))[0]?.id || null;
  return R;
}
function render() {
  const R = pick(), box = $('cmp');
  if (R.length < 2) { box.innerHTML = '<p class="msg">Karşılaştırmak için şarkıları puanlanmış en az iki albüm gerekiyor.</p>'; return; }
  const A = S.albums.find(a => a.id === sel.a), B = S.albums.find(a => a.id === sel.b), sa = stats(A), sb = stats(B);
  let wa = 0, wb = 0;
  const rowsH = M.map(([k, l, max, dir]) => {
    const va = sa[k], vb = sb[k]; let w = 0;
    if (va != null && vb != null && Math.abs(va - vb) > 1e-9) { w = (va - vb) * dir > 0 ? 1 : 2; if (k !== 'gap') w === 1 ? wa++ : wb++; }
    const pct = v => v == null ? 0 : k === 'gap' ? Math.min(100, Math.abs(v) / max * 100) : k === 'sd' ? Math.max(4, 100 - v / max * 100) : Math.min(100, v / max * 100);
    return `<div class="cm${w === 1 ? ' wa' : w === 2 ? ' wb' : ''}"><b class="va">${show(k, va)}</b><div class="ba"><i style="width:${pct(va)}%"></i></div><span class="ml">${l}</span><div class="bb"><i style="width:${pct(vb)}%"></i></div><b class="vb">${show(k, vb)}</b></div>`;
  }).join('');
  const strip = s => `<div class="strip">${s.tr.map((x, i) => `<i title="${i + 1}. ${esc(x.t.name)} · ${f1(x.o)}" style="height:${Math.max(6, (x.o - 3) / 7 * 100)}%;background:${heat(x.o)}"></i>`).join('')}</div>`;
  const side = (a, s, k) => `<div class="cs"><label class="tiny">Albüm ${k === 'a' ? '1' : '2'}<select id="cmp_${k}" data-live>${R.map(x => opt(x, a.id)).join('')}</select></label><button class="crec" type="button" data-open="${esc(a.id)}" aria-label="${esc(a.title)} albümünü aç">${rec(a)}</button><h3>${esc(a.title)}</h3><p>${esc(a.artist)}${a.year ? ' · ' + esc(a.year) : ''}</p></div>`;
  const verdict = wa === wb ? `Berabere: ikisi de ${wa} ölçüde önde.` : `${esc(wa > wb ? A.title : B.title)} ${Math.max(wa, wb)}-${Math.min(wa, wb)} önde.`;
  const tl = (s) => `<dl><dt>En iyi şarkı</dt><dd>${s.best ? esc(s.best.t.name) + ' <b>' + f1(s.best.o) + '</b>' : '–'}</dd><dt>En zayıf şarkı</dt><dd>${s.worst ? esc(s.worst.t.name) + ' <b>' + f1(s.worst.o) + '</b>' : '–'}</dd><dt>Puanlı şarkı</dt><dd>${s.n}</dd></dl>`;
  box.innerHTML = `<div class="cvs">${side(A, sa, 'a')}<div class="vs"><span>VS</span><button type="button" id="cmpSwap" aria-label="Albümlerin yerini değiştir">⇄</button></div>${side(B, sb, 'b')}</div>
    <h2 class="cverd">${verdict}</h2><p class="tiny" style="text-align:center;margin:0 0 18px">Tutarlılıkta şarkı puanları birbirine ne kadar yakınsa o kadar iyi. ± küçükse albüm baştan sona aynı seviyede.</p>
    <div class="cms">${rowsH}</div>
    <div class="cts"><div>${strip(sa)}${tl(sa)}</div><div>${strip(sb)}${tl(sb)}</div></div>
    <p class="tiny" style="text-align:center">Çubuklar şarkıların sırasıyla OVR'ı. Üstüne gelince şarkı adı görünür.</p>`;
}
$('cmp').addEventListener('input', e => { const t = e.target; if (t.id === 'cmp_a') { sel.a = t.value; if (sel.b === sel.a) sel.b = null; } else if (t.id === 'cmp_b') { sel.b = t.value; if (sel.a === sel.b) sel.a = null; } else return; render(); });
$('cmp').addEventListener('click', e => { if (e.target.id === 'cmpSwap') { [sel.a, sel.b] = [sel.b, sel.a]; render(); } });
P.compareWith = id => { sel.a = id; sel.b = null; if (location.hash === '#karsilastir') P.route(); else location.hash = 'karsilastir'; scrollTo({top:0}); };
register('karsilastir', {render});
})();
