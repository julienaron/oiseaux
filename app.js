'use strict';
const SERVEUR = new URLSearchParams(location.search).get('dev') === '1' && location.hostname === 'localhost'
  ? 'http://localhost:9002' : 'https://qxehwttangniwezajdqv.supabase.co/functions/v1/oiseaux';
const $ = id => document.getElementById(id);
const ESPECES = {'Rougegorge familier':'Erithacus rubecula','Mésange charbonnière':'Parus major','Mésange bleue':'Cyanistes caeruleus','Mésange huppée':'Lophophanes cristatus','Mésange à longue queue':'Aegithalos caudatus','Mésange noire':'Periparus ater','Moineau domestique':'Passer domesticus','Pinson des arbres':'Fringilla coelebs','Chardonneret élégant':'Carduelis carduelis','Verdier d\'Europe':'Chloris chloris','Serin cini':'Serinus serinus','Merle noir':'Turdus merula','Grive musicienne':'Turdus philomelos','Rougequeue noir':'Phoenicurus ochruros','Rougequeue à front blanc':'Phoenicurus phoenicurus','Fauvette à tête noire':'Sylvia atricapilla','Fauvette mélanocéphale':'Curruca melanocephala','Accenteur mouchet':'Prunella modularis','Troglodyte mignon':'Troglodytes troglodytes','Sittelle torchepot':'Sitta europaea','Grimpereau des jardins':'Certhia brachydactyla','Pic épeiche':'Dendrocopos major','Étourneau sansonnet':'Sturnus vulgaris','Tourterelle turque':'Streptopelia decaocto','Pigeon ramier':'Columba palumbus','Pie bavarde':'Pica pica','Geai des chênes':'Garrulus glandarius','Écureuil roux':'Sciurus vulgaris'};
for (const n in ESPECES) $('liste').append(new Option(n));

