// Zonas: cada zona tiene su propio ambiente: color del cielo, edificios (o nubes) del fondo,
// luces de las ventanas, color del suelo y partículas (lluvia, polvo, burbujas, brasas...).
// zonaDe(indice) te dice la zona de un nivel; tema es la zona del nivel cargado (lo pone partida.js).
// Tira de configuracion.js y graficos.js (crearCapa, azar).

function edificiosTema(ancho, semilla, color, minAlto, maxAlto, luces, coloresLuz, apagada) {
  return crearCapa(ancho, ALTO, g => {
    const r = azar(semilla);
    let x = 0;
    while (x < ancho) {
      const w = 20 + Math.floor(r() * 28), h = minAlto + Math.floor(r() * (maxAlto - minAlto)), top = ALTO - h;
      g.fillStyle = color; g.fillRect(x, top, w, h);
      if (r() < 0.35) g.fillRect(x + Math.floor(w / 2) - 1, top - 6, 2, 6);
      for (let wy = top + 5; wy < ALTO - 6; wy += 6)
        for (let wx = x + 3; wx < x + w - 3; wx += 5) {
          const v = r();
          if (v < luces) { g.fillStyle = coloresLuz[Math.floor(v / luces * coloresLuz.length)]; g.fillRect(wx, wy, 2, 2); }
          else if (v < luces + 0.25) { g.fillStyle = apagada; g.fillRect(wx, wy, 2, 2); }
        }
      x += w + 2 + Math.floor(r() * 6);
    }
  });
}

// Fondos del Mundo 2: nubes pixeladas en vez de edificios (y alguna antena de servidor asomando)
function nubesTema(ancho, semilla, colores, minY, maxY, cuantas, antenas) {
  return crearCapa(ancho, ALTO, g => {
    const r = azar(semilla);
    for (let i = 0; i < cuantas; i++) {
      const x = Math.floor(r() * ancho), y = minY + Math.floor(r() * (maxY - minY)), w = 24 + Math.floor(r() * 40);
      g.fillStyle = colores[i % colores.length];
      g.fillRect(x, y + 4, w, 6); g.fillRect(x + 4, y + 1, w - 10, 4); g.fillRect(x + 10, y - 2, Math.max(6, w - 26), 4);
      g.fillRect(x - ancho, y + 4, w, 6); g.fillRect(x - ancho + 4, y + 1, w - 10, 4);   // sigue al repetir la capa
    }
    if (antenas) {
      for (let x = 12; x < ancho; x += 60 + Math.floor(r() * 50)) {
        const h = 30 + Math.floor(r() * 50);
        g.fillStyle = antenas; g.fillRect(x, ALTO - h, 2, h); g.fillRect(x - 3, ALTO - h + 6, 8, 1);
        g.fillStyle = PAL.fucsia; g.fillRect(x, ALTO - h - 1, 2, 1);
      }
    }
  });
}

const ZONAS = [
  { nombre: 'La entrada', niveles: [0, 3], cielo: PAL.noche, suelo: [PAL.tinta2, PAL.tinta], ambiente: null,
    lejana: capaLejana, cercana: capaCercana },
  { nombre: 'Ciudad Caché', niveles: [4, 7], cielo: '#0B1626', suelo: ['#1B3350', '#10233A'], ambiente: 'lluvia',
    lejana: edificiosTema(480, 14, '#15304A', 70, 130, 0.05, [PAL.cian, PAL.cian, PAL.crema], '#1E3D5C'),
    cercana: edificiosTema(416, 17, '#0F2236', 45, 100, 0.16, [PAL.cian, PAL.lima, PAL.crema, PAL.fucsia], '#183150') },
  { nombre: 'Los archivos olvidados', niveles: [8, 11], cielo: '#17110D', suelo: ['#3A2D1F', '#261C13'], ambiente: 'polvo',
    lejana: edificiosTema(480, 24, '#2E2418', 50, 105, 0.02, [PAL.dorado], '#3A2E20'),
    cercana: edificiosTema(416, 27, '#211910', 35, 85, 0.07, [PAL.dorado, PAL.dorado, PAL.crema], '#33271A') },
  { nombre: 'Las profundidades', niveles: [12, 15], cielo: '#05131A', suelo: ['#123540', '#0A242C'], ambiente: 'burbujas',
    lejana: edificiosTema(480, 34, '#0C2A33', 80, 140, 0.04, [PAL.cian, PAL.lima], '#123A45'),
    cercana: edificiosTema(416, 37, '#081E25', 50, 110, 0.10, [PAL.cian, PAL.lima, PAL.lima], '#0F3039') },
  { nombre: 'Hacia el núcleo', niveles: [16, 19], cielo: '#1A0610', suelo: ['#43142A', '#2D0B1B'], ambiente: 'brasas',
    lejana: edificiosTema(480, 44, '#3A0E1E', 70, 135, 0.05, [PAL.rojoVivo, PAL.fucsia], '#4D1428'),
    cercana: edificiosTema(416, 47, '#28091A', 45, 100, 0.14, [PAL.rojoVivo, PAL.fucsia, PAL.dorado], '#3D1026') },
  // ---- Mundo 2, La Nube ----
  { nombre: 'Cúmulos', niveles: [20, 24], cielo: '#1D2550', suelo: ['#C3CBEE', '#8E99D2'], borde: '#FFFFFF', nube: true, ambiente: 'nubes',
    lejana: nubesTema(480, 51, ['#2A3468', '#303B74'], 20, 110, 14, null),
    cercana: nubesTema(416, 57, ['#3A4686', '#44509A'], 60, 150, 10, '#2A3468') },
  { nombre: 'La tormenta', niveles: [25, 29], cielo: '#140F2C', suelo: ['#8F8BC4', '#625E9A'], borde: '#E2DEFF', nube: true, ambiente: 'tormenta',
    lejana: nubesTema(480, 61, ['#221B44', '#2A2252'], 10, 100, 16, null),
    cercana: nubesTema(416, 67, ['#332A60', '#3B316E'], 50, 150, 12, '#221B44') },
];
const zonaDe = indice => ZONAS.findIndex(z => indice >= z.niveles[0] && indice <= z.niveles[1]);
let tema = ZONAS[0];

