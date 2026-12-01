// Interfaz: todo lo que es HTML por encima del juego.
// Ajustes, con las pestañas Sonido y Controles y la captura de teclas nuevas.
// El marcador: batería, monedas, puntos, mejora activa, avisos flotantes y barra del jefe.
// El selector de nivel de la pantalla de inicio.
// El ranking: guardar el nombre, el top 10 del navegador y los paneles del final y del menú.
// Tira de estado.js, controles.js y configuracion.js.

// ---- Ajustes: pestañas Sonido y Controles (mientras están abiertos el juego se pausa) ----
const panelAjustes = document.getElementById('panelAjustes');
const tablaControles = document.getElementById('tablaControles');
const avisoTecla = document.getElementById('avisoTecla');
const ajustesAbiertos = () => !panelAjustes.hidden;

function abrirAjustes() {
  panelAjustes.hidden = false;
  const salir = document.getElementById('salirNivel');
  salir.hidden = estado !== 'jugando'; salir.textContent = 'SALIR DEL NIVEL'; delete salir.dataset.confirmar;
  pulsadas.clear(); pedidas.clear();
  document.getElementById('cerrarAjustes').focus();
}
function cerrarAjustes() {
  if (capturando) { cancelarCaptura(); return; }
  panelAjustes.hidden = true;
  avisoTecla.textContent = '';
  pulsadas.clear(); pedidas.clear();
  document.activeElement && document.activeElement.blur();
}
document.getElementById('abrirAjustes').addEventListener('click', e => { e.currentTarget.blur(); abrirAjustes(); });
document.getElementById('cerrarAjustes').addEventListener('click', cerrarAjustes);
// Salir del nivel sin tener que esperar a perder: el primer toque pide confirmación y el segundo te lleva al menú
document.getElementById('salirNivel').addEventListener('click', e => {
  const b = e.currentTarget;
  if (!b.dataset.confirmar) { b.dataset.confirmar = '1'; b.textContent = '¿SEGURO? PULSA OTRA VEZ'; return; }
  cerrarAjustes();
  if (typeof reanudar === 'function') reanudar();
  medir('abandona', { nivel: etiqueta(nivelActual), desde: 'ajustes' });
  irAlMenu();
});

const PESTANAS = [['tabSonido', 'apSonido'], ['tabControles', 'apControles']];
for (const [tab, ap] of PESTANAS) {
  document.getElementById(tab).addEventListener('click', () => {
    cancelarCaptura();
    for (const [t2, a2] of PESTANAS) {
      document.getElementById(t2).setAttribute('aria-selected', String(t2 === tab));
      document.getElementById(a2).hidden = a2 !== ap;
    }
  });
}

