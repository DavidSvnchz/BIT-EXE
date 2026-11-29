// ==========================================================================
// TÁCTIL — controles para móvil, que aparecen solos si el juego se abre en un
// dispositivo táctil (o en cuanto se toca la pantalla).
// - Cruceta a la izquierda: ◀ ▶ moverse (doble toque = teletransporte con la espada),
//   ▲ saltar, ▼ coger objeto. Se puede deslizar el dedo entre direcciones.
// - Botones a la derecha: A saltar, B atacar y ⇄ cambiar de arma (solo con la espada).
// - Zonas de toque grandes: toda la mitad izquierda cuenta como cruceta y toda la derecha como
//   botones (el más cercano al dedo), para que un toque un poco desviado no se pierda.
// - Un toque en la pantalla hace lo mismo que «pulsa una tecla» en los menús.
// En PC no se muestra nada de esto y el juego funciona igual que antes.
// Usa: controles.js (pulsadas, pedidas, registrarToque), partida.js (alPulsar), estado.js.
// ==========================================================================

const esMovil = matchMedia('(hover: none) and (pointer: coarse)').matches;
const tactil = document.getElementById('tactil');
let modoTactil = false;

// Texto de los avisos «pulsa una tecla» (partida.js lo lee al terminar un nivel)
window.PULSA_TXT = 'PULSA UNA TECLA';

function activarTactil() {
  if (modoTactil) return;
  modoTactil = true;
  document.documentElement.classList.add('movil');
  window.PULSA_TXT = 'TOCA LA PANTALLA';
  const llamada = document.getElementById('llamadaInicio');
  if (llamada) llamada.textContent = 'TOCA LA PANTALLA PARA EMPEZAR';
  tactil.hidden = false;
}
if (esMovil) activarTactil();

// Pulsar y soltar una acción desde un control táctil (igual que una tecla)
function accionTactil(accion, abajo) {
  if (abajo) {
    if (!pulsadas.has(accion)) { pedidas.add(accion); registrarToque(accion); }
    pulsadas.add(accion);
  } else {
    pulsadas.delete(accion);
  }
}

// ---- Zonas de toque grandes ----
// Toda la mitad izquierda es cruceta y toda la mitad derecha son botones (menos una franja arriba,
// para el marcador). Así un toque que cae medio centímetro fuera del dibujo sigue contando.
// Cada dedo se sigue por separado: se puede mover y saltar/atacar a la vez.
const cruceta = document.getElementById('cruceta');
const zonaIzq = document.getElementById('zonaIzq'), zonaDer = document.getElementById('zonaDer');
let accionesCruceta = new Set();
const dedosCruceta = new Set();

function direccionesCruceta(e) {
  const r = cruceta.getBoundingClientRect();
  let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
  let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
  const largo = Math.hypot(dx, dy);
  if (largo > 1) { dx /= largo; dy /= largo; }   // fuera de la cruceta cuenta solo la dirección
  const nuevas = new Set();
  if (largo < 0.18) return nuevas;               // en el centro: nada
  if (dx < -0.38) nuevas.add('izq');
  if (dx > 0.38) nuevas.add('der');
  if (dy < -0.6) nuevas.add('saltar');
  if (dy > 0.7 && Math.abs(dx) < 0.6) nuevas.add('coger');
  return nuevas;
}
function actualizarCruceta(nuevas) {
  for (const a of accionesCruceta) if (!nuevas.has(a)) accionTactil(a, false);
  for (const a of nuevas) if (!accionesCruceta.has(a)) accionTactil(a, true);
  accionesCruceta = nuevas;
  cruceta.dataset.dir = [...nuevas].join(' ');
}
zonaIzq.addEventListener('pointerdown', e => {
  e.preventDefault();
  try { zonaIzq.setPointerCapture(e.pointerId); } catch (err) {}
  dedosCruceta.clear(); dedosCruceta.add(e.pointerId);   // el último dedo manda
  actualizarCruceta(direccionesCruceta(e));
});
zonaIzq.addEventListener('pointermove', e => { if (dedosCruceta.has(e.pointerId)) actualizarCruceta(direccionesCruceta(e)); });
for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  zonaIzq.addEventListener(tipo, e => { if (dedosCruceta.delete(e.pointerId)) actualizarCruceta(new Set()); });
}

