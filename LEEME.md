# Bit.exe

Bit.exe es un juego de plataformas en pixel art que estoy haciendo en JavaScript, sin librerías.
El protagonista es Bit, un antivirus que básicamente es un sheriff de internet con un cañón láser.
Se juega en el navegador (PC o móvil) y está publicado en https://bit-exe.vercel.app.

Aquí apunto cómo está montado, cómo se cambian las cosas y qué hay que tocar para publicar.

## La historia

Bit trabaja de noche capturando virus sueltos, esperando una Medalla al Honor que nunca le llega.
Su objetivo es Malware Smith, el capo más buscado de la Red y prácticamente invencible.

- **Mundo 1, La Red**: Bit cruza la Red zona a zona (La entrada, Ciudad Caché, Los archivos olvidados,
  Las profundidades y Hacia el núcleo) hasta derrotar a Malware Smith en El Núcleo. Lo encierran, Bit recibe
  por fin la medalla y asciende a Sheriff Mayor de la Red.
- **Mundo 2, La Nube**: Malware Smith se escapa de la prisión y huye a la Nube. Al final del mundo corrompe
  el código de Bit y Bit tiene que pelear contra una copia corrupta de sí mismo, dentro de su propio sistema.
  Malware Smith vuelve a escapar, así que la historia puede seguir en más mundos.

La intro del Mundo 1 son 4 viñetas que salen la primera vez que juegas el 1-1 (y siempre desde el botón HISTORIA).
El Mundo 2 tiene su propia caja de texto, que sale al empezar el 2-1. Los textos están en `js/historia.js`
(`VINETAS` y `TEXTO_MUNDO2`) y el final de cada mundo en `terminar()` de `js/partida.js`.

## Cómo se juega

- Bit tiene una batería de 3 rayas (puede llegar a 5 con baterías extra). Si se queda sin batería, se acaba la partida.
- Cada nivel termina al coger la medalla. Las monedas se van sumando durante toda la partida: cada 50 dan
  una batería más (o 500 puntos si ya tienes 5) y cada batería que pierdes te quita 10.
- Si caes al vacío pierdes una raya y reapareces un par de casillas antes del borde, sobre suelo firme
  (`puntoReaparicion` en `js/bit.js`).
- Mejoras (solo puedes llevar una; si tocas otra, con la tecla de Coger las cambias):
  - **Enchufe (E)**: Bit rojo, ráfagas de 3 disparos.
  - **Cañón láser (L)**: Bit francotirador, un rayo que atraviesa enemigos.
  - **Campo de fuerza (C)**: Bit acorazado, aguanta 4 golpes sin gastar batería y al cuarto se rompe.
  - **Espada frame (S)**: Bit negro con ojos rojos, espada violeta, teletransporte con doble toque de dirección y cambio de arma.
  - El enchufe, el láser y la espada se pierden con un golpe, pero ese golpe no te gasta batería.
- Al morir, cada virus (menos los jefes) tiene un 8 % de soltar una mejora distinta a la tuya. Se cambia en
  `DROP.probabilidad` (`js/configuracion.js`).
- Puntos: moneda 10, patrullero y volador 100, saltador y torreta 150, blindado y cazador 200, torreta de ráfaga 250,
  lugarteniente 1500, Malware Smith 5000, Bit corrupto 6000, y al pasarte un nivel 1000 más 250 por cada raya
  de batería que te quede. La dificultad multiplica estos puntos (ver más abajo).

### Estrellas, récords, puntos de control y pausa

- Cada nivel tiene 3 estrellas: pasártelo, coger todas las monedas y no recibir ningún golpe. Se ven en el selector
  de nivel (junto con tu mejor tiempo) y en las tarjetas de cada mundo del menú.
- El cronómetro está en el marcador y se guarda el mejor tiempo de cada nivel.
- Los niveles largos tienen banderas de control (una a partir de 140 casillas y dos a partir de 200). Si te quedas
  sin batería después de pasar una, vuelves a ella con 1 raya, sin mejora y 500 puntos menos. Cada bandera sirve una vez.
  Se ajusta en `CONTROL` (`js/progreso.js`).
- Pausa con el botón ❚❚ del marcador, la tecla P o Start en el mando. También se pausa solo si cambias de pestaña o de app.
- En Ajustes, mientras juegas, está el botón SALIR DEL NIVEL (hay que pulsarlo dos veces) para volver al menú sin esperar a perder.