function escaparHTML(t) {
  return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function pintarTablaControles() {
  tablaControles.innerHTML = ACCIONES.map(a => '<tr><td>' + a.nombre + '</td>' +
    [0, 1, 2, HUECO_MANDO].map(h => {
      const cod = controles[a.id][h];
      const esperando = capturando && capturando.accion === a.id && capturando.hueco === h;
      const clases = 'tecla' + (cod ? '' : ' vacia') + (esperando ? ' esperando' : '');
      return '<td><button type="button" class="' + clases + '" data-accion="' + a.id + '" data-hueco="' + h + '">' +
        (esperando ? 'Pulsa…' : escaparHTML(nombreTecla(cod))) + '</button></td>';
    }).join('') + '</tr>').join('');
}
tablaControles.addEventListener('click', e => {
  const b = e.target.closest('.tecla');
  if (!b) return;
  capturando = { accion: b.dataset.accion, hueco: Number(b.dataset.hueco) };
  avisoTecla.textContent = (capturando.hueco === HUECO_MANDO ? 'Pulsa el botón del mando' : 'Pulsa la tecla o el botón del ratón') +
    ' para «' + ACCIONES.find(a => a.id === capturando.accion).nombre + '».';
  pintarTablaControles();
});
function asignarCaptura(cod) {
  const { accion, hueco } = capturando;
  if (cod === 'Escape') { cancelarCaptura(); return; }
  const casillaMando = hueco === HUECO_MANDO, borrar = cod === 'Backspace' || cod === 'Delete';
  if (!borrar && casillaMando !== esCodigoMando(cod)) {
    avisoTecla.textContent = casillaMando ? 'Esta casilla es del mando: pulsa un botón o mueve un stick.' : 'Esta casilla es del teclado o el ratón.';
    return;
  }
  if (cod === 'Backspace' || cod === 'Delete') {
    controles[accion][hueco] = null;
    capturando = null; avisoTecla.textContent = 'Casilla vaciada.';
    recalcularControles(); return;
  }
  if (RESERVADAS.includes(cod)) { avisoTecla.textContent = nombreTecla(cod) + ' está reservada; elige otra.'; return; }
  let quitada = '';
  for (const a of ACCIONES) controles[a.id] = controles[a.id].map((c, i) => {
    if (c === cod && !(a.id === accion && i === hueco)) { if (a.id !== accion) quitada = a.nombre; return null; }
    return c;
  });
  controles[accion][hueco] = cod;
  capturando = null;
  avisoTecla.textContent = quitada ? nombreTecla(cod) + ' ya no sirve para «' + quitada + '».' : '';
  recalcularControles();
}
function cancelarCaptura() {
  if (!capturando) return;
  capturando = null; avisoTecla.textContent = '';
  pintarTablaControles();
}
document.getElementById('restablecer').addEventListener('click', () => {
  controles = copiarControles(CONTROLES_POR_DEFECTO);
  avisoTecla.textContent = 'Controles restablecidos.';
  recalcularControles();
});
recalcularControles();

const contador = document.getElementById('contador');
const svgBateria = document.getElementById('bateria');
const cajaMejora = document.getElementById('mejora');
const panelInicio = document.getElementById('panelInicio');
const panelFin = document.getElementById('panelFin');
const avisoCoger = document.getElementById('avisoCoger');
const elAviso = document.getElementById('aviso');

function pintarBateria(golpe) {
  const n = Math.max(0, bateria), huecos = Math.max(3, n), w = huecos * 3 + 4, h = 9;
  let r = '<rect class="borde" x="0" y="0" width="' + (w - 1) + '" height="1"/>' +
    '<rect class="borde" x="0" y="' + (h - 1) + '" width="' + (w - 1) + '" height="1"/>' +
    '<rect class="borde" x="0" y="0" width="1" height="' + h + '"/>' +
    '<rect class="borde" x="' + (w - 2) + '" y="0" width="1" height="' + h + '"/>' +
    '<rect class="borde" x="' + (w - 1) + '" y="3" width="1" height="3"/>';
  for (let i = 0; i < huecos; i++)
    r += '<rect class="' + (i < n ? (n <= 1 ? 'baja' : 'llena') : 'vacia') + '" x="' + (2 + i * 3) + '" y="2" width="2" height="5"/>';
  svgBateria.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  svgBateria.style.width = 'calc(var(--s) * ' + w + 'px)';
  svgBateria.innerHTML = r;
  svgBateria.classList.toggle('critica', n === 1);
  svgBateria.setAttribute('aria-label', 'Batería: ' + n + (n === 1 ? ' raya' : ' rayas'));
  if (golpe) { svgBateria.classList.remove('golpe'); void svgBateria.getBoundingClientRect(); svgBateria.classList.add('golpe'); }
}

function pintarMejora() {
  cajaMejora.hidden = !mejora;
  if (!mejora) return;
  cajaMejora.dataset.tipo = mejora;
  document.getElementById('mejoraNombre').textContent = NOMBRE_MEJORA[mejora];
  let extra = '';
  if (mejora === 'escudo') extra = '◆'.repeat(ESCUDO.golpesMax - golpesEscudo) + '◇'.repeat(golpesEscudo);
  if (mejora === 'espada') extra = '· ' + (bit && bit.arma === 'espada' ? 'ESPADA' : 'DISPARO');
  document.getElementById('mejoraExtra').textContent = extra;
}

let temporizadorAviso = 0;
function mostrarAviso(texto, segundos = 1.8) {
  elAviso.textContent = texto;
  elAviso.classList.remove('oculto');
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => elAviso.classList.add('oculto'), segundos * 1000);
}

