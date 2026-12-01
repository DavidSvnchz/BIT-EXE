// Corrupto: el final del Mundo 2 (nivel 2-10).
// Al final del nivel está esperando Malware Smith (la casilla Y, que en el código llamo "escena"). Cuando Bit llega,
// le corrompe el código: la pantalla falla, el mapa pasa a ser el interior de Bit y aparece una copia corrupta
// de Bit con la skin que lleves puesta (colores invertidos y fallos de imagen). La copia corre, salta, dispara y coge mejoras.
// Cada pocos segundos caen mejoras del cielo y las podéis coger los dos. En la fase 2 copia tus saltos.
// Cuando la vences aparece la medalla en el centro.
// Tira de estado.js, fisica.js, enemigos.js, bit.js (herir), skins.js (hojaBit), graficos.js y zonas.js.

const CORRUPTO = { vida: 26, vel: 70, salto: 300, recarga: 0.95, lluvia: 5.5 };

// Mapa del interior de Bit: suelo, una plataforma a cada lado y otra arriba en el centro
const MAPA_INTERIOR = [
  '11111111111111111111111111',
  '10000000000000000000000001',
  '10000000000000000000000001',
  '10000000000000000000000001',
  '10000000000011110000000001',
  '10000000000000000000000001',
  '10000000000000000000000001',
  '10000011110000000001111001',
  '10000000000000000000000001',
  '10000000000000000000000001',
  '11111111111111111111111111',
  '11111111111111111111111111',
];

// Fondo de circuitos, como si fuera la placa de Bit por dentro
function circuitosTema(ancho, semilla, color, puntos) {
  return crearCapa(ancho, ALTO, g => {
    const r = azar(semilla);
    g.fillStyle = color;
    for (let i = 0; i < 26; i++) {
      let x = Math.floor(r() * ancho), y = Math.floor(r() * ALTO);
      for (let k = 0; k < 4; k++) {
        const largo = 8 + Math.floor(r() * 30);
        if (k % 2) { g.fillRect(x, y, 1, largo); y += largo; } else { g.fillRect(x, y, largo, 1); x += largo; }
      }
      g.fillStyle = puntos; g.fillRect(x - 1, y - 1, 3, 3); g.fillStyle = color;
    }
  });
}
const ZONA_INTERIOR = { nombre: 'Interior de Bit', sinLuna: true, cielo: '#03110A', suelo: ['#1B3A12', '#2C5A1C'], borde: PAL.lima, ambiente: 'datos',
  lejana: circuitosTema(480, 71, '#0B2A16', '#1F5A2A'), cercana: circuitosTema(416, 77, '#123D1E', PAL.lima) };

let corrupcion = null;   // { t } mientras dura la escena de la corrupción
let lluvia = { t: 0, caidas: [], temporales: [] };

// ---- Malware Smith al final del nivel (aquí no pelea, solo espera y te corrompe) ----
function crearEscena(c, f) {
  return { tipo: 'escena', vida: 1, golpe: 0, x: c * T - 8, y: f * T - 8, w: 32, h: 24, x0: c * T - 8, y0: f * T - 8, visto: false };
}
function pasoEscena(e, dt, dx) {
  e.y = e.y0 + Math.sin(tiempo * 2) * 3;
  if (!e.visto && Math.abs(dx) < 150) { e.visto = true; mostrarAviso('MALWARE SMITH TE ESPERA…', 2); sonido('jefe'); }
  if (!corrupcion && Math.abs(dx) < 70) {
    corrupcion = { t: 0 };
    mostrarAviso('¡MALWARE SMITH CORROMPE TU CÓDIGO!', 2.4);
    sonido('fase2'); sacudir(1.4, 5); destellar(0.3, PAL.violeta); vibrar(500, 0.8);
  }
}
// Mientras dura la corrupción Bit no se puede mover; la pantalla falla y después cambia el mapa
function pasoCorrupcion(dt) {
  if (!corrupcion) return false;
  corrupcion.t += dt;
  pulsadas.clear(); pedidas.clear();
  bit.vx = 0;
  if (Math.random() < 0.25) estallido(bit.x + Math.random() * bit.w, bit.y + Math.random() * bit.h, Math.random() < 0.5 ? PAL.fucsia : PAL.lima, 3, 50);
  if (corrupcion.t > 1.6) { corrupcion = null; entrarInterior(); }
  return true;
}
function dibujarEscena(e, x, y) {
  ctx.drawImage(imgJefe[1], x, y);
  if (corrupcion) {   // rayos de corrupción hacia Bit
    ctx.fillStyle = Math.floor(tiempo * 20) % 2 ? PAL.lima : PAL.fucsia;
    const bx = Math.round(bit.x + bit.w / 2) - (Math.round(e.x) - x), by = Math.round(bit.y + 6) - (Math.round(e.y) - y);
    for (let k = 0; k < 10; k++) {
      const p = k / 10;
      ctx.fillRect(Math.round(x + 16 + (bx - x - 16) * p + (Math.random() - 0.5) * 6), Math.round(y + 12 + (by - y - 12) * p + (Math.random() - 0.5) * 6), 2, 2);
    }
  }
}