// Partículas de ambiente en coordenadas de pantalla (no guardan nada: solo dependen del reloj)
function dibujarAmbiente() {
  const t = tiempo;
  if (tema.ambiente === 'lluvia') {
    ctx.fillStyle = 'rgba(51,214,230,.35)';
    for (let i = 0; i < 46; i++) {
      const x = ((i * 53 - t * 40) % (ANCHO + 20) + ANCHO + 20) % (ANCHO + 20) - 10;
      const y = (i * 71 + t * 230) % (ALTO + 10) - 5;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 4);
    }
  } else if (tema.ambiente === 'polvo') {
    for (let i = 0; i < 28; i++) {
      const x = ((i * 97 + t * (6 + i % 5)) % (ANCHO + 10)) - 5, y = (i * 41 + Math.sin(t * 0.7 + i) * 8 + t * 3) % ALTO;
      ctx.fillStyle = i % 3 ? 'rgba(255,196,61,.35)' : 'rgba(169,163,194,.4)';
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  } else if (tema.ambiente === 'burbujas') {
    ctx.fillStyle = 'rgba(51,214,230,.45)';
    for (let i = 0; i < 22; i++) {
      const x = (i * 61) % ANCHO + Math.sin(t * 2 + i) * 3, y = ALTO - ((t * (12 + i % 7 * 3) + i * 37) % (ALTO + 10));
      const r = i % 4 === 0 ? 2 : 1;
      ctx.fillRect(Math.round(x), Math.round(y), r, r);
      if (r === 2) { ctx.fillStyle = 'rgba(243,238,227,.6)'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); ctx.fillStyle = 'rgba(51,214,230,.45)'; }
    }
  } else if (tema.ambiente === 'nubes' || tema.ambiente === 'tormenta') {
    // jirones de niebla que pasan; en la tormenta, lluvia en diagonal y relámpagos
    for (let i = 0; i < 9; i++) {
      const x = ((i * 79 - t * (14 + i % 3 * 6)) % (ANCHO + 60) + ANCHO + 60) % (ANCHO + 60) - 40, y = (i * 37) % (ALTO - 20);
      ctx.fillStyle = 'rgba(214,222,255,.07)'; ctx.fillRect(Math.round(x), y, 36, 4); ctx.fillRect(Math.round(x) + 6, y - 2, 20, 2);
    }
    if (tema.ambiente === 'tormenta') {
      ctx.fillStyle = 'rgba(201,214,255,.3)';
      for (let i = 0; i < 40; i++) {
        const x = ((i * 47 + t * 90) % (ANCHO + 20)) - 10, y = (i * 61 + t * 260) % (ALTO + 10) - 5;
        ctx.fillRect(Math.round(x), Math.round(y), 1, 3); ctx.fillRect(Math.round(x) + 1, Math.round(y) + 3, 1, 2);
      }
      const ciclo = t % 5.3;
      if (ciclo < 0.08 || (ciclo > 0.16 && ciclo < 0.22)) { ctx.fillStyle = 'rgba(235,240,255,.22)'; ctx.fillRect(0, 0, ANCHO, ALTO); }
    }
  } else if (tema.ambiente === 'datos') {   // interior de Bit: bits que van cayendo
    for (let i = 0; i < 26; i++) {
      const x = (i * 29) % ANCHO, y = (t * (25 + i % 4 * 10) + i * 47) % (ALTO + 10) - 5;
      ctx.fillStyle = i % 3 ? 'rgba(200,241,53,.28)' : 'rgba(51,214,230,.3)';
      if ((i + Math.floor(t * 2)) % 2) ctx.fillRect(x, Math.round(y), 1, 4);
      else { ctx.fillRect(x, Math.round(y), 3, 1); ctx.fillRect(x, Math.round(y) + 3, 3, 1); ctx.fillRect(x, Math.round(y), 1, 4); ctx.fillRect(x + 2, Math.round(y), 1, 4); }
    }
  } else if (tema.ambiente === 'brasas') {
    for (let i = 0; i < 30; i++) {
      const x = (i * 43) % ANCHO + Math.sin(t * 1.5 + i * 2) * 6, y = ALTO - ((t * (18 + i % 5 * 6) + i * 29) % (ALTO + 10));
      ctx.fillStyle = (Math.floor(t * 8 + i) % 3) ? 'rgba(255,43,43,.6)' : 'rgba(255,196,61,.7)';
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }
}