## Mundos y zonas

Los mundos están en `MUNDOS` (`js/configuracion.js`) y todos los niveles van seguidos en `NIVELES`:
del 0 al 19 son el Mundo 1 y del 20 al 29 el Mundo 2. Para añadir un mundo nuevo basta con meter sus niveles
y una entrada más en `MUNDOS`.

Un mundo se abre cuando te pasas el último nivel del anterior. Si tienes la estrella de "superado" de ese nivel,
el siguiente mundo se abre aunque tu nivel máximo diga otra cosa (`abrirMundosSuperados` en `js/progreso.js` y
`abrirMundos` en `api/cuenta.js`). Lo hice así porque en la v20 el 1-20 era el final del juego y el nivel máximo
se quedaba en 19.

Cada zona tiene su ambiente (`ZONAS` en `js/zonas.js`): color del cielo, fondo, suelo y partículas.

| Niveles | Zona | Ambiente | Lugarteniente |
|---|---|---|---|
| 1-1 a 1-4 | La entrada | la noche de siempre | Troyano: salta y dispara a ras de suelo |
| 1-5 a 1-8 | Ciudad Caché | azul, lluvia | Spambot: tira correo basura y baja en picado |
| 1-9 a 1-12 | Los archivos olvidados | sepia, polvo | Gusano: embiste |
| 1-13 a 1-16 | Las profundidades | verde azulado, burbujas | Ransomware: blindado de frente, solo se le puede dar cuando se abre (o con láser y espada) |
| 1-17 a 1-20 | Hacia el núcleo | rojo, brasas | Malware Smith (jefe final) |
| 2-1 a 2-5 | Cúmulos | nubes claras | DDOS: nube de tormenta que tira rayos y a veces baja a soltar paquetes |
| 2-6 a 2-10 | La tormenta | nubes oscuras, lluvia y relámpagos | Bit corrupto (final) |

En el Mundo 2 el suelo son nubes en vez de ladrillos y los virus tienen colores de tormenta para que se
distingan sobre el blanco.

Los lugartenientes están dormidos (con sus «Z» encima) y no se les puede hacer daño hasta que Bit entra del todo
en su zona. En ese momento se cierran dos barreras de energía y no puedes salir hasta ganarle
(`arena` en `js/estado.js` y `pasoTeniente` en `js/tenientes.js`). Su vida y su tamaño están en `TENIENTES`.

El final del Mundo 2 está en `js/corrupto.js`. Malware Smith es la casilla `Y` del mapa: cuando Bit se acerca,
le corrompe el código, el mapa cambia al interior de Bit y aparece la copia corrupta, que es tu propia skin en negativo.
La copia corre, salta, dispara y también coge mejoras, y en la fase 2 copia tus saltos. Mientras peleáis van cayendo
mejoras del cielo que podéis coger los dos. Cuando la vences, aparece la medalla.

## Dificultad y Supervivencia

En el menú se elige la dificultad (se queda guardada en el navegador). Los valores están en `DIFICULTAD`
(`js/configuracion.js`).

- **Fácil**: enemigos más lentos y uno de cada tres menos, jefes con el 70 % de la vida, batería de 4 y más mejoras.
  A cambio, los puntos valen la mitad para que no compense en el ranking.
- **Normal**: el juego tal cual.
- **Difícil**: enemigos más rápidos y duros, jefes con el 140 % de la vida y menos mejoras. Da ×1,5 puntos, sale una
  insignia DIF en el ranking y, si terminas un mundo en Difícil, te llevas la skin OVERCLOCK (el logro se guarda en la cuenta).
- **Supervivencia**: eliges un mundo y juegas todos sus niveles seguidos en Normal, sin recargar la batería entre
  niveles y sin banderas de control. Si pierdes, vuelves al primer nivel del mundo. Tiene su propio ranking, en rojo.

## Skins

En el menú, el botón SKINS enseña todas las skins con vista previa, la que llevas puesta y el salón de la fama.

- **Clásico**: el Bit de siempre, que cambia de color con cada mejora.
- **Bit Prime**: la exclusiva. Es holográfica (el color fluye al moverse), lleva corona y capa, deja estela al correr,
  hace una ráfaga al saltar y suelta confeti al ganar. Tiene una versión para cada mejora: arcoíris, fuego (enchufe),
  hielo (láser), plata (campo de fuerza) y oscura con ojos rojos (espada). Se ajusta en `PRIME` (`js/skins.js`).