// ---- El interior de Bit ----
function entrarInterior() {
  tema = ZONA_INTERIOR;
  mapa = MAPA_INTERIOR.map(f => [...f]);
  filas = mapa.length; cols = mapa[0].length;
  enemigos = []; proyectiles = []; rayos = []; fantasmas = [];
  controlesNivel = [];
  lluvia = { t: 2.5, caidas: [], temporales: [] };
  bit.x = 3 * T; bit.y = 9 * T + T - bit.h; bit.vx = 0; bit.vy = 0; bit.mira = 1;
  bit.seguro = { x: bit.x, y: bit.y };
  const vida = Math.round(CORRUPTO.vida * ajusteDif().vidaJefe);
  enemigos.push({ tipo: 'corrupto', nombre: 'BIT CORRUPTO', activo: true, vida, vidaMax: vida, golpe: 0,
    x: 21 * T, y: 9 * T + T - CAJA.alto, w: CAJA.ancho, h: CAJA.alto, vx: 0, vy: 0, enSuelo: true, mira: -1,
    arma: null, escudo: 0, recarga: 1.2, saltoT: 1.5, fase2: false, paso: 0, fotograma: 0, copiar: [], tajo: 0, laser: 0 });
  centrarCamara(1);
  destellar(0.4, PAL.lima); sacudir(0.5, 4);
  mostrarAviso('INTERIOR DE BIT · ¡LUCHA CONTRA TI MISMO!', 2.6);
  medir('jefe_corrupto');
}

// Las mejoras que llueven caen hasta el suelo y se quedan ahí unos segundos
const LETRAS_MEJORA = ['E', 'L', 'C', 'S'];
function pasoLluvia(dt) {
  if (!enemigos.some(e => e.tipo === 'corrupto')) return;
  lluvia.t -= dt;
  if (lluvia.t <= 0) {
    lluvia.t = CORRUPTO.lluvia * (enemigos[0] && enemigos[0].fase2 ? 0.75 : 1);
    const c = 2 + Math.floor(Math.random() * (cols - 4));
    lluvia.caidas.push({ x: c * T + 2, y: -12, vy: 30, letra: LETRAS_MEJORA[Math.floor(Math.random() * 4)] });
    sonido('soltar');
  }
  for (const o of lluvia.caidas) {
    o.vy = Math.min(o.vy + 200 * dt, 160);
    o.y += o.vy * dt;
    const c = Math.floor((o.x + 6) / T), f = Math.floor((o.y + 12) / T);
    if (f >= 0 && esSolida(c, f)) {
      const fo = f - 1;
      if (fo >= 0 && casilla(c, fo) === AIRE) { mapa[fo][c] = o.letra; lluvia.temporales.push({ c, f: fo, t: 9 }); estallido(c * T + 8, fo * T + 8, COLOR_OBJETO[o.letra], 10, 50); }
      o.fuera = true;
    }
  }
  lluvia.caidas = lluvia.caidas.filter(o => !o.fuera);
  for (const k of lluvia.temporales) {
    k.t -= dt;
    if (k.t <= 0 && MEJORA_DE[mapa[k.f][k.c]]) mapa[k.f][k.c] = AIRE;
  }
  lluvia.temporales = lluvia.temporales.filter(k => k.t > 0 && MEJORA_DE[mapa[k.f][k.c]]);
}
function dibujarLluvia(cx, cy) {
  for (const o of lluvia.caidas) {
    const x = Math.round(o.x) - cx, y = Math.round(o.y) - cy;
    ctx.fillStyle = 'rgba(200,241,53,.35)'; ctx.fillRect(x + 5, y - 8, 2, 8);   // estela
    if (IMG_OBJETO[o.letra]) ctx.drawImage(IMG_OBJETO[o.letra], x, y);
  }
}

