/* Arşiv: raf, filtreler, albüm penceresi (puanlama), albüm ekleme, kapak */
(() => {
'use strict';
const {$, AC, S, esc, num, avg, f1, fv, sg, pnum, today, fdate, decade, tOvr, aOvr, trackPart, albumPart, materialize, heat, sleeve, stk, rec, register, renderAll, put} = P;

/* ---- raf ---- */
function opts(sel, vals, first, lab) { const cur = sel.value; sel.innerHTML = `<option value="">${first}</option>` + vals.map(v => `<option value="${esc(v)}">${esc(lab ? lab(v) : v)}</option>`).join(''); if (vals.map(String).includes(cur)) sel.value = cur; }
function filtered() {
  const q = $('fq').value.trim().toLocaleLowerCase('tr'), g = $('fg').value, d = $('fd').value, s = $('fs').value;
  const L = S.albums.filter(a => (!q || (a.artist+' '+a.title).toLocaleLowerCase('tr').includes(q)) && (!g || a.genre === g) && (!d || String(decade(a.year)) === d));
  const o = a => aOvr(a) ?? -1, y = a => parseInt(a.year) || 0;
  const F = {date:P.byListen, dateA:(a,b) => P.byListen(b,a), ovr:(a,b) => o(b)-o(a), ovrA:(a,b) => o(a)-o(b), year:(a,b) => y(b)-y(a), yearA:(a,b) => y(a)-y(b), az:(a,b) => (a.title||'').localeCompare(b.title||'','tr')};
  return L.sort(F[s] || F.date);
}
function render() {
  const A = S.albums, gens = [...new Set(A.map(a => a.genre).filter(Boolean))].sort((a,b) => a.localeCompare(b,'tr'));
  opts($('fg'), gens, 'Tüm türler'); opts($('fd'), [...new Set(A.map(a => decade(a.year)).filter(Boolean))].sort((a,b) => b-a), 'Tüm yıllar', d => d + "'ler");
  $('genres').innerHTML = gens.map(g => `<option value="${esc(g)}">`).join('');
  renderGrid();
}
function renderGrid() {
  const L = filtered();
  $('cnt').textContent = L.length === S.albums.length ? `${L.length} albüm` : `${L.length} / ${S.albums.length} albüm`;
  $('msg').classList.toggle('hide', !!L.length || !S.loaded);
  if (!S.loaded) { $('msg').classList.remove('hide'); }
  else if (!L.length && S.albums.length) $('msg').textContent = 'Bu filtreye uyan albüm yok.';
  else if (!L.length) $('msg').innerHTML = `<div class="welcome"><h3>Arşivine hoş geldin</h3><ol><li>Bir albüm dinle, yukarıdan <b>Albüm ekle</b>. Dinlemeden önce sence kaç alacağını da yaz.</li><li>Her şarkıya 10 üzerinden tek puan ver. En zayıf şarkıyı işaretlersen ortalamada %60 ağırlıkla sayılır.</li><li>Albüme <b>harmoni, konsept ve görsel</b> puanı ver. OVR'ın %90'ı şarkılardan, %10'u bu üç puandan gelir.</li></ol><p class="tiny">Arşivin sadece sana açık. Bu linki paylaştığın kişiler kendi ayrı arşivlerini tutar.</p></div>`;
  $('grid').innerHTML = L.map(a => `<button class="alb" type="button" data-id="${esc(a.id)}">${rec(a)}<h3>${esc(a.title)}</h3><p>${esc(a.artist)}${a.year?' · '+esc(a.year):''}${a.genre?' · '+esc(a.genre):''}</p><p>${a.listenedAt ? 'Dinlendi: ' + esc(fdate(a.listenedAt)) : ''}</p>${aOvr(a) == null && trackPart(a) != null ? `<p class="wait">Şarkılar ${f1(trackPart(a))} · albüm puanı bekliyor</p>` : ''}</button>`).join('');
}
['fq','fg','fd','fs'].forEach(i => $(i).addEventListener('input', renderGrid));
register('arsiv', {render});

/* ---- albüm penceresi ---- */
function openAlbum(id) { const a = S.albums.find(x => x.id === id); if (!a) return; S.cur = structuredClone(a); S.cur.tracks = S.cur.tracks || []; S.edit = false; S.del = false; drawDetail(); $('dlg').showModal(); }
/* OVR'ın nereden geldiğini gösteren satır */
function breakdown(a) {
  const tp = trackPart(a), ap = albumPart(a);
  const miss = AC.filter(([k]) => num(a[k]) == null).map(([, l]) => l);
  return `<span>Şarkılar<b>${f1(tp)}</b><small>%90</small></span><span>Albüm<b>${f1(ap)}</b><small>%10</small></span>${miss.length && tp != null ? `<em class="miss">${miss.join(', ')} puanı girilince OVR çıkacak.</em>` : ''}`;
}
function head() { const a = S.cur, o = aOvr(a), n = a.tracks.filter(t => tOvr(t) != null).length;
  return `<div class="dh"><div class="slv">${sleeve(a)}</div><div><h2>${esc(a.title)}</h2><p><b>${esc(a.artist)}</b>${a.year?' · '+esc(a.year):''}${a.genre?' · '+esc(a.genre):''}</p><p>${a.listenedAt ? 'Dinlendi: ' + esc(fdate(a.listenedAt)) : ''}</p>${num(a.expect) != null ? `<p><b>Beklenti ${f1(a.expect)}</b>${o != null ? ` → gerçek ${f1(o)} <b>(${sg(o - a.expect)})</b>` : ''}</p>` : ''}<p class="tiny" style="color:#1f1410;opacity:.75">${n}/${a.tracks.length} şarkı puanlandı</p></div>${stk(o)}</div>`; }
const scoreBox = (attrs, v, label) => `<input data-live ${attrs} type="text" inputmode="decimal" autocomplete="off" value="${fv(num(v))}" style="--tc:${heat(num(v)) || 'var(--line)'}" aria-label="${esc(label)}">`;
const scoreVal = v => `<span class="sval" style="--tc:${heat(num(v)) || 'var(--line)'}">${f1(num(v))}</span>`;
function drawDetail() {
  const a = S.cur, ow = S.owner;
  let h = `<button class="x" type="button" data-act="close" aria-label="Kapat">×</button><div id="dhd">${head()}</div><div class="db"><div class="crit" id="crit">${breakdown(a)}</div>`;
  if (S.edit) {
    h += `<label class="tiny">Her satıra bir şarkı. Adı aynı kalan şarkıların puanları korunur.</label><textarea id="eTr" style="width:100%;min-height:220px;margin-top:6px">${esc(a.tracks.map(t => t.name).join('\n'))}</textarea><div class="acts"><button class="pri" type="button" data-act="saveList">Listeyi kaydet</button><button type="button" data-act="cancel">Vazgeç</button></div>`;
  } else {
    h += `<div class="ab"><h3>Albüm puanı <small>OVR'ın %10'u</small></h3><div class="abg">${AC.map(([k, l]) => `<label class="v"><small>${l}</small>${ow ? scoreBox(`data-a="${k}"`, a[k], l) : scoreVal(a[k])}</label>`).join('')}</div></div>`;
    h += `<h3 class="sh">Şarkılar <small>OVR'ın %90'ı${a.weak ? ' · en zayıf şarkı %60 ağırlıkla sayılır' : ''}</small></h3>`;
    h += a.tracks.map((t, i) => `<div class="trk${a.weak && a.weak === t.name ? ' wk' : ''}"><span class="n">${i+1}</span><span class="t">${esc(t.name)}${a.fav && a.fav === t.name ? ' <em class="tag fav">Favori</em>' : ''}${a.weak && a.weak === t.name ? ' <em class="tag weak">En zayıf · %60</em>' : ''}</span><span class="v">${ow ? scoreBox(`data-i="${i}"`, tOvr(t), t.name + ' puanı') : scoreVal(tOvr(t))}</span></div>`).join('') || '<p class="tiny">Bu albümde şarkı yok.</p>';
    if (ow) {
      h += `<div class="meta"><label>Dinlediğim gün<input data-live data-f="listenedAt" type="date" value="${esc(a.listenedAt||'')}"></label><label>Tür<input data-live data-f="genre" list="genres" value="${esc(a.genre||'')}"></label><label>Çıkış yılı<input data-live data-f="year" inputmode="numeric" value="${esc(a.year||'')}"></label><label>Beklenti puanı<input data-live data-f="expect" inputmode="decimal" autocomplete="off" value="${fv(num(a.expect))}"></label></div>`;
      const so = sel => '<option value="">Seçilmedi</option>' + a.tracks.map(t => `<option${sel === t.name ? ' selected' : ''} value="${esc(t.name)}">${esc(t.name)}</option>`).join('');
      h += `<div class="meta"><label>Favori şarkı<select data-live data-f="fav">${so(a.fav)}</select></label><label>En zayıf şarkı<select data-live data-f="weak">${so(a.weak)}</select></label></div>`;
      h += `<label class="note tiny" style="display:block">Notlarım<textarea data-live data-f="note" placeholder="Albüm hakkında düşüncelerin">${esc(a.note||'')}</textarea></label>`;
      h += `<p class="tiny" id="sv">Puanlar 0 ile 10 arasında, 6,4 gibi ondalıklı da olabilir. Yazdıkça kaydedilir.${S.assets ? ' Kapak için resmi bu pencereye yapıştırabilirsin de.' : ''}</p><div class="acts">${S.assets ? `<button type="button" data-act="cover">${a.cover ? 'Kapağı değiştir' : 'Kapak ekle'}</button>` : ''}<button type="button" data-act="edit">Şarkı listesini düzenle</button><button type="button" data-act="cmp">Karşılaştır</button><button type="button" class="danger" data-act="del">${S.del ? 'Emin misin? Sil' : 'Albümü sil'}</button></div>`;
    } else { if (a.note) h += `<p class="note">${esc(a.note)}</p>`; if (trackPart(a) != null) h += `<div class="acts"><button type="button" data-act="cmp">Başka bir albümle karşılaştır</button></div>`; }
  }
  $('dbody').innerHTML = h + '</div>';
}
function refreshHead() { $('dhd').innerHTML = head(); $('crit').innerHTML = breakdown(S.cur); }
let tm = null;
const flush = () => { const a = materialize(structuredClone(S.cur)); a.updatedAt = Date.now(); return put(a); };
function save() { clearTimeout(tm); const sv = $('sv'); if (sv) sv.textContent = 'Kaydediliyor…';
  tm = setTimeout(() => { tm = null; flush().then(() => { const s = $('sv'); if (s) s.textContent = 'Kaydedildi.'; }).catch(e => { const s = $('sv'); if (s) s.textContent = 'Kaydedilemedi: ' + (e && e.message || 'hata'); }); }, 600); }
/* 0–10 arası, tek ondalık; yazılırken "6," gibi yarım değerleri bekler. undefined = geçersiz */
function readScore(t) { const raw = t.value.trim().replace(',', '.'); if (raw.endsWith('.')) return undefined; const v = pnum(raw); const bad = raw !== '' && v == null; t.classList.toggle('bad', bad); if (bad) return undefined; t.style.setProperty('--tc', heat(v) || 'var(--line)'); return v; }
$('dbody').addEventListener('input', e => { const t = e.target; if (!S.owner || !S.cur) return;
  if (t.dataset.i != null) { const v = readScore(t); if (v === undefined) return; S.cur.tracks[+t.dataset.i].score = v; refreshHead(); save(); }
  else if (t.dataset.a) { const v = readScore(t); if (v === undefined) return; S.cur[t.dataset.a] = v; refreshHead(); save(); }
  else if (t.dataset.f === 'expect') { const v = readScore(t); if (v === undefined) return; S.cur.expect = v; refreshHead(); save(); }
  else if (t.dataset.f === 'fav' || t.dataset.f === 'weak') { const k = t.dataset.f, o = k === 'fav' ? 'weak' : 'fav'; S.cur[k] = t.value; if (t.value && S.cur[o] === t.value) S.cur[o] = ''; drawDetail(); save(); }
  else if (t.dataset.f) { S.cur[t.dataset.f] = t.dataset.f === 'year' ? t.value.replace(/\D/g, '').slice(0,4) : t.value; save(); }
});
$('dbody').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
  if (act === 'close') $('dlg').close();
  else if (act === 'cover') $('cvf').click();
  else if (act === 'cmp') { const id = S.cur.id; $('dlg').close(); P.compareWith(id); }
  else if (act === 'edit') { S.edit = true; drawDetail(); }
  else if (act === 'cancel') { S.edit = false; drawDetail(); }
  else if (act === 'saveList') { const names = $('eTr').value.split('\n').map(s => s.replace(/^\s*\d+[.)-]?\s+/, '').trim()).filter(Boolean); const old = S.cur.tracks; S.cur.tracks = names.map(n => { const m = old.find(t => t.name === n); return m ? {...m, name:n} : {name:n, score:null}; }); S.edit = false; drawDetail(); save(); }
  else if (act === 'del') { if (!S.del) { S.del = true; b.textContent = 'Emin misin? Sil'; return; } const id = S.cur.id; clearTimeout(tm); tm = null; S.cur = null; $('dlg').close(); P.del(id).catch(() => {}); }
});
$('dlg').addEventListener('close', () => { if (tm && S.cur) { clearTimeout(tm); tm = null; flush().catch(() => {}); } S.cur = null; renderAll(); });

