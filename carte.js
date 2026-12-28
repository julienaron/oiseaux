// Lecture d'une vidéo de la carte mémoire : liaison directe entre le téléphone et la caméra.
const attendre = ms => new Promise(r => setTimeout(r, ms)), hasard = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => (x % 36).toString(36)).join('');
let biblio;
const charger = () => biblio ||= new Promise((ok, non) => { const s = document.createElement('script'); s.src = 'mqtt.min.js'; s.onload = ok; s.onerror = () => { biblio = null; s.remove(); non(new Error('Pas d\'internet sur ce téléphone.')); }; document.head.append(s); });

// Images H.265 reçues par paquets : on recolle, on décode avec la puce du téléphone, on dessine.
const HEVC = ['hev1.1.6.L153.B0', 'hvc1.1.6.L153.B0', 'hev1.1.6.L120.B0'], DEBUT = [0, 0, 0, 1];
async function lecteurH265(video, pas) {
  let config;
  if ('VideoDecoder' in window) for (const codec of HEVC) if (!config && (await VideoDecoder.isConfigSupported({ codec, codedWidth: 2304, codedHeight: 1296 }).catch(() => 0)).supported) config = { codec, optimizeForLatency: true };
  if (!config) return null;
  const toile = document.createElement('canvas'), g = toile.getContext('2d', { alpha: false }), compte = { paquets: 0, images: 0, cles: 0, perdus: 0, autres: {}, debuts: [], types: {} };
  let dec, attendCle = true, unites = [], cle = false, heure0 = null, base = 0, temps = null, morceau = null, seq = null, actif = false, dernier = 0, reglages = {}, minuteries = new Set(), vu = false;
  const dessiner = f => {
    if (!vu) { vu = true; const k = Math.min(1, 1280 / f.displayWidth); toile.width = Math.round(f.displayWidth * k / 2) * 2; toile.height = Math.round(f.displayHeight * k / 2) * 2; pas(`décodé ${f.displayWidth}x${f.displayHeight}`); const flux = toile.captureStream(); sons.forEach(p => flux.addTrack(p)); video.srcObject = flux; video.play().catch(() => {}); }
    g.drawImage(f, 0, 0, toile.width, toile.height); f.close(); compte.images++;
  };
  const neuf = () => { attendCle = true; try { dec?.close(); } catch {} dec = new VideoDecoder({ error: e => { pas('décodeur ' + e.message.slice(0, 80)); if (actif) neuf(); }, output: f => {
    const du = f.timestamp / 1000; if (heure0 === null || Math.abs(performance.now() - base - (du - heure0)) > 4000) { heure0 = du; base = performance.now() + 350; }
    const m = setTimeout(() => { minuteries.delete(m); dessiner(f); }, Math.max(0, base + du - heure0 - performance.now())); minuteries.add(m); } }); dec.configure(config); };
  const range = new Map(); let suivant = null, tard; let sons = [];
  const livrer = () => {
    if (!unites.length) return; const u = unites, k = cle; unites = []; cle = false; dessin = false;
    if (temps === livre) figee = true; livre = temps; const quand = figee ? performance.now() * 90 : temps;
    if (attendCle && !k) return; if (k) { compte.cles++; for (const n of [34, 33, 32]) if (reglages[n] && !u.some(x => (x[0] >> 1 & 63) === n)) u.unshift(reglages[n]); }
    const data = new Uint8Array(u.reduce((a, x) => a + 4 + x.length, 0)); let o = 0; for (const x of u) { data.set(DEBUT, o); data.set(x, o + 4); o += 4 + x.length; }
    attendCle = false; if (dec.state === 'configured') dec.decode(new EncodedVideoChunk({ type: k ? 'key' : 'delta', timestamp: Math.round(quand / 90 * 1000), data }));
  };
  const coller = l => { const x = new Uint8Array(l.reduce((a, y) => a + y.length, 0)); let p = 0; for (const y of l) { x.set(y, p); p += y.length; } return x; };
  // Une nouvelle image commence à son premier morceau, même si la caméra n'avance pas son horloge.
  let dessin = false;
  const unite = n => { const t = n[0] >> 1 & 63; if (dessin && (t < 32 ? n[2] & 128 : t < 36)) livrer(); if (t < 32) dessin = true; if (t >= 32 && t <= 34) reglages[t] = n.slice(); if (t >= 16 && t <= 21) cle = true; if (t < 35) unites.push(n.slice()); };
  let livre = null, figee = false, tour = 0, brutPrec = null;
  return {
    compte, dernier: () => dernier, reste: () => minuteries.size,
    son(p) { sons.push(p); }, vider: () => livrer(),
    // Paquets bruts : on les remet dans l'ordre, en laissant 200 ms à un paquet perdu pour revenir.
    brut(d, t, q) {
      const p = new Uint8Array(12 + d.length), w = new DataView(p.buffer); p[0] = 128; p[1] = 96; w.setUint16(2, q ?? 0); w.setUint32(4, t >>> 0); p.set(d, 12);
      if (compte.debuts.length < 8) compte.debuts.push([...d.slice(0, 10)].map(x => x.toString(16).padStart(2, '0')).join('') + ':' + d.length + ':' + t % 1e6);
      if (q === undefined) return this.paquet(p, 0);
      if (suivant === null) suivant = q; if ((q - suivant & 65535) > 32768) return; range.set(q, p);
      const sortir = () => { while (range.has(suivant)) { const x = range.get(suivant); range.delete(suivant); suivant = suivant + 1 & 65535; this.paquet(x, 0); } };
      sortir(); clearTimeout(tard); if (range.size) { const sauter = () => { if (!range.size) return; suivant = [...range.keys()].sort((a, b) => (a - suivant & 65535) - (b - suivant & 65535))[0]; sortir(); if (range.size) tard = setTimeout(sauter, 200); }; range.size > 60 ? sauter() : tard = setTimeout(sauter, 200); }
    },
    demarrer() { actif = true; unites = []; morceau = null; seq = null; heure0 = null; livre = null; dessin = false; neuf(); },
    fermer() { actif = false; minuteries.forEach(clearTimeout); try { dec?.close(); } catch {} },
    paquet(b, ssrc) {
      if (b.length < 13) return; const d = new DataView(b.buffer, b.byteOffset, b.length), pt = b[1] & 127;
      let o = 12 + 4 * (b[0] & 15); if (b[0] & 16) o += 4 + 4 * d.getUint16(o + 2); const fin = b[0] & 32 ? b.length - b[b.length - 1] : b.length; if (fin - o < 3) return;
      if (ssrc !== undefined ? d.getUint32(8) !== ssrc : pt < 95) { const c = compte.autres; c[pt] = c[pt] || { n: 0, taille: fin - o, t: d.getUint32(4), octets: [...b.slice(o, o + 6)].join('.') }; if (++c[pt].n === 2) c[pt].pasTemps = d.getUint32(4) - c[pt].t; return; }
      compte.paquets++; dernier = Date.now(); if (!actif) return;
      const q = d.getUint16(2), brut = d.getUint32(4); if (seq !== null && q !== (seq + 1 & 65535)) { compte.perdus++; morceau = null; } seq = q;
      if (brutPrec !== null && brut < brutPrec && brutPrec - brut > 2 ** 31) tour += 2 ** 32; brutPrec = brut; const ts = brut + tour;
      if (ts !== temps) { livrer(); temps = ts; }
      const n = b.subarray(o, fin), t = n[0] >> 1 & 63; compte.types[t] = (compte.types[t] || 0) + 1;
      // Tuya range du H.265 dans les paquets du H.264 : groupe (24) ou morceaux (28), avec le premier octet coupé en deux.
      if ((n[0] & 31) === 24) { for (let p = 1; p + 2 < n.length;) { const l = n[p] << 8 | n[p + 1]; if (l) unite(n.subarray(p + 2, p + 2 + l)); p += 2 + l; } }
      else if ((n[0] & 31) === 28) { const e = n[1]; if (e & 128) morceau = [new Uint8Array([n[0] & 224 | e & 31])]; if (morceau) { morceau.push(n.slice(2)); if (e & 64) { const x = coller(morceau); morceau = null; unite(x); } } }
      else if (t === 49) { const e = n[2]; if (e & 128) morceau = [new Uint8Array([n[0] & 129 | (e & 63) << 1, n[1]])]; if (morceau) { morceau.push(n.slice(3)); if (e & 64) { const x = coller(morceau); morceau = null; unite(x); } } }
      else if (t === 48) { for (let p = 2; p + 2 < n.length;) { const l = n[p] << 8 | n[p + 1]; unite(n.subarray(p + 2, p + 2 + l)); p += 2 + l; } }
      else unite(n);
      if (b[1] & 128) livrer();
    },
  };
}

