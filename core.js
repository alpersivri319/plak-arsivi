/* Plak Arşivi — ortak veri modeli, yardımcılar, yönlendirme.
   Veri: db koleksiyonu "albums", albüm başına bir belge:
   {id, artist, title, year, genre, listenedAt, expect, fav, weak, note, cover,
    harmoni, konsept, gorsel,                       ← albüm puanları (10 üzerinden)
    tracks:[{name, score, beste?, soz?, vokal?}],   ← score: şarkının tek puanı
    createdAt, updatedAt, artists?}
   Puanlama (v3):
   - Şarkı puanı = score. score alanı hiç yoksa (eski kayıt) eski beste/söz/vokal ortalaması kullanılır.
     Eski üç puan silinmez; bir albüm kaydedildiğinde score alanı bu ortalamayla doldurulur.
   - Şarkı ortalaması: ağırlıklı ortalama, "en zayıf" işaretli şarkı %60 ağırlıkla sayılır.
   - Albüm OVR = %90 şarkı ortalaması + %10 (harmoni, konsept, görsel ortalaması).
     Üç albüm puanından biri eksikse OVR yoktur.
   Kural: kaydederken belge her zaman bütün alanlarıyla yazılır; alan silinmez. */
window.P = (() => {
'use strict';
const $ = i => document.getElementById(i);
const C = [['beste','Beste'],['soz','Söz'],['vokal','Vokal']]; /* eski kriterler: sadece eski kayıtları okumak için */
const AC = [['harmoni','Harmoni'],['konsept','Konsept'],['gorsel','Görsel']];
const WEAK_W = 0.6, TRACK_W = 0.9;
const PAL = [['#e4472d','#fff8ee'],['#f6c343','#1f1410'],['#0b7a75','#fff8ee'],['#2b4c9b','#f6c343'],['#e88aa8','#1f1410'],['#1f1410','#f6c343'],['#7a9e3b','#fff8ee'],['#f08a24','#1f1410']];
const S = {albums:[],owner:false,db:null,sample:null,assets:null,downloads:null,cur:null,loaded:false,view:'arsiv'};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = v => typeof v === 'number' && isFinite(v) ? v : null;
const avg = a => a.length ? a.reduce((x,y) => x+y, 0) / a.length : null;
const r1 = x => Math.round(x * 10 + (x >= 0 ? 1e-9 : -1e-9)) / 10; /* 8,45 → 8,5 (kayan nokta sapmasına karşı) */
const f1 = x => x == null ? '–' : r1(x).toFixed(1).replace('.', ',');
const fv = x => x == null ? '' : String(x).replace('.', ',');
const sg = x => (x > 0 ? '+' : x < 0 ? '−' : '±') + r1(Math.abs(x)).toFixed(1).replace('.', ',');
const pnum = v => { v = String(v ?? '').trim().replace(',', '.'); if (v === '') return null; const n = Number(v); return isFinite(n) && n >= 0 && n <= 10 ? Math.round(n*10)/10 : null; };
const today = () => { const d = new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const pd = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], m[2]-1, +m[3]) : null; };
const fdate = s => { const d = pd(s); return d ? d.toLocaleDateString('tr-TR', {day:'numeric',month:'short',year:'numeric'}) : ''; };
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
const tier = o => o == null ? '#cfc6bc' : o >= 8.5 ? '#ffd23f' : o >= 7 ? '#e6e6e6' : '#dc9a68';
const heat = v => v == null ? '' : v >= 9 ? '#e4472d' : v >= 8 ? '#f6c343' : v >= 6.5 ? '#0b7a75' : '#b9a797';
const cut = (s, n) => s.length > n ? s.slice(0, n-1) + '…' : s;
const decade = y => { y = parseInt(y); return y > 1900 ? Math.floor(y/10)*10 : null; };

/* ---- model ---- */
const legacy = t => { const v = C.map(([k]) => num(t[k])); return v.every(x => x != null) ? Math.round(avg(v) * 10) / 10 : null; };
const tOvr = t => 'score' in t ? num(t.score) : legacy(t);
const trackPart = a => { let s = 0, w = 0; for (const t of a.tracks || []) { const v = tOvr(t); if (v == null) continue; const k = a.weak && t.name === a.weak ? WEAK_W : 1; s += v * k; w += k; } return w ? s / w : null; };
const albumPart = a => { const v = AC.map(([k]) => num(a[k])); return v.every(x => x != null) ? avg(v) : null; };
const aOvr = a => { const tp = trackPart(a), ap = albumPart(a); return tp != null && ap != null ? (9 * tp + ap) / 10 : null; }; /* = %90 şarkı + %10 albüm */
/* kaydetmeden önce: score alanı olmayan eski şarkılara eski ortalamayı yaz (eski puanlar kalır) */
const materialize = a => { for (const t of a.tracks || []) if (!('score' in t)) t.score = legacy(t); return a; };
/* ortak albümler: "Ufo361 & Ezhel" → iki sanatçı. a.artists varsa o kullanılır */
const artistsOf = a => (Array.isArray(a.artists) && a.artists.length ? a.artists : String(a.artist || '').split(/\s+(?:x|feat\.?|ft\.?|with)\s+|\s*&\s*|\s*,\s*(?!the\s)/i)).map(s => String(s).trim()).filter(Boolean);
const akey = n => String(n).toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
const byListen = (a, b) => (b.listenedAt || '').localeCompare(a.listenedAt || '') || (b.createdAt || 0) - (a.createdAt || 0);
function artistIndex() {
  const m = new Map();
  for (const a of S.albums) for (const n of artistsOf(a)) {
    const k = akey(n); if (!m.has(k)) m.set(k, {key:k, name:n, albums:[]}); m.get(k).albums.push(a);
  }
  for (const r of m.values()) { const o = r.albums.map(aOvr).filter(x => x != null); r.ovr = avg(o); r.rated = o.length; }
  return [...m.values()];
}

