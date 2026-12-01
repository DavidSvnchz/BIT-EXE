// Analítica: uso Vercel Web Analytics para ver las visitas y de dónde llega la gente, y además mando eventos del juego.
// Por ejemplo, medir('nivel_superado', { nivel: '1-3' }) sale luego en Vercel > Analytics > Events.
// Si la analítica no está activada (o abres el juego con doble clic) simplemente no hace nada.
// Se carga justo después de configuracion.js y no depende de nada más.

window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
function medir(nombre, datos) {
  try { window.va('event', { name: nombre, data: datos || {} }); } catch (err) {}
}