- **Root**: el regalo por entrar con Google. Negro con contorno cian, ojos rojos y fallos de pantalla. El servidor
  se la da sola a cualquier cuenta de Google (`SKINS_REGALO` en `api/cuenta.js`).
- **Por estrellas** (se desbloquean al llegar y las estrellas no se gastan): Pocket con 15 ★, Firewall con 30 ★
  y Sheriff de Oro con 50 ★. Los números están en `SKINS_JUGADOR` (`js/skins.js`) y en `SKINS_ESTRELLAS`
  (`api/cuenta.js`), y hay que cambiar los dos a la vez.
- **Overclock**: por terminar un mundo en Difícil. Núcleo al rojo vivo, contorno que late y chispas.

Todas las skins son solo visuales, la caja de choque de Bit es siempre la misma. Con cualquier skin se sigue viendo
qué mejora llevas. Cuando te llega una skin nueva sale el aviso ¡SKIN RECIBIDA! en el menú, una vez por skin.

### Códigos de canje

Los códigos los creo desde Upstash > CLI:

```
HSET bitexe:codigo:BIT-ABCD-1234 skin prime max 3
```

`max` es el número de dispositivos distintos que pueden usarlo. El mismo dispositivo puede volver a canjearlo si
borra los datos. Hay un freno de 8 intentos por minuto y por IP. Para ver quién lo ha usado:
`SMEMBERS bitexe:codigo:BIT-ABCD-1234:disp`.

Para dar una skin a alguien sabiendo su correo: `GET bitexe:email:correo@ejemplo.com` me da su id, y luego
`SADD bitexe:usuario:<id>:skins prime`. Para ver lo que tiene: `SMEMBERS bitexe:usuario:<id>:skins`.

### Salón de la fama

Se rellena a mano en `SALON_FAMA` (`js/skins.js`), por ejemplo
`{ nombre: 'ANA', logro: 'Primera en derrotar a Malware Smith', fecha: '2026-12-02' }`.
En el ranking su nombre sale con ♛.

## Controles

- **PC**: flechas o A/D para moverse, Espacio, ↑ o W para saltar, clic o J para atacar, clic derecho o Q para cambiar de arma,
  ↓, E o S para coger y Esc para Ajustes. Todo se puede cambiar en Ajustes > Controles (hasta 3 teclas por acción).
- **Mando** (Xbox, PlayStation o genérico): se detecta al pulsar cualquier botón y los textos pasan a hablar de botones.
  Por defecto el stick o la cruceta mueven, A salta, X ataca, Y cambia de arma y B coge. La cruceta también salta (↑)
  y coge (↓), y Start pausa. En Ajustes > Controles hay una columna Mando para cambiarlos. Si el mando puede,
  vibra con los golpes.
- **Móvil**: los controles salen solos en pantallas táctiles. Toda la mitad izquierda de la pantalla funciona como
  cruceta y toda la derecha como botones (A salta y B ataca; el ⇄ para cambiar de arma solo sale con la espada),
  menos una franja de arriba para el marcador. Así, si el dedo cae un poco fuera del botón, el toque cuenta igual.
  Si pones el móvil en vertical, el juego se pausa y te pide girarlo. Está todo en `js/tactil.js`.

El 1-1 hace de tutorial: tiene carteles "!" clavados en el suelo y al acercarte sale una pista arriba que habla
de tus teclas, de los botones del mando o de la cruceta táctil, según con qué juegues. Las pistas están en
`PISTAS_NIVEL1` (`js/tutorial.js`).

## Cómo está organizado el código

El juego no usa librerías ni hace falta compilar nada: `index.html` tiene el HTML (marcador, paneles y ajustes)
y carga los estilos y los scripts en orden, de forma que cada uno puede usar lo de los anteriores. Todos los
scripts comparten el mismo ámbito global, así que hay que tener cuidado de no repetir nombres. Cada archivo
empieza con un comentario que explica qué hace y de qué otros archivos tira.

