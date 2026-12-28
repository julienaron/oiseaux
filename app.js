'use strict';
const DEV = location.hostname === 'localhost';
const SERVEUR = DEV ? 'http://localhost:9002' : 'https://qxehwttangniwezajdqv.supabase.co/functions/v1/oiseaux';
const $ = id => document.getElementById(id);
const parNom = new Map(OISEAUX.map(o => [o.nom, o]));
const SAISONS = { annee: 'Toute l\'année en Provence', hiver: 'Surtout en hiver, d\'octobre à mars', ete: 'Au printemps et en été' };
const PAGES = [
  ['Les tout petits', '#2f6fa8', ['Mésange charbonnière', 'Mésange bleue', 'Mésange huppée', 'Mésange noire', 'Mésange à longue queue', 'Roitelet à triple bandeau', 'Troglodyte mignon', 'Pouillot véloce', 'Grimpereau des jardins']],
  ['Les chanteurs', '#b5452b', ['Rougegorge familier', 'Merle noir', 'Grive musicienne', 'Rougequeue noir', 'Rougequeue à front blanc', 'Fauvette à tête noire', 'Fauvette mélanocéphale', 'Accenteur mouchet', 'Bruant zizi']],
  ['Les croqueurs de graines', '#8a6414', ['Moineau domestique', 'Moineau friquet', 'Pinson des arbres', 'Pinson du Nord', 'Chardonneret élégant', 'Verdier d\'Europe', 'Serin cini', 'Tarin des aulnes', 'Grosbec casse-noyaux']],
  ['Les costauds', '#3f6b4c', ['Pic épeiche', 'Pic vert', 'Geai des chênes', 'Pie bavarde', 'Choucas des tours', 'Étourneau sansonnet', 'Tourterelle turque', 'Pigeon ramier', 'Goéland leucophée']],
  ['Les originaux', '#6b4a8c', ['Huppe fasciée', 'Guêpier d\'Europe', 'Petit-duc scops', 'Hirondelle rustique', 'Sittelle torchepot', 'Bergeronnette grise']]];
