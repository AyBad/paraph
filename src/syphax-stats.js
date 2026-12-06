// Thynext Apps : statistiques anonymes et réglages à distance (annonce, maintenance, version minimale).
// Aucune donnée personnelle et aucun identifiant : l'application ajoute seulement +1 à des compteurs du jour
// (ouvertures, utilisations, pubs, achats), visibles en total dans la console d'administration Thynext Apps.
// Elle lit aussi les réglages de l'application (annonce, maintenance, version minimale) et les affiche elle-même.
//
//   syphaxStart("passforge", "1.3.1");   // à l'ouverture
//   syphaxCount("uses");                 // une utilisation (mot de passe généré, document signé, partie jouée)
//   syphaxCount("ads");                  // une publicité vue
//   syphaxCount("buys"); syphaxCount("buy_cents", 299);   // un achat de 2,99 €
const DB = "https://firestore.googleapis.com/v1/projects/kawarjia-1ede9/databases/(default)/documents";
const KEY = "AIzaSyCyl3mLfogX8iclmxlgA1r415bwYV6ZRK8";
let APP = null;

const day = () => new Date(Date.now() + 3600e3).toISOString().slice(0, 10).replace(/-/g, "");
const get = k => { try { return localStorage.getItem("sx_" + k); } catch (e) { return null; } };
const set = (k, v) => { try { localStorage.setItem("sx_" + k, v); } catch (e) { } };
const fr = (navigator.language || "fr").toLowerCase().startsWith("fr");

// ajoute n au compteur du jour (en arrière-plan : ne bloque jamais l'application, ignore les erreurs)
export function syphaxCount(field, n = 1) {
  if (!APP || !n) return;
  try {
    fetch(DB + ":commit?key=" + KEY, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ writes: [{ transform: { document: "projects/kawarjia-1ede9/databases/(default)/documents/appstats/" + APP + "_" + day(), fieldTransforms: [{ fieldPath: field, increment: { integerValue: String(Math.round(n)) } }] } }] })
    }).catch(() => { });
  } catch (e) { }
}

// alertes techniques (erreurs de la page) : compteur du jour par message dans la console, sans donnée personnelle
const sent = new Set(); let VER = "";
function report(type, msg) {
  if (!APP || sent.size >= 5) return;
  msg = String(msg || "").slice(0, 240); const key = type + ":" + msg; if (sent.has(key)) return; sent.add(key);
  let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const S = v => ({ stringValue: v });
  try {
    fetch(DB + ":commit?key=" + KEY, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ writes: [{ update: { name: "projects/kawarjia-1ede9/databases/(default)/documents/alerts/" + APP + "_" + day() + "_" + h.toString(16), fields: { app: S(APP), type: S(type), msg: S(msg), ver: S(VER), device: S((navigator.userAgent || "").slice(0, 80)), day: S(day()) } },
        updateMask: { fieldPaths: ["app", "type", "msg", "ver", "device", "day"] }, updateTransforms: [{ fieldPath: "count", increment: { integerValue: "1" } }, { fieldPath: "ts", setToServerValue: "REQUEST_TIME" }] }] })
    }).catch(() => { });
  } catch (e) { }
}
try {
  window.addEventListener("error", e => report("js", (e.message || "erreur") + (e.filename ? " @ " + e.filename.split("/").pop() + ":" + e.lineno : "")));
  window.addEventListener("unhandledrejection", e => report("js", "Promesse rejetée : " + String(e.reason && (e.reason.message || e.reason))));
} catch (e) { }

const newer = (a, b) => { const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) != (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };

function box(text, button, onClick, blocking) {
  const d = document.createElement("div");
  d.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,-apple-system,Roboto,sans-serif";
  const c = document.createElement("div");
  c.style.cssText = "background:#fff;color:#1b1d29;border-radius:18px;max-width:420px;width:100%;padding:22px;box-shadow:0 10px 40px rgba(0,0,0,.35);text-align:center;font-size:16px;line-height:1.5;white-space:pre-wrap";
  c.textContent = text; d.appendChild(c);
  if (button) {
    const b = document.createElement("button"); b.textContent = button;
    b.style.cssText = "display:block;width:100%;margin-top:18px;padding:13px;border:0;border-radius:12px;background:#2463e8;color:#fff;font-size:16px;font-weight:700";
    b.onclick = () => { if (!blocking) d.remove(); onClick && onClick(); }; c.appendChild(b);
  }
  document.body.appendChild(d);
}

// à l'ouverture : compte l'ouverture (et la première installation), puis applique les réglages de l'application
export async function syphaxStart(app, version) {
  APP = app; VER = String(version || "");
  if (!get("seen")) { set("seen", "1"); syphaxCount("new_users"); }
  syphaxCount("opens");
  try {
    const r = await fetch(DB + "/appconfig/" + app + "?key=" + KEY); if (!r.ok) return null;
    const f = (await r.json()).fields || {}, v = k => (f[k] && f[k].stringValue) || "";
    const open = () => { if (v("store")) window.open(v("store"), "_system"); };
    if (v("maintenance") == "1") { box(v("mmsg") || (fr ? "L'application est en maintenance. Revenez dans quelques instants." : "The app is under maintenance. Please come back in a moment."), null, null, true); return f; }
    if (v("minver") && newer(v("minver"), version)) { box(fr ? "Une nouvelle version est disponible. Mettez l'application à jour pour continuer." : "A new version is available. Please update the app to continue.", fr ? "Mettre à jour" : "Update", open, true); return f; }
    if (v("aon") == "1" && v("announce") && get("ann") != v("ats")) { set("ann", v("ats")); box(v("announce"), "OK"); }
    return f;
  } catch (e) { return null; }
}
