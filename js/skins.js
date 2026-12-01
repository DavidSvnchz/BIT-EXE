// Skins: los aspectos de Bit que se eligen en el menú (botón SKINS).
// clasico es el Bit de siempre (cambia de color con cada mejora, como antes).
// prime es BIT PRIME, la skin exclusiva (se desbloquea con un código): cuerpo holográfico
// que fluye al moverse, corona y capa, y una versión distinta para cada mejora
// (con su paleta, su capa y su estela). Deja estela al correr, una ráfaga al saltar y confeti al ganar.
// Las demás (Root, las de estrellas y Overclock) están más abajo.
// Las skins desbloqueadas y la elegida se guardan en el navegador. Si se pierden, se puede volver a
// canjear el código (api/canjear.js lo recuerda y limita los dispositivos).
// Tira de graficos.js (spriteBit, crearCapa, SKIN_DE_MEJORA, PAL), estado.js y fisica.js (particulas).

// Paleta del holograma, color de los ojos, boca y pies, capa y estela de cada variante de Bit Prime
const PRIME = {
  normal:        { holo: ['#33D6E6', '#78AAFF', '#9B4DFF', '#DC5AE6', '#FF3D7F', '#FF8C5A'], ojos: '#F3EEE3', boca: '#FF3D7F', capa: ['#E8323C', '#9E1B2A'] },
  rojo:          { holo: ['#FF2B2B', '#FF5A3D', '#FF8C3D', '#FFC43D', '#FF8C3D', '#FF5A3D'], ojos: '#FFC43D', boca: '#F3EEE3', capa: ['#FFC43D', '#C98A1E'], chispas: true },
  francotirador: { holo: ['#33D6E6', '#5AE6FF', '#B4F5FF', '#F3EEE3', '#B4F5FF', '#5AE6FF'], ojos: '#FF2B2B', boca: '#F3EEE3', capa: ['#33D6E6', '#1E8C9A'] },
  acorazado:     { holo: ['#A9A3C2', '#C8C3E0', '#E6E2F5', '#F3EEE3', '#C8C3E0', '#8E88AA'], ojos: '#33D6E6', boca: '#FFC43D', capa: ['#E6E2F5', '#8E88AA'], grueso: '#6F6A8E' },
  espada:        { holo: ['#2A0F3A', '#4A1A6A', '#7A2AA0', '#9B4DFF', '#7A2AA0', '#4A1A6A'], ojos: '#FF2B2B', boca: '#9B4DFF', capa: ['#9B4DFF', '#4A1A6A'], contorno: '#C77DFF' },
};
const FASES_PRIME = 6;
const hojasPrime = {};   // variante -> [6 hojas de 192x24, una por cada fase del holograma]
// Cómo se consigue cada skin: libre, de regalo por entrar con Google, al llegar a X estrellas o con un código
const SKINS_JUGADOR = [
  { id: 'clasico', nombre: 'CLÁSICO', texto: 'El Bit de siempre.' },
  { id: 'root', nombre: 'ROOT', regalo: 'google', texto: 'Modo administrador: negro, neón cian y fallos de pantalla.' },
  { id: 'pocket', nombre: 'POCKET', estrellas: 15, texto: 'Cuatro tonos de verde, como las consolas de bolsillo de antes.' },
  { id: 'firewall', nombre: 'FIREWALL', estrellas: 30, texto: 'Un cortafuegos de verdad: arde de pies a cabeza.' },
  { id: 'sheriff', nombre: 'SHERIFF DE ORO', estrellas: 50, texto: 'Dorado, con sombrero y placa: el ascenso que Bit se merece.' },
  { id: 'overclock', nombre: 'OVERCLOCK', logro: 'dificil', texto: 'Al límite: núcleo al rojo vivo, contorno que late y chispas. Por terminar un mundo en DIFÍCIL.' },
  { id: 'prime', nombre: 'BIT PRIME', codigo: true, texto: 'Exclusiva del primero que derrotó a Malware Smith. Holográfico, con corona y capa, y una versión para cada mejora.' },
];
// Salón de la fama: lo relleno a mano cuando hay un ganador, por ejemplo { nombre: 'ANA', logro: 'Primera en derrotar a Malware Smith', fecha: '2026-12-02' }
const SALON_FAMA = [];