const ORDRE = PAGES.flatMap(p => p[2]);
const couleur = o => PAGES.find(p => p[2].includes(o.nom))?.[1] || '#1b566f';
const img = (o, n = 1) => `oiseaux/${o.id}-${n}.webp`;
const fr = t => t.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
function h(tag, p = {}, ...enfants) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(p)) if (k.startsWith('on')) e[k] = v; else if (k.startsWith('aria-')) e.setAttribute(k, v); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
  e.append(...enfants.flat().filter(x => x != null && x !== false).map(x => typeof x === 'string' ? fr(x) : x)); return e;
}
const date = (t, o = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(t).toLocaleDateString('fr-FR', o);
const heure = t => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ').replace(/^0/, '');
const maj = t => t[0].toUpperCase() + t.slice(1);
const doux = matchMedia('(prefers-reduced-motion:reduce)');
// Passage animé d'une vue à l'autre ; sans prise en charge, on change simplement de vue.
const fondu = f => { if (!document.startViewTransition || document.hidden) return f(); const t = document.startViewTransition(f); t.finished.catch(() => {}); t.ready.catch(() => {}); return t.updateCallbackDone; };
const svg = (nom, attrs, dedans) => { const e = document.createElementNS('http://www.w3.org/2000/svg', nom); for (const k in attrs) e.setAttribute(k, attrs[k]); if (dedans) e.innerHTML = dedans; return e; };
let tAnn; const A = $('annonce');
// Message bref, toujours au-dessus de tout, avec un retour en arrière quand c'est possible.
function annonce(t, annuler) {
  A.replaceChildren(h('span', { role: 'status' }), annuler ? h('button', { onclick: () => { A.hidePopover(); annuler(); } }, 'Annuler') : ''); if (A.matches(':popover-open')) A.hidePopover(); A.showPopover();
  A.firstChild.textContent = fr(t); clearTimeout(tAnn); tAnn = setTimeout(() => A.matches(':popover-open') && A.hidePopover(), annuler ? 8000 : 4500);
}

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
// Les messages techniques deviennent une phrase utile ; l'original reste consultable.
function clair(code, brut) {
  if (/^(code|code_absent|image|ia_absente|lien)$/.test(code)) return brut;
  if (/expired|subscri|permission|sign invalid|28841/i.test(brut)) return 'L\'accès à la caméra est à renouveler. Prévenez la personne qui a installé l\'appli.';
  if (code === 'ia') return 'L\'autre avis n\'est pas disponible. Choisissez dans la liste, ou gardez la photo pour plus tard.';
  return 'La caméra ne répond pas. Sa batterie est peut-être vide, ou le Wi-Fi coupé.';
}
async function api(action, plus) {
  if (!lire()) throw Object.assign(new Error('Il manque le code pour ouvrir la caméra.'), { code: 'code' });
  let r, j;
  try { r = await fetch(SERVEUR, { method: 'POST', headers: { 'content-type': 'application/json', 'x-code': lire() }, body: JSON.stringify({ action, ...plus }) }); j = await r.json(); }
  catch { throw new Error('Pas d\'internet sur ce téléphone. Vérifiez le Wi-Fi, puis réessayez.'); }
  if (!r.ok) { const m = clair(j.erreur, j.message || ''); throw Object.assign(new Error(m), { code: j.erreur, detail: m === j.message ? '' : j.message }); }
  return j;
}

// ---------- Pages ----------
let page = 'camera';
function aller(p) {
  if (p === page && !$('p-' + p).hidden) return scrollTo({ top: 0, behavior: 'smooth' });
  page = p; document.documentElement.dataset.page = p; for (const s of document.querySelectorAll('.page')) s.hidden = s.id !== 'p-' + p;
  for (const b of document.querySelectorAll('nav button')) b.dataset.page === p ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  document.querySelector('nav').style.setProperty('--i', ['camera', 'passages', 'album'].indexOf(p));
  scrollTo(0, 0);
  if (p !== 'camera' && enMarche()) stop('');
  if (p === 'passages') { films(); if (!dernierChargement || Date.now() - dernierChargement > 120000) passages(); }
  if (p === 'album') album();
}
for (const b of document.querySelectorAll('nav button')) b.onclick = () => aller(b.dataset.page);

// La feuille : une seule fenêtre pour tout le détail, que la touche retour du téléphone sait fermer.
const F = $('feuille'); let pile = [], tour = 0, son, derniere;
function peindre({ titre, contenu }) { son?.pause(); $('fTitre').textContent = titre; derniere = pile.at(-1)?.oiseau; $('contenu').replaceChildren(...[contenu].flat().filter(Boolean)); F.scrollTop = 0; }
function ouvrir(titre, contenu, remplacer, depuis, oiseau) {
  const v = { titre, contenu, oiseau }; if (remplacer && pile.length) pile[pile.length - 1] = v; else { pile.push(v); history.pushState({ n: pile.length }, ''); }
  tour++; if (depuis) depuis.style.viewTransitionName = depuis.closest('.cadre,.vue') ? 'prise' : 'timbre';
  return fondu(() => { if (depuis) depuis.style.viewTransitionName = ''; peindre(v); if (!F.open) F.showModal(); });
}
function fermer() { if (pile.length) history.go(-pile.length); }
addEventListener('popstate', e => { pile.length = Math.min(pile.length, e.state?.n || 0); tour++; if (pile.length) peindre(pile.at(-1)); else { const o = derniere; let c; fondu(async () => { tour++; son?.pause(); if (F.open) F.close(); if (page === 'album') { await album(); accueil(); c = o && [...document.querySelectorAll('[data-oiseau]')].find(x => x.dataset.oiseau === o)?.firstElementChild; if (c) { c.style.viewTransitionName = 'timbre'; setTimeout(() => c.style.viewTransitionName = '', 700); } } }); } derniere = pile.at(-1)?.oiseau; });
$('bRetour').onclick = () => history.back(); F.addEventListener('cancel', e => { e.preventDefault(); history.back(); });
F.addEventListener('close', () => { if (pile.length) fermer(); });

// ---------- Direct ----------
const v = $('v'); let hls, minuteur, tampon = [], prise, essai = 0;
const fen = $('fenetre'), enMarche = () => !!hls || fen.dataset.etat === 'attend';
function voile(t, bouton, action, detail) {
  fen.dataset.etat = bouton ? 'ferme' : 'attend'; dire(t || (bouton ? 'La caméra se repose' : ''), detail);
  $('bVoir').textContent = bouton || 'Refermer'; $('bVoir').classList.toggle('soleil', !!bouton); $('bVoir').onclick = bouton ? action || voir : () => stop('');
}
function dire(t, detail, bouton) { $('etat').replaceChildren(fr(t), ...(bouton ? [bouton] : [])); $('detail').hidden = !detail; $('detail').open = false; $('detail').lastElementChild.textContent = detail || ''; }
const outils = oui => { $('commandes').classList.toggle('la', oui); $('outils').inert = $('bGarder').inert = !oui; $('bVoir').inert = oui; $('bFilmer').disabled = !window.MediaRecorder || !(v.captureStream || v.mozCaptureStream); };
function repos() { clearTimeout(minuteur); dire('En direct'); minuteur = setTimeout(() => { dire('Pause dans 20 secondes', '', h('button', { class: 'lien', onclick: repos }, 'Rester')); minuteur = setTimeout(() => stop('La caméra se repose un peu', 'Rouvrir les volets'), 20000); }, 160000); }
let tVide, tDit; function stop(t, b = 'Ouvrir les volets', a, detail) { essai++; const n = essai; finFilm(); clearInterval(prise); clearTimeout(minuteur); v.pause(); hls?.destroy(); hls = null; clearTimeout(tVide); tVide = setTimeout(() => { if (n === essai) { v.removeAttribute('src'); v.load(); } }, 1200); outils(false); tampon = []; if (document.fullscreenElement) document.exitFullscreen(); if (t != null) voile(t, b, a, detail); }
function jouer(u, n) {
  return new Promise((ok, ko) => {
    const fin = e => { clearTimeout(t); v.removeEventListener('playing', bon); e ? ko(e) : ok(); };
    const bon = () => fin(), t = setTimeout(() => fin(new Error('La caméra dort encore. Réessayez dans un instant')), 25000);
    v.addEventListener('playing', bon);
    if (!window.Hls?.isSupported()) return fin(new Error('Ce téléphone ne sait pas lire la caméra. Essayez avec Chrome.'));
    hls?.destroy(); hls = new Hls({ liveSyncDurationCount: 2, manifestLoadingMaxRetry: 4 });
    hls.on(Hls.Events.ERROR, (_, d) => { if (!d.fatal || n !== essai) return; if (v.readyState > 2 && !v.paused) stop('L\'image s\'est arrêtée.', 'Rouvrir les volets'); else fin(new Error('L\'image n\'arrive pas pour le moment.')); });
    hls.on(Hls.Events.MANIFEST_PARSED, () => v.play().catch(() => {}));
    hls.loadSource(u); hls.attachMedia(v);
  });
}
async function voir() {
  if (!lire()) return bienvenue();
  stop(); const n = ++essai, debut = Date.now(); voile('Je réveille la caméra…'); clearTimeout(tDit); tDit = setTimeout(() => { if (n === essai) { dire('Encore quelques secondes…'); tDit = setTimeout(() => { if (n === essai) dire('Elle a le sommeil lourd…'); }, 9000); } }, 7000);
  try {
    const d = await api('direct'); if (n !== essai) return;
    // L'adresse directe est parfois interdite aux pages web : on le vérifie d'abord, pour ne pas perdre de temps.
    let libre = true; try { await fetch(d.url, { cache: 'no-store' }); } catch { libre = false; } if (n !== essai) return;
    try { if (!libre) throw 0; await jouer(d.url, n); } catch { if (n !== essai) return; await jouer(d.relais, n); }
    await new Promise(r => setTimeout(r, Math.max(0, 2300 - (Date.now() - debut)))); if (n !== essai) return;
    clearTimeout(tDit);
    fen.dataset.etat = 'ouvert'; outils(true); navigator.vibrate?.(12);
    prise = setInterval(() => { const c = image(v, 1280); if (c) { tampon.push(c); if (tampon.length > 7) tampon.shift(); } }, 1000);
    repos();
  } catch (e) { if (n === essai) stop(e.message, e.code === 'code' ? 'Entrer le code' : 'Réessayer', e.code === 'code' ? bienvenue : voir, e.detail); }
}
v.addEventListener('loadedmetadata', () => { // Le format est retenu pour la prochaine fois : le changer maintenant ferait sauter la page.
  if (v.videoWidth) try { localStorage.setItem('oiseaux-format', Math.max(1.2, Math.min(1.8, v.videoWidth / v.videoHeight)).toFixed(3)); } catch {} });
try { const f = +localStorage.getItem('oiseaux-format'); if (f) $('cadre').style.setProperty('--format', f); } catch {}
$('bFermer').onclick = () => stop('');
$('bGrand').onclick = () => { const c = $('cadre'); if (c.requestFullscreen) c.requestFullscreen().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); else v.webkitEnterFullscreen?.(); };
$('bQuitter').onclick = () => document.exitFullscreen();
$('bSon').onclick = () => { v.muted = !v.muted; $('bSon').querySelector('use').setAttribute('href', v.muted ? '#i-muet' : '#i-son'); $('bSon').setAttribute('aria-pressed', !v.muted); $('bSon').setAttribute('aria-label', v.muted ? 'Activer le son' : 'Couper le son'); };
document.addEventListener('visibilitychange', () => { if (document.hidden && enMarche()) stop(''); });