// Le navigateur ne reconnaît pas les images de cette caméra, étiquetées H264 mais en H.265. On les lui fait donc
// recevoir comme une piste de son : il rend alors chaque paquet intact, et c'est nous qui recollons les images.
function deguiser(sdp) {
  const k = sdp.lastIndexOf('m=audio'), n = sdp.slice(k).match(/a=rtpmap:(\d+) opus\/48000\/2/i)?.[1]; if (!n) return null;
  const H264 = `a=rtpmap:${n} H264/90000\r\na=rtcp-fb:${n} nack\r\na=rtcp-fb:${n} nack pli\r\na=fmtp:${n} level-asymmetry-allowed=1;packetization-mode=1;profile-level-id=42e01f\r\n`;
  const nettoyer = x => x.replace(new RegExp(`a=(rtcp-fb|fmtp|rtpmap):\\d+ [^\r\n]*\r?\n`, 'g'), '');
  return {
    aller: sdp.slice(0, k) + nettoyer(sdp.slice(k)).replace(/^m=audio (\d+) (\S+) .*/, `m=video $1 $2 ${n}`) + H264,
    retour: x => { const z = x.indexOf('m=video'); if (z < 0) return x; const f = x.indexOf('\nm=', z) + 1 || x.length, bloc = nettoyer(x.slice(z, f)).replace(/^m=video (\d+) (\S+) .*/, `m=audio $1 $2 ${n}`); return x.slice(0, z) + bloc.replace(/\r?\n?$/, '\r\n') + `a=rtpmap:${n} opus/48000/2\r\na=rtcp-fb:${n} nack\r\na=fmtp:${n} minptime=10\r\n` + x.slice(f); },
  };
}
const OUVRIER = 'onrtctransform=e=>{const r=e.transformer.readable.getReader();(async()=>{for(;;){const{value:f,done}=await r.read();if(done)return;const m=f.getMetadata();postMessage({d:f.data,t:m.rtpTimestamp??f.timestamp,s:m.sequenceNumber},[f.data])}})()}';
/** Rend chaque paquet reçu par `recepteur`, sans le laisser aller plus loin. */
function intercepter(recepteur, rendre) {
  if (recepteur.createEncodedStreams) { const l = recepteur.createEncodedStreams().readable.getReader(); (async () => { for (;;) { const { value: f, done } = await l.read(); if (done) return; const m = f.getMetadata(); rendre(new Uint8Array(f.data), m.rtpTimestamp ?? f.timestamp, m.sequenceNumber); } })().catch(() => {}); return () => {}; }
  if (!('RTCRtpScriptTransform' in self)) throw new Error('interception impossible');
  const o = new Worker(URL.createObjectURL(new Blob([OUVRIER], { type: 'text/javascript' }))); o.onmessage = e => rendre(new Uint8Array(e.data.d), e.data.t, e.data.s);
  recepteur.transform = new RTCRtpScriptTransform(o); return () => o.terminate();
}