function construirPrime() {
  let d;
  try {
    const base = crearCapa(192, 24, g => g.drawImage(spriteBit, 0, 0));
    d = base.getContext('2d').getImageData(0, 0, 192, 24).data;
  } catch (err) { return; }   // con doble clic (file://) no se puede leer el sprite, así que Bit Prime usa el aspecto clásico
  const opaco = (x, y) => x >= 0 && y >= 0 && x < 192 && y < 24 && d[(y * 192 + x) * 4 + 3] > 0;
  for (const [variante, p] of Object.entries(PRIME)) {
    hojasPrime[variante] = [];
    for (let fase = 0; fase < FASES_PRIME; fase++) {
      hojasPrime[variante].push(crearCapa(192, 24, g => {
        const pintar = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
        for (let y = 0; y < 24; y++) for (let x = 0; x < 192; x++) {
          const i = (y * 192 + x) * 4;
          if (d[i + 3] > 0) {
            const h = hex(d, i), lx = x % 24;
            if (h === 'C8F135') pintar(x, y, p.holo[(Math.floor((lx + y) / 3) + fase) % p.holo.length]);
            else if (h === '33D6E6') pintar(x, y, p.ojos);
            else if (h === 'FF3D7F') pintar(x, y, p.boca);
            else if (h === '2C264A') pintar(x, y, '#1E1440');
            else pintar(x, y, '#' + h);
          } else {
            const vecinos = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) =>
              Math.floor((x + dx) / 24) === Math.floor(x / 24) && opaco(x + dx, y + dy));
            if (p.grueso && vecinos.some(([dx, dy]) => hex(d, ((y + dy) * 192 + x + dx) * 4) === 'C8F135')) pintar(x, y, p.grueso);
            else if (p.contorno && vecinos.length && (x + y + fase) % 3) pintar(x, y, p.contorno);   // contorno que chisporrotea
          }
        }
      }));
    }
  }
}

