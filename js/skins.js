// ==========================================================================
// SKINS — aspectos de Bit que se eligen en el menú (botón SKINS).
// - clasico: el Bit de siempre (cambia de color con cada mejora, como hasta ahora).
// - prime:   BIT PRIME, skin exclusiva (se desbloquea con un código de canje): cuerpo holográfico
//            que fluye al moverse, corona y capa, y una versión propia para cada mejora
//            (paleta, capa y estela distintas). Estela al correr, ráfaga al saltar y confeti al ganar.
// Las skins desbloqueadas y la elegida se guardan en el navegador; si se pierden, se vuelve a
// canjear el código (api/canjear.js lo recuerda y limita los dispositivos).
// Usa: graficos.js (spriteBit, crearCapa, SKIN_DE_MEJORA, PAL), estado.js, fisica.js (particulas).
// ==========================================================================

// Paleta del holograma, color de ojos, boca/pies, capa y estela de cada variante de Bit Prime
const PRIME = {
  normal:        { holo: ['#33D6E6', '#78AAFF', '#9B4DFF', '#DC5AE6', '#FF3D7F', '#FF8C5A'], ojos: '#F3EEE3', boca: '#FF3D7F', capa: ['#E8323C', '#9E1B2A'] },
  rojo:          { holo: ['#FF2B2B', '#FF5A3D', '#FF8C3D', '#FFC43D', '#FF8C3D', '#FF5A3D'], ojos: '#FFC43D', boca: '#F3EEE3', capa: ['#FFC43D', '#C98A1E'], chispas: true },
  francotirador: { holo: ['#33D6E6', '#5AE6FF', '#B4F5FF', '#F3EEE3', '#B4F5FF', '#5AE6FF'], ojos: '#FF2B2B', boca: '#F3EEE3', capa: ['#33D6E6', '#1E8C9A'] },
  acorazado:     { holo: ['#A9A3C2', '#C8C3E0', '#E6E2F5', '#F3EEE3', '#C8C3E0', '#8E88AA'], ojos: '#33D6E6', boca: '#FFC43D', capa: ['#E6E2F5', '#8E88AA'], grueso: '#6F6A8E' },
  espada:        { holo: ['#2A0F3A', '#4A1A6A', '#7A2AA0', '#9B4DFF', '#7A2AA0', '#4A1A6A'], ojos: '#FF2B2B', boca: '#9B4DFF', capa: ['#9B4DFF', '#4A1A6A'], contorno: '#C77DFF' },
};
const FASES_PRIME = 6;
const hojasPrime = {};   // variante → [6 hojas de 192×24, una por fase del holograma]
const SKINS_JUGADOR = [
  { id: 'clasico', nombre: 'CLÁSICO', texto: 'El Bit de siempre.' },
  { id: 'prime', nombre: 'BIT PRIME', texto: 'Exclusiva del primero que derrotó a Malware Smith. Holográfico, con corona y capa, y una versión para cada mejora.' },
];
// Salón de la fama: se rellena a mano cuando hay ganador → { nombre: 'ANA', logro: 'Primera en derrotar a Malware Smith', fecha: '2026-12-02' }
const SALON_FAMA = [];

