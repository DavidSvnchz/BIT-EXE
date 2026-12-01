// Cuenta: "Entrar con Google" (es opcional) para guardar el progreso y las skins en la nube.
// Sin cuenta el juego funciona como siempre, con todo guardado en el navegador.
// Con cuenta, el nivel desbloqueado, las estrellas, los récords y las skins se guardan en el servidor
// (api/cuenta.js) y se recuperan desde cualquier dispositivo aunque borres los datos.
// Las skins de la cuenta solo las puede añadir el servidor (por un código canjeado o porque las regalo a mano),
// así una skin exclusiva ni se pierde ni se puede falsificar.
// El botón solo sale si el servidor tiene configurado GOOGLE_CLIENT_ID.
// Tira de estado.js, progreso.js (estrellas y récords), skins.js, interfaz.js y analitica.js.

const panelCuenta = document.getElementById('panelCuenta');
const cuentaAbierta = () => !panelCuenta.hidden;
const cuenta = { clientId: '', sesion: null, perfil: null, googleListo: false };
try { cuenta.sesion = localStorage.getItem('bit-sesion'); } catch (err) {}

function apiCuenta(datos) {
  return fetch('/api/cuenta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) })
    .then(async r => { const d = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(d.error || 'error'); e.estado = r.status; throw e; } return d; });
}
// Progreso local que mando al servidor (el servidor se queda siempre con lo mejor)
function progresoLocal() {
  return { nivelMaximo, estrellas, records, logros, elegida: skinElegida };
}
// Pone en el juego el perfil que devuelve el servidor
function aplicarPerfil(p) {
  cuenta.perfil = p;
  nivelMaximo = Math.max(nivelMaximo, Math.min(NIVELES.length - 1, p.nivelMaximo || 0));
  try { localStorage.setItem('bit-progreso', String(nivelMaximo)); } catch (err) {}
  for (const [k, m] of Object.entries(p.estrellas || {})) estrellas[k] = (estrellas[k] || 0) | m;
  for (const [k, s] of Object.entries(p.records || {})) records[k] = records[k] ? Math.min(records[k], s) : s;
  guardarJSON('bit-estrellas', estrellas); guardarJSON('bit-tiempos', records);
  const antes = nivelMaximo;
  abrirMundosSuperados();   // progreso.js: el que se pasó el 1-20 en la v20 tiene el Mundo 2 abierto
  if (nivelMaximo > antes) sincronizarCuenta();
  for (const [k, v] of Object.entries(p.logros || {})) if (v === true) logros[k] = true;
  guardarJSON('bit-logros', logros);
  skinsDesbloqueadas = [...new Set(['clasico', ...skinsDesbloqueadas, ...(p.skins || [])])];
  if (p.elegida && skinsDesbloqueadas.includes(p.elegida)) skinElegida = p.elegida;
  try { localStorage.setItem('bit-skins', JSON.stringify({ desbloqueadas: skinsDesbloqueadas, elegida: skinElegida })); } catch (err) {}
  if (estado === 'inicio') { nivelElegido = Math.min(Math.max(nivelElegido, 0), nivelMaximo); pintarSelector(); }
  pintarTotalEstrellas();
  if (skinsAbierto()) pintarTarjetasSkins();
  pintarCuenta();
}

// Guardado automático (al acabar un nivel, al elegir skin...), agrupado para no hacer llamadas de más
let esperaGuardar = null;
function sincronizarCuenta() {
  if (!cuenta.sesion) return;
  clearTimeout(esperaGuardar);
  esperaGuardar = setTimeout(() => {
    apiCuenta({ accion: 'guardar', sesion: cuenta.sesion, progreso: progresoLocal() })
      .then(d => { cuenta.perfil = d.perfil; pintarCuenta(); })
      .catch(err => { if (err.estado === 401) cerrarSesionLocal(); });
  }, 800);
}

async function entrarConGoogle(credential) {
  const msg = document.getElementById('mensajeCuenta');
  msg.textContent = 'Entrando…';
  try {
    const d = await apiCuenta({ accion: 'entrar', credential, progreso: progresoLocal() });
    cuenta.sesion = d.sesion;
    try { localStorage.setItem('bit-sesion', d.sesion); } catch (err) {}
    aplicarPerfil(d.perfil);
    // los códigos que canjeaste antes de tener cuenta se pasan a la cuenta
    let codigos = [];
    try { codigos = JSON.parse(localStorage.getItem('bit-codigos') || '[]'); } catch (err) {}
    for (const codigo of codigos) {
      await fetch('/api/canjear', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ codigo, dispositivo: idDispositivo, sesion: cuenta.sesion }) }).catch(() => {});
    }
    if (codigos.length) apiCuenta({ accion: 'cargar', sesion: cuenta.sesion }).then(r => aplicarPerfil(r.perfil)).catch(() => {});
    msg.textContent = d.nueva ? '¡Cuenta creada! Tu progreso ya está a salvo.' : '¡Hola de nuevo! Progreso recuperado.';
    mostrarAviso('PROGRESO GUARDADO EN LA NUBE', 1.8);
    sonido('mejora');
    medir(d.nueva ? 'cuenta_creada' : 'cuenta_entrar');
  } catch (err) {
    msg.textContent = err.message && err.message !== 'error' ? err.message : 'No se ha podido entrar. Inténtalo de nuevo.';
  }
}
function cerrarSesionLocal() {
  cuenta.sesion = null; cuenta.perfil = null;
  try { localStorage.removeItem('bit-sesion'); } catch (err) {}
  pintarCuenta();
}