// ---- Skins de estrellas y de regalo: recoloreo el sprite y le doy un toque de color según la mejora ----
// Los colores del sprite: M cuerpo, D cara, Y ojos, L boca y pies, a barriga y E la punta de la antena.
const CLAVE_COLOR = { C8F135: 'M', '0A0812': 'D', '33D6E6': 'Y', FF3D7F: 'L', '2C264A': 'a', FFC43D: 'E' };
const EXTRA = {
  pocket: { fases: 1, color: () => ({ M: '#8BAC0F', D: '#0F380F', Y: '#9BBC0F', L: '#306230', a: '#306230', E: '#9BBC0F' }) },
  firewall: { fases: 6, color: (y, fase) => {
      const fuego = ['#FFE066', '#FFC43D', '#FF8C3D', '#FF5A3D', '#E8323C', '#B01E28'];
      return { M: fuego[Math.min(5, Math.max(0, Math.floor((y - 4) / 3) + (fase % 2) - 1))], D: '#1A0606', Y: '#FFF3C4', L: '#FFC43D', a: '#5A1010', E: '#FFE066' };
    } },
  sheriff: { fases: 1, placa: true, color: y => ({ M: y >= 16 ? '#B07A2A' : '#FFC43D', D: '#0A0812', Y: '#F3EEE3', L: '#FF3D7F', a: '#7A4A1A', E: '#FFC43D' }) },
  overclock: { fases: 4, contorno: fase => ['#FF2B2B', '#FF5A2B', '#FF8C3D', '#FF5A2B'][fase],
    color: (y, fase) => ({ M: '#3A3A4A', D: '#0B0B10', Y: '#FFFFFF', L: '#FF8C3D', a: ['#FF2B2B', '#FF5A2B', '#FFC43D', '#FF5A2B'][fase], E: '#FFC43D' }) },
  root: { fases: 6, contorno: '#33D6E6', color: (y, fase, lx) => ({ M: '#0B0B10', D: '#000000', Y: '#FF2B2B', L: '#33D6E6', a: lx % 3 ? '#1E1A33' : '#C8F135', E: '#FF2B2B' }) },
};
// El toque de cada mejora (para que se siga viendo qué mejora llevas con cualquier skin)
const ACENTO_MEJORA = {
  normal: {}, rojo: { L: '#FF2B2B', Y: '#FFC43D' }, francotirador: { Y: '#FF2B2B', L: '#33D6E6' },
  acorazado: { grueso: '#A9A3C2' }, espada: { contorno: '#C77DFF' },
};
const hojasExtra = {};   // skin -> variante -> [hojas por fase]
function construirExtras() {
  let d;
  try {
    const base = crearCapa(192, 24, g => g.drawImage(spriteBit, 0, 0));
    d = base.getContext('2d').getImageData(0, 0, 192, 24).data;
  } catch (err) { return; }
  const opaco = (x, y) => x >= 0 && y >= 0 && x < 192 && y < 24 && d[(y * 192 + x) * 4 + 3] > 0;
  // fila de arriba de la barriga en cada fotograma (para colocar la placa del sheriff)
  const topeBarriga = [...Array(8)].map((_, f) => { for (let y = 0; y < 24; y++) for (let x = f * 24; x < f * 24 + 24; x++) if (d[(y * 192 + x) * 4 + 3] && hex(d, (y * 192 + x) * 4) === '2C264A') return y; return 99; });
  for (const [id, sk] of Object.entries(EXTRA)) {
    hojasExtra[id] = {};
    for (const [variante, ac] of Object.entries(ACENTO_MEJORA)) {
      hojasExtra[id][variante] = [];
      for (let fase = 0; fase < sk.fases; fase++) {
        const glitch = id === 'root' && fase >= 4;
        hojasExtra[id][variante].push(crearCapa(192, 24, g => {
          const pintar = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
          for (let y = 0; y < 24; y++) for (let x = 0; x < 192; x++) {
            const i = (y * 192 + x) * 4, lx = x % 24, f = Math.floor(x / 24);
            if (d[i + 3] > 0) {
              const k = CLAVE_COLOR[hex(d, i)];
              const pal = { ...sk.color(y, fase, lx), ...ac };
              let c = k && pal[k] ? pal[k] : '#' + hex(d, i);
              if (sk.placa && k === 'a' && y === topeBarriga[f] && (lx === 11 || lx === 12)) c = '#F3EEE3';
              if (sk.placa && k === 'a' && y === topeBarriga[f] + 1 && (lx === 11 || lx === 12)) c = '#FFC43D';
              pintar(x, y, c);
            } else {
              const vecinos = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) =>
                Math.floor((x + dx) / 24) === Math.floor(x / 24) && opaco(x + dx, y + dy));
              if (!vecinos.length) continue;
              if (ac.grueso && vecinos.some(([dx, dy]) => hex(d, ((y + dy) * 192 + x + dx) * 4) === 'C8F135')) pintar(x, y, ac.grueso);
              else if (ac.contorno && (x + y + fase) % 3) pintar(x, y, ac.contorno);
              else if (sk.contorno) pintar(x, y, typeof sk.contorno === 'function' ? sk.contorno(fase) : sk.contorno);
            }
          }
          if (glitch) {   // fallo de pantalla: franjas desplazadas y un fantasma magenta/cian
            const copia = crearCapa(192, 24, h => h.drawImage(g.canvas, 0, 0));
            g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.55;
            g.drawImage(copia, fase === 4 ? 1 : -1, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
            for (let f = 0; f < 8; f++) {
              const y0 = fase === 4 ? 9 : 13, alto = fase === 4 ? 3 : 2, dx = fase === 4 ? 2 : -2;
              const franja = g.getImageData(f * 24, y0, 24, alto);
              g.clearRect(f * 24, y0, 24, alto); g.putImageData(franja, f * 24 + dx, y0);
              g.fillStyle = fase === 4 ? 'rgba(255,61,127,.55)' : 'rgba(51,214,230,.55)';
              g.fillRect(f * 24 + 4 + dx, y0 + alto, 16, 1);
            }
          }
        }));
      }
    }
  }
}
function construirSkinsJugador() { construirPrime(); construirExtras(); }
if (spriteBit.complete && spriteBit.naturalWidth) construirSkinsJugador();
spriteBit.addEventListener('load', construirSkinsJugador);

