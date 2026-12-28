/* Deezer ile albüm arama (ücretsiz, anahtarsız). Şarkı listesi, çıkış yılı, tür ve kapak gelir.
   Deezer tarayıcıya doğrudan JSON vermediği için JSONP (script etiketi) ile çağrılır.
   Sınır kullanıcının kendi IP'sine uygulanır ve geniştir (5 saniyede 50 istek). */
(() => {
'use strict';
const {$, esc} = P;
const API = 'https://api.deezer.com/';
let picked = null, seq = 0;
function dz(path) {
  return new Promise((res, rej) => {
    const cb = '__dz' + Date.now().toString(36) + (seq++);
    const s = document.createElement('script');
    const done = () => { clearTimeout(t); delete window[cb]; s.remove(); };
    const t = setTimeout(() => { done(); rej(new Error('timeout')); }, 10000);
    window[cb] = d => { done(); d && d.error ? rej(Object.assign(new Error(d.error.message || 'deezer'), {busy:d.error.code === 4})) : res(d); };
    s.onerror = () => { done(); rej(new Error('network')); };
    s.src = API + path + (path.includes('?') ? '&' : '?') + 'output=jsonp&callback=' + cb;
    document.head.append(s);
  });
}
const st = (t, err) => { const el = $('st'); el.textContent = t; el.style.color = err ? 'var(--red)' : ''; };
const httpsOnly = u => /^https:\/\/[\w.-]+\.dzcdn\.net\//.test(String(u || '')) ? String(u) : '';
const TYPE = {album:'Albüm', ep:'EP', single:'Single', compile:'Derleme'};

async function search() {
  const text = $('aq').value.trim().replace(/\s+[–—-]\s+/g, ' '); if (!text) return;
  const b = $('aFind'); b.disabled = true; st('Aranıyor…'); $('aRes').innerHTML = '';
  try {
    const d = await dz('search/album?limit=10&q=' + encodeURIComponent(text));
    const L = (d.data || []).filter(a => a && a.id && a.title);
    if (!L.length) { st('Bulunamadı. Sanatçı ve albüm adını kontrol et ya da bilgileri aşağıya kendin yaz.'); return; }
    st('Doğru albümü seç:');
    $('aRes').innerHTML = L.map(a => `<li><button type="button" data-g="${esc(a.id)}"><span class="th">${httpsOnly(a.cover_medium) ? `<img src="${esc(httpsOnly(a.cover_medium))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span><span><b>${esc(a.title)}</b><small>${esc(a.artist?.name || '')} · ${esc(TYPE[a.record_type] || 'Albüm')} · ${esc(a.nb_tracks || '?')} şarkı</small></span></button></li>`).join('');
  } catch (e) { st('Arama şu an çalışmadı. Birkaç saniye sonra tekrar dene ya da bilgileri aşağıya kendin yaz.', true); }
  finally { b.disabled = false; }
}
async function pick(id) {
  if (!/^\d{1,15}$/.test(String(id))) return;
  st('Şarkı listesi alınıyor…');
  try {
    const a = await dz('album/' + id);
    let tracks = (a.tracks?.data || []);
    if (a.nb_tracks && tracks.length < a.nb_tracks) { const t = await dz(`album/${id}/tracks?limit=300`); tracks = t.data || tracks; }
    const names = tracks.map(t => t.title || t.title_short || '').filter(Boolean);
    $('aArt').value = a.artist?.name || ''; $('aTit').value = a.title || '';
    $('aYr').value = String(a.release_date || '').slice(0, 4);
    const g = a.genres?.data?.[0]?.name || ''; if (g) $('aGen').value = g;
    $('aTr').value = names.join('\n');
    const cover = httpsOnly(a.cover_xl) || httpsOnly(a.cover_big) || '';
    picked = {coverUrl:cover, deezerId:String(id)};
    $('aRes').innerHTML = '';
    st(names.length ? `${names.length} şarkı geldi. Kontrol edip arşive ekle.` : 'Bu albümün şarkı listesi gelmedi, aşağıya kendin yaz.');
  } catch (e) { st('Şarkı listesi alınamadı. Bilgileri kendin yazabilirsin.', true); }
}
$('aFind').addEventListener('click', search);
$('aq').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); search(); } });
$('aRes').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) pick(b.dataset.g); });
P.mbPicked = () => picked;
P.mbReset = () => { picked = null; $('aRes').innerHTML = ''; st(''); };
})();