function pintarSelector() {
  const M = mundoDe(nivelElegido), total = M.fin - M.inicio + 1;
  if (modo === 'supervivencia') {   // en supervivencia se elige el mundo, no el nivel
    document.getElementById('nivelSel').innerHTML = 'SUPERVIVENCIA · MUNDO ' + M.numero +
      '<small>' + M.nombre + ' · ' + total + ' niveles seguidos · la batería no se recarga</small>';
    document.getElementById('nivelMenos').disabled = M.numero === 1;
    document.getElementById('nivelMas').disabled = !(MUNDOS[M.numero] && nivelMaximo >= MUNDOS[M.numero].inicio);
  } else {
    document.getElementById('nivelSel').innerHTML = 'NIVEL ' + etiqueta(nivelElegido) +
      '<small>' + escaparHTML(NIVELES[nivelElegido].nombre) + ' · ' + numeroEnMundo(nivelElegido) + ' de ' + total + (nivelElegido < nivelMaximo || nivelMaximo === NIVELES.length - 1 ? '' : ' · nuevo') + '</small>' +
      (typeof estrellas !== 'undefined' ? '<span class="estrellas-sel" title="Nivel · todas las monedas · sin golpes">' + textoEstrellas(estrellas[nivelElegido] || 0) +
        (typeof records !== 'undefined' && records[nivelElegido] ? ' <i>' + formatoTiempo(records[nivelElegido]) + '</i>' : '') + '</span>' : '');
    document.getElementById('nivelMenos').disabled = nivelElegido <= 0;
    document.getElementById('nivelMas').disabled = nivelElegido >= nivelMaximo;
  }
  pintarMundos();
}
function elegirNivel(d) {
  if (modo === 'supervivencia') {
    const n = mundoDe(nivelElegido).numero - 1 + d;
    if (MUNDOS[n] && nivelMaximo >= MUNDOS[n].inicio) nivelElegido = MUNDOS[n].inicio;
  } else nivelElegido = Math.max(0, Math.min(nivelMaximo, nivelElegido + d));
  pintarSelector();
}
// Tarjetas de los mundos: se ilumina la del mundo elegido; el Mundo 2 se abre al terminar el 1
function pintarMundos() {
  for (const el of document.querySelectorAll('.mundos [data-mundo]')) {
    const M = MUNDOS[Number(el.dataset.mundo) - 1], abierto = nivelMaximo >= M.inicio;
    el.classList.toggle('activo', mundoDe(nivelElegido) === M);
    el.classList.toggle('bloqueado', !abierto);
    el.disabled = !abierto;
    let n = 0;
    if (typeof estrellas !== 'undefined') for (let i = M.inicio; i <= M.fin; i++) n += contarEstrellas(estrellas[i] || 0);
    el.querySelector('.info').innerHTML = abierto ? M.nombre + ' · <em>★ ' + n + '/' + (M.fin - M.inicio + 1) * 3 + '</em>' : 'Termina el Mundo 1';
  }
}
document.querySelector('.mundos').addEventListener('click', e => {
  const b = e.target.closest('[data-mundo]');
  if (!b || b.disabled) return;
  b.blur();
  const M = MUNDOS[Number(b.dataset.mundo) - 1];
  nivelElegido = modo === 'supervivencia' ? M.inicio : Math.min(nivelMaximo, M.fin, Math.max(M.inicio, nivelElegido >= M.inicio && nivelElegido <= M.fin ? nivelElegido : Math.min(nivelMaximo, M.fin)));
  sonido('menu');
  pintarSelector();
});
// Dificultad: Fácil, Normal, Difícil o Supervivencia (se queda guardada en el navegador)
function pintarDificultad() {
  const actual = modo === 'supervivencia' ? 'supervivencia' : dificultad;
  for (const b of document.querySelectorAll('.dificultad [data-dif]')) b.setAttribute('aria-pressed', String(b.dataset.dif === actual));
  const nota = { facil: 'Menos virus y más batería · puntos ×0,5', normal: 'El juego tal cual', dificil: 'Virus más rápidos y duros · puntos ×1,5 · skin OVERCLOCK al terminar un mundo',
    supervivencia: 'Todo el mundo seguido sin recargar batería · ranking propio' }[actual];
  document.getElementById('notaDificultad').textContent = nota;
}
document.querySelector('.dificultad').addEventListener('click', e => {
  const b = e.target.closest('[data-dif]');
  if (!b) return;
  b.blur();
  if (b.dataset.dif === 'supervivencia') { modo = 'supervivencia'; nivelElegido = mundoDe(nivelElegido).inicio; }
  else { modo = 'normal'; dificultad = b.dataset.dif; }
  try { localStorage.setItem('bit-dificultad', b.dataset.dif); } catch (err) {}
  sonido('menu');
  medir('dificultad', { opcion: b.dataset.dif });
  pintarDificultad(); pintarSelector();
});
pintarDificultad();
document.getElementById('nivelMenos').addEventListener('click', e => { e.currentTarget.blur(); elegirNivel(-1); });
document.getElementById('nivelMas').addEventListener('click', e => { e.currentTarget.blur(); elegirNivel(1); });
pintarSelector();