// Fase de la hoja en las skins animadas (el fuego que sube, los fallos de ROOT de vez en cuando)
function faseExtra(id, t) {
  if (id === 'firewall') return Math.floor(t * 10) % 6;
  if (id === 'root') { const c = t % 2.4; return c < 0.08 ? 4 : c < 0.16 ? 5 : Math.floor(t * 2) % 4; }
  if (id === 'overclock') return Math.floor(t * 8) % 4;
  return 0;
}
// Accesorios por delante (sombrero, llamas, corona) con una función put(x, y, w, h, color) en coordenadas del sprite
function accesorioDelante(id, put, cab, t) {
  if (id === 'prime') {
    put(9, cab - 2, 1, 2, PAL.dorado); put(11, cab - 3, 1, 3, PAL.dorado); put(13, cab - 2, 1, 2, PAL.dorado);
    put(9, cab - 1, 5, 1, PAL.dorado); put(11, cab - 3, 1, 1, Math.floor(t * 3) % 4 === 0 ? PAL.crema : PAL.fucsia);
  }
  if (id === 'sheriff') {
    put(8, cab, 8, 3, '#7A4A1A'); put(8, cab + 2, 8, 1, '#FFC43D'); put(5, cab + 3, 14, 1, '#5A3410'); put(9, cab, 1, 1, '#9A6A2A');
  }
  if (id === 'overclock' && Math.floor(t * 7) % 3 === 0) {   // chispas sobre la cabeza
    const k = Math.floor(t * 13) % 3;
    put(7 + k * 4, cab - 2, 1, 2, '#FFC43D'); put(8 + k * 4, cab - 3, 1, 1, '#FFFFFF');
  }
  if (id === 'firewall') {
    for (let x = 8; x <= 15; x++) {   // llamas que bailan: base amarilla, cuerpo naranja y punta roja
      const borde = x === 8 || x === 15 ? 1 : 0;
      const h = 2 + Math.floor((Math.sin(t * 13 + x * 2.1) + 1) * 1.4) - borde;
      put(x, cab + 2 - h, 1, h, '#FF8C3D');
      put(x, cab + 1, 1, 1, '#FFE066');
      put(x, cab + 2 - h, 1, 1, (x + Math.floor(t * 9)) % 3 ? '#FF3D2B' : '#FFC43D');
    }
  }
}

// ---- Skins desbloqueadas y la elegida ----
let skinsDesbloqueadas = ['clasico'], skinElegida = 'clasico';
try {
  const guardadas = JSON.parse(localStorage.getItem('bit-skins') || 'null');
  if (guardadas && Array.isArray(guardadas.desbloqueadas)) skinsDesbloqueadas = [...new Set(['clasico', ...guardadas.desbloqueadas])];
  if (guardadas && skinsDesbloqueadas.includes(guardadas.elegida)) skinElegida = guardadas.elegida;
} catch (err) {}
function guardarSkins() {
  try { localStorage.setItem('bit-skins', JSON.stringify({ desbloqueadas: skinsDesbloqueadas, elegida: skinElegida })); } catch (err) {}
  sincronizarCuenta();   // cuenta.js: si hay sesión, la skin elegida se guarda en la nube
}
const usaPrime = () => skinElegida === 'prime' && !!hojasPrime.normal;
const variantePrime = () => PRIME[mejora ? SKIN_DE_MEJORA[mejora] : 'normal'] ? (mejora ? SKIN_DE_MEJORA[mejora] : 'normal') : 'normal';

