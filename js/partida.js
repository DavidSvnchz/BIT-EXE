// Partida: el flujo del juego.
// cargarNivel() prepara un nivel y nuevaPartida() empieza de cero. sumarPuntos() y sumarMoneda()
// llevan la cuenta (y dan la batería extra cada 50 monedas). terminar() enseña la victoria o la derrota
// y alPulsar() decide qué hace la primera tecla en el inicio y en los paneles del final.
// Usa casi todo: es lo que une bit.js, enemigos.js e interfaz.js.

function cargarNivel(indice, reiniciar) {
  const nivel = NIVELES[indice];
  tema = ZONAS[Math.max(0, zonaDe(indice))];
  mapa = nivel.mapa.map(fila => [...fila]);   // copia para poder modificarlo
  filas = mapa.length;
  cols = mapa[0].length;
  enemigos = []; proyectiles = []; rayos = []; particulas = []; fantasmas = []; textos = [];
  objetoCerca = null; avisoCoger.hidden = true; arena = null; corrupcion = null; lluvia = { t: 0, caidas: [], temporales: [] };
  congelado = 0; destello = 0; temblor = 0;
  const A = ajusteDif();
  const d = (nivel.dificultad || 0) * A.d + A.sumaD;
  let normales = 0;
  for (let f = 0; f < filas; f++) for (let c = 0; c < cols; c++) {
    const tipo = ENEMIGO_DE[mapa[f][c]];
    if (tipo) {
      const especial = tipo === 'jefe' || tipo === 'escena';
      const quitar = !especial && A.quitar && (normales++ % A.quitar === A.quitar - 1);   // en Fácil quito 1 de cada 3
      if (!opcionesPrueba.sinEnemigos && !quitar) enemigos.push(crearEnemigo(tipo, c, f, d));
      mapa[f][c] = AIRE;
    }
  }
  prepararTeniente(indice);   // el lugarteniente del final de cada zona (tenientes.js)
  for (const e of enemigos) if (e.tipo === 'jefe' || e.tipo === 'teniente') e.vida = e.vidaMax = Math.max(4, Math.round(e.vidaMax * A.vidaJefe));
  totalMonedas = mapa.flat().filter(v => v === MONEDA).length;
  tiempoNivel = 0; golpesNivel = 0;
  monedas = 0;
  if (reiniciar) { bateria = A.bateria; mejora = null; golpesEscudo = 0; }
  else if (modo !== 'supervivencia') bateria = Math.max(bateria, A.bateria);   // en supervivencia la batería no se recarga
  bit = {
    x: nivel.inicio.col * T + (T - CAJA.ancho) / 2,
    y: nivel.inicio.fila * T + T - CAJA.alto,
    w: CAJA.ancho, h: CAJA.alto,
    vx: 0, vy: 0, enSuelo: false, saltando: false,
    mira: 1, fotograma: 0, paso: 0,
    parpadeo: 0, recarga: 0, rafaga: 0, rafagaT: 0, tpRecarga: 0,
    arma: mejora === 'espada' ? 'espada' : 'disparo',
    tajo: null,
    seguro: null
  };
  bit.seguro = { x: bit.x, y: bit.y };
  centrarCamara(1);
  actualizarContador();
  pintarBateria(false);
  pintarMejora();
  mostrarAviso((modo === 'supervivencia' ? 'SUPERVIVENCIA · ' : '') + etiqueta(indice) + ' · ' + nivel.nombre.toUpperCase(), 2.2);
  prepararTutorial(indice);
  prepararControles();
}