// ---------- Stockage ----------
let memo = '';
const lire = () => { try { return localStorage.getItem('oiseaux-code') || memo; } catch { return memo; } };
const base = new Promise((ok, ko) => { const r = indexedDB.open('oiseaux', 1); r.onupgradeneeded = () => r.result.createObjectStore('visites', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
async function bd(mode, f) { const t = (await base).transaction('visites', mode), r = f(t.objectStore('visites')); return new Promise((ok, ko) => { t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => ko(t.error); }); }

// ---------- Serveur ----------
async function api(action, plus) {
  if (!lire()) throw Object.assign(new Error('Entrez d\'abord le code d\'accès dans les réglages.'), { code: 'code' });
  let r, j;
  try { r = await fetch(SERVEUR, { method: 'POST', headers: { 'content-type': 'application/json', 'x-code': lire() }, body: JSON.stringify({ action, ...plus }) }); j = await r.json(); }
  catch { throw new Error('Serveur injoignable. Vérifiez la connexion.'); }
  if (!r.ok) throw Object.assign(new Error(j.message || 'Le serveur a refusé la demande.'), { code: j.erreur });
  return j;
}

// ---------- Direct ----------
const v = $('v'); let hls, minuteur, tampon = [], prise, essai = 0;
function voile(t, bouton) { $('voile').hidden = false; $('etat').textContent = t; $('bVoir').hidden = !bouton; if (bouton) $('bVoir').textContent = bouton; }
function stop(t, b = 'Voir la caméra') { essai++; hls?.destroy(); hls = null; clearInterval(prise); clearTimeout(minuteur); v.removeAttribute('src'); v.load(); $('bGarder').disabled = true; tampon = []; if (t != null) voile(t, b); }
function jouer(url, n) {
  return new Promise((ok, ko) => {
    const fin = e => { clearTimeout(t); v.removeEventListener('playing', bon); e ? ko(e) : ok(); };
    const bon = () => fin(), t = setTimeout(() => fin(new Error('La caméra ne répond pas. Elle dort peut-être encore : réessayez.')), 25000);
    v.addEventListener('playing', bon);
    if (!window.Hls?.isSupported()) return fin(new Error('Ce navigateur ne sait pas lire le direct.'));
    hls?.destroy(); hls = new Hls({ liveSyncDurationCount: 2, manifestLoadingMaxRetry: 4 });
    hls.on(Hls.Events.ERROR, (_, d) => { if (!d.fatal || n !== essai) return; if (v.readyState > 2 && !v.paused) stop('Le direct s\'est interrompu.', 'Reprendre'); else fin(new Error('Vidéo inaccessible pour le moment.')); });
    hls.on(Hls.Events.MANIFEST_PARSED, () => v.play().catch(() => {}));
    hls.loadSource(url); hls.attachMedia(v);
  });
}
async function voir() {
  stop(); const n = ++essai; voile('Réveil de la caméra…');
  try {
    const d = await api('direct'); if (n !== essai) return;
    try { await jouer(d.url, n); } catch { if (n !== essai) return; await jouer(d.relais, n); }
    if (n !== essai) return;
    $('voile').hidden = true; $('bGarder').disabled = false;
    prise = setInterval(() => { const c = image(v, 1280); if (c) { tampon.push(c); if (tampon.length > 8) tampon.shift(); } }, 1000);
    minuteur = setTimeout(() => stop('Direct mis en pause pour économiser la batterie.', 'Reprendre'), 180000);
  } catch (e) { if (n === essai) { stop(e.message, e.code === 'code' ? 'Ouvrir les réglages' : 'Réessayer'); $('bVoir').dataset.reg = e.code === 'code' ? 1 : ''; } }
}
$('bVoir').onclick = () => $('bVoir').dataset.reg ? reglages() : voir();
$('bSon').onclick = () => { v.muted = !v.muted; $('bSon').textContent = v.muted ? 'Activer le son' : 'Couper le son'; };
document.addEventListener('visibilitychange', () => { if (document.hidden && (hls || !$('voile').hidden && $('bVoir').hidden)) stop('Direct en pause.', 'Reprendre'); });

// ---------- Photos ----------
function image(src, max) {
  const l = src.videoWidth || src.width, h = src.videoHeight || src.height; if (!l) return null;
  const k = Math.min(1, max / Math.max(l, h)), c = document.createElement('canvas'); c.width = l * k; c.height = h * k;
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c;
}
const jpeg = c => new Promise(ok => c.toBlob(ok, 'image/jpeg', .86));
const b64 = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
let cours, tour = 0, urlG;
async function choisir(c, bouton) {
  $('bande').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === bouton));
  cours.blob = await jpeg(c); montrer(); identifier();
}
function montrer() { URL.revokeObjectURL(urlG); $('grande').src = urlG = URL.createObjectURL(cours.blob); }
function ouvrir(o, vues = []) {
  cours = o; tour++; $('titre').textContent = o.id ? new Date(o.date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }) : 'Quel oiseau ?';
  $('espece').value = o.espece || ''; $('note').value = o.note || ''; $('prop').replaceChildren(); $('infoIA').textContent = ''; $('bSup').hidden = !o.id; $('bande').replaceChildren();
  if (vues.length > 1) vues.forEach((c, i) => { const b = document.createElement('button'), m = new Image(); m.src = c.toDataURL('image/jpeg', .5); m.alt = `Vue ${i + 1}`; b.append(m); b.onclick = () => choisir(c, b); $('bande').append(b); });
  $('dOiseau').showModal();
  if (o.blob) montrer(); else choisir(vues.at(-1), $('bande').lastChild);
}
async function identifier() {
  const n = ++tour; $('prop').replaceChildren(); $('infoIA').textContent = 'Reconnaissance en cours…';
  try {
    const r = await api('identifier', { image: (await b64(cours.blob)).split(',')[1], mois: new Date().toLocaleString('fr-FR', { month: 'long' }) }); if (n !== tour) return;
    const l = r.propositions || [];
    $('infoIA').textContent = l.length ? 'Touchez la bonne espèce, ou corrigez dessous.' : 'Aucun oiseau reconnu sur cette image.';
    l.slice(0, 3).forEach(p => { const b = document.createElement('button'), g = document.createElement('span'), s = document.createElement('small'), d = document.createElement('small'); g.textContent = p.nom; s.textContent = p.indice || ''; g.append(s); d.textContent = 'confiance ' + p.confiance; b.append(g, d);
      b.onclick = () => { $('espece').value = p.nom; cours.latin = p.latin; [...$('prop').children].forEach(x => x.setAttribute('aria-pressed', x === b)); }; $('prop').append(b); });
  } catch (e) { if (n === tour) $('infoIA').textContent = e.message + ' Vous pouvez envoyer la photo à Merlin, ou choisir l\'espèce vous-même.'; }
}
$('bGarder').onclick = () => { const c = image(v, 1280); if (c) ouvrir({ date: Date.now() }, [...tampon, c]); };
async function importer(f) { try { ouvrir({ date: f.lastModified || Date.now() }, [image(await createImageBitmap(f), 1280)]); } catch { voile('Cette image est illisible.', 'Voir la caméra'); } }
$('fPhoto').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importer(f); };
$('bEnr').onclick = async () => {
  if (!cours.blob) return;
  const e = $('espece').value.trim();
  try { await bd('readwrite', s => s.put({ id: cours.id || crypto.randomUUID(), date: cours.date, blob: cours.blob, espece: e, latin: ESPECES[e] || (e === cours.espece || $('prop').querySelector('[aria-pressed=true]') ? cours.latin : '') || '', note: $('note').value.trim() })); navigator.storage?.persist?.(); $('dOiseau').close(); carnet(); }
  catch { $('infoIA').textContent = 'Enregistrement impossible : la mémoire du téléphone est peut-être pleine.'; }
};
$('bPart').onclick = async () => {
  const f = new File([cours.blob], 'oiseau.jpg', { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [f] })) navigator.share({ files: [f] }).catch(() => {});
  else telecharger(cours.blob, 'oiseau.jpg');
};
$('bSup').onclick = async () => { if (confirm('Supprimer cette visite du carnet ?')) { await bd('readwrite', s => s.delete(cours.id)); $('dOiseau').close(); carnet(); } };
$('bFer').onclick = () => $('dOiseau').close(); $('dOiseau').addEventListener('close', () => tour++);
function telecharger(b, n) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }

// ---------- Carnet ----------
let urls = [];
async function carnet() {
  const t = (await bd('readonly', s => s.getAll())).sort((a, b) => b.date - a.date), m = new Map();
  for (const x of t) if (x.espece) m.set(x.espece, { n: (m.get(x.espece)?.n || 0) + 1, l: x.latin || m.get(x.espece)?.l });
  $('resume').textContent = t.length ? `${t.length} visite${t.length > 1 ? 's' : ''}, ${m.size} espèce${m.size > 1 ? 's' : ''}` : 'Vos oiseaux apparaîtront ici dès la première photo gardée.';
  $('especes').replaceChildren(...[...m].sort((a, b) => b[1].n - a[1].n).map(([k, x]) => { const li = document.createElement('li'), s = document.createElement('span'), i = document.createElement('i'), b = document.createElement('b'); s.textContent = k; i.textContent = x.l || ''; s.append(i); b.textContent = x.n; li.append(s, b); return li; }));
  urls.forEach(URL.revokeObjectURL); urls = [];
  $('gal').replaceChildren(...t.map(x => { const b = document.createElement('button'), i = new Image(), s = document.createElement('span'), g = document.createElement('strong'); i.loading = 'lazy'; i.alt = ''; urls.push(i.src = URL.createObjectURL(x.blob)); g.textContent = x.espece || 'À identifier'; s.append(g, new Date(x.date).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })); b.append(i, s); b.onclick = () => ouvrir({ ...x }); return b; }));
}
$('bExp').onclick = async () => { const t = await bd('readonly', s => s.getAll()); telecharger(new Blob([JSON.stringify(await Promise.all(t.map(async x => ({ ...x, blob: await b64(x.blob) }))))], { type: 'application/json' }), 'carnet-oiseaux.json'); };
$('fImp').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const t = JSON.parse(await f.text()); for (const x of t) { if (!x.id || !String(x.blob).startsWith('data:image/')) throw 0; x.blob = await (await fetch(x.blob)).blob(); } await bd('readwrite', s => { let r; t.forEach(x => r = s.put(x)); return r || s.count(); }); $('test').textContent = `${t.length} visites restaurées.`; carnet(); } catch { $('test').textContent = 'Ce fichier n\'est pas une copie du carnet.'; } };

// ---------- Réglages ----------
function reglages() { $('code').value = lire(); $('test').textContent = ''; $('dReg').showModal(); }
$('bReg').onclick = reglages; $('bFerR').onclick = () => $('dReg').close();
$('bTest').onclick = async () => {
  memo = $('code').value.trim(); try { localStorage.setItem('oiseaux-code', memo); } catch {}
  $('test').textContent = 'Test en cours…';
  try {
    const e = await api('etat'); let t = 'Code accepté. ';
    if (e.tuya) { const l = (await api('appareils')).appareils, c = l.find(x => x.camera); t += c ? `Caméra trouvée : ${c.nom}. ` : l.length ? `Appareils trouvés : ${l.map(x => `${x.nom} (${x.categorie}${x.enLigne ? '' : ', hors ligne'})`).join(', ')}. Essayez « Voir la caméra ». ` : 'Tuya répond, mais le compte ne contient aucun appareil. '; } else t += 'Clés Tuya absentes. ';
    $('test').textContent = t + (e.ia ? 'Reconnaissance active.' : 'Reconnaissance automatique non activée.'); $('bVoir').dataset.reg = ''; if (!hls) voile('', 'Voir la caméra');
  } catch (e) { $('test').textContent = e.message; }
};

carnet().catch(() => { $('resume').textContent = 'Le carnet ne peut pas s\'ouvrir (navigation privée ?).'; });
(async () => {
  navigator.serviceWorker?.register('sw.js').catch(() => {});
  if (new URLSearchParams(location.search).has('partage')) {
    history.replaceState(null, '', './'); voile('', 'Voir la caméra');
    const c = await caches.open('oiseaux-partage'), r = await c.match('photo'); if (r) { await c.delete('photo'); importer(await r.blob()); }
  } else if (lire()) voir(); else { voile('Première utilisation : entrez votre code d\'accès.', 'Ouvrir les réglages'); $('bVoir').dataset.reg = 1; }
})();