// Hoja con la que se dibuja a Bit (dibujo.js): el holograma fluye con el tiempo y al avanzar
function hojaBit(skin) {
  const extra = hojasExtra[skinElegida];
  if (extra) { const h = extra[skin] || extra.normal; return h[faseExtra(skinElegida, tiempo) % h.length]; }
  if (!usaPrime()) return hojas[skin] || hojas.normal;
  const fase = Math.floor(tiempo * 8 + Math.abs(bit.x) / 6) % FASES_PRIME;
  return (hojasPrime[skin] || hojasPrime.normal)[fase];
}

// Capa (detrás del cuerpo) y corona (encima), en coordenadas del sprite; pixelBit ya le da la vuelta
function primeDetras(px, py, cab) {
  if (!usaPrime()) return;
  const p = PRIME[variantePrime()], vuelo = Math.min(3, Math.floor(Math.abs(bit.vx) / 45)), ola = Math.floor(tiempo * 10) % 2;
  for (let k = 0; k < 9; k++) {
    const atras = Math.min(vuelo, Math.floor(k / 2));   // al correr la capa ondea hacia atrás
    const ancho = 2 + Math.min(2, Math.floor(k / 3));    // más ancha abajo
    pixelBit(px, py, 7 - ancho - atras, cab + 8 + k + (k > 5 ? ola : 0), ancho, 1, p.capa[0]);
    pixelBit(px, py, 7 - ancho - atras, cab + 8 + k + (k > 5 ? ola : 0), 1, 1, p.capa[1]);   // borde oscuro
  }
}
function primeDelante(px, py, cab) {
  if (skinElegida === 'prime' && !usaPrime()) return;
  if (!hojasExtra[skinElegida] && skinElegida !== 'prime') return;
  accesorioDelante(skinElegida, (x, y, w, h, c) => pixelBit(px, py, x, y, w, h, c), cab, tiempo);   // corona, sombrero o llamas
}

// Estela al correr, ráfaga al saltar y confeti al ganar
let esperaEstela = 0;
function pasoPrime(dt) {
  if (!usaPrime() || estado !== 'jugando') return;
  esperaEstela -= dt;
  if (Math.abs(bit.vx) > 50 && esperaEstela <= 0) {
    esperaEstela = 0.035;
    const p = PRIME[variantePrime()], c = p.holo[Math.floor(tiempo * 12) % p.holo.length];
    particulas.push({ x: bit.x + bit.w / 2 - Math.sign(bit.vx) * 5, y: bit.y + bit.h - 3 - Math.random() * 8,
      vx: -Math.sign(bit.vx) * (10 + Math.random() * 20), vy: -5 - Math.random() * 10, t: 0, vida: 0.35, color: c, peso: 10 });
    if (p.chispas && Math.random() < 0.3)
      particulas.push({ x: bit.x + Math.random() * bit.w, y: bit.y + Math.random() * bit.h, vx: (Math.random() - 0.5) * 80,
        vy: -40 - Math.random() * 40, t: 0, vida: 0.25, color: PAL.dorado, peso: 300 });
  }
}
function efectoPrime(tipo) {
  if (!usaPrime()) return;
  const p = PRIME[variantePrime()];
  if (tipo === 'salto') for (let k = 0; k < 10; k++) {
    const a = Math.PI * (k / 9), v = 40 + Math.random() * 30;
    particulas.push({ x: bit.x + bit.w / 2, y: bit.y + bit.h, vx: Math.cos(a) * v, vy: -Math.sin(a) * v * 0.4, t: 0, vida: 0.3, color: p.holo[k % p.holo.length], peso: 30 });
  }
  if (tipo === 'victoria') for (let k = 0; k < 40; k++) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 120;
    particulas.push({ x: bit.x + bit.w / 2, y: bit.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, t: 0, vida: 1.2, color: [PAL.dorado, ...p.holo][k % 7], tam: 2, peso: 160 });
  }
}