// ---------- Filmer ----------
let film; const FILM_MAX = 60;
function finFilm() { if (film) { const f = film; film = null; clearInterval(f.t); if (f.r.state !== 'inactive') f.r.stop(); } $('rec').hidden = true; $('bFilmer').lastElementChild.textContent = 'Filmer'; }
$('bFilmer').onclick = () => {
  if (film) return finFilm();
  try {
    const type = ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
    const r = new MediaRecorder((v.captureStream || v.mozCaptureStream).call(v), type ? { mimeType: type } : {}), bouts = [], debut = Date.now(), vignette = image(v, 480);
    r.ondataavailable = e => e.data.size && bouts.push(e.data);
    r.onstop = async () => { if (!bouts.length) return annonce('Le film est vide. Réessayez.'); try { await bd('films', 'readwrite', s => s.put({ id: id(), date: debut, blob: new Blob(bouts, { type: r.mimeType.split(';')[0] || 'video/webm' }), vignette: null })); annonce('Film gardé dans Passages'); if (page === 'passages') films(); } catch { annonce('Plus assez de place pour garder le film.'); } };
    r.start(1000); let s = 0; film = { r, t: setInterval(() => { $('rec').textContent = `Je filme : ${++s} s`; if (s >= FILM_MAX) finFilm(); }, 1000) };
    $('rec').textContent = 'Je filme'; $('rec').hidden = false; $('bFilmer').lastElementChild.textContent = 'Arrêter';
  } catch { annonce('Ce téléphone ne permet pas de filmer.'); }
};
async function jeter(table, x, texte, apres) { await bd(table, 'readwrite', s => s.delete(x.id)); fermer(); apres(); annonce(texte, async () => { await bd(table, 'readwrite', s => s.put(x)); apres(); annonce('C\'est remis en place'); }); }
async function films() {
  const l = (await bd('films', 'readonly', s => s.getAll())).sort((a, b) => b.date - a.date);
  $('films').replaceChildren(l.length ? h('div', { class: 'vues' }, l.map(f => h('button', { class: 'vue', onclick: () => voirFilm(f) }, h('video', { src: url(f.blob) + '#t=0.5', muted: true, preload: 'metadata', playsinline: true }), h('span', {}, `${date(f.date, { day: 'numeric', month: 'short' })}, ${heure(f.date)}`)))) : h('div', { class: 'note' }, h('p', {}, 'Touchez « Filmer » sous la caméra : vos films se rangeront ici.')));
}
function voirFilm(f) {
  const vid = h('video', { class: 'photo', src: url(f.blob), controls: true, playsinline: true, autoplay: true });
  ouvrir(`Le ${date(f.date, { day: 'numeric', month: 'long' })} à ${heure(f.date)}`, [vid, h('button', { class: 'plein', onclick: () => { const c = image(vid, 1280); if (c) nouvelle(f.date, [c]); } }, 'Quel est cet oiseau ?'),
    h('div', { class: 'deux' }, h('button', { onclick: () => partager(f.blob, 'oiseau.' + (f.blob.type.includes('mp4') ? 'mp4' : 'webm')) }, 'Envoyer'), h('button', { onclick: () => jeter('films', f, 'Film supprimé', films) }, 'Supprimer'))]);
}

