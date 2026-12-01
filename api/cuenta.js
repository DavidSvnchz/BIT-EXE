// Cuentas de Bit.exe con "Entrar con Google". Es una función de Vercel (Node, sin dependencias).
// El progreso se guarda en la misma base de datos de Upstash que el ranking; Google solo sirve para saber quién es el jugador.
//
// GET  /api/cuenta                                             -> { clientId } (vacío si no está configurado, y entonces el juego oculta el botón)
// POST /api/cuenta { accion: 'entrar',  credential, progreso } -> { sesion, perfil }
// POST /api/cuenta { accion: 'cargar',  sesion }               -> { perfil }
// POST /api/cuenta { accion: 'guardar', sesion, progreso }     -> { perfil }
// POST /api/cuenta { accion: 'salir',   sesion }               -> { ok }
// POST /api/cuenta { accion: 'borrar',  sesion }               -> { ok }   (borra la cuenta y todos sus datos)
//
// Variables de entorno: GOOGLE_CLIENT_ID (sale de Google Cloud) y las de Upstash (KV_REST_API_URL/TOKEN).
// Claves en Redis:
//   bitexe:usuario:<id>        JSON con el progreso { nivelMaximo, estrellas, records, elegida, email, nombre, creado }
//   bitexe:usuario:<id>:skins  conjunto de skins (SOLO las añade el servidor: al canjear un código o yo a mano)
//   (ROOT y las de estrellas no se guardan ahí, se calculan al leer el perfil con skinsDe)
//   bitexe:email:<correo>      -> id (para poder regalar una skin sabiendo el correo)
//   bitexe:sesion:<token>      -> id (caduca a los 180 días)
// Al guardar, el progreso solo puede mejorar (nivel máximo, estrellas sumadas, mejor tiempo), así nunca se pierde nada.

const crypto = require('crypto');
const URL_DB = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN_DB = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || '').trim();
const NIVELES = 30, DURACION_SESION = 60 * 60 * 24 * 180;
// Skins que da el propio servidor: ROOT a cualquier cuenta de Google y las de estrellas al llegar al número
const SKINS_REGALO = ['root'];
const SKINS_ESTRELLAS = { pocket: 15, firewall: 30, sheriff: 50 };
const LOGROS = ['dificil1', 'dificil2'];   // mundos terminados en Difícil -> skin OVERCLOCK
const contar = m => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1);
function skinsDe(guardadas, estrellas, logros) {
  const total = Object.values(estrellas || {}).reduce((s, m) => s + contar(Number(m) || 0), 0);
  const porEstrellas = Object.entries(SKINS_ESTRELLAS).filter(([, n]) => total >= n).map(([id]) => id);
  const porLogros = LOGROS.some(k => logros && logros[k]) ? ['overclock'] : [];
  return [...new Set([...(guardadas || []), ...SKINS_REGALO, ...porEstrellas, ...porLogros])];
}

async function redis(comandos) {
  const r = await fetch(URL_DB + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN_DB, 'Content-Type': 'application/json' },
    body: JSON.stringify(comandos)
  });
  if (!r.ok) throw new Error('redis ' + r.status);
  return (await r.json()).map(x => x.result);
}

// Le pregunto a Google si el token es auténtico, si es para este juego y si no ha caducado
async function verificarGoogle(credential) {
  if (typeof credential !== 'string' || credential.length > 4096) return null;
  const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential));
  if (!r.ok) return null;
  const t = await r.json();
  const emisorOk = t.iss === 'accounts.google.com' || t.iss === 'https://accounts.google.com';
  if (t.aud !== CLIENT_ID || !emisorOk || Number(t.exp) * 1000 < Date.now() || !t.sub) return null;
  if (String(t.email_verified) !== 'true') return null;
  return { id: 'g' + String(t.sub).replace(/\D/g, ''), email: String(t.email || '').toLowerCase(), nombre: String(t.given_name || t.name || '').slice(0, 40) };
}

// Si se ha pasado el último nivel de un mundo (estrella de "superado"), tiene abierto el siguiente.
// Arregla a los que se pasaron el 1-20 en la v20, cuando el nivel máximo se quedaba en 19.
const FIN_MUNDOS = [19];
function abrirMundos(p) {
  for (const fin of FIN_MUNDOS) if ((Number((p.estrellas || {})[fin]) & 1) && (p.nivelMaximo || 0) < fin + 1) p.nivelMaximo = fin + 1;
  return p;
}