```
index.html              HTML: marcador, pantalla de inicio, paneles del final, ranking y ajustes
css/estilos.css         todos los estilos
js/
  configuracion.js      todos los números del juego (física, armas, enemigos, puntos, mundos, dificultad...). Empieza por aquí
  analitica.js          medir('evento') para Vercel Analytics
  niveles.js            los mapas de los dos mundos (solo datos)
  graficos.js           lienzo, pixel art, skins de las mejoras, sprites de enemigos y fondos
  skins.js              skins del jugador, panel SKINS, canje de códigos y salón de la fama
  zonas.js              el ambiente de cada zona: cielo, fondo, suelo y partículas
  estado.js             las variables que cambian al jugar (nivel, batería, Bit, enemigos, partida...)
  controles.js          acciones, teclas configurables, teclado y ratón
  musica.js             la música en bucle
  sonidos.js            efectos de 8 bits y la sacudida, el parón y el destello de los golpes
  interfaz.js           ajustes, marcador, avisos, selector de nivel, dificultad y ranking
  fisica.js             casillas y colisiones
  enemigos.js           comportamiento, ataques y daño de los enemigos y de Malware Smith
  tenientes.js          los lugartenientes (dormidos hasta que entras en su zona)
  corrupto.js           el final del Mundo 2: el interior de Bit y Bit corrupto
  bit.js                el personaje: movimiento, ataques, mejoras y daño
  partida.js            el flujo: cargar nivel, puntos, monedas, victoria y derrota
  historia.js           las viñetas de la intro, la caja de texto del Mundo 2 y la escena del ascenso
  progreso.js           estrellas, cronómetro, récords, banderas de control y pausa
  cuenta.js             Entrar con Google (opcional): progreso y skins en la nube
  novedades.js          la ventana de NOVEDADES al abrir el juego
  dibujo.js             pinta cada fotograma
  tactil.js             controles táctiles para el móvil
  mando.js              mando en el PC
  tutorial.js           carteles con pistas del 1-1 y pausa del móvil en vertical
  app.js                instalar como app (PWA)
  bucle.js              el bucle principal y el arranque
sw.js                   service worker: el juego funciona sin conexión una vez abierto
manifest.webmanifest    datos de la app instalable (nombre, iconos, horizontal, pantalla completa)
vercel.json             cabeceras para sw.js y el manifest
iconos/                 iconos de la app
api/
  ranking.js            ranking mundial (función de Vercel + Upstash Redis)
  cuenta.js             cuentas: comprueba el login de Google y guarda el progreso
  canjear.js            canje de códigos de skins
herramientas/
  generar_niveles.py    genera los niveles 2 a 20 del Mundo 1 dentro de js/niveles.js
  generar_mundo2.py     genera los 10 niveles del Mundo 2
bit/ musica/ fondos/    los recursos originales (sprite de Bit, música, fondo)
```

### Qué pasa en cada fotograma

```
bucle()  (bucle.js, unas 60 veces por segundo)
 └─ paso(1/60)  (bucle.js)
     ├─ pasoBit()          bit.js       mover, saltar, atacar, recoger, pinchos, medalla
     ├─ pasoEnemigos()     enemigos.js  moverse, disparar, tocar a Bit y llamar a herir()
     ├─ pasoProyectiles()  enemigos.js  las balas de todos: danarEnemigo() o herir()
     ├─ pasoEfectos()      bucle.js     rayos, partículas, puntos flotantes
     └─ centrarCamara()    bucle.js
 └─ dibujar()  (dibujo.js)   fondo, casillas, enemigos, Bit, disparos y partículas
```

Las teclas no mueven nada directamente: `controles.js` apunta qué acciones se están manteniendo (`pulsadas`)
o se acaban de pulsar (`pedidas`), y `pasoBit()` las lee en el siguiente paso. El mando y los controles táctiles
hacen lo mismo, así que para el juego da igual con qué juegues.

### Cómo cambiar cosas

**La dificultad**: en `js/configuracion.js` están `FISICA` (salto, velocidad), `BATERIA`, `MONEDAS`, `ARMAS`,
`ENEMIGOS` (vida, velocidad, cadencia) y `PUNTOS`. Además cada nivel tiene su `dificultad` (de 0 a 1 más o menos)
en `js/niveles.js`, que acelera a sus enemigos. A partir de 1 los enemigos aguantan un golpe más.

**Un nivel**: en `js/niveles.js`, una cadena por fila y un carácter por casilla de 16x16 (todas las filas tienen
que medir lo mismo):

| Carácter | Qué es |
|---|---|
| `0` `1` `2` `3` `9` | aire, suelo, moneda, pinchos, medalla |
| `4` `K` `5` `7` `6` `8` `H` | patrullero, blindado, torreta, torreta de ráfaga, volador, saltador, cazador |
| `X` `Y` | Malware Smith (jefe del 1-20) y Malware Smith del final del Mundo 2 |
| `B` `E` `L` `C` `S` | batería extra, enchufe, láser, campo de fuerza, espada frame |