// ---------- Passages repérés par la caméra ----------
let dernierChargement = 0;
async function passages() {
  const z = $('listePassages'); z.replaceChildren(h('div', { class: 'note' }, h('p', {}, 'Je regarde qui est passé…')));
  try {
    const r = await api('passages'); dernierChargement = Date.now();
    if (!r.passages.length) return z.replaceChildren(h('div', { class: 'note' }, h('p', {}, r.refus ? 'La caméra ne donne pas encore ses passages.' : 'La caméra n\'a signalé aucun passage ces sept derniers jours. Si des oiseaux sont venus, vérifiez dans Smart Life que la détection de mouvement est allumée.'), r.refus && technique(r.refus), versSmartLife()));
    const jours = new Map(); for (const p of r.passages) { const j = new Date(p.t).toDateString(); jours.has(j) ? jours.get(j).push(p) : jours.set(j, [p]); }
    const auj = new Date().toDateString(), hier = new Date(Date.now() - 864e5).toDateString();
    z.replaceChildren(...(r.images === true ? [] : [h('div', { class: 'note' }, h('p', {}, 'Voici les heures de passage. Les images restent dans Smart Life pour l\'instant.'), r.refus && technique(r.refus), versSmartLife())]),
      ...[...jours].flatMap(([j, l]) => {
        const im = l.filter(p => p.image), sans = l.filter(p => !p.image);
        return [h('h2', { class: 'jour' }, (j === auj ? 'Aujourd\'hui' : j === hier ? 'Hier' : maj(date(l[0].t, { weekday: 'long', day: 'numeric', month: 'long' }))) + ` : ${l.length} passage${l.length > 1 ? 's' : ''}`),
          im.length && h('div', { class: 'vues' }, im.map(p => { const i = h('img', { src: p.image, alt: '', loading: 'lazy', crossorigin: 'anonymous' }); i.onerror = () => i.replaceWith(h('div', { class: 'vide' })); return h('button', { class: 'vue', onclick: () => voirPassage(p, i) }, i, h('span', {}, heure(p.t))); })),
          sans.length && h('div', { class: 'heures' }, sans.map(p => h('span', {}, heure(p.t))))].filter(Boolean);
      }));
  } catch (e) { z.replaceChildren(h('div', { class: 'note' }, h('p', {}, e.message), e.detail && technique(e.detail), h('button', { class: 'plein', onclick: e.code === 'code' ? bienvenue : passages }, e.code === 'code' ? 'Entrer le code' : 'Réessayer'))); }
}
const technique = t => h('details', {}, h('summary', {}, 'Détail technique'), h('p', {}, t));
const versSmartLife = () => /Android/.test(navigator.userAgent) && h('a', { class: 'bouton plein', style: 'text-decoration:none', href: 'intent://#Intent;package=com.tuya.smartlife;scheme=tuyasmart;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.tuya.smartlife;end' }, 'Ouvrir Smart Life');
function voirPassage(p, depuis) {
  const i = h('img', { class: 'photo neuve', src: p.image, alt: 'Passage repéré par la caméra', crossorigin: 'anonymous' });
  ouvrir(maj(`${date(p.t, { weekday: 'long', day: 'numeric' })}, ${heure(p.t)}`), [i, h('button', { class: 'plein grand', onclick: async () => { try { await i.decode(); nouvelle(p.t, [image(i, 1280)]); } catch { annonce('Cette image n\'est plus disponible.'); } } }, 'Quel est cet oiseau ?'), h('button', { class: 'plein grand', onclick: () => voirVideo(p) }, 'Voir la vidéo')].filter(Boolean), false, depuis?.isConnected ? depuis : null);
}
// ---------- Vidéo enregistrée sur la carte de la caméra ----------
function voirVideo(p) {
  if (enMarche()) stop('');
  const vid = h('video', { playsinline: true, 'aria-label': 'Vidéo enregistrée par la caméra' }), mot = h('p', { role: 'status' }, 'Un instant…'), attente = h('div', { class: 'attente' }, h('span', { class: 'oeuf' }), mot);
  const cadre = h('div', { class: 'cadre lecteur' }, vid, attente), suite = h('div', { class: 'suite' });
  let arreter = () => {}, rec, bouts = [], parti = false;
  const finir = () => { parti = true; arreter(); if (rec?.state === 'recording') rec.stop(); };
  const lancer = async () => {
    parti = false; suite.replaceChildren(); attente.hidden = false; cadre.classList.remove('vu');
    try {
      const { lireCarte } = await import('./carte.js'); if (parti) return;
      arreter = lireCarte({ config: () => api('liaison'), t: p.t, video: vid, noter: texte => api('journal', { texte }).catch(() => {}),
        dire: m => { mot.textContent = m; if (!m) { attente.hidden = true; cadre.classList.add('vu'); enregistrer(); } },
        fini: () => { if (rec?.state === 'recording') rec.stop(); },
        rate: (m, detail) => { if (cadre.classList.contains('vu')) { if (rec?.state === 'recording') rec.stop(); return; } attente.hidden = true; suite.replaceChildren(...[h('div', { class: 'note' }, h('p', {}, m), detail && technique(detail), h('button', { class: 'plein', onclick: lancer }, 'Réessayer')), h('div', { class: 'note' }, h('p', {}, 'Elle reste aussi dans Smart Life, au stockage local.'), versSmartLife())]); } });
      if (parti) arreter();
    } catch { attente.hidden = true; suite.replaceChildren(h('div', { class: 'note' }, h('p', {}, 'Pas d\'internet sur ce téléphone. Vérifiez le Wi-Fi, puis réessayez.'), h('button', { class: 'plein', onclick: lancer }, 'Réessayer'))); }
  };
  // La caméra ne lit qu'une fois : on garde ce qui passe, pour pouvoir revoir et ranger la vidéo.
  const enregistrer = () => {
    try {
      const type = ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
      bouts = []; rec = new MediaRecorder(vid.srcObject, type ? { mimeType: type } : {}); rec.ondataavailable = e => e.data.size && bouts.push(e.data);
      rec.onstop = () => { if (parti || !bouts.length) return; const blob = new Blob(bouts, { type: rec.mimeType.split(';')[0] || 'video/webm' });
        vid.srcObject = null; vid.src = url(blob); vid.controls = true;
        suite.replaceChildren(h('button', { class: 'plein grand', onclick: async e => { const b = e.currentTarget; b.disabled = true; try { await bd('films', 'readwrite', s => s.put({ id: id(), date: p.t, blob, vignette: null })); b.replaceWith(h('p', { class: 'voir', style: 'text-align:center' }, 'Vidéo gardée dans Mes films')); films(); } catch { b.disabled = false; annonce('Plus assez de place pour garder la vidéo.'); } } }, 'Garder cette vidéo'), h('button', { onclick: () => { const c = image(vid, 1280); if (c) nouvelle(p.t, [c]); } }, 'Quel est cet oiseau ?')); };
      rec.start(1000);
    } catch { rec = null; }
  };
  Promise.resolve(ouvrir(`Vidéo de ${heure(p.t)}`, [cadre, suite])).then(() => { if (!cadre.isConnected) return; son = { pause: finir }; lancer(); });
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

// ---------- Petits sons ----------
// Fabriqués sur place, très doux : deux notes quand on reconnaît l'oiseau, un coup de tampon feutré, quelques notes pour un nouveau timbre.
const muet = () => { try { return localStorage.getItem('oiseaux-sons') === 'non'; } catch { return false; } };
let ctxSon;
function jouerSon(nom, c, sortie, t) {
  const note = (f, d, force = 1, duree = .9) => [[1, 1], [2, .22], [3.01, .07]].forEach(([k, v]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.09 * v * force, t + d + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d + duree / Math.sqrt(k)); o.connect(g).connect(sortie); o.start(t + d); o.stop(t + d + duree); });
  const tampon = d => {
    const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(190, t + d); o.frequency.exponentialRampToValueAtTime(85, t + d + .09); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.24, t + d + .005); g.gain.exponentialRampToValueAtTime(.0001, t + d + .17); o.connect(g).connect(sortie); o.start(t + d); o.stop(t + d + .2);
    const n = Math.floor(c.sampleRate * .07), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    const s = c.createBufferSource(), p = c.createBiquadFilter(), h2 = c.createGain(); s.buffer = b; p.type = 'lowpass'; p.frequency.value = 1300; h2.gain.value = .16; s.connect(p).connect(h2).connect(sortie); s.start(t + d);
  };
  if (nom === 'trouve') { note(784, 0, .7, .7); note(1046.5, .13, .8); }
  if (nom === 'range') tampon(0);
  if (nom === 'timbre') { tampon(0); [659.3, 784, 1046.5].forEach((f, i) => note(f, .2 + i * .11, .8)); }
  if (nom === 'page') { tampon(0); [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => note(f, .2 + i * .12, .85, 1.2)); }
}
function sonner(nom) { if (muet() || document.hidden) return; try { ctxSon ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctxSon.state === 'suspended') ctxSon.resume(); jouerSon(nom, ctxSon, ctxSon.destination, ctxSon.currentTime + .02); } catch {} }
// Au moment où le tampon touche le timbre ; rien si on a déjà quitté la page.
const sonnerDans = (nom, ms) => { const n = tour; setTimeout(() => n === tour && sonner(nom), ms); };