function actualizarContador() {
  contador.textContent = partida.monedas + ' / ' + partida.proximaVida;
  document.getElementById('puntos').textContent = String(partida.puntos).padStart(6, '0');
}
function sumarPuntos(n, x, y) {
  partida.puntos += n;
  if (x !== undefined) textos.push({ txt: '+' + n, x, y, t: 0 });
  actualizarContador();
}
function sumarMoneda() {
  partida.monedas++;
  sonido('moneda');
  sumarPuntos(puntosDif(PUNTOS.moneda));
  // cada 50 monedas acumuladas, una batería extra (el umbral solo sube, así perder monedas no te la vuelve a dar)
  while (partida.monedas >= partida.proximaVida) {
    partida.proximaVida += MONEDAS.porVida;
    sonido('bateria');
    if (bateria < BATERIA.maxima) { bateria++; pintarBateria(false); mostrarAviso('¡' + MONEDAS.porVida + ' MONEDAS! +1 BATERÍA'); }
    else { sumarPuntos(PUNTOS.vidaConBateriaLlena, bit.x, bit.y - 6); mostrarAviso('¡' + MONEDAS.porVida + ' MONEDAS! +' + PUNTOS.vidaConBateriaLlena); }
    estallido(bit.x + bit.w / 2, bit.y + 8, PAL.lima, 16);
  }
  actualizarContador();
}
function nuevaPartida(nivel) {
  if (modo === 'supervivencia') nivel = mundoDe(nivel).inicio;   // en supervivencia siempre se empieza desde el primer nivel del mundo
  partida = { puntos: 0, monedas: 0, proximaVida: MONEDAS.porVida, mundo: mundoDe(nivel).numero, modo, dif: modo === 'supervivencia' ? 'normal' : dificultad };
  cargarMundial();   // el ranking que toca (mundo y modo), para saber al final si entras
  finDePartida = false;
  nivelActual = nivel;
  cargarNivel(nivel, true);
  estado = 'jugando';
  panelInicio.hidden = true;
  panelFin.hidden = true;
  medir('partida_empezada', { nivel: etiqueta(nivel), modo, dificultad: partida.dif });
}

function terminar(gana) {
  estado = gana ? 'victoria' : 'derrota';
  tiempoFin = tiempo;
  bit.vx = 0;
  avisoCoger.hidden = true;
  const M = mundoDe(nivelActual), ultimo = nivelActual === M.fin, ultimoDelJuego = nivelActual === NIVELES.length - 1;
  // Al pasarte un nivel se abre el siguiente; al terminar el Mundo 1 se abre el Mundo 2
  if (gana && !ultimoDelJuego && nivelActual + 1 > nivelMaximo) {
    nivelMaximo = nivelActual + 1;
    try { localStorage.setItem('bit-progreso', String(nivelMaximo)); } catch (err) {}
    sincronizarCuenta();
  }
  // Si terminas un mundo en Difícil ganas el logro que da la skin OVERCLOCK (skins.js)
  if (gana && ultimo && partida.modo === 'normal' && partida.dif === 'dificil' && !logros['dificil' + M.numero]) {
    logros['dificil' + M.numero] = true;
    try { localStorage.setItem('bit-logros', JSON.stringify(logros)); } catch (err) {}
    sincronizarCuenta();
    medir('mundo_dificil', { mundo: M.numero });
  }
  const titulo = document.getElementById('finTitulo');
  titulo.className = gana ? 'oro' : 'peligro';
  titulo.textContent = !gana ? '¡SIN BATERÍA!' : !ultimo ? '¡NIVEL SUPERADO!' : M.numero === 1 ? '¡ASCENDIDO!' : '¡CÓDIGO RECUPERADO!';
  sonido(gana ? 'victoria' : 'derrota');
  medir(!gana ? 'sin_bateria' : ultimo ? 'juego_completado' : 'nivel_superado', { nivel: etiqueta(nivelActual), puntos: partida.puntos });
  let bonus = 0;
  if (gana) { bonus = PUNTOS.nivel + PUNTOS.porRaya * bateria; sumarPuntos(bonus); }
  const textoFinal = M.numero === 1
    ? 'Malware Smith ha sido capturado y encerrado: Bit recibe la Medalla al Honor y asciende a Sheriff Mayor de la Red. ¡Mundo 2 desbloqueado!'
    : 'Bit vence a su copia corrupta y recupera su código. Malware Smith ha vuelto a escapar… pero Bit ya va tras él. Continuará.';
  document.getElementById('finTexto').textContent = !gana
    ? 'Bit se ha quedado sin batería en «' + NIVELES[nivelActual].nombre + '». Los virus siguen sueltos…'
    : ultimo ? textoFinal + (logros['dificil' + M.numero] && partida.dif === 'dificil' ? ' ¡Terminado en DIFÍCIL!' : '')
    : 'Nivel ' + etiqueta(nivelActual) + ' limpio: «' + NIVELES[nivelActual].nombre + '».';
  const teniente = TENIENTES[nivelActual];
  if (gana && teniente) document.getElementById('finTexto').textContent = 'Has detenido a ' + teniente.nombre + ', lugarteniente de Malware Smith. Nivel ' + etiqueta(nivelActual) + ' limpio.';
  pintarEstrellasFin(cerrarNivel(gana));
  document.getElementById('finMonedas').textContent = 'Monedas del nivel: ' + monedas + ' de ' + totalMonedas +
    (gana ? ' · Bonus: +' + bonus + ' (nivel ' + PUNTOS.nivel + ' + ' + bateria + ' × ' + PUNTOS.porRaya + ' por batería)' : '');
  document.getElementById('finPuntos').textContent = 'PUNTOS: ' + partida.puntos;
  document.getElementById('finMonedas').hidden = gana && ultimo;   // en el final pongo menos texto para que se vea bien el ascenso
  finDePartida = !gana || ultimo;
  const llamada = document.getElementById('finLlamada');
  const pulsa = window.PULSA_TXT || 'PULSA UNA TECLA';   // "TOCA LA PANTALLA" en el móvil (tactil.js)
  llamada.textContent = !gana ? pulsa + (partida.modo === 'supervivencia' ? ' PARA EMPEZAR OTRA VEZ DESDE EL ' + M.numero + '-1' : ' PARA EMPEZAR UNA PARTIDA NUEVA EN ESTE NIVEL')
    : ultimo ? pulsa + ' PARA VOLVER AL MENÚ' : pulsa + ' PARA EL SIGUIENTE NIVEL';
  document.getElementById('rankingFin').hidden = true;
  document.getElementById('tipoRankingFin').hidden = true;
  document.getElementById('finPuesto').textContent = '';
  document.getElementById('arteFin').hidden = true;
  document.getElementById('finBotones').hidden = !finDePartida;
  panelFin.hidden = false;
  if (gana && ultimo && M.numero === 1) mostrarAscenso();
  if (finDePartida) {
    if (entraEnRanking(partida.puntos)) {
      esperandoNombre = true; formAbiertoEn = performance.now();
      avisoNombre(TACTIL_PRIMERO ? 'Toca la casilla para escribir tu nombre' : '', false);
      llamada.hidden = true;
      formRanking.hidden = false;
      try { inputNombre.value = localStorage.getItem('bit-nombre') || ''; } catch (err) {}
      setTimeout(() => { inputNombre.focus(); inputNombre.select(); }, 50);
    } else {
      mostrarRankingFin(-1);
    }
  }
}