Los niveles 2 a 20 los genera `python3 herramientas/generar_niveles.py` y los del Mundo 2
`python3 herramientas/generar_mundo2.py`. Escriben entre las marcas `@@...@@` de `js/niveles.js`, así que si los
vuelvo a generar se pierden los retoques a mano de esa parte.

**La curva de dificultad del Mundo 1**: los niveles 1 y 2 son para aprender y el 20 es el del jefe. El 3 tiene
9 enemigos, del 4 al 9 hay entre 13 y 21, y del 10 al 19 entre 22 y 37, con más pinchos, una sola mejora por nivel
y batería extra solo cada 3 niveles. Lo hace la parte de "REFUERZO" de `generar_niveles.py`, que mete enemigos
sin cambiar el recorrido.

**Un enemigo nuevo** (4 sitios):
1. `configuracion.js`: su letra en `ENEMIGO_DE`, sus valores en `ENEMIGOS` y sus puntos en `PUNTOS`.
2. `graficos.js`: su dibujo con `dibujoPixel([...])`.
3. `enemigos.js`: un `case` en `crearEnemigo()` y su comportamiento en `pasoEnemigos()`.
4. `dibujo.js`: un `case` en `dibujarEnemigos()`.

**Una mejora nueva** (5 sitios):
1. `configuracion.js`: la letra en `MEJORA_DE` y `LETRA_MEJORA`, el nombre en `NOMBRE_MEJORA` y los valores en `ARMAS`.
2. `graficos.js`: el icono en `IMG_OBJETO`/`COLOR_OBJETO` y la skin en `SKINS` y `SKIN_DE_MEJORA`.
3. `bit.js`: qué hace al atacar (`atacar()`) y al recibir un golpe (`herir()`).
4. `dibujo.js`: los adornos de la skin en `dibujarBit()`.
5. `css/estilos.css`: el color de la etiqueta `.mejora[data-tipo="..."]`.

**Una acción o tecla nueva**: en `controles.js`, `ACCIONES` y `CONTROLES_POR_DEFECTO`. La tabla de Ajustes se
actualiza sola. Luego se lee en `pasoBit()` con `pulsadas.has('...')` o `pedidas.has('...')`.

**Los textos**: los fijos están en `index.html` y los de victoria y derrota en `terminar()` (`partida.js`).

**Un aviso en NOVEDADES**: un objeto más en `AVISOS` (`js/novedades.js`) con un `id` que no se haya usado.
Cada jugador ve cada aviso una vez (el de registrarse con Google se repite cada 3 días hasta que entra).

**Los efectos de sonido**: están hechos con Web Audio en `js/sonidos.js`, no hay archivos. Cada uno es una lista
en `SONIDOS` (onda, frecuencia inicial y final, duración, volumen y retraso). Para que los golpes se noten uso
`sacudir()`, `congelar()` y `destellar()`, y el polvo y los restos de los virus son `polvo()` y `restos()` en `fisica.js`.

**Probar cosas desde la consola** (F12): `bitJuego.darMejora('laser')`, `bitJuego.jugar(19)` (te lleva al 1-20),
`bitJuego.jugar(29)` (el 2-10), `bitJuego.bateria`, `bitJuego.partida`...

## Diseño

Bit es un robot pequeño verde lima, con la cara de pantalla oscura, ojos cian, boca fucsia y una antena que cambia
de color. Su sprite es de 24x24 px y tiene 8 fotogramas de carrera en `bit/bit-sprite.png` (una tira de 192x24).
Parado uso el fotograma 1 y en el aire el 3. Todo se escala sin suavizar (`imageSmoothingEnabled = false` en el
canvas e `image-rendering: pixelated` en CSS).

El juego se dibuja a 320x180 y se escala a la ventana. La tipografía de los títulos es Anton (Google Fonts).

La paleta principal es esta (el Mundo 2 tiene además sus azules y lilas de nube en `js/zonas.js`):

| Nombre | Hex | Para qué |
|---|---|---|
| Noche | `#120F1F` | fondo y cielo |
| Tinta | `#1E1A33` | edificios lejanos |
| Tinta 2 | `#2C264A` | bloques y sombras |
| Lima | `#C8F135` | Bit, bordes de plataforma, botones |
| Fucsia | `#FF3D7F` | peligros y la sombra de los textos |
| Cian | `#33D6E6` | monedas e interfaz |
| Dorado | `#FFC43D` | medallas y premios |
| Crema | `#F3EEE3` | texto |
| Gris | `#A9A3C2` | texto secundario |