function nouvelle(quand, vues, existante, depuis) {
  let c = vues.at(-1); const barre = h('div', { class: 'avance', role: 'progressbar', 'aria-label': 'Recherche du nom' }, h('i')), grande = h('img', { class: 'photo neuve', alt: 'Votre photo', src: c.toDataURL('image/jpeg', .8) }), zone = h('div', { class: 'choix' }), phrase = h('p', { class: 'voir', role: 'status' }), suite = h('div', { class: 'choix' });
  const bande = vues.length > 1 && h('div', { class: 'bande' }, vues.map((x, i) => h('button', { 'aria-pressed': i === vues.length - 1, 'aria-label': `Image ${i + 1}`, onclick: e => { c = x; for (const b of bande.children) b.setAttribute('aria-pressed', b === e.currentTarget); analyser(); } }, h('img', { src: x.toDataURL('image/jpeg', .5), alt: '' }))));
  const garder = async o => {
    try {
      const deja = (await visites()).some(x => o && x.espece === o.nom && x.id !== existante?.id);
      existante = { note: '', ...existante, id: existante?.id || id(), date: quand, blob: image2 || existante?.blob, espece: o?.nom || '', latin: o?.latin || '' };
      await bd('visites', 'readwrite', s => s.put(existante));
      navigator.storage?.persist?.();
      if (!o) { annonce('Photo gardée dans « À reconnaître »'); return fermer(); }
      const premier = (await visites()).filter(x => x.espece === o.nom).at(-1).date; feuillet = Math.max(0, PAGES.findIndex(p => p[2].includes(o.nom)));
      const vus = new Set((await visites()).map(x => x.espece)), complete = !deja && PAGES[feuillet][2].every(n => vus.has(n));
      const suite = [h('button', { class: 'plein grand', onclick: () => fiche(o, true) }, 'Voir sa page'), h('button', { onclick: fermer }, 'Terminer'), h('button', { class: 'lien', style: 'background:none;text-decoration:underline;text-underline-offset:5px', onclick: () => choisir(garder) }, 'Ce n\'est pas lui ?')];
      if (deja) { ouvrir('C\'est rangé', [h('div', { class: 'heros' }, timbre(o, premier), h('p', { class: 'voir', style: 'text-align:center' }, 'Une photo de plus dans son album')), ...suite], true); return sonnerDans('range', 250); }
      ouvrir('Nouveau timbre', [h('div', { class: 'fete' }, h('div', { class: 'collage' }, trou(o), timbre(o, premier)), h('p', { class: 'voir apres' }, `${o.nom} rejoint votre album`), complete && h('p', { class: 'medaille apres' }, `Page complète : ${PAGES[feuillet][0].toLowerCase()} !`)), ...suite], true);
      sonnerDans(complete ? 'page' : 'timbre', doux.matches ? 200 : 1420); if (!doux.matches) setTimeout(() => navigator.vibrate?.([16, 60, 10]), 1450);
    } catch { annonce('Plus assez de place pour garder la photo.'); }
  };
  let image2;
  const carte = (o, texte) => h('button', { onclick: () => garder(o) }, h('img', { src: img(o), alt: '' }), h('span', {}, o.nom, h('small', {}, texte)));
  async function analyser() {
    const n = ++tour; image2 = await jpeg(c); grande.src = url(image2); zone.replaceChildren(barre); barre.firstChild.style.scale = '.03 1'; phrase.textContent = 'Je cherche son nom…';
    suite.replaceChildren(h('button', { onclick: () => choisir(garder) }, 'Le choisir dans la liste'), h('button', { onclick: () => garder(null) }, 'Je ne sais pas, garder la photo'), h('button', { class: 'lien', onclick: e => avis(e.currentTarget) }, 'Demander un autre avis'));
    try {
      const r = await Reconnaitre(c, (x, premiere) => { if (n !== tour) return; barre.setAttribute('aria-valuenow', Math.round(x * 100)); barre.firstChild.style.scale = Math.max(.03, x) + ' 1'; if (premiere) phrase.textContent = 'J\'apprends les oiseaux, une seule fois…'; else if (x) phrase.textContent = x < .4 ? 'Je regarde sa forme…' : x < .75 ? 'Je regarde ses couleurs…' : 'Je crois que je sais…'; }); if (n !== tour) return; const [a] = r.liste;
      if (r.aucun > .6) { phrase.textContent = 'Je ne vois pas d\'oiseau sur cette image.'; zone.replaceChildren(); return; }
      phrase.textContent = a.p > .75 ? 'Je suis presque sûr. C\'est lui ?' : a.p > .4 ? 'Je pense que c\'est l\'un d\'eux.' : 'J\'hésite. Lequel lui ressemble ?';
      zone.replaceChildren(...r.liste.filter((x, i) => !i || x.p > .04).map(x => carte(x.o, x.o.voir))); if (a.p > .4) sonner('trouve');
    } catch (e) { if (n === tour) { zone.replaceChildren(); phrase.textContent = 'La recherche n\'a pas pu démarrer. Choisissez dans la liste.'; } }
  }
  // Second avis : seule action qui envoie la photo sur internet, et seulement si on la demande.
  async function avis(b) {
    if (!b.dataset.sur) { b.dataset.sur = 1; const p = h('div', { class: 'note' }, h('p', {}, 'La photo sera envoyée sur internet à Claude, qui la regardera. Cela coûte au plus quelques centimes.'), h('div', { class: 'deux' }, h('button', { class: 'plein', onclick: () => { p.remove(); avis(b); } }, 'Envoyer'), h('button', { style: 'background:var(--papier2)', onclick: () => { p.remove(); delete b.dataset.sur; b.hidden = false; } }, 'Non merci'))); b.hidden = true; b.after(p); p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    const n = ++tour; phrase.textContent = 'Je demande un autre avis…';
    try {
      const r = await api('identifier', { image: (await b64(image2)).split(',')[1], mois: date(quand, { month: 'long' }) }); if (n !== tour) return;
      const l = (r.propositions || []).slice(0, 3); phrase.textContent = l.length ? 'Voici l\'autre avis.' : 'Pas d\'oiseau reconnu non plus.';
      zone.replaceChildren(...l.map(p => { const o = parNom.get(p.nom) || OISEAUX.find(x => x.latin === p.latin); return o ? carte(o, p.indice || o.voir) : h('div', { class: 'note' }, h('b', {}, p.nom), h('p', {}, 'Il n\'est pas dans l\'album de Provence.')); }));
    } catch (e) { if (n === tour) phrase.textContent = e.message; }
  }
  ouvrir('Quel oiseau ?', [grande, bande, phrase, zone, suite], false, depuis); analyser();
}
function choisir(ok, titre = 'Choisir l\'oiseau') {
  const liste = h('div', { class: 'choix' }), filtre = t => liste.replaceChildren(...OISEAUX.filter(o => sans(o.nom).includes(sans(t))).map(o => h('button', { onclick: () => ok(o) }, h('img', { src: img(o), alt: '', loading: 'lazy' }), h('span', {}, o.nom, h('small', {}, o.voir)))));
  const sans = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); filtre('');
  ouvrir(titre, [h('label', {}, 'Tapez son nom', h('input', { type: 'search', oninput: e => filtre(e.target.value) })), liste]);
}
$('bGarder').onclick = () => { const c = image(v, 1280); if (c) { navigator.vibrate?.(18); nouvelle(Date.now(), [...tampon.slice(-6), c], null, v); } };
$('bAjout').onclick = () => $('fPhoto').click();
$('bChercher').onclick = () => choisir(o => fiche(o), 'Chercher un oiseau');
async function importer(f) { try { const b = await createImageBitmap(f); nouvelle(f.lastModified || Date.now(), [image(b, 1280)]); } catch { annonce('Cette image ne s\'ouvre pas.'); } }
$('fPhoto').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importer(f); };

// ---------- Timbres ----------
function cachet(t) {
  const d = new Date(t), c = '<circle cx="42" cy="42" r="31"/><circle cx="42" cy="42" r="35.500"/><path d="M79 27q8-6 16 0t16 0M79 38q8-6 16 0t16 0M79 49q8-6 16 0t16 0M79 60q8-6 16 0t16 0"/>';
  return svg('svg', { class: 'cachet', viewBox: '0 0 112 84', 'aria-hidden': 'true' }, `<g fill="none" class="halo">${c}</g><g fill="none" stroke="currentColor" stroke-width="2">${c}</g><text x="42" y="31">jardin</text><text x="42" y="47" style="font-size:15px">${d.getDate()} ${['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'][d.getMonth()]}</text><text x="42" y="61">${d.getFullYear()}</text>`);
}
const timbre = (o, premier, petit) => h('span', { class: 'timbre', style: `--t:${couleur(o)}` }, h('img', { src: petit ? `mini/${o.id}.webp` : img(o), alt: '', decoding: 'async' }), h('span', {}, o.nom), premier && cachet(premier));
const trou = o => h('span', { class: 'trou' }, h('img', { src: `mini/${o.id}-g.webp`, alt: '', decoding: 'async' }), h('span', {}, o.nom));