/** Joue sur `video` l'enregistrement le plus proche de `t`. Rend une fonction qui arrête tout. */
export function lireCarte({ config, t, video, dire, fini, rate, noter }) {
  let mq, c, m, moi, ferme = false, vu = false, courant, garde; const etapes = [], debut = Date.now();
  const pas = x => { etapes.push(`${((Date.now() - debut) / 1000).toFixed(1)}s ${x}`); };
  const bilan = () => { while (etapes.length) { let l = ''; while (etapes.length && l.length + etapes[0].length < 800) l += (l && ' | ') + etapes.shift(); if (!l) l = etapes.shift().slice(0, 800); noter?.(l); } };
  const arreter = () => { if (ferme) return; ferme = true; clearTimeout(garde); courant?.fermer(); setTimeout(() => { try { mq?.end(true); } catch {} }, 400); bilan(); };
  const echec = (texte, detail) => { if (ferme) return; pas('échec ' + (detail || texte)); arreter(); rate(texte, detail); };
  const stop = (texte, detail) => Object.assign(new Error(detail || texte), { texte });

  // Une liaison avec la caméra. `brut` : images H.265 récupérées paquet par paquet.
  function ouvrirSession(nom, { h2, brut }) {
    const session = hasard(32), ecoutes = new Map(), file = [], bouts = []; let pc, relance, clos = false, repondu = false, partie = false, masque, casser, finInter = () => {}; pas(`— ${nom}`);
    const casse = new Promise((_, non) => { casser = non; }); casse.catch(() => {});
    const envoyer = (protocol, type, msg, tid = '') => mq.publish(m.vers, JSON.stringify({ protocol, pv: '2.2', t: Math.floor(Date.now() / 1000), data: { header: { type, from: moi, to: c.id, sub_dev_id: '', sessionid: session, moto_id: c.moto, tid }, msg } }), { qos: 1 });
    const ajouter = k => pc.addIceCandidate({ sdpMid: '0', sdpMLineIndex: 0, candidate: k }).catch(() => {});
    const recu = (_, brut) => {
      let x; try { x = JSON.parse(brut.toString()); } catch { return; }
      const e = x.data?.header, d = x.data?.msg; if (!e || e.sessionid !== session || clos) return;
      if (e.type === 'answer') { if (repondu) return; repondu = true; clearInterval(relance); pas('réponse ' + (d.sdp.match(/a=rtpmap:\d+ [^\r\n]*/g) || []).map(z => z.slice(9)).join(',').slice(0, 120)); pc.setRemoteDescription({ type: 'answer', sdp: masque ? masque.retour(d.sdp) : d.sdp }).then(() => file.splice(0).forEach(ajouter)).catch(z => casser(new Error('réponse ' + z.message))); }
      else if (e.type === 'candidate') { const k = String(d.candidate || '').replace(/^a=/, '').trim(); if (k) pc.remoteDescription ? ajouter(k) : file.push(k); }
      else if (e.type === 'disconnect') { pas('fermée ' + JSON.stringify(d).slice(0, 120)); casser(d?.sdk_code === 12 || d?.info === 'refused' ? stop('La caméra est déjà utilisée. Fermez Smart Life et le direct, puis réessayez.', 'occupée') : new Error('coupée')); }
      else { if (e.type !== 'recordQueryByDay' || d?.resCode) pas(`${e.type} ${d?.resCode ?? ''}`); ecoutes.get(e.type)?.(d); }
    };
    mq.on('message', recu);
    const S = {
      envoyer, casse, casser: e => casser(e),
      fermer() { if (clos) return; clos = true; clearInterval(relance); mq.off('message', recu); try { if (S.joue) envoyer(312, 'playbackOperation', { mode: 'webrtc', operation: 'stop' }, crypto.randomUUID()); envoyer(302, 'disconnect', { mode: 'webrtc' }); } catch {} if (h2) { const k = h2.compte; pas(`paquets ${k.paquets} images ${k.images} clés ${k.cles} trous ${k.perdus} types ${JSON.stringify(k.types)} débuts ${k.debuts.join(' ')} autres ${JSON.stringify(k.autres).slice(0, 120)}`); h2.fermer(); } finInter(); try { pc?.close(); } catch {} },
      async relier() {
        pc = new RTCPeerConnection({ iceServers: c.ices, bundlePolicy: 'max-bundle', ...(brut && RTCRtpReceiver.prototype.createEncodedStreams ? { encodedInsertableStreams: true } : {}) });
        // Le son d'abord, sinon la caméra répond de travers ; et un message court, car elle n'accepte que 8 Ko.
        const capables = g => RTCRtpReceiver.getCapabilities?.(g)?.codecs || [], piste = (g, sens, garder) => { const x = pc.addTransceiver(g, { direction: sens }), l = capables(g).filter(garder); if (l.length) try { x.setCodecPreferences(l); } catch {} return x.receiver; };
        piste('audio', 'sendrecv', k => /PCM[AU]/i.test(k.mimeType));
        const r2 = brut ? piste('audio', 'recvonly', k => /opus/i.test(k.mimeType)) : piste('video', 'recvonly', k => /H264/i.test(k.mimeType) && !/packetization-mode=0/.test(k.sdpFmtpLine || ''));
        if (brut) finInter = intercepter(r2, (d, t, q) => { if (!clos) h2.brut(d, t, q); });
        const flux = new MediaStream(); pc.ontrack = e => { pas('piste ' + (e.receiver === r2 ? 'image' : 'son')); if (!brut) { flux.addTrack(e.track); video.srcObject = flux; } else if (e.receiver !== r2) h2.son(e.track); };
        const relie = new Promise((ok, non) => { pc.onconnectionstatechange = () => { pas(pc.connectionState); if (pc.connectionState === 'connected') ok(); if (pc.connectionState === 'failed') non(new Error('liaison impossible')); }; setTimeout(() => non(new Error(repondu ? 'liaison trop longue' : 'caméra muette')), 40000); }); relie.catch(() => {});
        const offre = await pc.createOffer();
        pc.onicecandidate = e => { if (!e.candidate?.candidate || e.candidate.candidate.includes('.local')) return; const k = { mode: 'webrtc', candidate: 'a=' + e.candidate.candidate }; bouts.push(k); if (partie && !clos) envoyer(302, 'candidate', k); };
        await pc.setLocalDescription(offre); if (brut) { masque = deguiser(offre.sdp); if (!masque) throw new Error('déguisement impossible'); }
        // Caméra en H.265 : la carte n'est lisible qu'en demandant le petit flux (1) ; le grand (0) répond -23.
        const corps = { mode: 'webrtc', sdp: (masque?.aller || offre.sdp).replace(/\r\na=extmap[^\r\n]*/g, ''), stream_type: brut ? 1 : 0, auth: c.auth, datachannel_enable: false, token: c.ices, replay: { is_replay: 1 } };
        const proposer = () => { partie = true; envoyer(302, 'offer', corps); bouts.forEach(k => envoyer(302, 'candidate', k)); };
        proposer(); pas(`offre ${corps.sdp.length}`); let essais = 0; relance = setInterval(() => ++essais > 6 ? clearInterval(relance) : proposer(), 4000);
        await Promise.race([relie, casse]);
      },
      liste: () => Promise.race([casse, new Promise((ok, non) => {
        const j = new Date(t), tout = [], demander = () => envoyer(312, 'recordQueryByDay', { mode: 'webrtc', pageId: -1, channel: 0, event: 'all', year: j.getFullYear(), month: j.getMonth() + 1, day: j.getDate() }, crypto.randomUUID());
        let n = 0; const fin = setTimeout(() => tout.length ? ok(tout) : non(new Error('liste muette')), 45000);
        ecoutes.set('recordQueryByDay', d => {
          if ([-6, -23].includes(d.resCode) && n++ < 2) { if (n === 2) dire('La carte se réveille…'); return setTimeout(demander, 2500); }
          if (d.resCode) { clearTimeout(fin); return non(new Error('liste ' + d.resCode)); }
          tout.push(...(d.files || [])); if (d.totalPageNum === undefined || d.pageId >= d.totalPageNum) { clearTimeout(fin); ok(tout); }
        }); pas(`jour ${j.getDate()}/${j.getMonth() + 1}`); demander(); })]),
      jouer: (f, depart) => Promise.race([casse, new Promise((ok, non) => { S.joue = true; ecoutes.set('playbackStart', d => d?.resCode ? non(new Error('lecture ' + d.resCode)) : ok()); setTimeout(() => ok(), 4000);
        envoyer(312, 'playbackStart', { mode: 'webrtc', operation: 'start', st: f.st, ed: f.ed, playTime: depart, webrtc_sessionid: session }, crypto.randomUUID()); })]),
      quandFini: f => ecoutes.set('playbackFinish', f),
      async debit() { let r = ''; (await pc.getStats()).forEach(x => { if (x.type === 'inbound-rtp') r += ` ${x.kind} ${x.packetsReceived}p ${x.bytesReceived}o ${x.framesReceived ?? ''}r ${x.framesDecoded ?? ''}d ${x.decoderImplementation ?? ''}`; }); pas('débit' + (r || ' rien')); },
    };
    return S;
  }
  // Attend une vraie image. Rend false si rien ne vient à temps.
  const image = (S, ms, h2) => Promise.race([S.casse, new Promise(ok => {
    const oui = () => video.videoWidth && ok(true); if (!h2) video.play().catch(() => {}); video.onloadeddata = oui; if (video.readyState >= 2) oui(); setTimeout(() => ok(false), ms); })]);

  (async () => {
    dire('Je réveille la caméra…');
    [c] = await Promise.all([config(), charger()]); if (ferme) return;
    // Tuya oublie parfois la fiche de la caméra : on garde la dernière connue, sinon on suppose du H.265, puis du H.264.
    let sure = c.videos.length > 0; try { if (sure) localStorage.setItem('oiseaux-fiche', JSON.stringify(c.videos)); else { const k = JSON.parse(localStorage.getItem('oiseaux-fiche')); if (k?.length) { c.videos = k; sure = true; pas('fiche en mémoire'); } } } catch {}
    const principal = c.videos.find(v => v.flux === 2)?.codec;
    m = c.messagerie; moi = m.de.split('/')[3]; 
    if (String(c.carte) === '5') throw stop('La caméra ne trouve plus sa carte mémoire.', 'carte absente');
    pas(`fiche ${c.videos.map(v => v.flux + ':' + v.codec).join(',') || 'vide'}`);
    mq = window.mqtt.connect(m.url, { clientId: m.client, username: m.nom, password: m.passe, keepalive: 60, connectTimeout: 12000, reconnectPeriod: 0, timerVariant: 'native', // les minuteurs « worker » se dérèglent quand le téléphone sort de veille
      protocolVersion: 4 });
    await new Promise((ok, non) => { mq.once('connect', ok); mq.once('error', e => non(new Error('messagerie ' + e.message))); mq.once('close', () => non(new Error('messagerie fermée'))); setTimeout(() => non(new Error('messagerie muette')), 15000); });
    pas('messagerie'); mq.on('error', e => pas('messagerie ' + e.message)); mq.on('close', () => { if (!ferme) { pas('messagerie coupée'); courant?.casser(new Error('messagerie coupée')); } });
    await mq.subscribeAsync(m.de, { qos: 1 }); if (ferme) return;
    if (c.reveil) mq.publish('m/w/' + c.id, new Uint8Array(c.reveil.match(/../g).map(h => parseInt(h, 16))), { qos: 1 });

    let f, depart;
    // Chaque façon de faire rend vrai si une image s'affiche.
    const facon = h265 => [h265 ? 'paquets bruts' : 'voie ordinaire', async () => {
        const h2 = h265 ? await lecteurH265(video, pas) : null; if (h265 && !h2 && !sure) throw new Error('H.265 absent'); if (h265 && !h2) throw stop('Ce téléphone ne sait pas lire le format de cette caméra.', 'H.265 absent'); if (ferme) return true;
        const S = courant = ouvrirSession(h265 ? 'paquets bruts' : 'voie ordinaire', { h2, brut: h265 }); await S.relier(); if (ferme) return true;
        dire('Je cherche la vidéo sur la carte…');
        const s = t / 1000, liste = await S.liste(), ecart = x => s < x.st ? x.st - s : s > x.ed ? s - x.ed : 0; pas(`${liste.length} vidéos`);
        f = liste.filter(x => x.st).sort((a, b) => ecart(a) - ecart(b))[0];
        if (!f || ecart(f) > 90) throw stop('Pas de vidéo sur la carte à cette heure-là.', f ? `écart ${Math.round(ecart(f))}s` : 'liste vide');
        depart = f.ed - f.st > 120 ? Math.max(f.st, Math.floor(s) - 5) : f.st; pas(`choix ${f.ed - f.st}s écart ${Math.round(ecart(f))}s`); dire('La vidéo arrive…');
        surveiller(S, h2); h2?.demarrer(); await S.jouer(f, depart); const ok = await image(S, h265 ? 12000 : 25000, h2); await S.debit(); return ok;
      }];
    const facons = sure ? [facon(principal === 4)] : [facon(true), facon(false)];
    function surveiller(S, h2) {
      S.quandFini(() => { const t0 = Date.now(), voir = () => { if (ferme || courant !== S) return; h2?.vider(); if (h2 && Date.now() - t0 < 25000 && (Date.now() - h2.dernier() < 1200 || h2.reste())) return setTimeout(voir, 300); if (!vu) return; arreter(); fini(); }; setTimeout(voir, 500); });
    }
    let derniere;
    for (const [nom, faire] of facons) {
      try {
        if (await faire()) { if (ferme) return; vu = true; pas(`image ${video.videoWidth}x${video.videoHeight} par ${nom}`); bilan(); dire(''); const S = courant;
          garde = setTimeout(() => { arreter(); fini(); }, (f.ed - depart + 25) * 1000); S.casse.catch(() => { if (!ferme) { arreter(); fini(); } }); return; }
        derniere = new Error('pas d\'image'); pas('sans image');
      } catch (e) { if (ferme) return; if (e.texte) throw e; derniere = e; pas('raté ' + e.message); }
      courant?.fermer(); await attendre(900); if (ferme) return;
    }
    throw derniere;
  })().catch(e => echec(e.texte || (e.code || /internet/.test(e.message) ? e.message : f0(e)), e.detail || e.message));
  const f0 = e => /image/.test(e.message) ? 'La vidéo n\'arrive pas. Réessayez.' : 'Je n\'arrive pas à joindre la carte de la caméra.';
  return arreter;
}