// ---- Panel SKINS del menú: vista previa, elegir, canjear códigos y salón de la fama ----
const panelSkins = document.getElementById('panelSkins');
const mensajeCanje = document.getElementById('mensajeCanje');
const skinsAbierto = () => !panelSkins.hidden;
let idDispositivo = null;
try { idDispositivo = localStorage.getItem('bit-dispositivo'); } catch (err) {}
if (!idDispositivo) {
  idDispositivo = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  try { localStorage.setItem('bit-dispositivo', idDispositivo); } catch (err) {}
}

// Skins de estrellas: se desbloquean solas al llegar al número (las estrellas no se gastan)
const estrellasTotales = () => (typeof totalEstrellas === 'function' ? totalEstrellas() : 0);
function comprobarSkinsEstrellas() {
  let nuevas = false;
  for (const s of SKINS_JUGADOR) if (s.estrellas && estrellasTotales() >= s.estrellas && !skinsDesbloqueadas.includes(s.id)) { skinsDesbloqueadas.push(s.id); nuevas = true; }
  // OVERCLOCK: por terminar cualquier mundo en Difícil
  if ((logros.dificil1 || logros.dificil2) && !skinsDesbloqueadas.includes('overclock')) { skinsDesbloqueadas.push('overclock'); nuevas = true; }
  if (nuevas) guardarSkins();
}
function textoBloqueo(s) {
  if (s.estrellas) return 'Se desbloquea al conseguir ' + s.estrellas + ' ★ en total.';
  if (s.regalo === 'google') return 'Regalo por entrar con tu cuenta de Google.';
  if (s.logro === 'dificil') return 'Termina un mundo en DIFÍCIL para conseguirla.';
  return 'Skin exclusiva. Se desbloquea con un código.';
}
function pintarTarjetasSkins() {
  comprobarSkinsEstrellas();
  document.getElementById('tarjetasSkin').innerHTML = SKINS_JUGADOR.map(s => {
    const tiene = skinsDesbloqueadas.includes(s.id), usada = skinElegida === s.id;
    const google = !tiene && s.regalo === 'google' && cuenta.clientId && !cuenta.sesion;
    const etiqueta = !tiene && s.estrellas ? '<i>★ ' + s.estrellas + '</i>' : !tiene && s.regalo ? '<i>G</i>' : !tiene && s.logro ? '<i>DIF</i>' : '';
    return '<div class="tarjeta-skin' + (usada ? ' elegida' : '') + (tiene ? '' : ' bloqueada') + '">' + etiqueta +
      '<canvas width="40" height="40" data-skin="' + s.id + '" aria-hidden="true"></canvas>' +
      '<b>' + s.nombre + '</b><small>' + (tiene ? s.texto : textoBloqueo(s)) + '</small>' +
      (google ? '<button class="boton" type="button" data-accion="cuenta">ENTRAR</button>'
        : '<button class="boton' + (usada ? ' secundario' : '') + '" type="button" data-usar="' + s.id + '"' + (tiene && !usada ? '' : ' disabled') + '>' +
          (usada ? 'EN USO' : tiene ? 'USAR' : s.estrellas ? estrellasTotales() + ' / ' + s.estrellas + ' ★' : 'BLOQUEADA') + '</button>') + '</div>';
  }).join('');
  document.getElementById('salonFama').innerHTML = SALON_FAMA.length
    ? SALON_FAMA.map(h => '<li><b>♛ ' + escaparHTML(h.nombre) + '</b> · ' + escaparHTML(h.logro) + (h.fecha ? ' <span>(' + escaparHTML(h.fecha) + ')</span>' : '') + '</li>').join('')
    : '<li class="vacio">Todavía nadie ha derrotado a Malware Smith. ¿Serás el primero?</li>';
}
document.getElementById('tarjetasSkin').addEventListener('click', e => {
  if (e.target.closest('[data-accion="cuenta"]')) { panelSkins.hidden = true; abrirCuenta(); return; }
  const b = e.target.closest('[data-usar]');
  if (!b || b.disabled) return;
  skinElegida = b.dataset.usar; guardarSkins(); pintarTarjetasSkins(); sonido('menu');
  medir('skin_elegida', { skin: skinElegida });
});

