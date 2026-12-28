// Lecture d'une vidéo de la carte mémoire : liaison directe entre le téléphone et la caméra.
const attendre = ms => new Promise(r => setTimeout(r, ms)), hasard = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => (x % 36).toString(36)).join('');
const CODECS = { audio: /PCM[AU]/i, video: /H264/i };
let biblio;
const charger = () => biblio ||= new Promise((ok, non) => { const s = document.createElement('script'); s.src = 'mqtt.min.js'; s.onload = ok; s.onerror = () => { biblio = null; s.remove(); non(new Error('Pas d\'internet sur ce téléphone.')); }; document.head.append(s); });

/** Joue sur `video` l'enregistrement le plus proche de `t`. Rend une fonction qui arrête tout. */
export function lireCarte({ config, t, video, dire, fini, rate, noter }) {
  let mq, pc, ferme = false, relance, garde; const etapes = [], ecoutes = new Map(), session = hasard(32), debut = Date.now();
  const pas = x => { etapes.push(`${((Date.now() - debut) / 1000).toFixed(1)}s ${x}`); };
  const bilan = () => { if (etapes.length) noter?.(etapes.splice(0).join(' | ')); };
  const arreter = () => {
    if (ferme) return; ferme = true; clearInterval(relance); clearTimeout(garde);
    try { envoyer(302, 'disconnect', { mode: 'webrtc' }); } catch {}
    try { pc?.close(); } catch {} setTimeout(() => { try { mq?.end(true); } catch {} }, 400); bilan();
  };
  const echec = (texte, detail) => { if (ferme) return; pas('échec ' + (detail || texte)); arreter(); rate(texte, detail); };
  let envoyer = () => {};
  (async () => {
    dire('Je réveille la caméra…');
    const [c] = await Promise.all([config(), charger()]); if (ferme) return;
    const m = c.messagerie, moi = m.de.split('/')[3], principal = c.videos.find(v => v.flux === 2), second = c.videos.find(v => v.flux === 4);
    pas(`fiche ${c.videos.map(v => v.flux + ':' + v.codec).join(',') || 'vide'}`);
    // 2 = H.264, 4 = H.265 : si l'image principale est en H.265, on demande l'image réduite.
    const petite = principal?.codec === 4 && second?.codec === 2, h265 = principal?.codec === 4 && !petite;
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
      else if (e.type === 'playbackFinish') { pas('fin'); arreter(); fini(); }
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
    const flux = new MediaStream(); pc.ontrack = e => { flux.addTrack(e.track); video.srcObject = flux; pas('piste ' + e.track.kind); };
    const relie = new Promise((ok, non) => { pc.onconnectionstatechange = () => { pas(pc.connectionState); if (pc.connectionState === 'connected') ok(); if (pc.connectionState === 'failed') { non(new Error('liaison impossible')); echec('La liaison avec la caméra a échoué. Réessayez.', 'liaison'); } }; setTimeout(() => non(new Error(repondu ? 'liaison trop longue' : 'caméra muette')), 40000); });
    relie.catch(() => {});
    const offre = await pc.createOffer(), bouts = []; let partie = false;
    pc.onicecandidate = e => { if (!e.candidate?.candidate || e.candidate.candidate.includes('.local')) return; const k = { mode: 'webrtc', candidate: 'a=' + e.candidate.candidate }; bouts.push(k); if (partie) envoyer(302, 'candidate', k); };
    await pc.setLocalDescription(offre);
    const corps = { mode: 'webrtc', sdp: offre.sdp.replace(/\r\na=extmap[^\r\n]*/g, ''), stream_type: petite ? 1 : 0, auth: c.auth, datachannel_enable: h265, token: c.ices, replay: { is_replay: 1 } };
    const proposer = () => { partie = true; envoyer(302, 'offer', corps); bouts.forEach(k => envoyer(302, 'candidate', k)); };
    proposer(); pas(`offre ${corps.sdp.length}`); let essais = 0; relance = setInterval(() => ++essais > 6 ? clearInterval(relance) : proposer(), 4000);
    await relie; if (ferme) return;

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
    envoyer(312, 'playbackStart', { mode: 'webrtc', operation: 'start', st: f.st, ed: f.ed, playTime: depart, webrtc_sessionid: session }, crypto.randomUUID());
    garde = setTimeout(() => echec('La vidéo n\'arrive pas. Réessayez.', h265 ? 'image H.265' : 'pas d\'image'), 25000);
    const ok = () => { if (ferme) return; clearTimeout(garde); pas(`image ${video.videoWidth}x${video.videoHeight}`); bilan(); dire('');
      garde = setTimeout(() => { arreter(); fini(); }, (f.ed - depart + 6) * 1000); };
    video.readyState >= 2 && video.videoWidth ? ok() : video.addEventListener('loadeddata', ok, { once: true });
    await video.play().catch(() => {});
  })().catch(e => echec(e.code || /internet/.test(e.message) ? e.message : 'Je n\'arrive pas à joindre la carte de la caméra.', e.detail || e.message));
  return arreter;
}
