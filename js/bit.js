// Bit: el protagonista. Aquí están sus mejoras, el daño que recibe, los ataques y el movimiento.
// aplicarMejora y perderMejora cambian la skin y el arma.
// herir() decide qué pasa cuando le dan (escudo, mejoras que protegen, batería y los -10 monedas).
// teletransportar(), atacar(), lanzarRayo() y el tajo de la espada.
// pasoBit() mueve a Bit: salto, ataques, recoger monedas y objetos, pinchos, medalla y caídas.
// Tira de estado.js, fisica.js, controles.js y configuracion.js.

function aplicarMejora(tipo) {
  mejora = tipo;
  golpesEscudo = 0;
  bit.arma = tipo === 'espada' ? 'espada' : 'disparo';
  bit.rafaga = 0;
  estallido(bit.x + bit.w / 2, bit.y + 8, COLOR_OBJETO[LETRA_MEJORA[tipo]], 14);
  pintarMejora();
  mostrarAviso(NOMBRE_MEJORA[tipo] + '!');
  sonido('mejora');
}
function perderMejora() {
  estallido(bit.x + bit.w / 2, bit.y + 8, COLOR_OBJETO[LETRA_MEJORA[mejora]], 18);
  mostrarAviso('MEJORA PERDIDA', 1.2);
  mejora = null; golpesEscudo = 0;
  bit.arma = 'disparo'; bit.rafaga = 0; bit.tajo = null;
  pintarMejora();
}

// Golpe a Bit. desdeX es de dónde viene el golpe (para el empujón) y forzado hace que cuente aunque esté parpadeando (lo uso en las caídas)
// Cuando cae al vacío no quiero que reaparezca justo en el borde, así que lo echo hacia atrás hasta 2 casillas
// (al revés de como iba), siempre sobre suelo firme y sin meterlo en una pared o en unos pinchos.
function puntoReaparicion(j) {
  const base = j.seguro, atras = -(j.seguroDir || j.mira || 1);
  const pie = Math.floor((base.y + j.h + 1) / T);
  const valido = x => {
    const c0 = Math.floor(x / T), c1 = Math.floor((x + j.w - 0.01) / T);
    const f0 = Math.floor(base.y / T), f1 = Math.floor((base.y + j.h - 0.01) / T);
    for (let c = c0; c <= c1; c++) {
      if (!esSolida(c, pie)) return false;   // que haya suelo debajo de los dos pies
      for (let f = f0; f <= f1; f++) if (casilla(c, f) === SUELO || casilla(c, f) === PINCHOS) return false;
    }
    return true;
  };
  for (const pasos of [2, 1.5, 1, 0.5]) {
    const x = base.x + atras * pasos * T;
    if (valido(x)) return { x, y: base.y };
  }
  return base;
}

function herir(desdeX, forzado) {
  const j = bit;
  if (estado !== 'jugando' || (j.parpadeo > 0 && !forzado)) return;
  golpesNivel++;   // para la estrella de "sin golpes" (progreso.js)
  let gastar = true;
  if (mejora === 'escudo') {
    golpesEscudo++;
    gastar = false;   // lo bueno del escudo: mientras dura, ningún golpe gasta batería
    estallido(j.x + j.w / 2, j.y + 8, PAL.cian, 8);
    sonido('escudo');
    if (golpesEscudo >= ESCUDO.golpesMax) perderMejora();
    else pintarMejora();
  } else if (mejora) {
    perderMejora();   // enchufe, láser y espada se pierden, pero a cambio salvan la batería
    gastar = false;
    sonido('impacto');
  }
  if (gastar) {
    sonido('herido');
    vibrar(160, 0.7);
    destellar(0.12, PAL.fucsia);
    congelar(0.08);
    bateria--;
    pintarBateria(true);
    if (partida.monedas > 0) {
      const perdidas = Math.min(partida.monedas, MONEDAS.perdidaPorBateria);
      partida.monedas -= perdidas;
      textos.push({ txt: '-' + perdidas, x: j.x, y: j.y - 6, t: 0, malo: true });
      actualizarContador();
    }
    if (bateria <= 0) { if (salvarEnControl()) return; terminar(false); return; }   // ¿hay una bandera de control?
  }
  sacudir(gastar ? 0.25 : 0.15, gastar ? 4 : 2);
  j.parpadeo = INVENCIBLE;
  if (desdeX !== null) {
    j.vy = -200; j.saltando = false; j.enSuelo = false;
    j.vx = (j.x + j.w / 2 < desdeX ? -1 : 1) * 120;
  }
}