/* ---- görseller ---- */
const coverOk = u => /^https:\/\/(coverartarchive\.org|archive\.org|[\w.-]+\.archive\.org|[\w.-]+\.dzcdn\.net)\//.test(String(u || ''));
function sleeve(a) { const art = drawSleeve(a); return coverOk(a.coverUrl) ? `<div class="cv">${art}<img src="${esc(a.coverUrl)}" alt="${esc(a.title)} kapağı" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></div>` : art; }
function drawSleeve(a) {
  const h = hash((a.artist||'')+'|'+(a.title||'')); const [bg,fg] = PAL[h%PAL.length]; const [b2] = PAL[(h>>>4)%PAL.length]; const p = (h>>>8)%4; const c2 = b2 === bg ? fg : b2; let art = '';
  if (p === 0) art = [44,36,28,20].map((r,i) => `<circle cx="50" cy="44" r="${r}" fill="none" stroke="${fg}" stroke-width="${i?1.2:3}" opacity="${i?.55:.9}"/>`).join('') + `<circle cx="50" cy="44" r="9" fill="${c2}"/><circle cx="50" cy="44" r="1.6" fill="${bg}"/>`;
  else if (p === 1) art = [0,1,2,3,4,5].map(i => `<rect x="0" y="${8+i*9}" width="100" height="4.5" fill="${i%2?fg:c2}" opacity="${i%2?.9:.8}"/>`).join('');
  else if (p === 2) art = `<circle cx="50" cy="62" r="34" fill="${c2}"/>` + [...Array(9)].map((_,i) => { const t = Math.PI*(i/8); return `<line x1="50" y1="62" x2="${50-46*Math.cos(t)}" y2="${62-46*Math.sin(t)}" stroke="${fg}" stroke-width="1.4" opacity=".6"/>`; }).join('');
  else art = [...Array(25)].map((_,i) => `<circle cx="${14+(i%5)*18}" cy="${10+Math.floor(i/5)*12}" r="${2+((h>>>(i%16))&3)}" fill="${fg}" opacity=".75"/>`).join('');
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${esc(a.title)}"><rect width="100" height="100" fill="${bg}"/>${art}<rect y="78" width="100" height="22" fill="${bg}" opacity=".9"/><text x="6" y="88" font-family="Archivo,sans-serif" font-weight="800" font-stretch="125%" font-size="7" fill="${fg}">${esc(cut((a.title||'').toUpperCase(),20))}</text><text x="6" y="96" font-family="Archivo,sans-serif" font-weight="600" font-size="5.5" fill="${fg}" opacity=".85">${esc(cut(a.artist||'',30))}</text></svg>`;
}
const labelColor = a => PAL[hash((a.artist||'')+'|'+(a.title||''))%PAL.length][0];
const stk = o => `<div class="stk" style="background:${tier(o)}"><span>${o == null ? '?' : f1(o)}</span><small>OVR</small></div>`;
const rec = a => `<div class="rec"><div class="disc" style="--lab:${labelColor(a)}"></div><div class="slv">${sleeve(a)}</div>${stk(aOvr(a))}</div>`;
const rows = (L, max) => L.map(([l,v,c,hi]) => `<div class="row${hi?' hi':''}"><span title="${esc(l)}">${esc(l)}</span><div class="tr"><i style="width:${max ? Math.max(2, v/max*100) : 0}%"></i></div><b>${c}</b></div>`).join('') || '<p class="tiny">Henüz veri yok.</p>';