// ---- La copia corrupta ----
function pasoCorrupto(e, dt, dx, dy) {
  const rapidez = e.fase2 ? 1.3 : 1;
  if (!e.fase2 && e.vida <= e.vidaMax / 2) {
    e.fase2 = true; mostrarAviso('¡FASE 2! TE COPIA LOS SALTOS', 1.8); sacudir(0.4, 4); sonido('fase2'); destellar(0.2, PAL.lima);
  }
  // ¿Hay alguna mejora cerca en el suelo? Pues va a por ella
  let meta = null;
  for (const k of lluvia.temporales) {
    const mx = k.c * T + 8 - (e.x + e.w / 2), my = k.f * T + 8 - (e.y + e.h / 2);
    if (Math.abs(mx) < 150 && Math.abs(my) < 70 && (!meta || Math.abs(mx) < Math.abs(meta.mx))) meta = { mx, my };
  }
  let quiere = 0;
  const adx = Math.abs(dx);
  if (meta && (!e.arma || e.fase2)) quiere = Math.sign(meta.mx);
  else if (e.arma === 'espada') quiere = adx > 14 ? Math.sign(dx) : 0;
  else if (adx > 110) quiere = Math.sign(dx);
  else if (adx < 56) quiere = -Math.sign(dx) || 1;
  e.vx += (quiere * CORRUPTO.vel * rapidez - e.vx) * Math.min(1, dt * 8);
  if (Math.abs(dx) > 4) e.mira = Math.sign(dx);

  // Salta si Bit está más alto, si va a por una mejora que está arriba, si choca con una pared o de vez en cuando.
  // En la fase 2 repite tus saltos con un poco de retraso.
  e.saltoT -= dt;
  const saltar = () => { if (e.enSuelo) { e.vy = -CORRUPTO.salto; e.enSuelo = false; polvo(e.x + e.w / 2, e.y + e.h, 4); } };
  if (e.enSuelo && (e.saltoT <= 0 || (dy < -30 && Math.random() < dt * 2) || (meta && meta.my < -20 && Math.random() < dt * 4))) {
    saltar(); e.saltoT = 1.4 + Math.random() * 1.6;
  }
  if (e.fase2) {
    if (bit.vy < -250 && !e.bitSubia) e.copiar.push(0.35);
    e.bitSubia = bit.vy < -250;
    for (let i = 0; i < e.copiar.length; i++) e.copiar[i] -= dt;
    if (e.copiar.length && e.copiar[0] <= 0) { e.copiar.shift(); saltar(); }
  }
  e.vy = Math.min(e.vy + FISICA.gravedad * dt, FISICA.caidaMax);
  if (moverX(e, e.vx * dt) && e.enSuelo) { saltar(); }
  moverY(e, e.vy * dt);
  if (!e.enSuelo) e.fotograma = 2;
  else if (Math.abs(e.vx) > 5) { e.paso += Math.abs(e.vx) * dt / 7; e.fotograma = Math.floor(e.paso) % 8; }
  else { e.fotograma = 0; e.paso = 0; }

  // Coge las mejoras que toca (las mismas que puede coger Bit)
  const c0 = Math.floor(e.x / T), c1 = Math.floor((e.x + e.w) / T), f0 = Math.floor(e.y / T), f1 = Math.floor((e.y + e.h) / T);
  for (let f = f0; f <= f1; f++) for (let c = c0; c <= c1; c++) {
    const tipo = MEJORA_DE[casilla(c, f)];
    if (tipo && solapan(e, c * T + 2, f * T + 2, 12, 12)) {
      mapa[f][c] = AIRE;
      e.arma = tipo; e.escudo = tipo === 'escudo' ? ESCUDO.golpesMax : 0;
      estallido(c * T + 8, f * T + 8, COLOR_OBJETO[LETRA_MEJORA[tipo]], 12, 60);
      mostrarAviso('¡LA COPIA HA COGIDO ' + NOMBRE_MEJORA[tipo] + '!', 1.4);
      sonido('mejora');
    }
  }

  // Ataques (los mismos que Bit, pero apuntándole a él)
  e.recarga -= dt * rapidez;
  if (e.laser > 0) {   // el láser avisa con una línea y después dispara
    e.laser -= dt;
    if (e.laser <= 0) {
      const y = e.y + 6, alcance = ARMAS.laser.alcance;
      const x0 = e.mira > 0 ? e.x + e.w : e.x - alcance;
      rayos.push({ x: x0, y, w: alcance, color: PAL.rojoVivo, t: 0 });
      if (bit.y < y + 3 && bit.y + bit.h > y - 1 && bit.x + bit.w > x0 && bit.x < x0 + alcance) herir(e.x);
      sonido('laser');
    }
  }
  if (e.tajo > 0) {
    e.tajo -= dt;
    const caja = { x: e.mira > 0 ? e.x + e.w : e.x - 16, y: e.y - 2, w: 16, h: e.h + 4 };
    if (solapan(bit, caja.x, caja.y, caja.w, caja.h)) herir(e.x);
  }
  if (e.recarga <= 0 && Math.abs(dy) < 28) {
    if (e.arma === 'espada') {
      if (adx < 30) { e.tajo = 0.18; e.recarga = 0.7; sonido('tajo'); }
    } else if (e.arma === 'laser') {
      e.laser = 0.45; e.recarga = 1.5;
    } else {
      const balas = e.arma === 'enchufe' ? 3 : 1;
      for (let k = 0; k < balas; k++)
        proyectiles.push({ deBit: false, corrupto: true, x: e.mira > 0 ? e.x + e.w : e.x - 6, y: e.y + 5 + (k - (balas - 1) / 2) * 3, w: 6, h: 3,
          vx: e.mira * (190 + k * 12) * rapidez });
      sonido('disparo');
      e.recarga = CORRUPTO.recarga * (e.arma === 'enchufe' ? 1.2 : 1);
    }
  }
}