// ---- Interfaz ----
function pintarCuenta() {
  const dentro = !!cuenta.sesion;
  const boton = document.getElementById('verCuenta');
  boton.hidden = !cuenta.clientId;
  boton.textContent = dentro ? '☁ CUENTA' : 'CUENTA';
  boton.classList.toggle('reclamo', !dentro);   // sin sesión lo resalto, para recordarlo
  boton.title = dentro ? 'Progreso guardado en la nube' + (cuenta.perfil && cuenta.perfil.nombre ? ' · ' + cuenta.perfil.nombre : '') : 'Guarda tu progreso y tus skins en la nube';
  document.getElementById('cuentaFuera').hidden = dentro;
  document.getElementById('cuentaDentro').hidden = !dentro;
  if (dentro && cuenta.perfil) document.getElementById('correoCuenta').textContent = cuenta.perfil.email || '';
}
function abrirCuenta() {
  panelInicio.hidden = true;
  document.getElementById('mensajeCuenta').textContent = '';
  borrarPendiente = false; document.getElementById('borrarCuenta').textContent = 'BORRAR MI CUENTA';
  pintarCuenta();
  panelCuenta.hidden = false;
  if (!cuenta.sesion) cargarGoogle();
}
function cerrarCuenta() { panelCuenta.hidden = true; panelInicio.hidden = false; document.activeElement && document.activeElement.blur(); }
document.getElementById('verCuenta').addEventListener('click', e => { e.currentTarget.blur(); abrirCuenta(); });
document.getElementById('cerrarCuenta').addEventListener('click', cerrarCuenta);
document.getElementById('salirCuenta').addEventListener('click', () => {
  apiCuenta({ accion: 'salir', sesion: cuenta.sesion }).catch(() => {});
  cerrarSesionLocal();
  document.getElementById('mensajeCuenta').textContent = 'Has cerrado sesión. Tu progreso sigue guardado en la nube.';
  cargarGoogle();
});
let borrarPendiente = false;
document.getElementById('borrarCuenta').addEventListener('click', async e => {
  const boton = e.currentTarget;   // después de un await, e.currentTarget ya no existe (me pasó)
  if (!borrarPendiente) { borrarPendiente = true; boton.textContent = '¿SEGURO? PULSA OTRA VEZ'; return; }
  try {
    await apiCuenta({ accion: 'borrar', sesion: cuenta.sesion });
    cerrarSesionLocal();
    document.getElementById('mensajeCuenta').textContent = 'Cuenta borrada. Tu progreso sigue en este dispositivo.';
    medir('cuenta_borrada');
  } catch (err) { document.getElementById('mensajeCuenta').textContent = 'No se ha podido borrar. Inténtalo más tarde.'; }
  borrarPendiente = false; boton.textContent = 'BORRAR MI CUENTA';
});

// Botón oficial de Google (solo lo cargo cuando hace falta)
function cargarGoogle() {
  const pintar = () => {
    google.accounts.id.initialize({ client_id: cuenta.clientId, callback: r => entrarConGoogle(r.credential), ux_mode: 'popup', locale: 'es' });
    const caja = document.getElementById('botonGoogle'); caja.innerHTML = '';
    google.accounts.id.renderButton(caja, { theme: 'filled_black', size: 'large', text: 'signin_with', shape: 'rectangular', locale: 'es' });
  };
  if (window.google && google.accounts && google.accounts.id) { pintar(); return; }
  if (cuenta.googleListo) return;
  cuenta.googleListo = true;
  const s = document.createElement('script');
  s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
  s.onload = pintar;
  s.onerror = () => { cuenta.googleListo = false; document.getElementById('mensajeCuenta').textContent = 'No se ha podido conectar con Google. Revisa la conexión.'; };
  document.head.appendChild(s);
}

// Al abrir el juego miro si hay cuentas configuradas y si había sesión; si la había, recupero el progreso
cuenta.listo = !/^https?:$/.test(location.protocol) ? Promise.resolve() :
  fetch('/api/cuenta').then(r => r.ok ? r.json() : {}).then(d => {
    cuenta.clientId = d.clientId || '';
    pintarCuenta();
    if (cuenta.clientId && cuenta.sesion)
      apiCuenta({ accion: 'cargar', sesion: cuenta.sesion }).then(r => { aplicarPerfil(r.perfil); sincronizarCuenta(); })
        .catch(err => { if (err.estado === 401) cerrarSesionLocal(); });
  }).catch(() => {});
