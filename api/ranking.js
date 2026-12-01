// Ranking mundial de Bit.exe. Es una función de Vercel (Node, sin dependencias).
// GET  /api/ranking?mundo=1&modo=normal -> { top: [{ nombre, puntos, mundo, nivel, d }] } (los 10 mejores)
// POST /api/ranking con JSON { nombre, puntos, nivel, mundo, modo, d } -> { top, puesto }
// Hay un ranking por mundo y modo: bitexe:ranking:m1 y :m2 (normal), :s1 y :s2 (supervivencia).
// d es la dificultad (0 fácil, 1 normal, 2 difícil); el juego le pone una insignia a las de Difícil.
// Los datos van a Upstash Redis (gratis). Las variables de entorno las crea la integración de Upstash
// en Vercel: KV_REST_API_URL y KV_REST_API_TOKEN (o UPSTASH_REDIS_REST_URL/TOKEN).

const clave = (mundo, modo) => 'bitexe:ranking:' + (modo === 'supervivencia' ? 's' : 'm') + mundo;
const TOP = 10, GUARDAR = 200;
const MAX_PUNTOS = 400000;              // más de esto no se puede sacar en un mundo (Difícil da x1,5)
const NIVELES_MUNDO = { 1: 20, 2: 10 };
const recientes = new Map();            // un freno sencillo: una puntuación cada 20 s por IP

const URL_DB = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN_DB = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(comandos) {
  const r = await fetch(URL_DB + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN_DB, 'Content-Type': 'application/json' },
    body: JSON.stringify(comandos)
  });
  if (!r.ok) throw new Error('redis ' + r.status);
  return (await r.json()).map(x => x.result);
}

async function leerTop(mundo, modo) {
  const [lista] = await redis([['ZREVRANGE', clave(mundo, modo), '0', String(TOP - 1), 'WITHSCORES']]);
  const top = [];
  for (let i = 0; i < lista.length; i += 2) {
    let e; try { e = JSON.parse(lista[i]); } catch (err) { continue; }
    top.push({ nombre: e.n, puntos: Number(lista[i + 1]), mundo, nivel: e.l, d: e.d === undefined ? 1 : e.d, id: e.i });
  }
  return top;
}
const leerMundo = v => (Number(v) === 2 ? 2 : 1);
const leerModo = v => (v === 'supervivencia' ? 'supervivencia' : 'normal');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_DB || !TOKEN_DB) return res.status(503).json({ error: 'ranking sin configurar' });
  try {
    if (req.method === 'GET') {
      const q = req.query || {};
      return res.status(200).json({ top: (await leerTop(leerMundo(q.mundo), leerModo(q.modo))).map(({ id, ...e }) => e) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'método no permitido' });

    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'anon';
    const ahora = Date.now();
    if (ahora - (recientes.get(ip) || 0) < 20000) return res.status(429).json({ error: 'espera un poco' });

    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const nombre = String(b.nombre || '').toUpperCase().replace(/[^A-Z0-9ÑÇÁÉÍÓÚÀÈÌÒÙÜ _.-]/g, '').trim().slice(0, 10);
    if (!nombre) return res.status(400).json({ error: 'nombre' });
    const puntos = Math.floor(Number(b.puntos));
    const nivel = Math.floor(Number(b.nivel));
    const mundo = leerMundo(b.mundo), modo = leerModo(b.modo);
    const d = [0, 1, 2].includes(Number(b.d)) ? Number(b.d) : 1;
    if (!(puntos > 0 && puntos <= MAX_PUNTOS) || !(nivel >= 1 && nivel <= NIVELES_MUNDO[mundo]) || puntos % 5 !== 0)
      return res.status(400).json({ error: 'puntuación no válida' });
    recientes.set(ip, ahora);

    const id = ahora.toString(36) + Math.random().toString(36).slice(2, 6);
    const miembro = JSON.stringify({ n: nombre, l: nivel, d, i: id });
    const k = clave(mundo, modo);
    await redis([['ZADD', k, String(puntos), miembro], ['ZREMRANGEBYRANK', k, '0', String(-GUARDAR - 1)]]);
    const [rango] = await redis([['ZREVRANK', k, miembro]]);
    const top = await leerTop(mundo, modo);
    return res.status(200).json({ top: top.map(({ id: x, ...e }) => e), puesto: rango === null ? -1 : rango });
  } catch (err) {
    return res.status(500).json({ error: 'error del ranking' });
  }
};