// ---- Ranking: el mundial (api/ranking.js en Vercel) y, si falla, el de este navegador ----
const formRanking = document.getElementById('formRanking');
const inputNombre = document.getElementById('nombreRanking');
// Hay un ranking por mundo y modo (Supervivencia va aparte). El del Mundo 1 normal sigue usando la clave de siempre.
const D_NUM = { facil: 0, normal: 1, dificil: 2 };
const tableroPartida = () => ({ mundo: partida.mundo || 1, modo: partida.modo || 'normal' });
const claveLocal = t => 'bit-ranking' + (t.modo === 'supervivencia' ? '-s' + t.mundo : t.mundo === 1 ? '' : '-m' + t.mundo);
const nombreTablero = t => (t.modo === 'supervivencia' ? 'SUPERVIVENCIA' : 'RANKING') + ' · MUNDO ' + t.mundo;
function leerRanking(t = tableroPartida()) {
  try {
    const r = JSON.parse(localStorage.getItem(claveLocal(t)));
    return Array.isArray(r) ? r.filter(e => e && typeof e.puntos === 'number').slice(0, RANKING_MAX) : [];
  } catch (err) { return []; }
}
const mundial = { lista: null, tablero: null };   // lista null = no disponible (sin conexión, sin configurar o abierto con doble clic)
function pedirMundial(opciones, t = tableroPartida()) {
  if (!/^https?:$/.test(location.protocol)) return Promise.reject(new Error('local'));
  const control = new AbortController();
  const espera = setTimeout(() => control.abort(), 5000);
  const url = '/api/ranking' + (opciones.method === 'POST' ? '' : '?mundo=' + t.mundo + '&modo=' + t.modo);
  return fetch(url, { ...opciones, signal: control.signal, headers: { 'Content-Type': 'application/json' } })
    .then(r => r.ok ? r.json() : Promise.reject(new Error(r.status)))
    .then(d => { if (Array.isArray(d.top)) { mundial.lista = d.top; mundial.tablero = claveLocal(t); } return d; })
    .finally(() => clearTimeout(espera));
}
function cargarMundial(t = tableroPartida()) {
  if (mundial.tablero !== claveLocal(t)) mundial.lista = null;   // la lista que había cargada era de otro ranking
  return pedirMundial({}, t).catch(() => {});
}
cargarMundial();
function entraEnRanking(p) {
  const r = leerRanking(), m = mundial.lista;
  return p > 0 && (r.length < RANKING_MAX || p > r[r.length - 1].puntos ||
    (m !== null && (m.length < RANKING_MAX || p > m[m.length - 1].puntos)));
}
function anadirRanking(nombre, puntos, nivel) {
  const t = tableroPartida();
  const r = leerRanking(t), entrada = { nombre, puntos, mundo: t.mundo, nivel, d: D_NUM[partida.dif], fecha: Date.now() };
  r.push(entrada);
  r.sort((a, b) => b.puntos - a.puntos);
  const top = r.slice(0, RANKING_MAX);
  try { localStorage.setItem(claveLocal(t), JSON.stringify(top)); } catch (err) {}
  return top.indexOf(entrada);
}
function pintarRanking(tbody, maxFilas, resaltar, lista, t = tableroPartida()) {
  const r = lista || leerRanking(t);
  tbody.innerHTML = r.length ? r.slice(0, maxFilas).map((e, i) =>
    '<tr' + (i === resaltar ? ' class="nuevo"' : '') + '><td>' + (i + 1) + '</td><td>' + escaparHTML(e.nombre) + (SALON_FAMA.some(h => h.nombre === e.nombre) ? ' <span class="corona" title="Salón de la fama">♛</span>' : '') +
    (Number(e.d) === 2 ? ' <span class="insignia-dificil" title="Hecho en DIFÍCIL">DIF</span>' : '') +
    '</td><td>' + escaparHTML(Number(e.puntos)) + '</td><td>' + escaparHTML((Number(e.mundo) || 1) + '-' + (Number(e.nivel) || '?')) + '</td></tr>').join('')
    : '<tr><td colspan="4">Todavía no hay puntuaciones.</td></tr>';
}
function mostrarRankingFin(resaltar, esMundial) {
  const tabla = document.getElementById('rankingFin'), t = tableroPartida();
  if (esMundial === undefined) esMundial = mundial.lista !== null && resaltar < 0;
  pintarRanking(tabla.querySelector('tbody'), 5, resaltar, esMundial ? mundial.lista : null);
  tabla.hidden = false;
  tabla.classList.toggle('supervivencia', t.modo === 'supervivencia');
  document.getElementById('tipoRankingFin').classList.toggle('supervivencia', t.modo === 'supervivencia');
  document.getElementById('tipoRankingFin').textContent = nombreTablero(t) + (esMundial ? ' · MUNDIAL' : ' · ESTE NAVEGADOR');
  document.getElementById('tipoRankingFin').hidden = false;
  const llamada = document.getElementById('finLlamada');
  llamada.hidden = false;
  if (resaltar >= 5) llamada.textContent = 'PUESTO ' + (resaltar + 1) + ' · ' + llamada.textContent;
}
// Nombre del ranking: acepto las mismas letras que el servidor y si está vacío no se guarda (antes salía "BIT")
let formAbiertoEn = 0;
const TACTIL_PRIMERO = matchMedia('(pointer: coarse)').matches;
const limpiarNombre = v => String(v).toUpperCase().replace(/[^A-Z0-9ÑÇÁÉÍÓÚÀÈÌÒÙÜ _.-]/g, '').trim().slice(0, 10);
function avisoNombre(texto, error) {
  const a = document.getElementById('avisoNombre');
  a.textContent = texto; a.classList.toggle('error', !!error);
  inputNombre.classList.toggle('error', !!error);
  if (error) { inputNombre.classList.remove('sacude'); void inputNombre.offsetWidth; inputNombre.classList.add('sacude'); }
}
function cerrarFormulario(guardar) {
  if (!esperandoNombre) return;
  let puesto = -1;
  if (guardar && !limpiarNombre(inputNombre.value)) {
    avisoNombre('Escribe tu nombre para guardar (o pulsa NO GUARDAR)', true);
    inputNombre.focus();
    return;
  }
  if (guardar) {
    const nombre = limpiarNombre(inputNombre.value);
    try { localStorage.setItem('bit-nombre', nombre); } catch (err) {}
    puesto = anadirRanking(nombre, partida.puntos, numeroEnMundo(nivelActual));
    const puntos = partida.puntos, t = tableroPartida();
    pedirMundial({ method: 'POST', body: JSON.stringify({ nombre, puntos, nivel: numeroEnMundo(nivelActual), mundo: t.mundo, modo: t.modo, d: D_NUM[partida.dif] }) }, t)
      .then(d => {
        medir('ranking_mundial', { puesto: d.puesto + 1 });
        if (!panelFin.hidden && !esperandoNombre) {
          const llamada = document.getElementById('finLlamada');
          llamada.textContent = llamada.textContent.replace(/^PUESTO \d+ · /, '');
          mostrarRankingFin(d.puesto, true);
          if (d.puesto >= 0) document.getElementById('finPuesto').textContent = 'PUESTO MUNDIAL: #' + (d.puesto + 1);
        }
      })
      .catch(() => {});
  }
  esperandoNombre = false;
  formRanking.hidden = true;
  inputNombre.blur();
  tiempoFin = tiempo;
  mostrarRankingFin(puesto);
}
formRanking.addEventListener('submit', e => { e.preventDefault(); cerrarFormulario(true); });
inputNombre.addEventListener('input', () => { if (inputNombre.classList.contains('error') && limpiarNombre(inputNombre.value)) avisoNombre('', false); });
document.getElementById('noGuardar').addEventListener('click', () => cerrarFormulario(false));