function construirPrime() {
  let d;
  try {
    const base = crearCapa(192, 24, g => g.drawImage(spriteBit, 0, 0));
    d = base.getContext('2d').getImageData(0, 0, 192, 24).data;
  } catch (err) { return; }   // con doble clic (file://) no se puede leer el sprite: Bit Prime usa el aspecto clásico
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
if (spriteBit.complete && spriteBit.naturalWidth) construirPrime();
spriteBit.addEventListener('load', construirPrime);

// ---- Skins desbloqueadas y elegida ----
let skinsDesbloqueadas = ['clasico'], skinElegida = 'clasico';
try {
  const guardadas = JSON.parse(localStorage.getItem('bit-skins') || 'null');
  if (guardadas && Array.isArray(guardadas.desbloqueadas)) skinsDesbloqueadas = [...new Set(['clasico', ...guardadas.desbloqueadas])];
  if (guardadas && skinsDesbloqueadas.includes(guardadas.elegida)) skinElegida = guardadas.elegida;
} catch (err) {}
function guardarSkins() {
  try { localStorage.setItem('bit-skins', JSON.stringify({ desbloqueadas: skinsDesbloqueadas, elegida: skinElegida })); } catch (err) {}
  sincronizarCuenta();   // cuenta.js: con sesión, la skin elegida se guarda en la nube
}
const usaPrime = () => skinElegida === 'prime' && !!hojasPrime.normal;
const variantePrime = () => PRIME[mejora ? SKIN_DE_MEJORA[mejora] : 'normal'] ? (mejora ? SKIN_DE_MEJORA[mejora] : 'normal') : 'normal';

// Hoja con la que se dibuja a Bit (dibujo.js): el holograma fluye con el tiempo y al avanzar
function hojaBit(skin) {
  if (!usaPrime()) return hojas[skin] || hojas.normal;
  const fase = Math.floor(tiempo * 8 + Math.abs(bit.x) / 6) % FASES_PRIME;
  return (hojasPrime[skin] || hojasPrime.normal)[fase];
}

// Capa (detrás del cuerpo) y corona (encima), en coordenadas del sprite; pixelBit voltea solo
function primeDetras(px, py, cab) {
  if (!usaPrime()) return;
  const p = PRIME[variantePrime()], vuelo = Math.min(3, Math.floor(Math.abs(bit.vx) / 45)), ola = Math.floor(tiempo * 10) % 2;
  for (let k = 0; k < 9; k++) {
    const atras = Math.min(vuelo, Math.floor(k / 2));   // al correr, la capa ondea hacia atrás
    const ancho = 2 + Math.min(2, Math.floor(k / 3));    // más ancha abajo
    pixelBit(px, py, 7 - ancho - atras, cab + 8 + k + (k > 5 ? ola : 0), ancho, 1, p.capa[0]);
    pixelBit(px, py, 7 - ancho - atras, cab + 8 + k + (k > 5 ? ola : 0), 1, 1, p.capa[1]);   // borde oscuro
  }
}
function primeDelante(px, py, cab) {
  if (!usaPrime()) return;
  const brillo = Math.floor(tiempo * 3) % 4 === 0;
  pixelBit(px, py, 9, cab - 2, 1, 2, PAL.dorado); pixelBit(px, py, 11, cab - 3, 1, 3, PAL.dorado); pixelBit(px, py, 13, cab - 2, 1, 2, PAL.dorado);
  pixelBit(px, py, 9, cab - 1, 5, 1, PAL.dorado);
  pixelBit(px, py, 11, cab - 3, 1, 1, brillo ? PAL.crema : PAL.fucsia);   // joya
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

// ---- Panel SKINS (menú): vista previa, elegir, canjear códigos y salón de la fama ----
const panelSkins = document.getElementById('panelSkins');
const mensajeCanje = document.getElementById('mensajeCanje');
const skinsAbierto = () => !panelSkins.hidden;
let idDispositivo = null;
try { idDispositivo = localStorage.getItem('bit-dispositivo'); } catch (err) {}
if (!idDispositivo) {
  idDispositivo = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  try { localStorage.setItem('bit-dispositivo', idDispositivo); } catch (err) {}
}

function pintarTarjetasSkins() {
  document.getElementById('tarjetasSkin').innerHTML = SKINS_JUGADOR.map(s => {
    const tiene = skinsDesbloqueadas.includes(s.id), usada = skinElegida === s.id;
    return '<div class="tarjeta-skin' + (usada ? ' elegida' : '') + (tiene ? '' : ' bloqueada') + '">' +
      '<canvas width="40" height="40" data-skin="' + s.id + '" aria-hidden="true"></canvas>' +
      '<b>' + s.nombre + '</b><small>' + (tiene ? s.texto : 'Skin exclusiva. Se desbloquea con un código.') + '</small>' +
      '<button class="boton' + (usada ? ' secundario' : '') + '" type="button" data-usar="' + s.id + '"' + (tiene && !usada ? '' : ' disabled') + '>' +
      (usada ? 'EN USO' : tiene ? 'USAR' : 'BLOQUEADA') + '</button></div>';
  }).join('');
  document.getElementById('salonFama').innerHTML = SALON_FAMA.length
    ? SALON_FAMA.map(h => '<li><b>♛ ' + escaparHTML(h.nombre) + '</b> · ' + escaparHTML(h.logro) + (h.fecha ? ' <span>(' + escaparHTML(h.fecha) + ')</span>' : '') + '</li>').join('')
    : '<li class="vacio">Todavía nadie ha derrotado a Malware Smith. ¿Serás el primero?</li>';
}
document.getElementById('tarjetasSkin').addEventListener('click', e => {
  const b = e.target.closest('[data-usar]');
  if (!b || b.disabled) return;
  skinElegida = b.dataset.usar; guardarSkins(); pintarTarjetasSkins(); sonido('menu');
  medir('skin_elegida', { skin: skinElegida });
});

// Vista previa animada (dibujo propio: capa, cuerpo y corona; bloqueada = silueta con «?»)
function pintarVistasSkins() {
  if (!skinsAbierto()) return;
  const fot = [0, 0, 4, 4][Math.floor(tiempo * 4) % 4];
  for (const c of panelSkins.querySelectorAll('canvas[data-skin]')) {
    const g = c.getContext('2d'), id = c.dataset.skin, tiene = skinsDesbloqueadas.includes(id);
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, 40, 40);
    const hoja = id === 'prime' && hojasPrime.normal ? hojasPrime.normal[Math.floor(tiempo * 8) % FASES_PRIME] : hojas.normal;
    if (!hoja) continue;
    const ox = 8, oy = 10, cab = altoCabeza[fot] || 4;
    if (!tiene) {
      g.drawImage(hoja, fot * 24, 0, 24, 24, ox, oy, 24, 24);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = '#2C264A'; g.fillRect(0, 0, 40, 40); g.globalCompositeOperation = 'source-over';
      g.fillStyle = PAL.dorado; g.font = '14px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.fillText('?', 20, oy + 16);
      continue;
    }
    if (id === 'prime') {
      const p = PRIME.normal, ola = Math.floor(tiempo * 6) % 2;
      for (let k = 0; k < 9; k++) { g.fillStyle = k % 3 ? p.capa[0] : p.capa[1]; g.fillRect(ox + 3 - Math.min(2, Math.floor(k / 3)) - (k > 5 ? ola : 0), oy + cab + 8 + k, 2 + Math.min(2, Math.floor(k / 3)), 1); }
    }
    g.drawImage(hoja, fot * 24, 0, 24, 24, ox, oy, 24, 24);
    if (id === 'prime') {
      g.fillStyle = PAL.dorado;
      g.fillRect(ox + 9, oy + cab - 2, 1, 2); g.fillRect(ox + 11, oy + cab - 3, 1, 3); g.fillRect(ox + 13, oy + cab - 2, 1, 2); g.fillRect(ox + 9, oy + cab - 1, 5, 1);
      g.fillStyle = Math.floor(tiempo * 3) % 4 ? PAL.fucsia : PAL.crema; g.fillRect(ox + 11, oy + cab - 3, 1, 1);
    }
  }
  requestAnimationFrame(pintarVistasSkins);
}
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
    try {   // se recuerda el código para pasarlo a la cuenta si el jugador entra más tarde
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
