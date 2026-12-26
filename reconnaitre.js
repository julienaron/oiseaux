'use strict';
// Reconnaissance gratuite, faite sur le téléphone : aucune photo n'est envoyée.
// Réseau MobileNetV2 iNaturalist Birds (Google, licence Apache 2.0) + dernière couche apprise sur 42 oiseaux de Provence.
const Reconnaitre = (() => {
  let pret;
  const charger = () => pret ||= (async () => {
    await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'ort.wasm.min.js'; s.onload = ok; s.onerror = () => ko(new Error('chargement')); document.head.append(s); });
    ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL('./', location.href).href;
    const [session, tete] = await Promise.all([ort.InferenceSession.create('oiseaux.onnx', { executionProviders: ['wasm'] }), fetch('tete.bin').then(r => { if (!r.ok) throw new Error('chargement'); return r.arrayBuffer(); })]);
    return { session, tete: new Float32Array(tete) };
  })().catch(e => { pret = null; throw e; });
  const N = OISEAUX.length + 1; // la dernière case veut dire « pas d'oiseau »
  async function vue(m, src, x, y, c) {
    const k = document.createElement('canvas'); k.width = k.height = 224;
    const g = k.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, x, y, c, c, 0, 0, 224, 224);
    const p = g.getImageData(0, 0, 224, 224).data, t = new Uint8Array(224 * 224 * 3);
    for (let i = 0, j = 0; i < p.length; i += 4) { t[j++] = p[i]; t[j++] = p[i + 1]; t[j++] = p[i + 2]; }
    const r = await m.session.run({ [m.session.inputNames[0]]: new ort.Tensor('uint8', t, [1, 224, 224, 3]) }), e = r[m.session.outputNames[0]].data;
    const s = new Float64Array(N); let max = -1e9;
    for (let i = 0; i < N; i++) { let v = m.tete[N * 1280 + i]; for (let d = 0; d < 1280; d++) v += m.tete[i * 1280 + d] * e[d]; s[i] = v; max = Math.max(max, v); }
    let tot = 0; for (let i = 0; i < N; i++) tot += s[i] = Math.exp(s[i] - max); return s.map(v => v / tot);
  }
  // L'oiseau n'est pas toujours au centre : on regarde l'image entière puis plusieurs morceaux.
  return async function (src, avance = () => {}) {
    avance(0, !pret); const m = await charger(), L = src.width, H = src.height, c = Math.min(L, H), d = c * .62, zones = [[(L - c) / 2, (H - c) / 2, c]];
    if (L > H * 1.2) zones.push([0, 0, c], [L - c, 0, c]);
    for (const fx of [.12, .5, .88]) for (const fy of [.25, .75]) zones.push([(L - d) * fx, (H - d) * fy, d]);
    const total = new Float64Array(N); let poids = 0, fait = 0;
    for (const z of zones) { const s = await vue(m, src, ...z), oiseau = 1 - s[N - 1], w = Math.max(...s.subarray(0, N - 1)) ** 2 * oiseau + .02; for (let i = 0; i < N; i++) total[i] += s[i] * w; poids += w; avance(++fait / zones.length, false); await new Promise(r => setTimeout(r)); }
    const p = total.map(v => v / poids);
    return { aucun: p[N - 1], liste: OISEAUX.map((o, i) => ({ o, p: p[i] })).sort((a, b) => b.p - a.p).slice(0, 3) };
  };
})();
