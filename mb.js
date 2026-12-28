/* MusicBrainz ile albüm arama (ücretsiz, anahtarsız). Kapaklar Cover Art Archive'dan.
   İstekler /api/mb aracısından geçer: tarayıcı User-Agent gönderemediği için MusicBrainz
   doğrudan gelen istekleri sık sık reddeder. Aracı kendini tanıtır ve sonuçları önbelleğe alır.
   MusicBrainz saniyede bir istek ister: istekler sıraya alınır. */
(() => {
'use strict';
const {$, esc} = P;
let last = 0, picked = null;
const wait = ms => new Promise(r => setTimeout(r, ms));
/* MusicBrainz yoğunken 503 döner: en fazla 4 deneme, giderek uzayan beklemelerle */
async function mb(path, tries = 0) {
  const gap = Date.now() - last; if (gap < 1100) await wait(1100 - gap); last = Date.now();
  const r = await fetch('/api/mb?p=' + encodeURIComponent(path), {headers:{Accept:'application/json'}});
  if ((r.status === 503 || r.status === 429) && tries < 3) { st(tries ? 'MusicBrainz yoğun, tekrar deneniyor…' : $('st').textContent); await wait(1500 * (tries + 1)); return mb(path, tries + 1); }
  if (r.status === 503 || r.status === 429) throw Object.assign(new Error('busy'), {busy:true});
  if (!r.ok) throw new Error('MusicBrainz ' + r.status);
  return r.json();
}
const credit = ac => (ac || []).map(c => (c.name || c.artist?.name || '') + (c.joinphrase || '')).join('').trim();
const q = s => '"' + s.replace(/["\\]/g, ' ').trim() + '"';
function buildQuery(text) {
  const m = text.split(/\s+[–—-]\s+/);
  const base = m.length >= 2 ? `artist:${q(m[0])} AND releasegroup:${q(m.slice(1).join(' - '))}` : text.replace(/[":\\()[\]{}^~*?!+&|\/]/g, ' ');
  return base + ' AND primarytype:(album OR ep)';
}
const st = (t, err) => { const el = $('st'); el.textContent = t; el.style.color = err ? 'var(--red)' : ''; };

async function search() {
  const text = $('aq').value.trim(); if (!text) return;
  const b = $('aFind'); b.disabled = true; st('Aranıyor…'); $('aRes').innerHTML = '';
  try {
    const j = await mb('release-group/?limit=8&query=' + encodeURIComponent(buildQuery(text)));
    const L = (j['release-groups'] || []).filter(g => g.score == null || g.score >= 40);
    if (!L.length) { st('Bulunamadı. "Sanatçı - Albüm" şeklinde yazmayı dene ya da bilgileri aşağıya kendin yaz.'); return; }
    st('Doğru albümü seç:');
    $('aRes').innerHTML = L.map(g => `<li><button type="button" data-g="${esc(g.id)}"><span class="th"><img src="https://coverartarchive.org/release-group/${esc(g.id)}/front-250" alt="" loading="lazy" onerror="this.remove()"></span><span><b>${esc(g.title)}</b><small>${esc(credit(g['artist-credit']))}${g['first-release-date'] ? ' · ' + esc(g['first-release-date'].slice(0, 4)) : ''}${g['primary-type'] ? ' · ' + esc(g['primary-type']) : ''}</small></span></button></li>`).join('');
  } catch (e) { st(e.busy ? 'MusicBrainz şu an çok yoğun. Birkaç saniye sonra tekrar "Ara"ya bas.' : 'Arama şu an çalışmadı. Bilgileri aşağıya kendin yazabilirsin.', true); }
  finally { b.disabled = false; }
}
async function pick(id) {
  st('Şarkı listesi alınıyor…');
  try {
    const g = await mb(`release-group/${encodeURIComponent(id)}?inc=genres+artist-credits`);
    const rj = await mb(`release?release-group=${encodeURIComponent(id)}&status=official&inc=recordings+media&limit=25`);
    const rel = (rj.releases || []).filter(r => (r.media || []).some(m => (m.tracks || []).length))
      .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || (a.media || []).reduce((n, m) => n + (m['track-count'] || 0), 0) - (b.media || []).reduce((n, m) => n + (m['track-count'] || 0), 0))[0];
    const tracks = rel ? rel.media.flatMap(m => (m.tracks || []).map(t => t.title || t.recording?.title || '')).filter(Boolean) : [];
    const genre = (g.genres || []).sort((a, b) => (b.count || 0) - (a.count || 0))[0]?.name || '';
    $('aArt').value = credit(g['artist-credit']); $('aTit').value = g.title || '';
    $('aYr').value = (g['first-release-date'] || '').slice(0, 4);
    if (genre) $('aGen').value = genre.replace(/(^|\s|-)\p{L}/gu, c => c.toLocaleUpperCase('tr'));
    $('aTr').value = tracks.join('\n');
    picked = {id, coverUrl:`https://coverartarchive.org/release-group/${id}/front-500`, mbid:id};
    $('aRes').innerHTML = '';
    st(tracks.length ? `${tracks.length} şarkı geldi. Kontrol edip arşive ekle.` : 'Bu albümün şarkı listesi MusicBrainz\'de yok, aşağıya kendin yaz.');
  } catch (e) { st(e.busy ? 'MusicBrainz şu an çok yoğun. Birkaç saniye sonra albüme tekrar tıkla.' : 'Şarkı listesi alınamadı. Bilgileri kendin yazabilirsin.', true); }
}
$('aFind').addEventListener('click', search);
$('aq').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); search(); } });
$('aRes').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) pick(b.dataset.g); });
P.mbPicked = () => picked;
P.mbReset = () => { picked = null; $('aRes').innerHTML = ''; st(''); };
})();