async function setCover(file) { if (!file || !S.assets || !S.cur || !/^image\//.test(file.type)) return; const sv = $('sv'); if (sv) sv.textContent = 'Kapak yükleniyor…';
  try { const bm = await createImageBitmap(file); const k = Math.min(1, 800 / Math.max(bm.width, bm.height)); const c = document.createElement('canvas'); c.width = Math.round(bm.width*k); c.height = Math.round(bm.height*k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)); const up = await S.assets.upload(blob || file); if (!S.cur) return; S.cur.cover = up.id; drawDetail(); save(); }
  catch (e) { const s = $('sv'); if (s) s.textContent = 'Kapak yüklenemedi: ' + (e && e.message || 'hata'); } }
$('cvf').addEventListener('change', e => { setCover(e.target.files[0]); e.target.value = ''; });
$('dlg').addEventListener('paste', e => { if (!S.owner || S.edit) return; const f = [...(e.clipboardData?.files || [])].find(f => /^image\//.test(f.type)); if (f) { e.preventDefault(); setCover(f); } });
document.addEventListener('click', e => { const b = e.target.closest('.alb,.now,[data-open]'); if (b) openAlbum(b.dataset.id || b.dataset.open); });

/* ---- albüm ekleme ---- */
$('addBtn').addEventListener('click', () => { $('addF').reset(); P.mbReset?.(); $('aDate').value = today(); $('add').showModal(); $('aq').focus(); });
$('addX').addEventListener('click', () => $('add').close());
$('addF').addEventListener('submit', async e => { e.preventDefault(); if (!P.store.user) return;
  const names = $('aTr').value.split('\n').map(s => s.replace(/^\s*\d+[.)-]?\s+/, '').trim()).filter(Boolean);
  const a = {id:'a' + Date.now().toString(36) + Math.random().toString(36).slice(2,6), artist:$('aArt').value.trim(), title:$('aTit').value.trim(), year:$('aYr').value.replace(/\D/g,'').slice(0,4), genre:$('aGen').value.trim(), listenedAt:$('aDate').value || today(), expect:pnum($('aExp').value), fav:'', weak:'', note:'', harmoni:null, konsept:null, gorsel:null, tracks:names.map(n => ({name:n, score:null})), createdAt:Date.now()};
  const mp = P.mbPicked?.(); if (mp && mp.coverUrl) a.coverUrl = mp.coverUrl; if (mp && mp.deezerId) a.deezerId = mp.deezerId;
  try { await put(a); $('add').close(); $('addF').reset(); if (!S.albums.find(x => x.id === a.id)) S.albums.push(a); openAlbum(a.id); } catch (err) { $('st').textContent = 'Kaydedilemedi: ' + (err && err.message || 'hata'); }
});

addEventListener('claude:export', e => e.detail.setRows('#grid', filtered().map(a => ({'Albüm':a.title,'Sanatçı':a.artist,'Yıl':a.year||'','Tür':a.genre||'','Dinlendi':a.listenedAt||'','OVR':f1(aOvr(a)),'Şarkı ortalaması':f1(trackPart(a)),'Harmoni':fv(num(a.harmoni)),'Konsept':fv(num(a.konsept)),'Görsel':fv(num(a.gorsel)),'Şarkılar':(a.tracks||[]).map(t => `${t.name} (${f1(tOvr(t))})`).join('; '),'Beklenti':fv(num(a.expect)),'Favori':a.fav||'','En zayıf':a.weak||'','Not':a.note||''}))));
P.openAlbum = openAlbum;
P.isEditing = () => $('dlg').open;
})();
