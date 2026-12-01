// Canje de códigos de skins. Es una función de Vercel (Node, sin dependencias) que usa la misma
// base de datos de Upstash que el ranking.
// POST /api/canjear con JSON { codigo, dispositivo } -> devuelve { skin } o { error }
// Cada código es un hash en Redis: bitexe:codigo:<CODIGO> con skin (por ejemplo prime) y max (dispositivos).
// Para crear uno (Upstash > CLI): HSET bitexe:codigo:BIT-ABCD-1234 skin prime max 3
// El mismo dispositivo puede canjearlo las veces que quiera (por si borra los datos); uno nuevo
// cuenta para el máximo. Como freno, 8 intentos por minuto y por IP, para que nadie vaya probando códigos.
// Si tienes la sesión iniciada (api/cuenta.js), la skin se guarda en la cuenta y el código cuenta como UN
// solo dispositivo aunque entres desde varios, así no se pierde nunca.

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

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_DB || !TOKEN_DB) return res.status(503).json({ error: 'canje sin configurar' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'método no permitido' });
  try {
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'anon';
    const [intentos] = await redis([['INCR', 'bitexe:intentos:' + ip]]);
    if (intentos === 1) await redis([['EXPIRE', 'bitexe:intentos:' + ip, '60']]);
    if (intentos > 8) return res.status(429).json({ error: 'Demasiados intentos. Espera un minuto.' });

    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const codigo = String(b.codigo || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 32);
    let dispositivo = String(b.dispositivo || '').replace(/[^a-z0-9-]/gi, '').slice(0, 64);
    if (codigo.length < 6 || dispositivo.length < 8) return res.status(400).json({ error: 'Código no válido.' });
    let usuario = null;
    if (typeof b.sesion === 'string' && /^[A-Za-z0-9_-]{20,64}$/.test(b.sesion)) {
      [usuario] = await redis([['GET', 'bitexe:sesion:' + b.sesion]]);
      if (usuario) dispositivo = 'u-' + usuario;   // la cuenta cuenta como un solo dispositivo
    }


    const clave = 'bitexe:codigo:' + codigo;
    const [datos] = await redis([['HGETALL', clave]]);
    if (!Array.isArray(datos) || !datos.length) return res.status(404).json({ error: 'Ese código no existe.' });
    const info = {};
    for (let i = 0; i < datos.length; i += 2) info[datos[i]] = datos[i + 1];
    const max = Math.max(1, Number(info.max) || 3);

    const [yaEsta, usados] = await redis([['SISMEMBER', clave + ':disp', dispositivo], ['SCARD', clave + ':disp']]);
    if (!yaEsta) {
      if (usados >= max) return res.status(403).json({ error: 'Este código ya se ha usado en el máximo de dispositivos.' });
      await redis([['SADD', clave + ':disp', dispositivo]]);
    }
    const skin = info.skin || 'prime';
    if (usuario) await redis([['SADD', 'bitexe:usuario:' + usuario + ':skins', skin]]);
    return res.status(200).json({ skin, enCuenta: !!usuario });
  } catch (err) {
    return res.status(500).json({ error: 'No se ha podido canjear ahora. Inténtalo más tarde.' });
  }
};