// ---------- Album ----------
let tri = 'tous'; const enSaison = o => { const m = new Date().getMonth(); return o.saison === 'annee' || (o.saison === 'hiver' ? m > 8 || m < 3 : m > 2 && m < 9); };
let feuillet = 0, albumVu = '';
async function album() {
  const l = await visites(), cle = tri + l.map(x => x.id + x.espece).join();
  if (cle === albumVu && $('album').firstChild) return; albumVu = cle; // rien de neuf : on garde les pages déjà dessinées
  const m = new Map(); for (const x of l) if (parNom.has(x.espece)) { const e = m.get(x.espece) || { n: 0 }; e.n++; e.t = x.date; m.set(x.espece, e); }
  $('compte').textContent = m.size ? `${m.size} timbre${m.size > 1 ? 's' : ''} sur ${OISEAUX.length}` : 'Une photo, un timbre';
  const inc = l.filter(x => !parNom.has(x.espece));
  $('inconnus').replaceChildren(...(inc.length ? [h('h2', {}, 'À reconnaître'), h('div', { class: 'vues', style: 'margin:14px 0 30px' }, inc.map(x => h('button', { class: 'vue', onclick: () => photo(x) }, h('img', { src: url(x.blob), alt: '' }), h('span', {}, x.espece || date(x.date, { day: 'numeric', month: 'long' })))))] : []));
  const cas = o => { const e = m.get(o.nom); return h('button', { class: 'case', 'data-oiseau': o.nom, 'aria-label': `${o.nom}, ${e ? e.n + ' photo' + (e.n > 1 ? 's' : '') + ', vu le ' + date(e.t) : 'pas encore vu'}`, onclick: ev => fiche(o, false, ev.currentTarget.firstElementChild) }, e ? timbre(o, e.t, true) : trou(o), e?.n > 1 && h('i', { class: 'compteur', 'aria-hidden': true, style: 'font-style:normal' }, String(e.n))); };
  if (tri !== 'tous') {
    const o = OISEAUX.filter(o => tri === 'vus' ? m.has(o.nom) : enSaison(o)).sort((a, b) => m.has(b.nom) - m.has(a.nom)); $('onglets').replaceChildren();
    return $('album').replaceChildren(h('div', { class: 'planche' }, o.length ? h('div', { class: 'grille' }, o.map(cas)) : h('p', { style: 'padding:12px' }, 'Encore aucun timbre. Le premier oiseau est peut-être déjà à la mangeoire.')));
  }
  const livre = h('div', { class: 'livre', tabindex: '-1' }, PAGES.map(p => h('div', { class: 'feuillet' }, h('div', {}, h('div', { class: 'grille' }, p[2].map(n => cas(parNom.get(n))))))));
  $('onglets').replaceChildren(...PAGES.map((p, i) => h('button', { role: 'tab', class: p[2].every(n => m.has(n)) && 'complet', 'aria-selected': i === feuillet, onclick: () => livre.scrollTo({ left: i * livre.clientWidth, behavior: doux.matches ? 'auto' : 'smooth' }) }, p[0], h('small', {}, p[2].every(n => m.has(n)) ? 'page complète' : `${p[2].filter(n => m.has(n)).length} sur ${p[2].length}`))));
  let sauve = 0; try { sauve = +localStorage.getItem('oiseaux-copie') || 0; } catch {}
  const abri = l.length >= 10 && Date.now() - sauve > 60 * 864e5 && h('div', { class: 'note', style: 'margin-top:20px' }, h('p', {}, `Vous avez déjà ${l.length} photos. Gardez-en une copie, au cas où le téléphone se perdrait.`), h('button', { class: 'plein', onclick: copier }, 'Faire une copie'));
  $('album').replaceChildren(livre, abri || ''); livre.scrollLeft = feuillet * livre.clientWidth;
  const marquer = c => [...$('onglets').children].forEach((b, i) => { b.setAttribute('aria-selected', i === feuillet); if (c && i === feuillet) $('onglets').scrollTo({ left: b.offsetLeft - 40, behavior: 'smooth' }); });
  $('onglets').scrollLeft = $('onglets').children[feuillet].offsetLeft - 40;
  let fin; livre.addEventListener('scroll', () => { clearTimeout(fin); fin = setTimeout(() => { const i = Math.round(livre.scrollLeft / livre.clientWidth); if (i !== feuillet && PAGES[i]) { feuillet = i; marquer(true); } }, 70); }, { passive: true });
}
for (const b of document.querySelectorAll('.tri button')) b.onclick = () => { tri = b.dataset.tri; for (const x of document.querySelectorAll('.tri button')) x.setAttribute('aria-pressed', x === b); album(); };

// Le chant dessine ses propres ondes sur le bouton.
let audio;
function boutonChant(o) {
  const t = h('span', {}, 'Écouter son chant'), c = h('canvas', { width: 640, height: 148, 'aria-hidden': true });
  return h('button', { class: 'plein chant', onclick: async () => {
    if (son && !son.paused) return son.pause();
    const a = son = new Audio(`chants/${o.id}.mp3`); let an;
    try { audio ||= new AudioContext(); audio.resume(); an = audio.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .82; const src = audio.createMediaElementSource(a); src.connect(an); an.connect(audio.destination); } catch { an = null; }
    const g = c.getContext('2d'), d = an && new Uint8Array(an.frequencyBinCount);
    const onde = () => { g.clearRect(0, 0, 640, 148); if (a.paused || !c.isConnected) return; an.getByteFrequencyData(d); g.fillStyle = 'rgba(255,217,125,.42)'; for (let i = 0; i < 40; i++) { const k = d[8 + Math.floor(Math.abs(i - 19.5) * 3)] / 255, y = 8 + k * 128; g.beginPath(); g.roundRect(i * 16 + 3, 74 - y / 2, 10, y, 5); g.fill(); } requestAnimationFrame(onde); };
    a.onplay = () => { t.textContent = 'Arrêter le chant'; if (an) onde(); }; a.onpause = a.onended = () => t.textContent = 'Écouter son chant'; a.play().catch(() => annonce('Le chant n\'a pas pu se charger.'));
  } }, c, t);
}
const MOIS = { annee: () => true, hiver: m => m > 8 || m < 3, ete: m => m > 2 && m < 9 };
async function fiche(o, remplacer, depuis) {
  const l = (await visites()).filter(x => x.espece === o.nom), premier = l.at(-1), grand = timbre(o, premier?.date), info = (t, d) => h('div', {}, h('dt', {}, t), h('dd', {}, d));
  const autres = h('div', { class: 'autres' }, [1, 2, 3].map(n => h('button', { 'aria-pressed': n === 1, 'aria-label': `Photo ${n}`, onclick: e => { const b = e.currentTarget; fondu(() => { grand.firstElementChild.src = img(o, n); for (const x of autres.children) x.setAttribute('aria-pressed', x === b); }); } }, h('img', { src: img(o, n), alt: '' }))));
  const rang = ORDRE.indexOf(o.nom), voisin = (d, t) => { const x = parNom.get(ORDRE[(rang + d + ORDRE.length) % ORDRE.length]); return h('button', { onclick: () => fiche(x, true) }, h('span', {}, h('small', {}, t), x.nom)); };
  return ouvrir(o.nom, [
    h('div', { class: 'heros' }, grand, autres), h('p', { class: 'voir' }, o.voir), o.chant && boutonChant(o),
    l.length ? h('div', {}, h('h2', { style: 'margin-bottom:4px' }, 'Mes photos'), h('p', { style: 'margin-bottom:14px' }, `Première rencontre le ${date(premier.date)}`), h('div', { class: 'vues' }, l.map(x => h('button', { class: 'vue', onclick: () => photo(x) }, h('img', { src: url(x.blob), alt: '' }), h('span', {}, date(x.date, { day: 'numeric', month: 'short', year: 'numeric' })))))) : h('div', { class: 'note' }, h('p', {}, 'Pas encore vu au jardin. Prenez-le en photo et son timbre sera à vous.')),
    h('div', {}, h('h3', {}, 'Quand le voir'), h('p', {}, SAISONS[o.saison]), h('div', { class: 'annee', 'aria-hidden': true }, [...'JFMAMJJASOND'].map((x, i) => h('i', { style: 'font-style:normal', class: (MOIS[o.saison](i) ? 'oui' : '') + (i === new Date().getMonth() ? ' ici' : '') }, x)))),
    h('dl', { class: 'infos' }, info('Sa vie', o.vie), info('Ce qu\'il mange', o.mange), info('À la mangeoire', o.mangeoire), info('Son nid', o.nid), info('Sa taille', `${o.cm} cm du bec à la queue`)),
    h('div', { class: 'secret' }, h('b', {}, 'Le saviez-vous ?'), o.secret), h('div', { class: 'deux voisins' }, voisin(-1, 'Précédent'), voisin(1, 'Suivant')), h('p', { class: 'latin' }, 'Nom savant : ' + o.latin),
    h('p', { class: 'credits' }, `Photos recadrées, via iNaturalist : ${o.photos.join(' ; ')}.` + (o.chant ? ` Chant : ${o.chant}, domaine public (CC0).` : ''))], remplacer, depuis, o.nom);
}
function photo(x) {
  ouvrir(x.espece || 'À reconnaître', [h('img', { class: 'photo', src: url(x.blob), alt: x.espece || 'Oiseau à reconnaître' }), h('p', { class: 'voir' }, `Le ${date(x.date)} à ${heure(x.date)}`), x.note && h('p', {}, x.note),
    h('button', { class: 'plein', onclick: async () => nouvelle(x.date, [image(await createImageBitmap(x.blob), 1280)], x) }, x.espece ? 'Changer d\'oiseau' : 'Chercher son nom'),
    h('div', { class: 'deux' }, h('button', { onclick: () => partager(x.blob, 'oiseau.jpg') }, 'Envoyer'), h('button', { onclick: () => jeter('visites', x, 'Photo supprimée', album) }, 'Supprimer'))]);
}