// Botones: cada dedo activa el botón visible más cercano (y cambia si se desliza hasta otro)
const botonesT = [...document.querySelectorAll('.btn-t')];
const dedosBoton = new Map();   // pointerId → botón
function botonMasCercano(e) {
  let mejor = null, dist = Infinity;
  for (const b of botonesT) {
    if (b.hidden) continue;
    const r = b.getBoundingClientRect();
    let d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
    if (b.classList.contains('mini')) { if (d > r.width * 0.9) continue; d *= 0.8; }   // ⇄ solo si se toca cerca
    if (d < dist) { dist = d; mejor = b; }
  }
  return mejor;
}
function usarBoton(boton, abajo) {
  const sigue = [...dedosBoton.values()].some(b => b === boton);
  if (abajo) { boton.classList.add('activo'); accionTactil(boton.dataset.accion, true); }
  else if (!sigue) { boton.classList.remove('activo'); accionTactil(boton.dataset.accion, false); }
}
zonaDer.addEventListener('pointerdown', e => {
  e.preventDefault();
  try { zonaDer.setPointerCapture(e.pointerId); } catch (err) {}
  const b = botonMasCercano(e);
  if (!b) return;
  dedosBoton.set(e.pointerId, b);
  usarBoton(b, true);
});
zonaDer.addEventListener('pointermove', e => {
  const antes = dedosBoton.get(e.pointerId);
  if (!antes) return;
  const ahora = botonMasCercano(e);
  if (!ahora || ahora === antes) return;
  // cambia solo si el dedo está claramente más cerca del otro (evita parpadeos en la frontera)
  const centro = b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const [ax, ay] = centro(antes), [bx, by] = centro(ahora);
  if (Math.hypot(e.clientX - bx, e.clientY - by) + 18 > Math.hypot(e.clientX - ax, e.clientY - ay)) return;
  dedosBoton.set(e.pointerId, ahora);
  usarBoton(antes, false);
  usarBoton(ahora, true);
});
for (const tipo of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  zonaDer.addEventListener(tipo, e => {
    const b = dedosBoton.get(e.pointerId);
    if (!b) return;
    dedosBoton.delete(e.pointerId);
    usarBoton(b, false);
  });
}
// Al salir de la partida (pausa, menú…) se sueltan todos los dedos
function soltarTodoTactil() {
  dedosCruceta.clear(); actualizarCruceta(new Set());
  for (const b of new Set(dedosBoton.values())) { b.classList.remove('activo'); accionTactil(b.dataset.accion, false); }
  dedosBoton.clear();
}

// ---- Toques fuera de los controles: empezar, continuar y pasar de nivel ----
addEventListener('touchstart', e => {
  window.__ultimoTactil = performance.now();   // para ignorar el clic de ratón que el navegador simula
  activarTactil();
  if (e.target.closest('.tactil, button, input, form, table, .ajustes, a')) return;
  if (ajustesAbiertos()) return;
  if (estado !== 'jugando') {
    // En el móvil, intenta pantalla completa en horizontal (si el navegador lo permite)
    try {
      const raiz = document.documentElement;
      if (!document.fullscreenElement && raiz.requestFullscreen) {
        raiz.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
      }
    } catch (err) {}
    alPulsar(null);
  }
}, { passive: true });

// Evita el desplazamiento y el zoom con el dedo mientras se juega
document.addEventListener('touchmove', e => { if (modoTactil && !e.target.closest('.panel')) e.preventDefault(); }, { passive: false });

// Los controles solo se ven durante la partida; ⇄ solo con la espada frame
function pintarTactil() {
  if (modoTactil) {
    const oculto = estado !== 'jugando' || ajustesAbiertos() || pausado;
    if (oculto && !tactil.classList.contains('oculto')) soltarTodoTactil();
    tactil.classList.toggle('oculto', oculto);
    document.getElementById('btnArma').hidden = mejora !== 'espada';
  }
  requestAnimationFrame(pintarTactil);
}
requestAnimationFrame(pintarTactil);