function irAlMenu() {
  estado = 'inicio';
  barraJefe.hidden = true;   // si sales en mitad de una pelea, que no se quede la barra del jefe en el menú
  finDePartida = false;
  panelFin.hidden = true;
  panelInicio.hidden = false;
  nivelElegido = Math.min(nivelElegido, nivelMaximo);
  pintarSelector();
}
document.getElementById('irMenu').addEventListener('click', e => { e.currentTarget.blur(); irAlMenu(); });
const panelRanking = document.getElementById('panelRanking');
// Panel RANKING del menú: pestañas por mundo y modo (Supervivencia con sus colores)
let tableroVisto = { mundo: 1, modo: 'normal' };
function pintarPanelRanking() {
  const t = tableroVisto, tabla = document.getElementById('rankingInicio').closest('table');
  const lista = mundial.tablero === claveLocal(t) ? mundial.lista : null;
  pintarRanking(document.getElementById('rankingInicio'), RANKING_MAX, -1, lista, t);
  panelRanking.classList.toggle('supervivencia', t.modo === 'supervivencia');
  tabla.classList.toggle('supervivencia', t.modo === 'supervivencia');
  document.getElementById('tituloRanking').textContent = t.modo === 'supervivencia' ? 'SUPERVIVENCIA' : 'RANKING';
  for (const b of panelRanking.querySelectorAll('[data-tablero]')) {
    const [m, modoB] = b.dataset.tablero.split(':');
    b.setAttribute('aria-pressed', String(Number(m) === t.mundo && modoB === t.modo));
  }
  document.getElementById('notaRanking').textContent = (lista !== null ? 'Ranking mundial' : 'Puntuaciones de este navegador') +
    ' · Mundo ' + t.mundo + (t.modo === 'supervivencia' ? ' · todos los niveles seguidos sin recargar batería' : '') + ' · DIF = hecho en Difícil';
}
function verTablero(t) {
  tableroVisto = t;
  pintarPanelRanking();
  cargarMundial(t).then(() => { if (!panelRanking.hidden) pintarPanelRanking(); });
}
document.getElementById('verRanking').addEventListener('click', e => {
  e.currentTarget.blur();
  panelRanking.hidden = false;
  verTablero({ mundo: mundoDe(nivelElegido).numero, modo });
});
panelRanking.addEventListener('click', e => {
  const b = e.target.closest('[data-tablero]');
  if (!b) return;
  b.blur();
  const [m, modoB] = b.dataset.tablero.split(':');
  verTablero({ mundo: Number(m), modo: modoB });
});
document.getElementById('cerrarRanking').addEventListener('click', () => { panelRanking.hidden = true; });

