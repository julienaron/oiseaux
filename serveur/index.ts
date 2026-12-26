// Serveur « oiseaux » : garde les clés Tuya hors du téléphone, ouvre le direct, identifie les oiseaux.
// Secrets : OISEAUX_CODE, TUYA_CLIENT_ID, TUYA_CLIENT_SECRET ; facultatifs : ANTHROPIC_API_KEY, OISEAUX_MODELE, TUYA_BASE
import { creerPassages } from "./passages.ts";
const env = (k: string) => (Deno.env.get(k) ?? "").trim();
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-code, range",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
async function hmac(s: string, key: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(s)));
}
class Err extends Error {
  constructor(public code: string, msg: string, public status = 400) { super(msg); }
}
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });

// ---------- Tuya ----------
let jeton = { v: "", fin: 0 };
async function appel(method: string, path: string, body?: unknown, token = "") {
  const id = env("TUYA_CLIENT_ID"), secret = env("TUYA_CLIENT_SECRET");
  if (!id || !secret) throw new Err("tuya_absent", "Les clés Tuya ne sont pas encore enregistrées.", 503);
  const b = body ? JSON.stringify(body) : "";
  const t = Date.now().toString();
  const sign = (await hmac(id + token + t + [method, await sha(b), "", path].join("\n"), secret)).toUpperCase();
  const r = await fetch((env("TUYA_BASE") || "https://openapi.tuyaeu.com") + path, {
    method,
    headers: { client_id: id, sign, t, sign_method: "HMAC-SHA256", "Content-Type": "application/json", ...(token ? { access_token: token } : {}) },
    body: b || undefined,
    signal: AbortSignal.timeout(20000),
  });
  const j = await r.json();
  if (!j.success) throw new Err("tuya", `Tuya refuse : ${j.msg ?? "erreur"} (${j.code ?? r.status})`, 502);
  return j.result;
}
async function tuya(method: string, path: string, body?: unknown) {
  if (Date.now() > jeton.fin) {
    const r = await appel("GET", "/v1.0/token?grant_type=1");
    jeton = { v: r.access_token, fin: Date.now() + (r.expire_time - 60) * 1000 };
  }
  try {
    return await appel(method, path, body, jeton.v);
  } catch (e) {
    if (/\((1010|1011)\)/.test((e as Error).message)) jeton.fin = 0; // jeton périmé : renouvelé au prochain essai
    throw e;
  }
}
type Appareil = { id: string; nom: string; enLigne: boolean; categorie: string; camera: boolean };
async function cameras(): Promise<Appareil[]> {
  const r = await tuya("GET", "/v1.0/iot-01/associated-users/devices?size=100");
  return (r.devices ?? []).map((d: Record<string, unknown>) => ({ id: d.id, nom: d.name, enLigne: d.online, categorie: d.category, camera: ["sp", "dghsxj"].includes(String(d.category)) }) as Appareil);
}
async function direct(demande?: string) {
  const l = await cameras();
  if (!l.length) throw new Err("aucun_appareil", "Aucun appareil : liez votre compte Smart Life au projet Tuya.", 404);
  // Les mangeoires et nichoirs ne sont pas toujours rangés en « sp » : on essaie les caméras connues, puis le reste.
  const essais = demande ? l.filter((x) => x.id === demande) : [...l].sort((x, y) => Number(y.camera) - Number(x.camera));
  console.log("appareils", essais.map((x) => `${x.categorie}:${x.enLigne ? "en ligne" : "hors ligne"}`).join(", "));
  let refus = "";
  for (const c of essais.slice(0, 8)) {
    try {
      // Réveil d'une caméra sur batterie ; les autres modèles ignorent cet ordre.
      await tuya("POST", `/v1.0/devices/${c.id}/commands`, { commands: [{ code: "wireless_awake", value: true }] }).catch(() => {});
      const s = await tuya("POST", `/v1.0/devices/${c.id}/stream/actions/allocate`, { type: "hls" });
      if (s?.url) return { nom: c.nom, url: s.url };
      refus ||= `${c.nom} (${c.categorie}) : pas de vidéo`;
    } catch (e) {
      console.log("refus", c.categorie, (e as Error).message);
      refus ||= `${c.nom} (${c.categorie}) : ${(e as Error).message}`;
    }
  }
  throw new Err("aucune_camera", `Pas de vidéo. ${refus || "Appareil introuvable."}`, 404);
}