// Doble toque de dirección con la espada frame = teletransporte
function registrarToque(accion) {
  if (accion !== 'izq' && accion !== 'der') return;
  const ahora = performance.now() / 1000;
  if (estado === 'jugando' && mejora === 'espada' && ultimoToque.accion === accion && ahora - ultimoToque.t < TELETRANSPORTE.ventana) {
    teletransportar(accion === 'der' ? 1 : -1);
    ultimoToque = { accion: null, t: 0 };
  } else {
    ultimoToque = { accion, t: ahora };
  }
}
function teletransportar(dir) {
  const j = bit;
  if (j.tpRecarga > 0 || ajustesAbiertos()) return;
  fantasmas.push({ x: j.x, y: j.y, fotograma: j.fotograma, mira: j.mira, t: 0 });
  sonido('teleporte');
  estallido(j.x + j.w / 2, j.y + 8, PAL.violeta, 12, 40);
  let resto = TELETRANSPORTE.distancia;
  while (resto > 0) {   // avanzo a pasos cortos para no atravesar paredes
    const d = Math.min(4, resto);
    if (moverX(j, dir * d)) break;
    resto -= d;
  }
  j.mira = dir;
  j.tpRecarga = TELETRANSPORTE.recarga;
  estallido(j.x + j.w / 2, j.y + 8, PAL.violeta, 16, 70);
  estallido(j.x + j.w / 2, j.y + 8, PAL.crema, 6, 40);
}

function disparar(color, vel, extra = {}) {
  const j = bit;
  proyectiles.push({ deBit: true, x: j.mira > 0 ? j.x + j.w : j.x - 6, y: j.y + 7, w: 6, h: 3,
    vx: j.mira * vel, color, dano: 1, ...extra });
}

function atacar() {
  const j = bit;
  if (j.recarga > 0) return;
  if (j.arma === 'espada') {
    j.tajo = { t: 0, golpeados: new Set() };
    sonido('tajo');
    j.recarga = ARMAS.espada.recarga;
  } else if (mejora === 'laser') {
    lanzarRayo();
    j.recarga = ARMAS.laser.recarga;
  } else if (mejora === 'enchufe') {
    j.rafaga = ARMAS.enchufe.balas; j.rafagaT = 0;
    j.recarga = ARMAS.enchufe.recarga;
  } else if (proyectiles.filter(p => p.deBit).length < ARMAS.normal.maxEnPantalla) {
    disparar(PAL.lima, ARMAS.normal.vel);
    sonido('disparo');
    j.recarga = ARMAS.normal.recarga;
  }
}

function lanzarRayo() {
  const j = bit, dir = j.mira, y = j.y + 7;
  const x0 = dir > 0 ? j.x + j.w + 6 : j.x - 6;
  let x1 = x0, recorrido = 0;
  while (recorrido < ARMAS.laser.alcance && !esSolida(Math.floor(x1 / T), Math.floor(y / T))) { x1 += dir * 2; recorrido += 2; }
  const izq = Math.min(x0, x1), ancho = Math.abs(x1 - x0);
  const franja = { x: izq, y: y - 3, w: ancho, h: 7 };
  for (const e of enemigos) if (e.vida > 0 && solapan(franja, e.x, e.y, e.w, e.h)) danarEnemigo(e, ARMAS.laser.dano, null);
  for (const p of proyectiles) if (!p.deBit && solapan(franja, p.x, p.y, p.w, p.h)) { p.fuera = true; estallido(p.x, p.y, PAL.cian, 4); }
  rayos.push({ x0, x1, y, t: 0 });
  estallido(x1, y, PAL.cian, 10, 80);
  estallido(x1, y, PAL.crema, 5, 50);
  sacudir(0.12, 2);
  sonido('laser');
}