const barraJefe = document.getElementById('barraJefe');
function pintarJefe() {
  const e = enemigos.find(x => (x.tipo === 'jefe' || x.tipo === 'teniente' || x.tipo === 'corrupto') && x.activo);
  barraJefe.hidden = !e || estado !== 'jugando';
  if (!e) return;
  const nombre = e.nombre || 'MALWARE SMITH', span = barraJefe.querySelector('span');
  if (span.textContent !== nombre) span.textContent = nombre;
  document.getElementById('vidaJefe').style.width = Math.max(0, e.vida / e.vidaMax * 100) + '%';
  barraJefe.classList.toggle('fase2', e.fase2);
}

// ---- Compartir la puntuación ----
function textoCompartir() {
  const url = /^https?:$/.test(location.protocol) ? location.origin : 'https://bit-exe.vercel.app';
  const ganado = estado === 'victoria' && nivelActual === mundoDe(nivelActual).fin;
  const logro = mundoDe(nivelActual).numero === 1 ? '¡He capturado a Malware Smith' : '¡He vencido a Bit corrupto';
  return {
    title: 'Bit.exe',
    text: (ganado ? logro : 'He llegado al nivel ' + etiqueta(nivelActual)) +
      (partida.modo === 'supervivencia' ? ' en modo Supervivencia' : partida.dif === 'dificil' ? ' en Difícil' : '') +
      ' en Bit.exe con ' + partida.puntos + ' puntos. ¿Me superas?',
    url
  };
}
document.getElementById('compartir').addEventListener('click', async e => {
  e.currentTarget.blur();
  const d = textoCompartir();
  medir('compartir', { puntos: partida.puntos });
  try {
    if (navigator.share) { await navigator.share(d); return; }
    await navigator.clipboard.writeText(d.text + ' ' + d.url);
    mostrarAviso('ENLACE COPIADO', 1.6);
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    mostrarAviso('NO SE HA PODIDO COMPARTIR', 1.6);
  }
});