// Dibuja una skin en un lienzo de 40x40 (para paneles y avisos); si está bloqueada sale la silueta con "?"
function dibujarSkinMini(g, id, tiene, t) {
  const fot = [0, 0, 4, 4][Math.floor(t * 4) % 4];
  g.imageSmoothingEnabled = false; g.clearRect(0, 0, 40, 40);
  const ex = hojasExtra[id];
  const hoja = ex ? ex.normal[faseExtra(id, t) % ex.normal.length] : id === 'prime' && hojasPrime.normal ? hojasPrime.normal[Math.floor(t * 8) % FASES_PRIME] : hojas.normal;
  if (!hoja) return;
  const ox = 8, oy = 10, cab = altoCabeza[fot] || 4;
  if (!tiene) {
    g.drawImage(hoja, fot * 24, 0, 24, 24, ox, oy, 24, 24);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#2C264A'; g.fillRect(0, 0, 40, 40); g.globalCompositeOperation = 'source-over';
    g.fillStyle = PAL.dorado; g.font = '14px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.fillText('?', 20, oy + 16);
    return;
  }
  if (id === 'prime') {
    const p = PRIME.normal, ola = Math.floor(t * 6) % 2;
    for (let k = 0; k < 9; k++) { g.fillStyle = k % 3 ? p.capa[0] : p.capa[1]; g.fillRect(ox + 3 - Math.min(2, Math.floor(k / 3)) - (k > 5 ? ola : 0), oy + cab + 8 + k, 2 + Math.min(2, Math.floor(k / 3)), 1); }
  }
  g.drawImage(hoja, fot * 24, 0, 24, 24, ox, oy, 24, 24);
  accesorioDelante(id, (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(ox + x, oy + y, w, h); }, cab, t);
}
function pintarVistasSkins() {
  if (!skinsAbierto()) return;
  for (const c of panelSkins.querySelectorAll('canvas[data-skin]'))
    dibujarSkinMini(c.getContext('2d'), c.dataset.skin, skinsDesbloqueadas.includes(c.dataset.skin), tiempo);
  requestAnimationFrame(pintarVistasSkins);
}

// ---- Aviso de "¡SKIN RECIBIDA!": sale en el menú cuando te llega una skin nueva (regalo, estrellas o código) ----
let skinsAnunciadas = null;
try { skinsAnunciadas = JSON.parse(localStorage.getItem('bit-skins-anunciadas') || 'null'); } catch (err) {}
if (!Array.isArray(skinsAnunciadas)) skinsAnunciadas = [...skinsDesbloqueadas];   // lo que ya tenías no se vuelve a anunciar
function marcarAnunciadas(ids) {
  skinsAnunciadas = [...new Set([...skinsAnunciadas, ...ids])];
  try { localStorage.setItem('bit-skins-anunciadas', JSON.stringify(skinsAnunciadas)); } catch (err) {}
}
marcarAnunciadas([]);
function anunciarSkinsNuevas() {
  comprobarSkinsEstrellas();
  const nuevas = skinsDesbloqueadas.filter(id => !skinsAnunciadas.includes(id) && SKINS_JUGADOR.some(s => s.id === id));
  if (!nuevas.length || estado !== 'inicio' || panelInicio.hidden || typeof panelNovedades === 'undefined' || !panelNovedades.hidden) return;
  marcarAnunciadas(nuevas);
  document.getElementById('listaNovedades').innerHTML = nuevas.map(id => {
    const s = SKINS_JUGADOR.find(x => x.id === id);
    const motivo = s.regalo === 'google' ? 'Gracias por entrar con tu cuenta de Google. Ya es tuya y se queda guardada en tu cuenta.'
      : s.estrellas ? 'Has conseguido ' + s.estrellas + ' estrellas.' : s.logro ? '¡Has terminado un mundo en DIFÍCIL!' : '';
    return '<div class="aviso-nov skin-recibida"><canvas width="40" height="40" data-anuncio="' + id + '" aria-hidden="true"></canvas>' +
      '<div><b>¡SKIN RECIBIDA!</b><h2>' + s.nombre + '</h2><p>' + motivo + ' ' + s.texto + '</p>' +
      '<p><button class="boton" type="button" data-accion="usar-skin" data-id="' + id + '">USAR AHORA</button></p></div></div>';
  }).join('');
  panelInicio.hidden = true; panelNovedades.hidden = false;
  sonido('mejora');
  const anima = () => {
    if (panelNovedades.hidden) return;
    for (const c of panelNovedades.querySelectorAll('canvas[data-anuncio]')) dibujarSkinMini(c.getContext('2d'), c.dataset.anuncio, true, tiempo);
    requestAnimationFrame(anima);
  };
  requestAnimationFrame(anima);
  medir('skin_recibida', { skins: nuevas.join(',') });
}
document.getElementById('listaNovedades').addEventListener('click', e => {
  const b = e.target.closest('[data-accion="usar-skin"]');
  if (!b) return;
  skinElegida = b.dataset.id; guardarSkins(); sonido('menu');
  b.textContent = 'EN USO'; b.disabled = true;
  medir('skin_elegida', { skin: skinElegida, desde: 'aviso' });
});
setInterval(anunciarSkinsNuevas, 1000);

