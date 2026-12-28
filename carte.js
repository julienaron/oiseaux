// Lecture d'une vidéo de la carte mémoire : liaison directe entre le téléphone et la caméra.
const attendre = ms => new Promise(r => setTimeout(r, ms)), hasard = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => (x % 36).toString(36)).join('');
const CODECS = { audio: /PCM[AU]/i, video: /H264/i };
let biblio;
const charger = () => biblio ||= new Promise((ok, non) => { const s = document.createElement('script'); s.src = 'mqtt.min.js'; s.onload = ok; s.onerror = () => { biblio = null; s.remove(); non(new Error('Pas d\'internet sur ce téléphone.')); }; document.head.append(s); });

// Images H.265 reçues par paquets : on recolle, on décode avec la puce du téléphone, on dessine.
const HEVC = ['hev1.1.6.L153.B0', 'hvc1.1.6.L153.B0', 'hev1.1.6.L120.B0'], DEBUT = [0, 0, 0, 1];
async function lecteurH265(video, pas) {
  let config;
  if ('VideoDecoder' in window) for (const codec of HEVC) if (!config && (await VideoDecoder.isConfigSupported({ codec, codedWidth: 2304, codedHeight: 1296 }).catch(() => 0)).supported) config = { codec, optimizeForLatency: true };
  if (!config) return null;
  const toile = document.createElement('canvas'), g = toile.getContext('2d', { alpha: false }), compte = { paquets: 0, images: 0, cles: 0, perdus: 0, autres: {} };
  let dec, attendCle = true, unites = [], cle = false, heure0 = null, base = 0, temps = null, morceau = null, seq = null, actif = false, dernier = 0, reglages = {}, minuteries = new Set(), vu = false;
  const dessiner = f => {
    if (!vu) { vu = true; const k = Math.min(1, 1280 / f.displayWidth); toile.width = Math.round(f.displayWidth * k / 2) * 2; toile.height = Math.round(f.displayHeight * k / 2) * 2; pas(`décodé ${f.displayWidth}x${f.displayHeight}`); video.srcObject = toile.captureStream(); video.play().catch(() => {}); }
    g.drawImage(f, 0, 0, toile.width, toile.height); f.close(); compte.images++;
  };
  const neuf = () => { attendCle = true; try { dec?.close(); } catch {} dec = new VideoDecoder({ error: e => { pas('décodeur ' + e.message.slice(0, 80)); if (actif) neuf(); }, output: f => {
    const du = f.timestamp / 1000; if (heure0 === null || Math.abs(performance.now() - base - (du - heure0)) > 4000) { heure0 = du; base = performance.now() + 350; }
    const m = setTimeout(() => { minuteries.delete(m); dessiner(f); }, Math.max(0, base + du - heure0 - performance.now())); minuteries.add(m); } }); dec.configure(config); };
  const livrer = () => {
    if (!unites.length) return; const u = unites, k = cle; unites = []; cle = false;
    if (attendCle && !k) return; if (k) { compte.cles++; for (const n of [34, 33, 32]) if (reglages[n] && !u.some(x => (x[0] >> 1 & 63) === n)) u.unshift(reglages[n]); }
    const data = new Uint8Array(u.reduce((a, x) => a + 4 + x.length, 0)); let o = 0; for (const x of u) { data.set(DEBUT, o); data.set(x, o + 4); o += 4 + x.length; }
    attendCle = false; if (dec.state === 'configured') dec.decode(new EncodedVideoChunk({ type: k ? 'key' : 'delta', timestamp: Math.round(temps / 90 * 1000), data }));
  };
  const unite = n => { const t = n[0] >> 1 & 63; if (t >= 32 && t <= 34) reglages[t] = n.slice(); if (t >= 16 && t <= 21) cle = true; if (t < 35) unites.push(n.slice()); };
  let tour = 0, brutPrec = null;
  return {
    compte, dernier: () => dernier, reste: () => minuteries.size,
    demarrer() { actif = true; unites = []; morceau = null; seq = null; heure0 = null; neuf(); },
    fermer() { actif = false; minuteries.forEach(clearTimeout); try { dec?.close(); } catch {} },
    paquet(b, ssrc) {
      if (b.length < 13) return; const d = new DataView(b.buffer, b.byteOffset, b.length), pt = b[1] & 127;
      let o = 12 + 4 * (b[0] & 15); if (b[0] & 16) o += 4 + 4 * d.getUint16(o + 2); const fin = b[0] & 32 ? b.length - b[b.length - 1] : b.length; if (fin - o < 3) return;
      if (ssrc ? d.getUint32(8) !== ssrc : pt < 95) { const c = compte.autres; c[pt] = c[pt] || { n: 0, taille: fin - o, t: d.getUint32(4), octets: [...b.slice(o, o + 6)].join('.') }; if (++c[pt].n === 2) c[pt].pasTemps = d.getUint32(4) - c[pt].t; return; }
      compte.paquets++; dernier = Date.now(); if (!actif) return;
      const q = d.getUint16(2), brut = d.getUint32(4); if (seq !== null && q !== (seq + 1 & 65535)) { compte.perdus++; morceau = null; } seq = q;
      if (brutPrec !== null && brut < brutPrec && brutPrec - brut > 2 ** 31) tour += 2 ** 32; brutPrec = brut; const ts = brut + tour;
      if (ts !== temps) { livrer(); temps = ts; }
      const n = b.subarray(o, fin), t = n[0] >> 1 & 63;
      if (t === 49) { const e = n[2]; if (e & 128) morceau = [new Uint8Array([n[0] & 129 | (e & 63) << 1, n[1]])]; if (morceau) { morceau.push(n.slice(3)); if (e & 64) { const x = new Uint8Array(morceau.reduce((a, y) => a + y.length, 0)); let p = 0; for (const y of morceau) { x.set(y, p); p += y.length; } morceau = null; unite(x); } } }
      else if (t === 48) { for (let p = 2; p + 2 < n.length;) { const l = n[p] << 8 | n[p + 1]; unite(n.subarray(p + 2, p + 2 + l)); p += 2 + l; } }
      else unite(n);
      if (b[1] & 128) livrer();
    },
  };
}

