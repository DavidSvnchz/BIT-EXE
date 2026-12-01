// App instalable: Bit.exe se puede instalar en el móvil (o en el PC) como si fuera una app,
// con su icono, a pantalla completa en horizontal y funcionando sin conexión (los archivos los guarda sw.js).
// En Android, Chrome y Edge sale el botón INSTALAR LA APP en el menú.
// En iPhone/iPad Safari no tiene botón, así que pongo una nota que explica Compartir > Añadir a pantalla de inicio.
// Tira de interfaz.js y analitica.js.

const esApp = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;
const esIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let avisoInstalar = null;

// Actualizaciones: si al abrir el juego (o al volver a él) hay una versión nueva, se descarga sola
// y sale el aviso NUEVA VERSIÓN · TOCA PARA ACTUALIZAR. Si no lo tocas, se carga la próxima vez que lo abras.
const avisoVersion = document.getElementById('avisoVersion');
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  const habiaVersion = !!navigator.serviceWorker.controller;   // si es la primera visita no cuenta como actualización
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then(reg => {
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (habiaVersion) { avisoVersion.hidden = false; medir('nueva_version_lista'); }
  });
}
avisoVersion.addEventListener('click', () => {
  // aunque estés en mitad de una partida no pasa nada: el progreso se guarda nivel a nivel
  location.reload();
});
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  avisoInstalar = e;
  if (!esApp) document.getElementById('cajaInstalar').hidden = false;
});
document.getElementById('instalar').addEventListener('click', async e => {
  e.currentTarget.blur();
  if (!avisoInstalar) return;
  avisoInstalar.prompt();
  const { outcome } = await avisoInstalar.userChoice;
  medir('instalar_app', { resultado: outcome });
  avisoInstalar = null;
  document.getElementById('cajaInstalar').hidden = true;
});
addEventListener('appinstalled', () => { document.getElementById('cajaInstalar').hidden = true; mostrarAviso('¡BIT.EXE INSTALADO!', 2); });
if (esIOS && !esApp) document.getElementById('avisoIOS').hidden = false;
if (esApp) { document.documentElement.classList.add('app'); medir('abre_app'); }
