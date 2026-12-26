// Passages : ce que la caméra a repéré toute seule (heures et images).
type Appareil = { id: string; nom: string; enLigne: boolean; categorie: string; camera: boolean };
type Outils = {
  // deno-lint-ignore no-explicit-any
  tuya: (method: string, path: string, body?: unknown) => Promise<any>;
  cameras: () => Promise<Appareil[]>;
  lien: (base: string, u: string, fin: number) => Promise<string>;
  Err: new (code: string, msg: string, status?: number) => Error;
  CORS: Record<string, string>;
};
export function creerPassages({ tuya, cameras, lien, Err, CORS }: Outils) {
const enc = new TextEncoder();
type Message = { bucket?: string; files?: unknown[]; cmd?: string };
function lireMessage(v: unknown): Message | null {
  try {
    const b = Uint8Array.from(atob(String(v)), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(b));
  } catch {
    try { return JSON.parse(String(v)); } catch { return null; }
  }
}
function fichier(m: Message | null): { chemin: string; cle: string } | null {
  const f = m?.files?.[0];
  if (!m?.bucket || !f) return null;
  return Array.isArray(f) ? { chemin: String(f[0]), cle: String(f[1] ?? "") } : { chemin: String(f), cle: "" };
}
async function passages(base: string) {
  const l = await cameras();
  const c = l.find((x) => x.camera) ?? l[0];
  if (!c) throw new Err("aucun_appareil", "Aucune caméra dans le compte.", 404);
  const fin = Date.now(), debut = fin - 7 * 86400_000;
  const vus = new Map<number, { t: number; image?: string }>();
  let refusJournal = "", imagesOk: boolean | null = null, refusImage = "";
  for (const code of ["alarm_message", "movement_detect_pic", "initiative_message", "doorbell_pic"]) {
    try {
      // Les paramètres doivent être dans l'ordre alphabétique pour la signature.
      const r = await tuya("GET", `/v1.0/devices/${c.id}/logs?codes=${code}&end_time=${fin}&size=100&start_time=${debut}&type=7`);
      const logs: { event_time: number; value: unknown }[] = r?.logs ?? [];
      const formes = new Set<string>();
      for (const e of logs) {
        const m = lireMessage(e.value), f = fichier(m), t = Number(e.event_time);
        formes.add(m ? Object.keys(m).sort().join("+") + (m.cmd ? ":" + m.cmd : "") : "illisible");
        const k = Math.round(t / 5000);
        if (vus.get(k)?.image) continue;
        let image: string | undefined;
        if (f) {
          if (imagesOk === null) {
            try { await adresseImage(c.id, m!.bucket!, f.chemin); imagesOk = true; } catch (x) { imagesOk = false; refusImage = (x as Error).message; }
          }
          if (imagesOk) image = await lien(base, "image:" + JSON.stringify([c.id, m!.bucket, f.chemin, f.cle]), fin + 3600_000);
        }
        vus.set(k, { t, image });
      }
      console.log("journal", code, logs.length, [...formes].slice(0, 5).join(" | "));
    } catch (x) {
      refusJournal ||= (x as Error).message;
      console.log("journal refusé", code, (x as Error).message);
    }
  }
  // Abonnement vidéo en ligne (facultatif chez Tuya) : on note seulement s'il répond.
  try {
    const d = await tuya("GET", `/v1.0/devices/${c.id}`);
    console.log("fonctions", (d.status ?? []).map((x: { code: string }) => x.code).join(","));
    const n = await tuya("GET", `/v1.0/users/${d.uid}/devices/${c.id}/storage/stream/timeline?time_g_t=${Math.floor(debut / 1000)}&time_l_t=${Math.floor(fin / 1000)}`);
    console.log("vidéos en ligne", JSON.stringify(n).slice(0, 200));
  } catch (x) { console.log("vidéos en ligne refusées", (x as Error).message); }
  console.log("images", imagesOk, refusImage);
  return {
    passages: [...vus.values()].sort((a, b) => b.t - a.t).slice(0, 80),
    images: imagesOk,
    refus: vus.size ? (imagesOk === false ? refusImage : "") : refusJournal,
  };
}
async function adresseImage(id: string, bucket: string, chemin: string): Promise<string> {
  const r = await tuya("GET", `/v1.0/devices/${id}/movement-configs?bucket=${bucket}&file_path=${chemin}`);
  const u = typeof r === "string" ? r : r?.url;
  if (!u) throw new Err("image", "Image indisponible.", 404);
  return u;
}
// Fichier Tuya : version (4 octets), vecteur (16), réservé (44), puis JPEG chiffré en AES-CBC.
async function dechiffrer(b: Uint8Array, cle: string): Promise<Uint8Array> {
  if (b[0] === 0xff && b[1] === 0xd8) return b;
  const k = await crypto.subtle.importKey("raw", enc.encode(cle), "AES-CBC", false, ["encrypt", "decrypt"]);
  const corps = b.slice(64, 64 + Math.floor((b.length - 64) / 16) * 16);
  // WebCrypto exige un bourrage : on ajoute un bloc valide, puis on coupe à la fin du JPEG.
  const bloc = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-CBC", iv: corps.slice(-16) }, k, new Uint8Array(0)));
  const tout = new Uint8Array(corps.length + 16);
  tout.set(corps); tout.set(bloc, corps.length);
  const clair = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-CBC", iv: b.slice(4, 20) }, k, tout));
  if (clair[0] !== 0xff || clair[1] !== 0xd8) throw new Err("image", "Image illisible.", 502);
  let f = clair.length;
  while (f > 2 && !(clair[f - 2] === 0xff && clair[f - 1] === 0xd9)) f--;
  return clair.slice(0, f > 2 ? f : clair.length);
}
async function imagePassage(info: string) {
  const [id, bucket, chemin, cle] = JSON.parse(info);
  const r = await fetch(await adresseImage(id, bucket, chemin), { signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Err("image", "Image expirée.", 404);
  const j = await dechiffrer(new Uint8Array(await r.arrayBuffer()), cle);
  return new Response(j as unknown as BodyInit, { headers: { ...CORS, "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=86400" } });
}

return { passages, imagePassage };
}