// Daño a la copia: el escudo aguanta golpes y cualquier otra mejora la pierde al primer golpe (igual que Bit)
function danarCorrupto(e) {
  if (e.escudo > 0) {
    e.escudo--;
    estallido(e.x + e.w / 2, e.y + 6, PAL.cian, 6, 40); sonido('escudo');
    if (!e.escudo) e.arma = null;
    return false;
  }
  if (e.arma && e.arma !== 'escudo') e.arma = null;
  return true;
}
function morirCorrupto(e) {
  for (let k = 0; k < 4; k++) estallido(e.x + e.w / 2, e.y + e.h / 2, [PAL.lima, PAL.fucsia, PAL.crema, PAL.cian][k], 20, 110);
  sacudir(0.9, 6); congelar(0.3); destellar(0.3, PAL.lima); sonido('explosion'); vibrar(700, 1);
  mostrarAviso('¡CÓDIGO RECUPERADO! COGE LA MEDALLA', 2.6);
  lluvia.caidas = [];
  for (const k of lluvia.temporales) if (MEJORA_DE[mapa[k.f][k.c]]) mapa[k.f][k.c] = AIRE;
  lluvia.temporales = [];
  mapa[9][12] = MEDALLA;
  estallido(12 * T + 8, 9 * T + 8, PAL.dorado, 24, 90);
}

// Dibujo: uso la hoja de tu skin, invertida, teñida de rojo y con franjas desplazadas
const lienzoCorrupto = crearCapa(24, 24, () => {});
const ctxCorrupto = lienzoCorrupto.getContext('2d');
function dibujarCorrupto(e, x, y) {
  const variante = e.arma ? SKIN_DE_MEJORA[e.arma] : 'normal';
  const hoja = hojaBit(variante);
  if (!hoja) return;
  const g = ctxCorrupto;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, 24, 24);
  g.drawImage(hoja, e.fotograma * 24, 0, 24, 24, 0, 0, 24, 24);
  g.globalCompositeOperation = 'difference'; g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, 24, 24);   // colores invertidos
  g.globalCompositeOperation = 'destination-in'; g.drawImage(hoja, e.fotograma * 24, 0, 24, 24, 0, 0, 24, 24);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,20,60,.35)'; g.fillRect(0, 0, 24, 24);
  g.globalCompositeOperation = 'source-over';
  const px = Math.round(e.x + CAJA.dx) - (Math.round(e.x) - x), py = Math.round(e.y + CAJA.dy) - (Math.round(e.y) - y);
  ctx.save();
  if (e.mira < 0) { ctx.translate(px + 24, py); ctx.scale(-1, 1); } else ctx.translate(px, py);
  const fallo = Math.random() < (e.fase2 ? 0.25 : 0.12);
  if (fallo) {   // franjas desplazadas (fallo de imagen)
    for (let fy = 0; fy < 24; fy += 4) ctx.drawImage(lienzoCorrupto, 0, fy, 24, 4, (Math.random() - 0.5) * 4, fy, 24, 4);
    ctx.globalAlpha = 0.4; ctx.drawImage(lienzoCorrupto, 1, 0); ctx.globalAlpha = 1;
  } else ctx.drawImage(lienzoCorrupto, 0, 0);
  ctx.restore();
  if (e.escudo > 0) {
    ctx.strokeStyle = 'rgba(51,214,230,.7)'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 5.5, py + 1.5, 13, 21);
  }
  if (e.laser > 0 && Math.floor(e.laser * 20) % 2) {   // aviso del láser
    ctx.fillStyle = 'rgba(255,43,43,.5)';
    const ly = py + 11, lx = e.mira > 0 ? px + 17 : px + 7 - ARMAS.laser.alcance;
    ctx.fillRect(lx, ly, ARMAS.laser.alcance, 1);
  }
  if (e.tajo > 0) {
    ctx.fillStyle = PAL.fucsia;
    const tx = e.mira > 0 ? px + 17 : px - 9;
    ctx.fillRect(tx, py + 4, 2, 14); ctx.fillRect(tx + (e.mira > 0 ? 2 : -2), py + 6, 4, 10);
  }
}
