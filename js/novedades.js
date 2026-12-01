// Novedades: la ventana que sale al abrir el juego con los avisos nuevos (cada jugador ve cada aviso una sola vez).
// El de IMPORTANTE pide registrarse con Google para las recompensas exclusivas. Solo sale si las cuentas están
// activas y el jugador no ha entrado, y se repite cada 3 días hasta que se registre.
// El resto son avisos de NUEVO cuando saco algo (botones táctiles, Mundo 2...).
// Para añadir un aviso basta con meter otro objeto en AVISOS (con un id único, cuándo se enseña y su HTML).
// Tira de cuenta.js (cuenta, abrirCuenta), interfaz.js (panelInicio) y tactil.js (modoTactil).

const AVISOS = [
  { id: 'registro', repetirDias: 3, clase: 'importante',
    mostrar: () => !!cuenta.clientId && !cuenta.sesion,
    html: '<b>IMPORTANTE</b><h2>Regístrate con Google para conseguir recompensas exclusivas</h2>' +
      '<p>Las skins y premios exclusivos se guardan en tu cuenta: no los perderás nunca, aunque cambies de móvil o borres los datos.</p>' +
      '<p><button class="boton" type="button" data-accion="cuenta">ENTRAR CON GOOGLE</button></p>' },
  { id: 'tactil-v19', clase: 'nuevo',
    mostrar: () => true,
    html: '<b>NUEVO</b><h2>Botones táctiles con más margen</h2>' +
      '<p>Nos avisasteis de que en el móvil los botones iban muy justos. Ahora toda la mitad izquierda de la pantalla es cruceta y toda la derecha, A y B: aunque falles por un poco, Bit salta y dispara.</p>' },
  { id: 'gran-v21', clase: 'nuevo',
    mostrar: () => true,
    html: '<b>GRAN ACTUALIZACIÓN</b><h2>Mundo 2 · La Nube</h2>' +
      '<p>Malware Smith ha escapado a la Nube: 10 niveles nuevos, el lugarteniente DDOS y un final en el que tendrás que luchar contra ti mismo. Se desbloquea al terminar el Mundo 1.</p>' +
      '<p><b>Dificultad</b>: Fácil, Normal, Difícil (×1,5 puntos, insignia DIF en el ranking y la skin <b>OVERCLOCK</b> si terminas un mundo) y <b>Supervivencia</b>: todo el mundo seguido sin recargar batería, con su propio ranking.</p>' },
];

const panelNovedades = document.getElementById('panelNovedades');
const novedadesAbierto = () => !panelNovedades.hidden;
function vistoHace(id) {
  try { const t = Number(localStorage.getItem('bit-aviso-' + id)); return t ? (Date.now() - t) / 864e5 : Infinity; } catch (err) { return Infinity; }
}
function marcarVisto(id) { try { localStorage.setItem('bit-aviso-' + id, String(Date.now())); } catch (err) {} }

function mostrarNovedades() {
  const pendientes = AVISOS.filter(a => a.mostrar() && vistoHace(a.id) >= (a.repetirDias || Infinity));
  if (!pendientes.length || estado !== 'inicio') return;
  document.getElementById('listaNovedades').innerHTML = pendientes.map(a => '<div class="aviso-nov ' + a.clase + '">' + a.html + '</div>').join('');
  pendientes.forEach(a => marcarVisto(a.id));
  panelInicio.hidden = true;
  panelNovedades.hidden = false;
  medir('novedades_vistas', { avisos: pendientes.map(a => a.id).join(',') });
}
function cerrarNovedades() { panelNovedades.hidden = true; panelInicio.hidden = false; document.activeElement && document.activeElement.blur(); }
document.getElementById('cerrarNovedades').addEventListener('click', cerrarNovedades);
document.getElementById('listaNovedades').addEventListener('click', e => {
  if (e.target.closest('[data-accion="cuenta"]')) { panelNovedades.hidden = true; abrirCuenta(); medir('novedades_registro'); }
});
// Lo decido cuando ya sé si hay cuentas (y espero un momento para que primero se vea el menú)
Promise.resolve(cuenta.listo).finally(() => setTimeout(mostrarNovedades, 600));