// Junta dos progresos quedándose siempre con lo mejor de cada uno
function fusionar(a, b) {
  const r = { nivelMaximo: 0, estrellas: {}, records: {}, logros: {}, elegida: a.elegida || 'clasico' };
  for (const p of [a, b]) {
    if (!p || typeof p !== 'object') continue;
    const n = Math.floor(Number(p.nivelMaximo));
    if (n >= 0 && n < NIVELES) r.nivelMaximo = Math.max(r.nivelMaximo, n);
    for (const [k, v] of Object.entries(p.estrellas || {})) {
      const i = Number(k), m = Number(v) & 7;
      if (Number.isInteger(i) && i >= 0 && i < NIVELES && m) r.estrellas[i] = (r.estrellas[i] || 0) | m;
    }
    for (const k of LOGROS) if (p.logros && p.logros[k] === true) r.logros[k] = true;
    for (const [k, v] of Object.entries(p.records || {})) {
      const i = Number(k), s = Math.round(Number(v) * 10) / 10;
      if (Number.isInteger(i) && i >= 0 && i < NIVELES && s >= 3 && s < 36000) r.records[i] = r.records[i] ? Math.min(r.records[i], s) : s;
    }
  }
  return abrirMundos(r);
}

async function leerPerfil(id) {
  const [json, skins] = await redis([['GET', 'bitexe:usuario:' + id], ['SMEMBERS', 'bitexe:usuario:' + id + ':skins']]);
  let p = {};
  try { p = JSON.parse(json || '{}') || {}; } catch (err) {}
  p.skins = skinsDe(Array.isArray(skins) ? skins : [], p.estrellas, p.logros);
  if (p.elegida !== 'clasico' && !p.skins.includes(p.elegida)) p.elegida = 'clasico';
  return abrirMundos(p);
}
async function guardarPerfil(id, perfil, extra = {}) {
  const { skins, ...datos } = perfil;
  await redis([['SET', 'bitexe:usuario:' + id, JSON.stringify({ ...datos, ...extra })]]);
}
const publico = p => ({ nivelMaximo: p.nivelMaximo || 0, estrellas: p.estrellas || {}, records: p.records || {}, logros: p.logros || {},
  elegida: p.elegida || 'clasico', skins: p.skins || [], nombre: p.nombre || '', email: p.email || '' });
async function idDeSesion(sesion) {
  if (typeof sesion !== 'string' || !/^[A-Za-z0-9_-]{20,64}$/.test(sesion)) return null;
  const [id] = await redis([['GET', 'bitexe:sesion:' + sesion]]);
  return id || null;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ clientId: URL_DB && TOKEN_DB ? CLIENT_ID : '' });
  if (!URL_DB || !TOKEN_DB || !CLIENT_ID) return res.status(503).json({ error: 'cuentas sin configurar' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'método no permitido' });
  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

    if (b.accion === 'entrar') {
      const g = await verificarGoogle(b.credential);
      if (!g) return res.status(401).json({ error: 'No se ha podido comprobar tu cuenta de Google.' });
      const previo = await leerPerfil(g.id);
      const perfil = { ...previo, ...fusionar(previo, b.progreso) };
      perfil.skins = skinsDe(previo.skins, perfil.estrellas, perfil.logros);
      perfil.elegida = perfil.skins.includes((b.progreso || {}).elegida) ? b.progreso.elegida : previo.elegida || 'clasico';
      const sesion = crypto.randomBytes(24).toString('base64url');
      await guardarPerfil(g.id, perfil, { email: g.email, nombre: g.nombre, creado: previo.creado || new Date().toISOString() });
      await redis([['SET', 'bitexe:sesion:' + sesion, g.id, 'EX', String(DURACION_SESION)], ['SET', 'bitexe:email:' + g.email, g.id]]);
      return res.status(200).json({ sesion, perfil: publico({ ...perfil, email: g.email, nombre: g.nombre }), nueva: !previo.creado });
    }

    const id = await idDeSesion(b.sesion);
    if (!id) return res.status(401).json({ error: 'Sesión caducada. Vuelve a entrar.' });

    if (b.accion === 'cargar') return res.status(200).json({ perfil: publico(await leerPerfil(id)) });
    if (b.accion === 'guardar') {
      const previo = await leerPerfil(id);
      const perfil = { ...previo, ...fusionar(previo, b.progreso) };
      perfil.skins = skinsDe(previo.skins, perfil.estrellas, perfil.logros);
      const quiere = (b.progreso || {}).elegida;
      perfil.elegida = quiere === 'clasico' || perfil.skins.includes(quiere) ? quiere : previo.elegida || 'clasico';
      await guardarPerfil(id, perfil);
      return res.status(200).json({ perfil: publico(perfil) });
    }
    if (b.accion === 'salir') { await redis([['DEL', 'bitexe:sesion:' + b.sesion]]); return res.status(200).json({ ok: true }); }
    if (b.accion === 'borrar') {
      const p = await leerPerfil(id);
      const cmds = [['DEL', 'bitexe:usuario:' + id], ['DEL', 'bitexe:usuario:' + id + ':skins'], ['DEL', 'bitexe:sesion:' + b.sesion]];
      if (p.email) cmds.push(['DEL', 'bitexe:email:' + p.email]);
      await redis(cmds);
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ error: 'acción no válida' });
  } catch (err) {
    return res.status(500).json({ error: 'Error del servidor. Inténtalo más tarde.' });
  }
};
