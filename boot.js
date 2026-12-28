/* Başlatma: Supabase oturumu, giriş/kayıt, yedekleme, yönlendirme */
(() => {
'use strict';
const {$, S, store} = P;
S.owner = true; /* herkes kendi arşivini düzenler */
addEventListener('hashchange', P.route);
const cfg = window.PLAK_CONFIG || {};
const out = on => { document.body.classList.toggle('out', on); };
store.onChange = () => { if (P.isEditing()) P.renderHeader(); else P.renderAll(); };

/* ---- giriş ekranı ---- */
let mode = 'in'; /* in | up | forgot | reset */
const T = {in:['Giriş yap', 'Arşivine giriş yap'], up:['Hesap oluştur', 'Kendi arşivini başlat'], forgot:['Sıfırlama bağlantısı gönder', 'Şifreni mi unuttun?'], reset:['Yeni şifreyi kaydet', 'Yeni şifreni belirle']};
function drawAuth(msg, err) {
  $('auT').textContent = T[mode][1]; $('auGo').textContent = T[mode][0];
  $('auEmailL').classList.toggle('hide', mode === 'reset'); $('auPassL').classList.toggle('hide', mode === 'forgot');
  $('auPass').autocomplete = mode === 'in' ? 'current-password' : 'new-password';
  $('auSw').innerHTML = mode === 'in' ? 'Hesabın yok mu? <button type="button" data-m="up">Hesap oluştur</button> · <button type="button" data-m="forgot">Şifremi unuttum</button>' : mode === 'reset' ? '' : 'Hesabın var mı? <button type="button" data-m="in">Giriş yap</button>';
  const m = $('auMsg'); m.textContent = msg || ''; m.classList.toggle('err', !!err);
}
$('auSw').addEventListener('click', e => { const m = e.target.dataset?.m; if (m) { mode = m; drawAuth(); } });
const trMsg = e => { const t = String(e && e.message || e || '');
  if (/Invalid login/i.test(t)) return 'E-posta ya da şifre yanlış.';
  if (/Email not confirmed/i.test(t)) return 'Önce e-postana gelen onay bağlantısına tıkla.';
  if (/already registered|already been registered/i.test(t)) return 'Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.';
  if (/at least 6|Password should/i.test(t)) return 'Şifre en az 6 karakter olmalı.';
  if (/rate limit|too many/i.test(t)) return 'Çok fazla deneme yapıldı, biraz bekleyip tekrar dene.';
  return 'Bir sorun çıktı: ' + t; };
$('auF').addEventListener('submit', async e => {
  e.preventDefault(); const email = $('auEmail').value.trim(), pass = $('auPass').value, go = $('auGo'); go.disabled = true; drawAuth('Bekle…');
  try {
    const A = store.sb.auth;
    if (mode === 'in') { const {error} = await A.signInWithPassword({email, password:pass}); if (error) throw error; }
    else if (mode === 'up') { const {data, error} = await A.signUp({email, password:pass, options:{emailRedirectTo:location.origin + location.pathname}}); if (error) throw error;
      if (!data.session) { $('auPass').value = ''; mode = 'in'; drawAuth(`${email} adresine bir onay bağlantısı gönderdik. Bağlantıya tıklayınca buradan giriş yapabilirsin.`); } }
    else if (mode === 'forgot') { const {error} = await A.resetPasswordForEmail(email, {redirectTo:location.origin + location.pathname}); if (error) throw error; mode = 'in'; drawAuth('Şifre sıfırlama bağlantısı e-postana gönderildi.'); }
    else if (mode === 'reset') { const {error} = await A.updateUser({password:pass}); if (error) throw error; $('auPass').value = ''; mode = 'in'; drawAuth(); }
  } catch (err) { drawAuth(trMsg(err), true); }
  go.disabled = false;
});
$('logout').addEventListener('click', async () => { await store.sb.auth.signOut(); });

/* ---- yedek ---- */
$('exCopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(P.exportJSON()); $('exMsg').textContent = `${S.albums.length} albümlük yedek panoya kopyalandı.`; } catch { $('exMsg').textContent = 'Kopyalanamadı. JSON indir düğmesini dene.'; } });
$('exJson').addEventListener('click', () => P.download('json'));
$('exCsv').addEventListener('click', () => P.download('csv'));
$('imBtn').addEventListener('click', () => $('imFile').click());
$('imFile').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const j = JSON.parse(await f.text()); const list = Array.isArray(j) ? j : j.albums; if (!Array.isArray(list)) throw 0;
    $('exMsg').textContent = 'Yükleniyor…'; const n = await P.importAlbums(list);
    $('exMsg').textContent = n ? `${n} albüm geri yüklendi. Aynı albümler yedektekiyle güncellendi, diğerlerine dokunulmadı.` : 'Bu dosyada albüm bulunamadı.'; }
  catch { $('exMsg').textContent = 'Bu dosya bir Plak Arşivi yedeği değil.'; } });

/* ---- oturum ---- */
async function enter(user) {
  if (store.user && store.user.id === user.id) return;
  store.user = user; out(false); $('who').textContent = user.email || '';
  $('msg').textContent = 'Arşiv yükleniyor…'; P.route();
  try { await P.load(); } catch (e) { $('msg').textContent = 'Arşiv yüklenemedi. Sayfayı yenile.'; }
}
function leave() { store.user = null; S.albums = []; S.loaded = false; out(true); mode = 'in'; drawAuth(); }

if (!cfg.url || !cfg.key || !window.supabase) { out(true); drawAuth('Site henüz kurulmadı: config.js içinde Supabase bilgileri yok.', true); return; }
store.sb = window.supabase.createClient(cfg.url, cfg.key, {auth:{persistSession:true, autoRefreshToken:true, detectSessionInUrl:true}});
store.mode = 'supabase';
store.sb.auth.onAuthStateChange((ev, session) => {
  if (ev === 'PASSWORD_RECOVERY') { out(true); mode = 'reset'; drawAuth('Yeni şifreni yaz.'); return; }
  if (session?.user && mode !== 'reset') setTimeout(() => enter(session.user), 0);
  else if (!session) leave();
});
store.sb.auth.getSession().then(({data}) => { if (!data.session) leave(); });
})();
