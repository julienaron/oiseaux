'use strict';
const DEV = location.hostname === 'localhost';
const SERVEUR = DEV ? 'http://localhost:9002' : 'https://qxehwttangniwezajdqv.supabase.co/functions/v1/oiseaux';
const $ = id => document.getElementById(id);
const parNom = new Map(OISEAUX.map(o => [o.nom, o]));
const SAISONS = { annee: 'Toute l\'année en Provence', hiver: 'Surtout en hiver, d\'octobre à mars', ete: 'Au printemps et en été' };
const img = (o, n = 1) => `oiseaux/${o.id}-${n}.webp`;
function h(tag, p = {}, ...enfants) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(p)) if (k.startsWith('on')) e[k] = v; else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
  e.append(...enfants.flat().filter(x => x != null && x !== false)); return e;
}
const date = (t, o = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(t).toLocaleDateString('fr-FR', o);
const heure = t => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
const maj = t => t[0].toUpperCase() + t.slice(1);
let tAnn; function annonce(t) { $('annonce').textContent = t; clearTimeout(tAnn); tAnn = setTimeout(() => $('annonce').textContent = '', 4000); }

// ---------- Mémoire du téléphone ----------
let memo = '';
const lire = () => { try { return localStorage.getItem('oiseaux-code') || memo; } catch { return memo; } };
const ecrire = c => { memo = c; try { localStorage.setItem('oiseaux-code', c); } catch {} };
const base = new Promise((ok, ko) => { const r = indexedDB.open('oiseaux', 2); r.onupgradeneeded = () => { for (const n of ['visites', 'films']) if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' }); }; r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => ko(r.error); });
async function bd(table, mode, f) { const t = (await base).transaction(table, mode), r = f(t.objectStore(table)); return new Promise((ok, ko) => { t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => ko(t.error); }); }
const visites = () => bd('visites', 'readonly', s => s.getAll()).then(l => l.sort((a, b) => b.date - a.date));
const id = () => crypto.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2);
let urls = []; const url = b => { const u = URL.createObjectURL(b); urls.push(u); return u; };

// ---------- Serveur ----------
async function api(action, plus) {
  if (!lire()) throw Object.assign(new Error('Il manque le code pour ouvrir la caméra.'), { code: 'code' });
  let r, j;
  try { r = await fetch(SERVEUR, { method: 'POST', headers: { 'content-type': 'application/json', 'x-code': lire() }, body: JSON.stringify({ action, ...plus }) }); j = await r.json(); }
  catch { throw new Error('Pas de connexion. Vérifiez internet, puis réessayez.'); }
  if (!r.ok) throw Object.assign(new Error(j.message || 'Cela n\'a pas marché. Réessayez.'), { code: j.erreur });
  return j;
}

// ---------- Pages ----------
let page = 'camera';
function aller(p) {
  page = p; for (const s of document.querySelectorAll('.page')) s.hidden = s.id !== 'p-' + p;
  for (const b of document.querySelectorAll('nav button')) b.dataset.page === p ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  scrollTo(0, 0);
  if (p !== 'camera' && enMarche()) stop('');
  if (p === 'passages') { films(); if (!dernierChargement || Date.now() - dernierChargement > 120000) passages(); }
  if (p === 'album') album();
}
for (const b of document.querySelectorAll('nav button')) b.onclick = () => aller(b.dataset.page);

// La feuille : une seule fenêtre pour tout le détail, que la touche retour du téléphone sait fermer.
const F = $('feuille'); let pile = [], tour = 0, son;
function peindre({ titre, contenu }) { tour++; son?.pause(); $('fTitre').textContent = titre; $('contenu').replaceChildren(...[contenu].flat().filter(Boolean)); F.scrollTop = 0; }
function ouvrir(titre, contenu, remplacer) { const v = { titre, contenu }; if (remplacer && pile.length) pile[pile.length - 1] = v; else { pile.push(v); history.pushState({ n: pile.length }, ''); } peindre(v); if (!F.open) F.showModal(); }
function fermer() { if (pile.length) history.go(-pile.length); }
addEventListener('popstate', e => { pile.length = Math.min(pile.length, e.state?.n || 0); if (pile.length) peindre(pile.at(-1)); else { tour++; son?.pause(); if (F.open) F.close(); if (page === 'album') album(); } });
$('bRetour').onclick = () => history.back(); F.addEventListener('cancel', e => { e.preventDefault(); history.back(); });
F.addEventListener('close', () => { if (pile.length) fermer(); });

// ---------- Direct ----------
const v = $('v'); let hls, minuteur, tampon = [], prise, essai = 0;
const enMarche = () => !!hls || $('voile').classList.contains('attend');
function voile(t, bouton, action) { $('voile').hidden = false; $('voile').classList.toggle('attend', !bouton); $('etat').textContent = t; $('bVoir').hidden = !bouton; $('bVoir').textContent = bouton || ''; $('bVoir').onclick = action || voir; $('bSon').hidden = true; }
function stop(t, b = 'Regarder la caméra', a) { essai++; finFilm(); hls?.destroy(); hls = null; clearInterval(prise); clearTimeout(minuteur); v.removeAttribute('src'); v.load(); $('bGarder').disabled = $('bFilmer').disabled = true; tampon = []; if (t != null) voile(t, b, a); }
function jouer(u, n) {
  return new Promise((ok, ko) => {
    const fin = e => { clearTimeout(t); v.removeEventListener('playing', bon); e ? ko(e) : ok(); };
    const bon = () => fin(), t = setTimeout(() => fin(new Error('La caméra dort encore. Réessayez dans un instant.')), 25000);
    v.addEventListener('playing', bon);
    if (!window.Hls?.isSupported()) return fin(new Error('Ce téléphone ne sait pas lire la caméra. Essayez avec Chrome.'));
    hls?.destroy(); hls = new Hls({ liveSyncDurationCount: 2, manifestLoadingMaxRetry: 4 });
    hls.on(Hls.Events.ERROR, (_, d) => { if (!d.fatal || n !== essai) return; if (v.readyState > 2 && !v.paused) stop('L\'image s\'est arrêtée.', 'Reprendre'); else fin(new Error('L\'image n\'arrive pas pour le moment.')); });
    hls.on(Hls.Events.MANIFEST_PARSED, () => v.play().catch(() => {}));
    hls.loadSource(u); hls.attachMedia(v);
  });
}
async function voir() {
  if (!lire()) return bienvenue();
  stop(); const n = ++essai; voile('Je réveille la caméra…');
  try {
    const d = await api('direct'); if (n !== essai) return;
    try { await jouer(d.url, n); } catch { if (n !== essai) return; await jouer(d.relais, n); }
    if (n !== essai) return;
    $('voile').hidden = true; $('voile').classList.remove('attend'); $('bGarder').disabled = false; $('bFilmer').disabled = !window.MediaRecorder || !(v.captureStream || v.mozCaptureStream); $('bSon').hidden = false;
    prise = setInterval(() => { const c = image(v, 1280); if (c) { tampon.push(c); if (tampon.length > 7) tampon.shift(); } }, 1000);
    minuteur = setTimeout(() => stop('Pause, pour laisser la caméra se reposer.', 'Reprendre'), 180000);
  } catch (e) { if (n === essai) stop(e.message, e.code === 'code' ? 'Entrer le code' : 'Réessayer', e.code === 'code' ? bienvenue : voir); }
}
v.addEventListener('loadedmetadata', () => { if (v.videoWidth) v.parentElement.style.aspectRatio = Math.max(1, Math.min(1.9, v.videoWidth / v.videoHeight)); });
$('bSon').onclick = () => { v.muted = !v.muted; $('bSon').setAttribute('aria-pressed', !v.muted); $('bSon').setAttribute('aria-label', v.muted ? 'Activer le son' : 'Couper le son'); };
document.addEventListener('visibilitychange', () => { if (document.hidden && enMarche()) stop('', 'Regarder la caméra'); });

// ---------- Filmer ----------
let film; const FILM_MAX = 60;
function finFilm() { if (film) { const f = film; film = null; clearInterval(f.t); if (f.r.state !== 'inactive') f.r.stop(); } $('rec').hidden = true; $('bFilmer').textContent = 'Filmer'; }
$('bFilmer').onclick = () => {
  if (film) return finFilm();
  try {
    const type = ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
    const r = new MediaRecorder((v.captureStream || v.mozCaptureStream).call(v), type ? { mimeType: type } : {}), bouts = [], debut = Date.now(), vignette = image(v, 480);
    r.ondataavailable = e => e.data.size && bouts.push(e.data);
    r.onstop = async () => { if (!bouts.length) return annonce('Le film est vide. Réessayez.'); try { await bd('films', 'readwrite', s => s.put({ id: id(), date: debut, blob: new Blob(bouts, { type: r.mimeType.split(';')[0] || 'video/webm' }), vignette: null })); annonce('Film gardé dans Passages'); if (page === 'passages') films(); } catch { annonce('Plus assez de place pour garder le film.'); } };
    r.start(1000); let s = 0; film = { r, t: setInterval(() => { $('rec').textContent = `Je filme : ${++s} s`; if (s >= FILM_MAX) finFilm(); }, 1000) };
    $('rec').textContent = 'Je filme'; $('rec').hidden = false; $('bFilmer').textContent = 'Arrêter le film';
  } catch { annonce('Ce téléphone ne permet pas de filmer.'); }
};
async function films() {
  const l = (await bd('films', 'readonly', s => s.getAll())).sort((a, b) => b.date - a.date);
  $('films').replaceChildren(l.length ? h('div', { class: 'vues' }, l.map(f => h('button', { class: 'vue', onclick: () => voirFilm(f) }, h('video', { src: url(f.blob) + '#t=0.5', muted: true, preload: 'metadata', playsinline: true }), h('span', {}, `${date(f.date, { day: 'numeric', month: 'short' })}, ${heure(f.date)}`)))) : h('div', { class: 'note' }, h('p', {}, 'Touchez « Filmer » sous la caméra : vos films se rangeront ici.')));
}
function voirFilm(f) {
  const vid = h('video', { class: 'photo', src: url(f.blob), controls: true, playsinline: true, autoplay: true });
  ouvrir(`Le ${date(f.date, { day: 'numeric', month: 'long' })} à ${heure(f.date)}`, [vid, h('button', { class: 'plein', onclick: () => { const c = image(vid, 1280); if (c) nouvelle(f.date, [c]); } }, 'Quel est cet oiseau ?'),
    h('div', { class: 'deux' }, h('button', { onclick: () => partager(f.blob, 'oiseau.' + (f.blob.type.includes('mp4') ? 'mp4' : 'webm')) }, 'Envoyer'), h('button', { onclick: async () => { if (confirm('Supprimer ce film ?')) { await bd('films', 'readwrite', s => s.delete(f.id)); films(); history.back(); } } }, 'Supprimer'))]);
}

// ---------- Passages repérés par la caméra ----------
let dernierChargement = 0;
async function passages() {
  const z = $('listePassages'); z.replaceChildren(h('div', { class: 'note' }, h('p', {}, 'Je regarde qui est passé…')));
  try {
    const r = await api('passages'); dernierChargement = Date.now();
    if (!r.passages.length) return z.replaceChildren(h('div', { class: 'note' }, h('p', {}, r.refus ? 'La caméra ne donne pas encore ses passages.' : 'Aucun passage ces sept derniers jours.'), r.refus && h('p', { class: 'credits' }, r.refus), versSmartLife()));
    const jours = new Map(); for (const p of r.passages) { const j = new Date(p.t).toDateString(); jours.has(j) ? jours.get(j).push(p) : jours.set(j, [p]); }
    const auj = new Date().toDateString(), hier = new Date(Date.now() - 864e5).toDateString();
    z.replaceChildren(...(r.images === true ? [] : [h('div', { class: 'note' }, h('p', {}, 'Voici les heures de passage. Les images restent dans Smart Life pour l\'instant.'), r.refus && h('p', { class: 'credits' }, r.refus), versSmartLife())]),
      ...[...jours].flatMap(([j, l]) => {
        const im = l.filter(p => p.image), sans = l.filter(p => !p.image);
        return [h('h3', { class: 'jour' }, (j === auj ? 'Aujourd\'hui' : j === hier ? 'Hier' : maj(date(l[0].t, { weekday: 'long', day: 'numeric', month: 'long' }))) + ` : ${l.length} passage${l.length > 1 ? 's' : ''}`),
          im.length && h('div', { class: 'vues' }, im.map(p => { const i = h('img', { src: p.image, alt: '', loading: 'lazy', crossorigin: 'anonymous' }); i.onerror = () => i.replaceWith(h('div', { class: 'vide' })); return h('button', { class: 'vue', onclick: () => voirPassage(p) }, i, h('span', {}, heure(p.t))); })),
          sans.length && h('div', { class: 'heures' }, sans.map(p => h('span', {}, heure(p.t))))].filter(Boolean);
      }));
  } catch (e) { z.replaceChildren(h('div', { class: 'note' }, h('p', {}, e.message), h('button', { class: 'plein', onclick: e.code === 'code' ? bienvenue : passages }, e.code === 'code' ? 'Entrer le code' : 'Réessayer'))); }
}
const versSmartLife = () => /Android/.test(navigator.userAgent) && h('a', { class: 'bouton plein', style: 'text-decoration:none', href: 'intent://#Intent;package=com.tuya.smartlife;scheme=tuyasmart;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.tuya.smartlife;end' }, 'Voir les films dans Smart Life');
function voirPassage(p) {
  const i = h('img', { class: 'photo', src: p.image, alt: 'Passage repéré par la caméra', crossorigin: 'anonymous' });
  ouvrir(maj(`${date(p.t, { weekday: 'long', day: 'numeric' })}, ${heure(p.t)}`), [i, h('button', { class: 'plein grand', onclick: async () => { try { await i.decode(); nouvelle(p.t, [image(i, 1280)]); } catch { annonce('Cette image n\'est plus disponible.'); } } }, 'Quel est cet oiseau ?')]);
}
$('bMaj').onclick = passages;

// ---------- Photos et reconnaissance ----------
function image(src, max) {
  const l = src.videoWidth || src.naturalWidth || src.width, H = src.videoHeight || src.naturalHeight || src.height; if (!l) return null;
  const k = Math.min(1, max / Math.max(l, H)), c = document.createElement('canvas'); c.width = l * k; c.height = H * k; c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c;
}
const jpeg = c => new Promise(ok => c.toBlob(ok, 'image/jpeg', .88));
const b64 = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
async function partager(b, nom) { const f = new File([b], nom, { type: b.type }); if (navigator.canShare?.({ files: [f] })) navigator.share({ files: [f] }).catch(() => {}); else telecharger(b, nom); }
function telecharger(b, n) { const a = h('a', { href: URL.createObjectURL(b), download: n }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }

function nouvelle(quand, vues, existante) {
  let c = vues.at(-1); const grande = h('img', { class: 'photo', alt: 'Votre photo' }), zone = h('div', { class: 'choix' }), phrase = h('p', { class: 'voir', role: 'status' }), suite = h('div', { class: 'choix' });
  const bande = vues.length > 1 && h('div', { class: 'bande' }, vues.map((x, i) => h('button', { 'aria-pressed': i === vues.length - 1, 'aria-label': `Image ${i + 1}`, onclick: e => { c = x; for (const b of bande.children) b.setAttribute('aria-pressed', b === e.currentTarget); analyser(); } }, h('img', { src: x.toDataURL('image/jpeg', .5), alt: '' }))));
  const garder = async o => {
    try {
      const deja = (await visites()).some(x => o && x.espece === o.nom && x.id !== existante?.id);
      existante = { note: '', ...existante, id: existante?.id || id(), date: quand, blob: image2 || existante?.blob, espece: o?.nom || '', latin: o?.latin || '' };
      await bd('visites', 'readwrite', s => s.put(existante));
      navigator.storage?.persist?.();
      if (!o) { annonce('Photo gardée dans « À reconnaître »'); return fermer(); }
      ouvrir(deja ? 'C\'est rangé' : 'Nouvel oiseau', [h('div', { class: 'fete' }, h('img', { src: img(o), alt: '' }), h('h2', {}, o.nom), h('p', {}, deja ? 'Votre photo est dans son album.' : 'Il rejoint votre album. Bravo !')), h('button', { class: 'plein grand', onclick: () => fiche(o, true) }, 'Voir sa page'), h('button', { onclick: fermer }, 'Terminer')], true);
    } catch { annonce('Plus assez de place pour garder la photo.'); }
  };
  let image2;
  const carte = (o, texte) => h('button', { onclick: () => garder(o) }, h('img', { src: img(o), alt: '' }), h('span', {}, o.nom, h('small', {}, texte)));
  async function analyser() {
    const n = ++tour; image2 = await jpeg(c); grande.src = url(image2); zone.replaceChildren(); phrase.textContent = 'Je cherche son nom…';
    suite.replaceChildren(h('button', { onclick: () => choisir(garder) }, 'Le choisir dans la liste'), h('button', { onclick: () => garder(null) }, 'Je ne sais pas, garder la photo'), h('button', { class: 'lien', onclick: e => avis(e.currentTarget) }, 'Demander un autre avis'));
    try {
      const r = await Reconnaitre(c); if (n !== tour) return; const [a] = r.liste;
      if (r.aucun > .6) { phrase.textContent = 'Je ne vois pas d\'oiseau sur cette image.'; return; }
      phrase.textContent = a.p > .75 ? 'Je suis presque sûr. C\'est lui ?' : a.p > .4 ? 'Je pense que c\'est l\'un d\'eux.' : 'J\'hésite. Lequel lui ressemble ?';
      zone.replaceChildren(...r.liste.filter((x, i) => !i || x.p > .04).map(x => carte(x.o, x.o.voir)));
    } catch (e) { if (n === tour) phrase.textContent = 'La reconnaissance n\'a pas pu démarrer. Choisissez dans la liste.'; }
  }
  // Second avis : seule action qui envoie la photo sur internet, et seulement si on la demande.
  async function avis(b) {
    if (!confirm('La photo sera envoyée sur internet à Claude pour être regardée. Cela coûte au plus quelques centimes. Continuer ?')) return;
    const n = ++tour; b.disabled = true; phrase.textContent = 'Je demande un autre avis…';
    try {
      const r = await api('identifier', { image: (await b64(image2)).split(',')[1], mois: date(quand, { month: 'long' }) }); if (n !== tour) return;
      const l = (r.propositions || []).slice(0, 3); phrase.textContent = l.length ? 'Voici l\'autre avis.' : 'Pas d\'oiseau reconnu non plus.';
      zone.replaceChildren(...l.map(p => { const o = parNom.get(p.nom) || OISEAUX.find(x => x.latin === p.latin); return o ? carte(o, p.indice || o.voir) : h('div', { class: 'note' }, h('b', {}, p.nom), h('p', {}, 'Il n\'est pas dans l\'album de Provence.')); }));
    } catch (e) { if (n === tour) phrase.textContent = e.message; }
  }
  ouvrir('Quel oiseau ?', [grande, bande, phrase, zone, suite]); analyser();
}
function choisir(ok) {
  const liste = h('div', { class: 'choix' }), filtre = t => liste.replaceChildren(...OISEAUX.filter(o => sans(o.nom).includes(sans(t))).map(o => h('button', { onclick: () => ok(o) }, h('img', { src: img(o), alt: '', loading: 'lazy' }), h('span', {}, o.nom, h('small', {}, o.voir)))));
  const sans = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); filtre('');
  ouvrir('Choisir l\'oiseau', [h('label', {}, 'Chercher un nom', h('input', { type: 'search', oninput: e => filtre(e.target.value) })), liste]);
}
$('bGarder').onclick = () => { const c = image(v, 1280); if (c) nouvelle(Date.now(), [...tampon.slice(-6), c]); };
async function importer(f) { try { const b = await createImageBitmap(f); nouvelle(f.lastModified || Date.now(), [image(b, 1280)]); } catch { annonce('Cette image ne s\'ouvre pas.'); } }
$('fPhoto').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importer(f); };

// ---------- Album ----------
let tri = 'tous'; const enSaison = o => { const m = new Date().getMonth(); return o.saison === 'annee' || (o.saison === 'hiver' ? m > 8 || m < 3 : m > 2 && m < 9); };
async function album() {
  urls.forEach(URL.revokeObjectURL); urls = [];
  const l = await visites(), m = new Map(); for (const x of l) if (parNom.has(x.espece)) m.set(x.espece, (m.get(x.espece) || 0) + 1);
  $('compte').textContent = m.size ? `${m.size} oiseau${m.size > 1 ? 'x' : ''} sur ${OISEAUX.length}` : 'Prenez un oiseau en photo pour commencer';
  $('jauge').style.width = 100 * m.size / OISEAUX.length + '%';
  const inc = l.filter(x => !parNom.has(x.espece));
  $('inconnus').replaceChildren(...(inc.length ? [h('h2', {}, 'À reconnaître'), h('div', { class: 'vues', style: 'margin:12px 0 26px' }, inc.map(x => h('button', { class: 'vue', onclick: () => photo(x) }, h('img', { src: url(x.blob), alt: '' }), h('span', {}, x.espece || date(x.date, { day: 'numeric', month: 'long' })))))] : []));
  const o = OISEAUX.filter(o => tri === 'tous' || (tri === 'vus' ? m.has(o.nom) : enSaison(o))).sort((a, b) => m.has(b.nom) - m.has(a.nom));
  $('album').replaceChildren(...(o.length ? o.map(o => { const n = m.get(o.nom); return h('button', { class: 'carte' + (n ? '' : ' pasvu'), 'aria-label': `${o.nom}, ${n ? n + ' photo' + (n > 1 ? 's' : '') : 'pas encore vu'}`, onclick: () => fiche(o) }, h('img', { src: img(o), alt: '', loading: 'lazy' }), n && h('i', { 'aria-hidden': true }, String(n)), h('span', {}, o.nom)); }) : [h('p', { style: 'grid-column:1/-1' }, 'Aucun oiseau pour le moment. Le premier est peut-être déjà à la mangeoire.')]));
}
for (const b of document.querySelectorAll('.tri button')) b.onclick = () => { tri = b.dataset.tri; for (const x of document.querySelectorAll('.tri button')) x.setAttribute('aria-pressed', x === b); album(); };

async function fiche(o, remplacer) {
  const l = (await visites()).filter(x => x.espece === o.nom), premier = l.at(-1);
  const ecouter = h('button', { class: 'plein', onclick: () => { if (son && !son.paused) return son.pause(); son = new Audio(`chants/${o.id}.mp3`); son.onplay = () => ecouter.lastChild.textContent = 'Arrêter le chant'; son.onpause = son.onended = () => ecouter.lastChild.textContent = 'Écouter son chant'; son.play().catch(() => annonce('Le chant n\'a pas pu se charger.')); } }, h('span', {}, 'Écouter son chant'));
  const info = (t, d) => h('div', {}, h('dt', {}, t), h('dd', {}, d));
  ouvrir(o.nom, [
    h('div', { class: 'defile' }, [1, 2, 3].map(n => h('img', { src: img(o, n), alt: `${o.nom}, photo ${n}` }))),
    h('p', { class: 'voir' }, o.voir), o.chant && ecouter,
    l.length ? h('div', {}, h('h2', { style: 'margin-bottom:4px' }, 'Mes photos'), h('p', { style: 'margin-bottom:12px' }, `Vu pour la première fois le ${date(premier.date)}`), h('div', { class: 'vues' }, l.map(x => h('button', { class: 'vue', onclick: () => photo(x) }, h('img', { src: url(x.blob), alt: '' }), h('span', {}, date(x.date, { day: 'numeric', month: 'short', year: 'numeric' })))))) : h('div', { class: 'note' }, h('p', {}, 'Pas encore vu au jardin. Il attend sa première photo.')),
    h('dl', { class: 'infos' }, info('Quand le voir', SAISONS[o.saison]), info('Sa taille', `${o.cm} cm du bec à la queue`), info('Sa vie', o.vie), info('Ce qu\'il mange', o.mange), info('À la mangeoire', o.mangeoire), info('Son nid', o.nid)),
    h('div', { class: 'secret' }, h('b', {}, 'Le saviez-vous ?'), o.secret),
    h('p', { class: 'latin' }, 'Nom savant : ' + o.latin),
    h('p', { class: 'credits' }, `Photos recadrées, via iNaturalist : ${o.photos.join(' ; ')}.` + (o.chant ? ` Chant : ${o.chant}, domaine public (CC0).` : ''))], remplacer);
}
function photo(x) {
  ouvrir(x.espece || 'À reconnaître', [h('img', { class: 'photo', src: url(x.blob), alt: x.espece || 'Oiseau à reconnaître' }), h('p', { class: 'voir' }, `Le ${date(x.date)} à ${heure(x.date)}`), x.note && h('p', {}, x.note),
    h('button', { class: 'plein', onclick: async () => nouvelle(x.date, [image(await createImageBitmap(x.blob), 1280)], x) }, x.espece ? 'Changer d\'oiseau' : 'Chercher son nom'),
    h('div', { class: 'deux' }, h('button', { onclick: () => partager(x.blob, 'oiseau.jpg') }, 'Envoyer'), h('button', { onclick: async () => { if (confirm('Supprimer cette photo de l\'album ?')) { await bd('visites', 'readwrite', s => s.delete(x.id)); fermer(); annonce('Photo supprimée'); } } }, 'Supprimer'))]);
}

// ---------- Accueil et réglages ----------
function bienvenue() {
  const c = h('input', { type: 'password', autocomplete: 'off', value: lire() }), t = h('p', { role: 'status' });
  ouvrir('Le code de la caméra', [h('div', { class: 'fete' }, h('svg'), h('p', {}, 'Entrez le code une seule fois. Ce téléphone s\'en souviendra.')), h('label', {}, 'Code', c),
    h('button', { class: 'plein grand', onclick: async () => { const avant = lire(); ecrire(c.value.trim()); t.textContent = 'Un instant…'; try { await api('etat'); fermer(); annonce('C\'est bon !'); setTimeout(() => { aller('camera'); voir(); }, 100); } catch (e) { if (e.code === 'code' && avant) ecrire(avant); t.textContent = e.code === 'code' ? 'Ce n\'est pas le bon code. Vérifiez les majuscules et les tirets.' : e.message; } } }, 'Valider'), t]);
  $('contenu').querySelector('svg').outerHTML = '<svg class="petit" style="width:110px;height:99px"><use href="#rouge"/></svg>';
}
function reglages() {
  const t = h('p', { role: 'status' }), f = h('input', { type: 'file', accept: '.json,application/json', hidden: true, id: 'fImp' });
  f.onchange = async () => { const x = f.files[0]; f.value = ''; if (!x) return;
    try { const d = JSON.parse(await x.text()); for (const e of d) { if (!e.id || !String(e.blob).startsWith('data:image/')) throw 0; e.blob = await (await fetch(e.blob)).blob(); } await bd('visites', 'readwrite', s => { d.forEach(e => s.put(e)); }); t.textContent = `${d.length} photos remises dans l'album.`; } catch { t.textContent = 'Ce fichier n\'est pas une copie de l\'album.'; } };
  ouvrir('Réglages', [
    h('div', { class: 'note' }, h('h3', {}, 'Inviter quelqu\'un'), h('p', { style: 'margin-top:6px' }, 'Ce lien ouvre la caméra sans avoir à taper le code. Envoyez-le seulement à une personne de confiance.'), h('button', { class: 'plein', onclick: async () => { if (!lire()) return bienvenue(); const u = new URL('./', location.href).href + '#code=' + encodeURIComponent(lire()); if (navigator.share) navigator.share({ title: 'Oiseaux du jardin', text: 'La caméra des oiseaux du jardin', url: u }).catch(() => {}); else { try { await navigator.clipboard.writeText(u); t.textContent = 'Lien copié.'; } catch { t.textContent = 'Le partage n\'est pas possible ici.'; } } } }, 'Envoyer le lien')),
    h('div', { class: 'note' }, h('h3', {}, 'Mettre l\'album à l\'abri'), h('p', { style: 'margin-top:6px' }, 'L\'album n\'existe que sur ce téléphone. Gardez une copie de temps en temps.'), h('div', { class: 'deux', style: 'margin-top:12px' }, h('button', { class: 'plein', style: 'margin:0', onclick: async () => telecharger(new Blob([JSON.stringify(await Promise.all((await visites()).map(async x => ({ ...x, blob: await b64(x.blob) }))))], { type: 'application/json' }), 'album-oiseaux.json') }, 'Faire une copie'), h('label', { class: 'bouton', for: 'fImp', style: 'background:var(--lavande)' }, 'Reprendre une copie')), f),
    h('button', { onclick: bienvenue }, 'Changer le code'), t,
    h('p', { class: 'credits' }, 'Reconnaissance : MobileNetV2 iNaturalist Birds (Google, Apache 2.0), complété avec des photos d\'iNaturalist. Elle se fait sur ce téléphone et peut se tromper. Photos et chants : auteurs cités sur chaque page. Polices Grandstander et Nunito (OFL).')]);
}
$('bReg').onclick = reglages;
function accueil() {
  const H = new Date().getHours(), m = new Date().getMonth(), nuit = H < 7 || H > 20;
  $('bonjour').textContent = H < 5 || H >= 18 ? 'Bonsoir' : 'Bonjour';
  $('mot').textContent = nuit ? 'Les oiseaux dorment, à demain' : 'Qui est à la mangeoire ?';
  const l = OISEAUX.filter(enSaison), o = l[Math.floor(Date.now() / 864e5) % l.length];
  $('conseil').replaceChildren(h('button', { class: 'mot', onclick: () => fiche(o) }, h('img', { src: img(o), alt: '' }), h('span', {}, h('b', {}, 'L\'oiseau du jour'), `${o.nom}. ${o.secret}`)),
    h('div', { class: 'note', style: 'margin-top:12px' }, h('p', {}, m > 9 || m < 3 ? 'En hiver, donnez des graines non salées et de l\'eau. Jamais de pain ni de lait, et un coup de brosse à la mangeoire chaque semaine.' : 'Au printemps et en été, laissez les oiseaux chercher leurs insectes : gardez seulement de l\'eau fraîche.')));
}

(async () => {
  const c = location.hash.match(/^#code=(.+)$/); if (c) { try { ecrire(decodeURIComponent(c[1])); } catch {} }
  const partage = new URLSearchParams(location.search).has('partage'); history.replaceState(null, '', location.pathname);
  accueil(); voile('', 'Regarder la caméra');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (partage) { const k = await caches.open('oiseaux-partage'), r = await k.match('photo'); if (r) { await k.delete('photo'); return importer(await r.blob()); } }
  if (lire()) voir(); else voile('Bienvenue ! Il faut un code la première fois.', 'Entrer le code', bienvenue);
})();