// Primera tecla o clic: arranca la música y empieza; en el inicio izquierda/derecha eligen nivel y en los paneles del final se continúa.
function alPulsar(accion) {
  musica.iniciar();
  if (estado === 'historia') { historia.avanzar(); return true; }
  if (estado === 'intro') { introMundo.avanzar(); return true; }
  if (estado === 'inicio') {
    if (skinsAbierto() || cuentaAbierta()) return true;
    if (novedadesAbierto()) { cerrarNovedades(); return true; }   // con las novedades abiertas cualquier tecla las cierra; en los paneles de skins o cuenta las teclas no empiezan la partida
    if (accion === 'izq' || accion === 'der') { elegirNivel(accion === 'izq' ? -1 : 1); return true; }
    if (!panelRanking.hidden) { panelRanking.hidden = true; return true; }
    const n = modo === 'supervivencia' ? mundoDe(nivelElegido).inicio : nivelElegido;
    if (n === 0 && !historia.vista()) historia.mostrar(() => nuevaPartida(0));
    else if (n === MUNDOS[1].inicio) introMundo.mostrar(() => nuevaPartida(n));   // caja de texto del Mundo 2 (historia.js)
    else nuevaPartida(n);
    return true;
  }
  if (estado === 'victoria' || estado === 'derrota') {
    if (esperandoNombre || tiempo - tiempoFin < 0.6) return true;
    if (estado === 'derrota') { nuevaPartida(nivelActual); return true; }
    if (nivelActual === mundoDe(nivelActual).fin) { irAlMenu(); return true; }
    nivelActual++;
    cargarNivel(nivelActual, false);   // la partida sigue: batería, mejora, monedas y puntos se mantienen
    estado = 'jugando';
    panelFin.hidden = true;
    return true;
  }
  return false;
}