function cajaTajo() {
  const j = bit;
  return j.mira > 0 ? { x: j.x + j.w - 2, y: j.y - 8, w: 22, h: 24 } : { x: j.x - 20, y: j.y - 8, w: 22, h: 24 };
}

function pasoBit(dt) {
  const j = bit;
  const dir = (pulsadas.has('der') ? 1 : 0) - (pulsadas.has('izq') ? 1 : 0);

  if (dir) {
    j.vx += dir * (j.enSuelo ? FISICA.acel : FISICA.acelAire) * dt;
    j.vx = Math.max(-FISICA.velMax, Math.min(FISICA.velMax, j.vx));
    j.mira = dir;
  } else {
    const fr = (j.enSuelo ? FISICA.frenado : FISICA.acelAire * 0.5) * dt;
    j.vx = Math.abs(j.vx) <= fr ? 0 : j.vx - Math.sign(j.vx) * fr;
  }

  if (pedidas.has('saltar') && j.enSuelo) {
    j.vy = -FISICA.salto; j.enSuelo = false; j.saltando = true;
    sonido('salto'); polvo(j.x + j.w / 2, j.y + j.h, 4); efectoPrime('salto');
  }
  if (j.saltando && !pulsadas.has('saltar') && j.vy < -FISICA.cortarSalto) j.vy = -FISICA.cortarSalto;
  if (j.vy >= 0) j.saltando = false;

  // Cambiar de arma (solo con la espada frame)
  if (pedidas.has('cambiarArma')) {
    if (mejora === 'espada') {
      j.arma = j.arma === 'espada' ? 'disparo' : 'espada';
      j.tajo = null;
      mostrarAviso('ARMA: ' + (j.arma === 'espada' ? 'ESPADA' : 'DISPARO'), 1);
      pintarMejora();
    }
  }

  // Ataque: un toque ataca y si lo mantienes va repitiendo
  j.recarga -= dt;
  j.tpRecarga -= dt;
  if (pedidas.has('disparar') || pulsadas.has('disparar')) atacar();
  if (j.rafaga > 0) {
    j.rafagaT -= dt;
    if (j.rafagaT <= 0) { disparar(PAL.rojoVivo, ARMAS.enchufe.vel, { w: 7 }); sonido('rafaga'); j.rafaga--; j.rafagaT = ARMAS.enchufe.entreBalas; }
  }

  j.vy = Math.min(j.vy + FISICA.gravedad * dt, FISICA.caidaMax);
  const enAire = !j.enSuelo, vyAntes = j.vy;
  moverX(j, j.vx * dt);
  if (arena) { const x = Math.max(arena.x0, Math.min(arena.x1 - j.w, j.x)); if (x !== j.x) { j.x = x; j.vx = 0; } }   // que no se salga de la zona del lugarteniente
  moverY(j, j.vy * dt);
  if (enAire && j.enSuelo && vyAntes > 220) polvo(j.x + j.w / 2, j.y + j.h, 6);   // aterrizaje
  if (j.enSuelo) {
    j.seguro = { x: j.x, y: j.y };
    if (Math.abs(j.vx) > 5) j.seguroDir = Math.sign(j.vx);   // hacia dónde iba la última vez que pisó suelo
  }

  // Tajo de espada: le da una vez a cada enemigo y deshace las balas enemigas
  if (j.tajo) {
    j.tajo.t += dt;
    if (j.tajo.t < 0.18) {
      const caja = cajaTajo();
      for (const e of enemigos)
        if (e.vida > 0 && !j.tajo.golpeados.has(e) && solapan(caja, e.x, e.y, e.w, e.h)) {
          j.tajo.golpeados.add(e);
          danarEnemigo(e, ARMAS.espada.dano, null);
        }
      for (const p of proyectiles)
        if (!p.deBit && solapan(caja, p.x, p.y, p.w, p.h)) { p.fuera = true; estallido(p.x, p.y, PAL.violeta, 5); }
    }
    if (j.tajo.t >= ARMAS.espada.duracion) j.tajo = null;
  }

  // Casillas que toca: monedas, pinchos, objetos y medalla
  const c0 = Math.floor(j.x / T), c1 = Math.floor((j.x + j.w) / T);
  const f0 = Math.floor(j.y / T), f1 = Math.floor((j.y + j.h) / T);
  objetoCerca = null;
  for (let f = f0; f <= f1; f++) for (let c = c0; c <= c1; c++) {
    const v = casilla(c, f), x = c * T, y = f * T;
    if (v === MONEDA && solapan(j, x + 4, y + 4, 8, 8)) {
      mapa[f][c] = AIRE; monedas++; sumarMoneda();
    } else if (v === PINCHOS && solapan(j, x + 2, y + 9, 12, 7)) {
      herir(x + 8);
    } else if (v === BATERIA_EXTRA && solapan(j, x + 2, y + 2, 12, 12)) {
      mapa[f][c] = AIRE;
      sonido('bateria');
      if (bateria < BATERIA.maxima) { bateria++; pintarBateria(false); mostrarAviso('+1 BATERÍA'); }
      else mostrarAviso('BATERÍA AL MÁXIMO');
      estallido(x + 8, y + 8, PAL.lima, 12);
    } else if (MEJORA_DE[v] && solapan(j, x + 2, y + 2, 12, 12)) {
      const tipo = MEJORA_DE[v];
      if (!mejora || mejora === tipo) {
        mapa[f][c] = AIRE;
        aplicarMejora(tipo);   // si es la misma, se renueva (el escudo vuelve a aguantar 4 golpes)
      } else {
        objetoCerca = { c, f, tipo };
      }
    } else if (v === MEDALLA && solapan(j, x + 3, y + 2, 10, 14)) {
      if (hayJefe()) {
        const guardian = enemigos.find(e => e.tipo === 'jefe' || e.tipo === 'teniente');
        if (tiempo - avisoJaula > 2) { mostrarAviso('¡DERROTA A ' + (guardian.nombre || 'MALWARE SMITH') + '!'); avisoJaula = tiempo; }
      }
      else { efectoPrime('victoria'); terminar(true); return; }
    }
    if (estado !== 'jugando') return;
  }

  // Cambiar de mejora: dejo la actual en el suelo y cojo la nueva
  if (objetoCerca) {
    if (pedidas.has('coger')) {
      const { c, f, tipo } = objetoCerca;
      mapa[f][c] = LETRA_MEJORA[mejora];
      aplicarMejora(tipo);
      objetoCerca = null;
    }
  }
  if (objetoCerca) {
    avisoCoger.innerHTML = '<b>' + escaparHTML(primeraDe('coger')) + '</b>: cambiar ' +
      NOMBRE_MEJORA[mejora] + ' por <b>' + NOMBRE_MEJORA[objetoCerca.tipo] + '</b>';
    avisoCoger.hidden = false;
  } else {
    avisoCoger.hidden = true;
  }

  // Caída al vacío: le quita un golpe y vuelve al último sitio que pisó
  if (j.y > filas * T + 40) {
    herir(null, true);
    if (estado !== 'jugando') return;
    const p = puntoReaparicion(j);
    j.x = p.x; j.y = p.y; j.vx = 0; j.vy = 0;
    if (arena) j.x = Math.max(arena.x0, Math.min(arena.x1 - j.w, j.x));
    centrarCamara(1);
  }

  if (!j.enSuelo) j.fotograma = 2;
  else if (Math.abs(j.vx) > 5) { j.paso += Math.abs(j.vx) * dt / 7; j.fotograma = Math.floor(j.paso) % 8; }
  else { j.fotograma = 0; j.paso = 0; }

  if (j.parpadeo > 0) j.parpadeo -= dt;
}