// ---------- Relais vidéo (liens signés, valables 10 min) ----------
async function lien(base: string, u: string, fin: number) {
  return `${base}?u=${encodeURIComponent(u)}&f=${fin}&s=${await hmac(u + "|" + fin, env("OISEAUX_CODE") + env("TUYA_CLIENT_SECRET"))}`;
}
async function relais(req: Request, q: URLSearchParams, base: string) {
  const u = q.get("u")!, fin = Number(q.get("f"));
  if (!env("OISEAUX_CODE") || !(fin > Date.now()) || !egal(await lien(base, u, fin), `${base}?u=${encodeURIComponent(u)}&f=${fin}&s=${q.get("s")}`)) {
    throw new Err("lien", "Lien vidéo expiré.", 403);
  }
  if (u.startsWith("image:")) return await imagePassage(u.slice(6));
  const range = req.headers.get("range");
  const r = await fetch(u, { headers: range ? { range } : {}, signal: AbortSignal.timeout(25000) });
  const type = r.headers.get("content-type") ?? "";
  if (r.ok && (/mpegurl/i.test(type) || /\.m3u8(\?|$)/.test(u))) {
    const src = r.url || u;
    const abs = (x: string) => lien(base, new URL(x, src).href, fin);
    const out = [];
    for (const l of (await r.text()).split(/\r?\n/)) {
      const m = l.match(/URI="([^"]+)"/);
      if (l && !l.startsWith("#")) out.push(await abs(l));
      else if (m) out.push(l.replace(m[1], await abs(m[1])));
      else out.push(l);
    }
    return new Response(out.join("\n"), { headers: { ...CORS, "Content-Type": "application/vnd.apple.mpegurl", "Cache-Control": "no-store" } });
  }
  return new Response(r.body, { status: r.status, headers: { ...CORS, "Content-Type": type || "video/mp2t", "Cache-Control": "no-store" } });
}
function egal(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// ---------- Identification ----------
async function identifier(image: string, mois: string) {
  const cle = env("ANTHROPIC_API_KEY");
  if (!cle) throw new Err("ia_absente", "La reconnaissance automatique n'est pas activée.", 503);
  if (typeof image !== "string" || image.length > 4_000_000 || !/^[A-Za-z0-9+/=]+$/.test(image)) throw new Err("image", "Image illisible ou trop lourde.");
  const r = await fetch((env("ANTHROPIC_BASE") || "https://api.anthropic.com") + "/v1/messages", {
    method: "POST",
    headers: { "x-api-key": cle, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: env("OISEAUX_MODELE") || "claude-sonnet-5-6",
      max_tokens: 1000,
      messages: [{ role: "user", content: [
        { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
        { type: "text", text: `Image d'une caméra de mangeoire, jardin à Marseille, mois : ${String(mois).slice(0, 20)}. Quel oiseau ? Réponds uniquement en JSON : {"oiseau":true|false,"propositions":[{"nom":"nom français","latin":"nom scientifique","confiance":"forte|moyenne|faible","indice":"ce qui se voit sur l'image, 12 mots max"}]}. Trois propositions maximum, la plus probable d'abord. Si l'image est trop floue, dis-le par une confiance faible. Sans oiseau : liste vide.` },
      ] }],
    }),
    signal: AbortSignal.timeout(45000),
  });
  const j = await r.json();
  if (!r.ok) throw new Err("ia", `Reconnaissance refusée : ${j.error?.message ?? r.status}`, 502);
  const m = (j.content ?? []).map((c: { text?: string }) => c.text ?? "").join("").match(/\{[\s\S]*\}/);
  try { return JSON.parse(m![0]); } catch { throw new Err("ia", "Réponse illisible, réessayez.", 502); }
}

const { passages, imagePassage } = creerPassages({ tuya, cameras, lien, Err, CORS });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    const q = new URL(req.url).searchParams;
    const base = env("OISEAUX_URL") || `${env("SUPABASE_URL")}/functions/v1/oiseaux`;
    if (req.method === "GET" && q.has("u")) return await relais(req, q, base);
    const code = env("OISEAUX_CODE");
    if (code.length < 12) throw new Err("code_absent", "Le code d'accès n'est pas encore enregistré sur le serveur (12 caractères minimum).", 503);
    if (req.method !== "POST" || !egal(await sha(req.headers.get("x-code") ?? ""), await sha(code))) throw new Err("code", "Code d'accès refusé.", 401);
    const b = await req.json();
    if (b.action === "etat") return json({ tuya: !!(env("TUYA_CLIENT_ID") && env("TUYA_CLIENT_SECRET")), ia: !!env("ANTHROPIC_API_KEY") });
    if (b.action === "appareils") return json({ appareils: await cameras() });
    if (b.action === "direct") {
      const d = await direct(b.id);
      return json({ nom: d.nom, url: d.url, relais: await lien(base, d.url, Date.now() + 600_000) });
    }
    if (b.action === "passages") return json(await passages(base));
    if (b.action === "identifier") return json(await identifier(b.image, b.mois));
    throw new Err("action", "Action inconnue.");
  } catch (e) {
    if (e instanceof Err) return json({ erreur: e.code, message: e.message }, e.status);
    console.error(e);
    return json({ erreur: "interne", message: "Le serveur n'a pas pu répondre. Réessayez." }, 500);
  }
});