// ---------- Accueil et réglages ----------
function bienvenue() {
  const c = h('input', { type: 'text', id: 'code', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: lire() }), t = h('p', { role: 'status', class: 'erreur' });
  ouvrir('Le code de la caméra', [h('div', { class: 'fete' }, h('p', {}, 'Entrez le code une seule fois. Ce téléphone s\'en souviendra.')), h('form', { style: 'display:grid;gap:16px', onsubmit: async e => { e.preventDefault(); const avant = lire(); ecrire(c.value.trim()); if (!lire()) { t.textContent = 'Écrivez d\'abord le code reçu.'; c.focus(); return; } t.textContent = 'Un instant…'; try { await api('etat'); fermer(); annonce('C\'est bon !'); setTimeout(() => { if (page !== 'camera') aller('camera'); voir(); }, 500); } catch (e) { if (e.code === 'code' && avant) ecrire(avant); t.textContent = e.code === 'code' ? 'Ce n\'est pas le bon code. Vérifiez les majuscules et les tirets.' : e.message; c.focus(); } } }, h('label', { for: 'code' }, 'Code'), c, t, h('button', { class: 'plein grand', type: 'submit' }, 'Valider'))]);
}
function aide() {
  try { localStorage.setItem('oiseaux-guide', 1); } catch {}
  const pas = (t, ...d) => h('div', {}, h('dt', {}, t), ...d.map(x => h('dd', {}, x)));
  ouvrir('Comment ça marche', [h('dl', { class: 'infos' },
    pas('Regarder les oiseaux', 'Touchez « Ouvrir les volets ». La caméra met quelques secondes à se réveiller, puis se repose au bout de trois minutes pour garder sa batterie.'),
    pas('Gagner un timbre', 'Quand un oiseau est là, touchez « Prendre une photo ». L\'appli propose son nom : touchez le bon, et son timbre se colle dans l\'album.', 'S\'il est déjà parti, choisissez une des petites images juste avant.'),
    pas('Voir qui est venu', 'L\'onglet Passages montre ce que la caméra a repéré toute seule, et vos films.'),
    pas('Une erreur ?', 'Une photo supprimée se récupère avec « Annuler ». Un mauvais nom se corrige : ouvrez la photo, puis « Changer d\'oiseau ».'),
    pas('La caméra ne s\'ouvre pas', 'Vérifiez le Wi-Fi, puis réessayez une minute plus tard. Si rien ne change, sa batterie est sans doute à recharger.')), h('button', { class: 'plein grand', onclick: () => history.back() }, 'J\'ai compris')]);
}
async function copier() { telecharger(new Blob([JSON.stringify(await Promise.all((await visites()).map(async x => ({ ...x, blob: await b64(x.blob) }))))], { type: 'application/json' }), 'album-oiseaux.json'); try { localStorage.setItem('oiseaux-copie', Date.now()); } catch {} annonce('Copie enregistrée dans vos téléchargements'); albumVu = ''; if (page === 'album') album(); }
function reglages() {
  const t = h('p', { role: 'status' }), f = h('input', { type: 'file', accept: '.json,application/json', hidden: true, id: 'fImp' });
  f.onchange = async () => { const x = f.files[0]; f.value = ''; if (!x) return;
    try { const d = JSON.parse(await x.text()); for (const e of d) { if (!e.id || !String(e.blob).startsWith('data:image/')) throw 0; e.blob = await (await fetch(e.blob)).blob(); } await bd('visites', 'readwrite', s => { d.forEach(e => s.put(e)); }); t.textContent = `${d.length} photos remises dans l'album.`; } catch { t.textContent = 'Ce fichier n\'est pas une copie de l\'album.'; } };
  ouvrir('Réglages', [
    h('button', { class: 'plein', onclick: aide }, 'Comment ça marche'),
    h('div', { class: 'note' }, h('h3', {}, 'Inviter quelqu\'un'), h('p', { style: 'margin-top:6px' }, 'Ce lien ouvre la caméra sans avoir à taper le code. Envoyez-le seulement à une personne de confiance.'), h('button', { class: 'plein', onclick: async () => { if (!lire()) return bienvenue(); const u = new URL('./', location.href).href + '#code=' + encodeURIComponent(lire()); if (navigator.share) navigator.share({ title: 'Oiseaux du jardin', text: 'La caméra des oiseaux du jardin', url: u }).catch(() => {}); else { try { await navigator.clipboard.writeText(u); t.textContent = 'Lien copié.'; } catch { t.textContent = 'Le partage n\'est pas possible ici.'; } } } }, 'Envoyer le lien')),
    h('div', { class: 'note' }, h('h3', {}, 'Mettre l\'album à l\'abri'), h('p', { style: 'margin-top:6px' }, 'L\'album n\'existe que sur ce téléphone. Gardez une copie de temps en temps.'), h('div', { class: 'deux', style: 'margin-top:12px' }, h('button', { class: 'plein', style: 'margin:0', onclick: copier }, 'Faire une copie'), h('label', { class: 'bouton', for: 'fImp', style: 'background:var(--papier2)' }, 'Reprendre une copie')), f),
    h('button', { 'aria-pressed': !muet(), onclick: e => { const b = e.currentTarget, coupe = !muet(); try { localStorage.setItem('oiseaux-sons', coupe ? 'non' : 'oui'); } catch {} b.setAttribute('aria-pressed', !coupe); b.textContent = coupe ? 'Petits sons : coupés' : 'Petits sons : activés'; if (!coupe) sonner('timbre'); } }, muet() ? 'Petits sons : coupés' : 'Petits sons : activés'),
    h('button', { onclick: bienvenue }, 'Changer le code'), t,
    h('p', { class: 'credits' }, 'Reconnaissance : MobileNetV2 iNaturalist Birds (Google, Apache 2.0), complété avec des photos d\'iNaturalist. Elle se fait sur ce téléphone et peut se tromper. Photos et chants : auteurs cités sur chaque page. Polices Young Serif et Mulish (OFL).')]);
}
$('bReg').onclick = reglages;
function accueil() {
  const c = Ciel.etat, H = new Date(), m = H.getMonth();
  $('bonjour').textContent = c.nom === 'nuit' || c.nom === 'soir' ? 'Bonsoir' : 'Bonjour';
  $('mot').textContent = c.nom === 'nuit' ? `Les oiseaux dorment. Le soleil se lève à ${heure(H > c.coucher ? +c.lever + 864e5 : c.lever)}` : c.nom === 'soir' ? `Le soleil se couche à ${heure(c.coucher)}, dernières visites` : c.nom === 'aube' ? 'Le jour se lève, ils ont faim' : 'Qui est à la fenêtre ?';
  const l = OISEAUX.filter(enSaison), o = l[Math.floor(Date.now() / 864e5) % l.length];
  let guide = 1; try { guide = localStorage.getItem('oiseaux-guide'); } catch {}
  $('conseil').replaceChildren(guide ? '' : h('button', { class: 'premiere', onclick: e => { aide(); e.currentTarget.remove(); } }, 'Première visite ? Suivez le guide'), h('button', { class: 'carte', onclick: e => fiche(o, false, e.currentTarget.lastElementChild) }, h('span', {}, h('b', {}, 'L\'oiseau du jour'), o.secret), timbre(o)),
    h('div', { class: 'ardoise' }, h('p', {}, m > 9 || m < 3 ? 'En hiver : des graines non salées et de l\'eau. Jamais de pain ni de lait. Un coup de brosse à la mangeoire chaque semaine.' : 'Au printemps et en été, les oiseaux cherchent leurs insectes : gardez seulement de l\'eau fraîche.')));
}
// Décor : lames des volets, lavande, étoiles et oiseaux de passage.
function decor() {
  for (const x of document.querySelectorAll('.lames')) x.append(...Array.from({ length: 12 }, () => h('i')));
  const brins = [[14, -9, 40], [25, -3, 52], [36, 2, 46], [47, -1, 56], [58, 6, 44]].map(([x, dx, H]) => `<g><path d="M${x} 62Q${x} ${62 - H / 2} ${x + dx} ${62 - H}" stroke="#5f7d4e" stroke-width="2.400" fill="none"/>${Array.from({ length: 7 }, (_, k) => `<ellipse cx="${x + dx * (.6 + k * .066)}" cy="${62 - H * (.62 + k * .066)}" rx="${4.6 - k * .42}" ry="3" fill="${k % 2 ? '#9a84cf' : '#7560ab'}"/>`).join('')}</g>`).join('');
  for (const p of ['pot1', 'pot2']) $(p).append(svg('svg', { class: 'brins', viewBox: '0 0 72 92' }, brins), svg('svg', { viewBox: '0 0 72 92' }, '<path d="M9 64h54l-7 28H16z" fill="#b9552f"/><path d="M5 58h62v10H5z" fill="#d27048"/>'));
  for (const p of ['pot1', 'pot2']) $(p).onclick = () => { navigator.vibrate?.(8); if (!doux.matches) $(p).firstElementChild.animate([{ rotate: '0deg' }, { rotate: '11deg' }, { rotate: '-9deg' }, { rotate: '6deg' }, { rotate: '-3deg' }, { rotate: '0deg' }], { duration: 1300, easing: 'ease-out' }); };
  let g = 7; const al = () => (g = g * 16807 % 2147483647) / 2147483647; $('etoiles').append(...[30, 16].map(n => h('b', {}, Array.from({ length: n }, () => h('i', { style: `left:${al() * 100}%;top:${al() * 165}px;opacity:${.4 + al() * .6};scale:${.5 + al() * .7}` })))));
  const envol = () => {
    if (doux.matches || document.hidden || F.open || Ciel.etat.nom === 'nuit') return;
    const n = 1 + Math.floor(Math.random() * 4), y = 112 + Math.random() * 50, t = 11 + Math.random() * 7;
    for (let i = 0; i < n; i++) { const e = svg('svg', { width: 26 - i * 2, height: 12, viewBox: '0 0 26 12', style: `left:${-40 - i * 24}px;top:${y + (i % 2 ? 1 : -1) * i * 8}px;--duree:${t}s;--monte:${-50 + Math.random() * 30}px` }, `<path style="animation-delay:-${Math.random().toFixed(2)}s" d="M2 9Q7 1 13 8Q19 1 24 9"/>`); e.addEventListener('animationend', x => { if (x.target === e) e.remove(); }); $('vols').append(e); }
  };
  setTimeout(envol, 1500); setInterval(envol, 19000); setInterval(() => { if (page === 'camera' && !document.hidden) accueilTexte(); }, 60000);
}
const accueilTexte = () => { const c = $('conseil').children; if (c.length) { const garde = [...c]; accueil(); $('conseil').replaceChildren(...garde); } };

(async () => {
  const c = location.hash.match(/^#code=(.+)$/); if (c) { try { ecrire(decodeURIComponent(c[1])); } catch {} }
  const partage = new URLSearchParams(location.search).has('partage'); history.replaceState(null, '', location.pathname + (DEV ? location.search.replace(/[?&]partage=1/, '') : ''));
  decor(); accueil(); voile('', 'Ouvrir les volets');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (partage) { const k = await caches.open('oiseaux-partage'), r = await k.match('photo'); if (r) { await k.delete('photo'); return importer(await r.blob()); } }
  if (lire()) setTimeout(() => { if (page === 'camera' && !document.hidden && fen.dataset.etat === 'ferme') voir(); }, 900); else voile('Bienvenue ! La première fois, il faut un code.', 'Entrer le code', bienvenue);
})();
