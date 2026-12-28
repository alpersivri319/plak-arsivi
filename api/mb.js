// MusicBrainz aracısı: tarayıcı User-Agent başlığını değiştiremediği için MusicBrainz
// bu istekleri sık sık 503 ile reddediyor. Bu fonksiyon isteği uygulamayı tanıtan bir
// User-Agent ile iletir ve sonucu önbellekte tutar. Sadece albüm aramasında kullanılan
// üç tür isteğe izin verir.
const UA = 'PlakArsivi/1.0 ( https://plak-arsivi-mu.vercel.app )';
const OK = [
  /^release-group\/\?limit=\d{1,2}&query=[^&]{1,400}$/,
  /^release-group\/[0-9a-f-]{36}\?inc=genres\+artist-credits$/,
  /^release\?release-group=[0-9a-f-]{36}&status=official&inc=recordings\+media&limit=\d{1,2}$/,
];
module.exports = async (req, res) => {
  const p = String(req.query.p || '');
  if (!OK.some(r => r.test(p))) { res.status(400).json({error: 'bad path'}); return; }
  try {
    const r = await fetch('https://musicbrainz.org/ws/2/' + p + '&fmt=json', {headers: {'User-Agent': UA, Accept: 'application/json'}});
    const body = await r.text();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (r.ok) res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    else res.setHeader('Cache-Control', 'no-store');
    res.status(r.status).send(body);
  } catch (e) {
    res.status(502).json({error: 'upstream'});
  }
};