/* ---- görünümler ---- */
const V = {};
const register = (name, view) => { V[name] = view; };
function route() {
  const h = location.hash.slice(1); S.view = V[h] ? h : 'arsiv';
  document.querySelectorAll('.view').forEach(el => el.classList.toggle('hide', el.id !== 'v-' + S.view));
  document.querySelectorAll('#tabs a').forEach(a => a.dataset.v === S.view ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'));
  V[S.view]?.render();
}
function renderHeader() {
  const A = S.albums, tr = A.reduce((n,a) => n + (a.tracks||[]).length, 0), ov = avg(A.map(aOvr).filter(x => x != null));
  $('nums').innerHTML = `<span><b>${A.length}</b>albüm</span><span><b>${artistIndex().length}</b>sanatçı</span><span><b>${tr}</b>şarkı</span><span><b>${f1(ov)}</b>ortalama OVR</span>`;
  const a = A.slice().sort(byListen)[0];
  $('now').innerHTML = a ? `<button class="now" type="button" data-id="${esc(a.id)}" aria-label="Son dinlenen albümü aç: ${esc(a.title)}">${rec(a)}<div><em>Son dinlenen</em><h2>${esc(a.title)}</h2><p><b>${esc(a.artist)}</b>${a.year?' · '+esc(a.year):''}</p><p>${a.listenedAt ? esc(fdate(a.listenedAt)) : ''}</p>${a.note ? `<q>${esc(a.note)}</q>` : ''}</div></button>` : `<div class="now0">${rec({title:'İlk plağın', artist:'Seni bekliyor', tracks:[]})}<p><b>Rafın şimdilik boş.</b><br>"Albüm ekle"ye bas, albümün adını ve şarkılarını yaz.</p></div>`;
}
function renderAll() { renderHeader(); V[S.view]?.render(); }

/* ---- dışa aktarma ---- */
const stamp = () => today();
function exportJSON() { return JSON.stringify({app:'plak-arsivi', version:3, exportedAt:new Date().toString(), albums:S.albums}, null, 2); }
function exportCSV() {
  const q = v => { v = v == null ? '' : String(v); return /[",;\n]/.test(v) ? '"' + v.replace(/"/g,'""') + '"' : v; };
  const H = ['Sanatçı','Albüm','Çıkış yılı','Tür','Dinlendi','Beklenti','Albüm OVR','Şarkı ortalaması','Harmoni','Konsept','Görsel','#','Şarkı','Şarkı puanı','Favori','En zayıf','Not'];
  const L = [H.join(';')];
  for (const a of S.albums.slice().sort(byListen)) (a.tracks||[]).forEach((t,i) => L.push([a.artist,a.title,a.year,a.genre,a.listenedAt,fv(num(a.expect)),f1(aOvr(a)),f1(trackPart(a)),fv(num(a.harmoni)),fv(num(a.konsept)),fv(num(a.gorsel)),i+1,t.name,fv(tOvr(t)),a.fav===t.name?'evet':'',a.weak===t.name?'evet':'',i===0?a.note:''].map(q).join(';')));
  return '\ufeff' + L.join('\n');
}
function download(kind) {
  const m = $('exMsg');
  try {
    const data = kind === 'json' ? exportJSON() : exportCSV();
    const url = URL.createObjectURL(new Blob([data], {type:kind === 'json' ? 'application/json' : 'text/csv;charset=utf-8'}));
    const el = document.createElement('a'); el.href = url; el.download = `plak-arsivi-${stamp()}.${kind}`; document.body.append(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    m.textContent = `${S.albums.length} albüm ${kind.toUpperCase()} olarak indirildi.`;
  } catch (e) { m.textContent = 'İndirme yapılamadı.'; }
}

/* ---- depolama: Supabase ----
   Tablo "albums": (user_id, id) birincil anahtar, data jsonb = albüm belgesi.
   Satır düzeyi güvenlik (RLS): herkes sadece kendi satırlarını okur ve yazar; bunu veritabanı uygular. */
const store = {mode:null, sb:null, user:null, onChange:null};
async function load() {
  const {data, error} = await store.sb.from('albums').select('id,data');
  if (error) throw error;
  S.albums = data.map(r => ({...r.data, id:r.id})); S.loaded = true; store.onChange?.();
}
let chain = Promise.resolve();
async function putNow(a) {
  const {error} = await store.sb.from('albums').upsert({user_id:store.user.id, id:a.id, data:a, updated_at:new Date().toISOString()}, {onConflict:'user_id,id'});
  if (error) throw error;
  const L = S.albums.filter(x => x.id !== a.id); L.push(a); S.albums = L; store.onChange?.();
}
async function delNow(id) {
  const {error} = await store.sb.from('albums').delete().eq('id', id);
  if (error) throw error;
  S.albums = S.albums.filter(x => x.id !== id); store.onChange?.();
}
const put = a => (chain = chain.then(() => putNow(a)));
const del = id => (chain = chain.then(() => delNow(id)));
/* yedekten geri yükleme: aynı id varsa yedektekiyle değiştirir, olmayanları ekler, hiçbirini silmez */
async function importAlbums(list) {
  let n = 0;
  for (const a of list) { if (!a || typeof a !== 'object' || !a.id || !/^[\w.~:@+-]{1,120}$/.test(a.id) || !Array.isArray(a.tracks)) continue; await put(JSON.parse(JSON.stringify(a))); n++; }
  return n;
}
return {store, load, del, importAlbums, $, C, AC, WEAK_W, TRACK_W, legacy, trackPart, albumPart, materialize, S, esc, num, avg, f1, fv, sg, pnum, today, pd, fdate, tier, heat, cut, decade, tOvr, aOvr, artistsOf, akey, artistIndex, byListen, sleeve, stk, rec, rows, register, route, renderAll, renderHeader, download, exportJSON, exportCSV, put};
})();
