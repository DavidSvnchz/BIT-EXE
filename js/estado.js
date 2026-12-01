// Estado: las variables que van cambiando mientras juegas.
// El nivel actual, el mapa en memoria, la batería, la mejora, Bit, las listas de enemigos, proyectiles y efectos,
// la cámara, el reloj y la partida (puntos y monedas que llevas).
// Las cambian partida.js, bit.js y enemigos.js, y las leen dibujo.js e interfaz.js.
// Tira de configuracion.js y niveles.js.

let estado = 'inicio';            // 'inicio' | 'jugando' | 'victoria' | 'derrota'
let nivelActual = 0, nivelElegido = 0, nivelMaximo = 0;
let mapa, filas, cols, totalMonedas, monedas;
let bateria = BATERIA.inicial;
let mejora = null;                // null | 'enchufe' | 'laser' | 'escudo' | 'espada'
let golpesEscudo = 0;
let bit;
let enemigos = [], proyectiles = [], rayos = [], particulas = [], fantasmas = [];
let objetoCerca = null;           // la mejora distinta que Bit está tocando (para el botón "Coger")
let camX = 0, camY = 0, temblor = 0;
let arena = null;                 // {x0, x1}: la zona cerrada mientras peleas contra un lugarteniente
let tiempo = 0, tiempoFin = 0, avisoJaula = -9;
// La partida dura desde que empiezas hasta que te quedas sin batería o te pasas el último nivel
let partida = { puntos: 0, monedas: 0, proximaVida: MONEDAS.porVida, mundo: 1, modo: 'normal', dif: 'normal' };
let textos = [];   // puntos flotantes
let esperandoNombre = false, finDePartida = false;
let opcionesPrueba = {};
// Modo de juego: 'normal' (eliges nivel) o 'supervivencia' (todo el mundo seguido y con su propio ranking)
let modo = 'normal';
let dificultad = 'normal';            // 'facil' | 'normal' | 'dificil' (en supervivencia se juega en normal)
let logros = {};                      // { dificil1: true, dificil2: true }: los mundos que has terminado en Difícil
try {
  const g = localStorage.getItem('bit-dificultad');
  if (g === 'supervivencia') modo = 'supervivencia'; else if (DIFICULTAD[g]) dificultad = g;
  logros = JSON.parse(localStorage.getItem('bit-logros')) || {};
} catch (err) {}
const ajusteDif = () => DIFICULTAD[modo === 'supervivencia' ? 'normal' : dificultad];
const puntosDif = n => Math.round(n * ajusteDif().puntos / 5) * 5;   // múltiplos de 5

try { nivelMaximo = Math.min(NIVELES.length - 1, Math.max(0, parseInt(localStorage.getItem('bit-progreso')) || 0)); } catch (err) {}
nivelElegido = nivelMaximo;