function abrirSkins() {
  panelInicio.hidden = true;
  mensajeCanje.textContent = '';
  pintarTarjetasSkins();
  panelSkins.hidden = false;
  requestAnimationFrame(pintarVistasSkins);
  medir('skins_abierto');
}
function cerrarSkins() { panelSkins.hidden = true; panelInicio.hidden = false; document.activeElement && document.activeElement.blur(); }
document.getElementById('verSkins').addEventListener('click', e => { e.currentTarget.blur(); abrirSkins(); });
document.getElementById('cerrarSkins').addEventListener('click', cerrarSkins);

// Canje: el servidor comprueba el código y cuántos dispositivos lo han usado
document.getElementById('formCodigo').addEventListener('submit', async e => {
  e.preventDefault();
  const input = document.getElementById('codigoSkin'), boton = e.currentTarget.querySelector('button');
  const codigo = input.value.trim().toUpperCase();
  if (codigo.length < 6) { mensajeCanje.textContent = 'Escribe el código completo.'; return; }
  if (!/^https?:$/.test(location.protocol)) { mensajeCanje.textContent = 'Para canjear, abre el juego desde bit-exe.vercel.app.'; return; }
  boton.disabled = true; mensajeCanje.textContent = 'Comprobando…';
  try {
    const r = await fetch('/api/canjear', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ codigo, dispositivo: idDispositivo, sesion: cuenta.sesion || undefined }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.skin) { mensajeCanje.textContent = d.error || 'No se ha podido canjear.'; return; }
    if (!skinsDesbloqueadas.includes(d.skin)) skinsDesbloqueadas.push(d.skin);
    try {   // me guardo el código para pasarlo a la cuenta si el jugador entra más tarde
      const cods = JSON.parse(localStorage.getItem('bit-codigos') || '[]');
      if (!cods.includes(codigo)) localStorage.setItem('bit-codigos', JSON.stringify([...cods, codigo].slice(-20)));
    } catch (err) {}
    skinElegida = d.skin; guardarSkins(); pintarTarjetasSkins();
    const s = SKINS_JUGADOR.find(x => x.id === d.skin);
    mensajeCanje.textContent = '¡' + (s ? s.nombre : 'SKIN') + ' DESBLOQUEADA! ' + (d.enCuenta ? 'Guardada en tu cuenta: no la perderás.' : 'Guarda tu código o entra con tu cuenta para no perderla.');
    input.value = ''; sonido('mejora'); medir('canje', { skin: d.skin });
  } catch (err) {
    mensajeCanje.textContent = 'Sin conexión. Inténtalo de nuevo con internet.';
  } finally { boton.disabled = false; }
});