/** Joue sur `video` l'enregistrement le plus proche de `t`. Rend une fonction qui arrête tout. */
export function lireCarte({ config, t, video, dire, fini, rate, noter }) {
  let mq, pc, canal, h2, ferme = false, vu = false, relance, garde; const etapes = [], ecoutes = new Map(), session = hasard(32), debut = Date.now();
  const pas = x => { etapes.push(`${((Date.now() - debut) / 1000).toFixed(1)}s ${x}`); };
  const bilan = () => { if (etapes.length) noter?.(etapes.splice(0).join(' | ')); };
  const arreter = () => {
    if (ferme) return; ferme = true; clearInterval(relance); clearTimeout(garde);
    try { envoyer(302, 'disconnect', { mode: 'webrtc' }); } catch {}
    if (h2) { const k = h2.compte; pas(`h265 paquets ${k.paquets} images ${k.images} clés ${k.cles} trous ${k.perdus} autres ${JSON.stringify(k.autres).slice(0, 260)}`); h2.fermer(); }
    try { pc?.close(); } catch {} setTimeout(() => { try { mq?.end(true); } catch {} }, 400); bilan();
  };
  const echec = (texte, detail) => { if (ferme) return; pas('échec ' + (detail || texte)); arreter(); rate(texte, detail); };
  let envoyer = () => {};
  (async () => {
    dire('Je réveille la caméra…');
    const [c] = await Promise.all([config(), charger()]); if (ferme) return;
    const m = c.messagerie, moi = m.de.split('/')[3], principal = c.videos.find(v => v.flux === 2);
    pas(`fiche ${c.videos.map(v => v.flux + ':' + v.codec).join(',') || 'vide'}`);
    // 2 = H.264, 4 = H.265 : la carte contient l'image principale, qui voyage par un canal à part quand elle est en H.265.
    const h265 = principal?.codec === 4;
    if (h265) { h2 = await lecteurH265(video, pas); if (ferme) return; if (!h2) return echec('Ce téléphone ne sait pas lire le format de cette caméra.', 'H.265 absent'); pas('lecteur H.265'); }
    mq = window.mqtt.connect(m.url, { clientId: m.client, username: m.nom, password: m.passe, keepalive: 60, connectTimeout: 12000, reconnectPeriod: 0, protocolVersion: 4 });
    envoyer = (protocol, type, msg, tid = '') => mq.publish(m.vers, JSON.stringify({ protocol, pv: '2.2', t: Math.floor(Date.now() / 1000), data: { header: { type, from: moi, to: c.id, sub_dev_id: '', sessionid: session, moto_id: c.moto, tid }, msg } }), { qos: 1 });
    await new Promise((ok, non) => { mq.once('connect', ok); mq.once('error', e => non(new Error('messagerie ' + e.message))); mq.once('close', () => non(new Error('messagerie fermée'))); setTimeout(() => non(new Error('messagerie muette')), 15000); });
    pas('messagerie'); mq.on('error', e => pas('messagerie ' + e.message));
    await mq.subscribeAsync(m.de, { qos: 1 }); if (ferme) return;
    const file = []; let repondu = false;
    mq.on('message', (_, brut) => {
      let x; try { x = JSON.parse(brut.toString()); } catch { return; }
      const e = x.data?.header, d = x.data?.msg; if (!e || e.sessionid !== session || ferme) return;
      if (e.type === 'answer' && !repondu) { repondu = true; clearInterval(relance); pas('réponse'); pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }).then(() => file.splice(0).forEach(ajouter)).catch(z => echec('La caméra a mal répondu.', 'réponse ' + z.message)); }
      else if (e.type === 'candidate') { const k = String(d.candidate || '').replace(/^a=/, '').trim(); if (k) pc.remoteDescription ? ajouter(k) : file.push(k); }
      else if (e.type === 'disconnect') { pas('fermée ' + JSON.stringify(d).slice(0, 120)); d?.sdk_code === 12 || d?.info === 'refused' ? echec('La caméra est déjà utilisée. Fermez Smart Life et le direct, puis réessayez.', 'occupée') : echec('La caméra a coupé.', 'coupée'); }
      else if (e.type === 'playbackFinish') { pas('fin'); const t0 = Date.now(), voir = () => { if (ferme) return; if (h2 && Date.now() - t0 < 25000 && (Date.now() - h2.dernier() < 1200 || h2.reste())) return setTimeout(voir, 300); if (!vu) return echec('La vidéo est passée, mais sans image.', 'sans image'); arreter(); fini(); }; setTimeout(voir, 500); }
      else { if (e.type !== 'recordQueryByDay' || d?.resCode) pas(`${e.type} ${d?.resCode ?? ''}`); ecoutes.get(e.type)?.(d); }
    });
    const ajouter = k => pc.addIceCandidate({ sdpMid: '0', sdpMLineIndex: 0, candidate: k }).catch(() => {});
    if (c.reveil) mq.publish('m/w/' + c.id, new Uint8Array(c.reveil.match(/../g).map(h => parseInt(h, 16))), { qos: 1 });

    pc = new RTCPeerConnection({ iceServers: c.ices, bundlePolicy: 'max-bundle' });
    // Le son d'abord, sinon la caméra répond de travers ; et un message court, car elle n'accepte que 8 Ko.
    for (const [genre, sens] of [['audio', 'sendrecv'], ['video', 'recvonly']]) {
      const r = pc.addTransceiver(genre, { direction: sens }), l = RTCRtpReceiver.getCapabilities?.(genre)?.codecs.filter(k => CODECS[genre].test(k.mimeType) && !/packetization-mode=0/.test(k.sdpFmtpLine || ''));
      if (l?.length) try { r.setCodecPreferences(l); } catch {}
    }
    const flux = new MediaStream(); pc.ontrack = e => { if (!h265) { flux.addTrack(e.track); video.srcObject = flux; } pas('piste ' + e.track.kind); };
    const relie = new Promise((ok, non) => { pc.onconnectionstatechange = () => { pas(pc.connectionState); if (pc.connectionState === 'connected') ok(); if (pc.connectionState === 'failed') { non(new Error('liaison impossible')); echec('La liaison avec la caméra a échoué. Réessayez.', 'liaison'); } }; setTimeout(() => non(new Error(repondu ? 'liaison trop longue' : 'caméra muette')), 40000); });
    relie.catch(() => {});
    let pret = Promise.resolve();
    if (h265) {
      canal = pc.createDataChannel('fmp4Stream', { maxRetransmits: 5 }); canal.binaryType = 'arraybuffer'; let ssrc = 0;
      const dis = (type, msg) => canal.send(JSON.stringify({ type, msg }));
      pret = new Promise(ok => { canal.onopen = () => { pas('canal'); dis('codec', ''); setTimeout(ok, 8000); };
        canal.onmessage = e => { if (typeof e.data !== 'string') return h2.paquet(new Uint8Array(e.data), ssrc);
          let x; try { x = JSON.parse(e.data); } catch { return; } pas(`canal ${x.type} ${String(x.msg).slice(0, 60)}`);
          if (x.type === 'codec') dis('start', 'frame'); if (x.type === 'recv') { try { ssrc = JSON.parse(x.msg).video.ssrc; } catch {} dis('complete', ''); ok(); } }; });
    }
    const offre = await pc.createOffer(), bouts = []; let partie = false;
    pc.onicecandidate = e => { if (!e.candidate?.candidate || e.candidate.candidate.includes('.local')) return; const k = { mode: 'webrtc', candidate: 'a=' + e.candidate.candidate }; bouts.push(k); if (partie) envoyer(302, 'candidate', k); };
    await pc.setLocalDescription(offre);
    const corps = { mode: 'webrtc', sdp: offre.sdp.replace(/\r\na=extmap[^\r\n]*/g, ''), stream_type: 0, auth: c.auth, datachannel_enable: h265, token: c.ices, replay: { is_replay: 1 } };
    const proposer = () => { partie = true; envoyer(302, 'offer', corps); bouts.forEach(k => envoyer(302, 'candidate', k)); };
    proposer(); pas(`offre ${corps.sdp.length}`); let essais = 0; relance = setInterval(() => ++essais > 6 ? clearInterval(relance) : proposer(), 4000);
    await relie; await pret; if (ferme) return;

    dire('Je cherche la vidéo sur la carte…');
    const j = new Date(t), liste = await new Promise((ok, non) => {
      const tout = [], demander = () => envoyer(312, 'recordQueryByDay', { mode: 'webrtc', pageId: -1, channel: 0, event: 'all', year: j.getFullYear(), month: j.getMonth() + 1, day: j.getDate() }, crypto.randomUUID());
      let n = 0; const fin = setTimeout(() => tout.length ? ok(tout) : non(new Error('liste muette')), 30000);
      ecoutes.set('recordQueryByDay', d => {
        if (d.resCode === -6 && n++ < 4) return setTimeout(demander, 400 * n);
        if (d.resCode) { clearTimeout(fin); return non(new Error('liste ' + d.resCode)); }
        tout.push(...(d.files || [])); if (d.totalPageNum === undefined || d.pageId >= d.totalPageNum) { clearTimeout(fin); ok(tout); }
      }); demander();
    });
    if (ferme) return; pas(`${liste.length} vidéos`);
    const s = t / 1000, ecart = f => s < f.st ? f.st - s : s > f.ed ? s - f.ed : 0, f = liste.filter(x => x.st).sort((a, b) => ecart(a) - ecart(b))[0];
    if (!f || ecart(f) > 90) return echec('Pas de vidéo sur la carte à cette heure-là.', f ? `écart ${Math.round(ecart(f))}s` : 'liste vide');
    pas(`choix ${f.ed - f.st}s écart ${Math.round(ecart(f))}s`); dire('La vidéo arrive…');
    const depart = f.ed - f.st > 120 ? Math.max(f.st, Math.floor(s) - 5) : f.st;
    if (h2) { let lance = false; const go = () => { if (!lance && !ferme) { lance = true; h2.demarrer(); } }; ecoutes.set('playbackStart', go); setTimeout(go, 3000); }
    envoyer(312, 'playbackStart', { mode: 'webrtc', operation: 'start', st: f.st, ed: f.ed, playTime: depart, webrtc_sessionid: session }, crypto.randomUUID());
    garde = setTimeout(() => echec('La vidéo n\'arrive pas. Réessayez.', 'pas d\'image'), 25000);
    const ok = () => { if (ferme || vu) return; vu = true; clearTimeout(garde); pas(`image ${video.videoWidth}x${video.videoHeight}`); bilan(); dire('');
      garde = setTimeout(() => { arreter(); fini(); }, (f.ed - depart + (h2 ? 25 : 6)) * 1000); };
    video.readyState >= 2 && video.videoWidth ? ok() : video.addEventListener('loadeddata', ok, { once: true });
    if (!h2) await video.play().catch(() => {});
  })().catch(e => echec(e.code || /internet/.test(e.message) ? e.message : 'Je n\'arrive pas à joindre la carte de la caméra.', e.detail || e.message));
  return arreter;
}