La música es un bucle de 8 bits de 15 s (`musica/musica-bucle.ogg`, con `.mp3` de respaldo) que empieza con la
primera tecla o toque, porque los navegadores no dejan que suene nada antes. `musica/generar-musica.sh` tiene el
comando de FFmpeg con el que la hice, por si quiero cambiar notas o tempo.

## Servidor: ranking, cuentas y analítica

El juego está en Vercel y los datos en Upstash Redis, los dos con el plan gratuito. Lo de `api/` son funciones
de Vercel en Node, sin dependencias.

### Ranking mundial

`api/ranking.js` guarda los 200 mejores de cada ranking y devuelve el top 10. Hay cuatro rankings:
`bitexe:ranking:m1` y `:m2` (normal, uno por mundo) y `:s1` y `:s2` (supervivencia). Si el servidor no está
configurado o abres el juego con doble clic, se usa el ranking guardado en el navegador.

Para activarlo:
1. En Vercel: el proyecto > **Storage** > **Create** > **Upstash for Redis** (plan gratuito) y conectarlo al proyecto.
   Eso crea solo las variables `KV_REST_API_URL` y `KV_REST_API_TOKEN`.
2. **Deployments** > **Redeploy**, porque las variables nuevas solo llegan con un despliegue nuevo.
3. Comprobar que `https://bit-exe.vercel.app/api/ranking` responde `{"top":[]}`.

Para que no metan puntuaciones falsas, el servidor limpia los nombres (máximo 10 caracteres), solo acepta puntos
hasta 400.000 y múltiplos de 5, comprueba que el nivel existe en ese mundo y deja una puntuación cada 20 s por IP.
Si cambio los puntos en `configuracion.js`, tengo que revisar `MAX_PUNTOS` en `api/ranking.js`.

### Cuentas con Google

Son opcionales: sin cuenta todo se guarda en el navegador. Con cuenta, el nivel desbloqueado, las estrellas,
los récords, las skins y los logros se guardan en Upstash y se recuperan desde cualquier dispositivo.

- Para activarlas hay que crear un ID de cliente en Google Cloud (Google Auth Platform > Clientes > Aplicación web,
  con el origen autorizado `https://bit-exe.vercel.app`), añadirlo en Vercel > Settings > Environment Variables
  como `GOOGLE_CLIENT_ID` y volver a desplegar. Hasta entonces el botón CUENTA no sale.
- El servidor comprueba el token con Google. Al guardar, el progreso solo puede mejorar (nivel máximo, estrellas,
  mejor tiempo), así que nunca se pierde nada. Las skins de la cuenta solo las añade el servidor, al canjear un
  código o yo a mano, para que nadie se pueda dar una skin exclusiva.
- El jugador puede cerrar sesión o borrar su cuenta desde el propio juego, y el panel explica qué se guarda.
- Mientras no has entrado, el botón CUENTA del menú se queda resaltado en dorado.

### Analítica y compartir

`index.html` carga Vercel Web Analytics (se activa en Vercel > el proyecto > **Analytics** > **Enable**). Ahí veo
las visitas, los países y de dónde llega la gente. Los eventos del juego (`partida_empezada`, `nivel_superado`,
`sin_bateria`, `juego_completado`, `compartir`...) salen en la pestaña Events si el plan los incluye.

Al acabar una partida, el botón COMPARTIR abre el menú de compartir del móvil (en el PC copia el enlace).

## App instalable y publicar cambios

En el móvil (Chrome o Android) sale INSTALAR LA APP en el menú y en iPhone una nota que explica cómo añadirlo a la
pantalla de inicio. Instalado se abre a pantalla completa, en horizontal y funciona sin conexión.

Al publicar una versión hay que tener en cuenta que el móvil enseña primero la versión que tiene guardada y descarga
la nueva por detrás. Cuando la detecta, sale el aviso NUEVA VERSIÓN · TOCA PARA ACTUALIZAR. Por eso:
- Cada vez que cambio bastantes cosas, subo `VERSION` en `sw.js` (por ejemplo de `bitexe-v21` a `bitexe-v22`).
- Si añado un archivo nuevo, lo meto también en la lista `ARCHIVOS` de `sw.js`.
