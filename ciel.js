'use strict';
// Le ciel suit le vrai soleil de Marseille : hauteur et course calculées selon la date et l'heure.
const Ciel = (() => {
  const LAT = 43.3 * Math.PI / 180, LON = 5.4, R = document.documentElement;
  function soleil(d) {
    const n = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5;
    const b = 2 * Math.PI * (n - 81) / 364, eq = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), dec = 23.45 * Math.PI / 180 * Math.sin(2 * Math.PI * (284 + n) / 365);
    const h = (((d.getUTCHours() * 60 + d.getUTCMinutes() + 4 * LON + eq) / 4) - 180) * Math.PI / 180;
    const alt = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(h)) * 180 / Math.PI;
    const demi = Math.acos((Math.sin(-.833 * Math.PI / 180) - Math.sin(LAT) * Math.sin(dec)) / (Math.cos(LAT) * Math.cos(dec)));
    const coucher = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + (720 + demi * 720 / Math.PI - 4 * LON - eq) * 6e4), lever = new Date(+coucher - demi * 1440 / Math.PI * 6e4);
    return { alt, matin: h < 0, part: Math.max(-1, Math.min(1, h / demi)), lever, coucher };
  }
  let etat;
  function peindre() {
    let d = new Date(); const q = location.hostname === 'localhost' && new URLSearchParams(location.search).get('heure'); if (q) d.setHours(+q.split(':')[0], +(q.split(':')[1] || 0));
    const s = soleil(d), nom = s.alt > 7 ? 'jour' : s.alt < -7 ? 'nuit' : s.matin ? 'aube' : 'soir';
    R.dataset.ciel = nom; const nuit = nom === 'nuit';
    R.style.setProperty('--ax', nuit ? '88%' : 50 + s.part * 36 + '%'); R.style.setProperty('--ay', nuit ? .4 : (.76 - Math.min(.4, Math.max(-6, s.alt) * .0145)).toFixed(3));
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', { jour: '#5fb0df', nuit: '#111d44', aube: '#8db4dd', soir: '#1f2f63' }[nom]);
    return etat = { nom, ...s };
  }
  peindre(); setInterval(() => { if (!document.hidden) peindre(); }, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) peindre(); });
  return { get etat() { return etat; }, peindre };
})();
