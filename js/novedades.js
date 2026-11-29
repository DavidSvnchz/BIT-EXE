// ==========================================================================
// NOVEDADES — ventana que sale al abrir el juego con los avisos nuevos (cada uno una vez por jugador).
// - IMPORTANTE: registrarse con Google para recompensas exclusivas (solo si las cuentas están activas
//   y el jugador no ha entrado; se vuelve a recordar cada 3 días mientras no se registre).
// - NUEVO: botones táctiles con más margen.
// Para añadir un aviso: un objeto más en AVISOS (id único, cuándo se enseña y su HTML).
// Usa: cuenta.js (cuenta, abrirCuenta), interfaz.js (panelInicio), tactil.js (modoTactil).
// ==========================================================================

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
// Se decide cuando ya se sabe si hay cuentas (y tras un instante, para que primero se vea el menú)
Promise.resolve(cuenta.listo).finally(() => setTimeout(mostrarNovedades, 600));
