# Landing / web de Nuvads · Plan

Plan en construcción. Acá se anota lo que se va acordando con el usuario para la landing de Nuvads.

## Paso en curso

Cuarta versión de la landing hecha. El usuario la vio y la aprobó con un ajuste en la apertura,
ya aplicado (ver "Lo que pidió el usuario"). Quedan abiertas las decisiones de "Pendiente". Las imágenes pasaron dos filtros a ciegas, y la página,
dos rondas de agentes adversariales (Opus, y Astra desde Codex con la suscripción del usuario), además de una
revisión de Astra de los textos, de los videos y del código.

## Dónde vive y cómo se mira

- La web tiene su propio repo, `nuvads-web` (en esta máquina, `/var/www/html/nuvads-web`), separado del de la app,
  `nuvads`. El usuario aprobó separarla (28/11/2026) para que Cloudflare vea solo la web y cada lado se publique por
  su cuenta. Nació en `web-landing/` del repo de la app, aislada del resto (el usuario, 26/11/2026); sus commits se
  trajeron con el historial y conservan los mensajes de entonces, que nombran esas rutas.
- `public/` es lo que se publica: `index.html`, `css/landing.css`, `js/landing.js`, `assets/img/` y
  `assets/video/`. Fuera de `public/` va lo que no se sirve, como este plan, para que no quede a la vista en la web.
  Esta división la eligió la sesión.
- Se abre con `public/index.html` en el navegador.
- El panel de la app de Claude no carga los estilos de un archivo local, y oculto no corre las animaciones. Para
  verla ahí hace falta servir la carpeta.
- `Makefile` (lo pidió el usuario, 27/11/2026: «un Makefile adentro con un make up y make down»): `make up` sirve
  `public/` con `python3 -m http.server` en segundo plano y `make down` la baja. El proceso se anota en
  `/tmp/nuvads-landing-<puerto>.pid` y su salida en `/tmp/nuvads-landing-<puerto>.log`.
- El puerto por defecto, 37887 en 127.0.0.1, lo eligió la sesión y el usuario no lo aprobó; se cambia con
  `make up PORT=9000` (y el mismo `PORT` en `make down`). No hay dominio definido.
- El botón "Colores", fijo abajo a la derecha. El usuario pidió «un selector abajo a la derecha que me permita
  variar distintos tonos de oscuro (y si querés otras opciones de colores bienvenidas, pero al menos 5 o 6
  propuestas de oscuro)»: tiene 8 fondos oscuros (Tinta, Carbón, Medianoche, Petróleo, Ciruela, Bosque, Espresso,
  Pizarra) y 5 acentos (el del logo, Rosa, Coral, Violeta, Menta). La sesión le sumó, sin que él lo pidiera, los
  botones de precio en modo lista de espera o en modo pago, y que el fondo y el acento elegidos queden guardados en
  el navegador (`localStorage`). Es una herramienta de revisión: se saca antes de publicar la página.
- `?still` muestra la página armada, sin entradas ni nada que avance solo: sirve para capturarla entera.

## Publicación y lista de espera

- Acordado con el usuario (28/11/2026): Cloudflare, con el DNS de `nuvads.ai` en Cloudflare y la web en
  `nuvads.ai` («dominio principal nuvads.ai»; `www` solo para que no falle, «no estamos más en los 90»). El dominio
  está registrado en Porkbun, con los nameservers de Cloudflare.
- Es un Worker, `nuvads-web`, en la cuenta de Cloudflare de Nuvads; `wrangler.jsonc` es su configuración. Sirve
  `public/` tal como está y el código de `src/index.js` atiende la lista de espera. Cloudflare lo publica solo con
  cada push a master del repo de GitHub, que conectó el usuario desde el panel (con acceso solo a `nuvads-web`).
- Se ve en `https://nuvads.ai/` y también en `https://nuvads-web.nuvads.workers.dev/`. Los dos dominios del Worker
  están en `wrangler.jsonc`. `www.nuvads.ai` lleva a `nuvads.ai` con una regla de redirección (301) de la zona,
  creada por la API de Cloudflare, y la zona tiene encendido "Always Use HTTPS".
- La lista de espera, por ahora, solo guarda los mails (el usuario, 28/11/2026: «solo guardarlos»). Los dos
  formularios mandan el mail a `POST /api/waitlist`; el Worker lo guarda en la tabla `waitlist_emails` de la base
  D1 `nuvads-web`, en minúsculas y una sola vez por mail, con su fecha de alta. La tabla está en
  `migrations/0001_create_waitlist_emails.sql` y se creó por la API de Cloudflare, no con Wrangler. Los mails se
  ven en el panel de Cloudflare, en D1.
- Contra los robots, cada formulario lleva un campo oculto (`website`): si llega completo, el Worker contesta que
  lo guardó sin guardar nada. Si entra basura igual, el siguiente paso es Turnstile.
- Eligió la sesión: Workers en lugar de Pages (lo que Cloudflare recomienda para un proyecto nuevo), los nombres
  `nuvads-web` del Worker y de la base, el subdominio de prueba `nuvads.workers.dev`, el nombre de la tabla, los
  textos que muestra el formulario al anotar y los logs del Worker encendidos.

## Páginas legales

- El usuario pidió (28/11/2026) términos y condiciones, privacidad y, si hacía falta, una página de empresa, como
  las de 100ads.ai, con enlaces chicos en el pie. La empresa es suya: FFST Digital Services LLC, de Wyoming.
- Propuso la sesión, pendiente de que el usuario lo apruebe: solo dos páginas, `public/terminos.html` y
  `public/privacidad.html` (Cloudflare las sirve como `/terminos` y `/privacidad`). La de empresa de 100ads es la
  ficha que piden los procesadores de pago; mientras Nuvads no venda, el nombre de la sociedad va en el pie y en el
  contacto de cada página.
- Los textos son propios, en "tú", y dicen solo lo que el sitio hace hoy: guarda el mail de la lista de espera y
  su fecha, en D1 en Estados Unidos (región ENAM); Cloudflare sirve el sitio y Google Fonts recibe la IP de quien
  lo visita; no hay cookies ni medición. Los términos cubren el sitio y la lista de espera, no la venta: precios,
  créditos, pagos y reembolsos se escriben antes de abrir, cuando estén decididos. Si se suma una herramienta de
  medición, un proveedor o un dato nuevo, se actualiza la política de privacidad.
- El pie suma el nombre de la sociedad y los enlaces chicos a las dos páginas. Debajo de los formularios no va
  ningún aviso de privacidad: el usuario lo pidió sacar (28/11/2026: «no estamos en la union europea»).
- Datos del usuario (28/11/2026): el nombre legal es «FFST Digital Services LLC»; el domicilio publicado es el de
  su agente registrado, que figura en el Operating Agreement (30 N Gould St, Ste N, Sheridan, WY 82801); el email
  de contacto es `nuvads.ai@gmail.com`.

## Cómo está armada

De arriba abajo:

1. Barra de arriba, de lado a lado: transparente al entrar, toma fondo y muestra el logo al bajar.
2. Apertura: el logo en una placa, con un brillo que lo recorre cada tanto, título, bajada y la lista de espera. A
   cada costado, de arriba abajo de toda la apertura, pasa una tira de publicaciones de las marcas de ejemplo:
   atenuada, con el 80 % del alto nítido y desvanecida arriba, abajo y hacia el centro (hasta 1560 px acompaña solo
   al título, y debajo de 1400 px no va). Debajo, el hilo: seis fuentes que se pueden elegir (una reseña de Google, un chat de
   WhatsApp, tu Instagram, un anuncio de tu competencia, una fecha especial y un audio tuyo), cada una con la marca de
   ejemplo de la que sale; la elegida muestra lo que Nuvads leyó, con la frase marcada, y el hilo la une con la
   publicación que salió de ahí. Avanza solo hasta que la persona elige una.
3. Te estudia: una mesa de lectura con las siete fuentes. Se ve cómo lee la elegida y lo que encuentra se suma a
   "lo que se lleva al cerebro".
4. El cerebro: el perfil Mi marca de la clínica, como una ficha de tarjetas de distinto tamaño (tu negocio, identidad
   visual con logo, colores y letras, tu público, lo que dicen tus clientes, tu manera de hablar, de qué hablas hoy),
   con una corrección que ocurre a la vista y, en la misma tarjeta, la publicación que propone después de la
   corrección. Al lado, las aclaraciones que se escriben solas.
5. Tu competencia: las cuatro cosas que busca en un competidor, lo que encontró en los tres y lo que el dueño puede
   hacer con eso, con la publicación que salió de ahí.
6. Crea: tres ideas con su origen y la publicación que salió de cada una (una reseña, una frase de los chats y una
   fecha especial), y el taller: una idea de Black Friday en imagen (cinco estilos), en carrusel de cinco imágenes,
   que se arrastra con el mouse o con las flechas, y en video de textos animados, con un botón para el sonido.
   Debajo, una franja con dos videos de historia en escenas en grande, cada uno con su botón de sonido.
7. Ejemplos: una pared de publicaciones de las seis marcas, cada una con su marca y de dónde salió.
8. Precio: tres planes que dicen "Precio por definir" y sus botones, que hoy llevan a la lista de espera. En modo
   pago muestran el importe y dicen "Comprar créditos".
9. Preguntas, cierre y un pie común: logo, la frase, los enlaces y la aclaración de que las marcas son de ejemplo.

## Las marcas de ejemplo y cómo se hicieron sus piezas

- Son seis, todas inventadas: Navia Clínica Dental (la protagonista del estudio, el cerebro y la competencia), Cauce
  (sistema de gestión de ventas), Mura Arquitectura, Lagos & Asociados (estudio contable), Sábila (cosmética natural)
  e Inés Roldán Nutrición. También son inventados los competidores de Navia (Sonrisa Plus, Dental Norte, Clínica
  Vértice) y todos los números.
- Cada marca tiene su kit: un logo, una paleta y dos letras. Los logos están en `public/assets/img/brands/`
  (el ícono de cada una y el logo completo de Navia).
- Las imágenes se hicieron como las hace la app: con la plantilla del prompt de `PieceImagePromptGenerator`, los
  estilos de `config/content.php` y el logo de la marca pasado como referencia a `FalImagesHelper`, en calidad alta.
- Las de Cauce son las piezas 36, 37 y 42 de Clienty que eligió el usuario, retocadas a partir de la original (como
  un retoque de la app): otro logo y otro nombre, sin "Wappbot" ni "Clienty", y en español neutro. Se sumaron la
  cuarta imagen del carrusel de Black Friday y su portada en otros cuatro estilos.
- Los tres videos se armaron con los mismos materiales que usa la app, pero a mano, fuera de su flujo: Sábila y
  Mura son historias en escenas (escenas de `minimax/h3-max-turbo`, títulos, cierre con logo; la tercera de Sábila es
  una foto del frasco con su etiqueta); Cauce es de textos animados (HTML y CSS sacado cuadro por cuadro). La música es de ElevenLabs por `ElevenLabsHelper`, con los estilos de
  `config/content.php`; los efectos de sonido son sintetizados, porque `generateSoundEffect` devolvió 422 (ver
  Pendiente).
- En la carpeta las imágenes quedan en WebP de 800 px y los videos comprimidos; los originales no están en el repo.

## Lo que decidió la sesión al construirla

El usuario pidió la landing hecha («Haceme la landing») y después que se iterara con agentes adversariales. No vio
estas decisiones antes. Se revisan con él.

- La técnica: HTML, CSS y JavaScript sueltos, sin Vue, sin librerías y sin paso de build. El stack autorizado del
  proyecto es Laravel y Vue; el usuario aprobó dónde vive la landing, no con qué se hace. Falta que lo apruebe.
- Las letras se piden a Google Fonts (Archivo, con su eje de ancho, Fraunces y Sora, esta solo para la muestra de
  letras de la marca de ejemplo). Es un servicio externo que nadie aprobó: frena el primer pintado y le pasa a
  Google la IP de cada visitante. La alternativa es servirlas desde la carpeta. Falta que el usuario decida.
- La parte de arriba: título grande centrado y, debajo, a todo el ancho, el hilo funcionando. La disposición con el
  título al costado se descartó («parece hecho por un nene»). Choca con "Lo que no va" de lo acordado, que nombra
  el título centrado con degradado: el título va centrado, sin degradado.
- Lo que la página dice del cobro, que nadie definió (`PRODUCT.md` deja abierto el precio y la forma de cobro):
  "Pagas por lo que creas", "Compras créditos y los usas cuando quieras", "ves cuántos créditos cuesta", "Quienes
  están en la lista de espera los ven primero", "Recibe el precio y la fecha de apertura", "Usuarios para tu equipo"
  y "Todos incluyen… todos los estilos". Se revisan con el usuario antes de publicar.
- Dos cosas de lo acordado que la página no cumple: "lo que se ve son las pantallas reales de la app" (están
  recreadas) y "publicaciones reales hechas con Nuvads" (las marcas son inventadas y sus piezas se hicieron con los
  materiales de la app, fuera de su flujo).
- El título: "Primero te estudia. Después crea tu contenido".
- El color de acento: sale del logo (celeste a azul) y marca lo que Nuvads leyó, dibuja el hilo y subraya la segunda
  letra. El resaltador amarillo de la tercera versión fue una decisión de la sesión y el usuario lo rechazó.
- La segunda letra: Fraunces en cursiva, solo en la apertura, en los títulos de los dos actos y en el cierre.
- Los nombres: Navia y Cauce los eligió la sesión (el usuario pidió cambiar "Alba" por «algo más profesional» y
  dejó dónde va la marca de gestión de ventas a criterio de la sesión, que la puso en lugar de Kora, la de
  software, para que no hubiera dos marcas de software). Se buscaron en la web esos dos nombres: de "Cauce" no
  apareció ningún sistema de ventas; de "Navia" apareció un "Odontocentro Navia" en un perfil de LinkedIn de
  Argentina, sin más datos. Los otros cuatro nombres no se buscaron.
- Las pantallas de la app que se ven (la mesa de lectura, Mi marca) están recreadas con las palabras de la app, no
  capturadas: las marcas inventadas no están cargadas en la base.
- Los tres planes, sus nombres y lo que incluye cada uno son de relleno: nadie decidió el precio ni cómo se
  empaqueta. En modo lista de espera dicen "Precio por definir"; en modo pago, los importes son ceros.
- El gasto de esta versión, estimado con los precios de `config/credits.php` (no quedó registrado en
  `provider_costs`): unos US$ 4,90 en fal, por 60 imágenes en calidad alta y 30 segundos de video, de los US$ 7 que
  autorizó el usuario; y unos US$ 0,12 en ElevenLabs, por 47 segundos de música, de los US$ 2 autorizados.
- Del selector se sacó el acento Lima: sobre oscuro se acerca al amarillo que el usuario rechazó.
- Se sacaron las miniaturas pegadas al título de la apertura y los acentos de color en dos títulos: los revisores
  marcaron que la apertura tenía demasiadas cosas moviéndose a la vez. Las miniaturas eran parte del punto 1 de la
  identidad acordada (publicaciones "dentro de los títulos"): ese punto queda cubierto por las tiras de los
  costados. Falta que el usuario lo vea.
- Se probó y se sacó un resplandor animado detrás del logo: lo acordado dice sin fondos animados ni brillos de
  fondo. El subrayado de la segunda letra va en un color liso, sin degradado, y el abanico del cierre queda quieto.
- En el código, los nombres van en inglés: las clases, los valores del selector (`midnight`, `forest`…), los
  archivos de imagen y de video, y `?still`. Los nombres de las secciones en la dirección (`#cerebro`, `#precio`)
  quedaron en español, porque los ve el visitante. Falta que el usuario lo confirme.
- Astra corre desde Codex con la suscripción del usuario, con el binario de la app de escritorio
  (`/usr/lib/chatgpt/resources/codex`): el `codex` de la terminal es viejo y rechaza el modelo.
- Para pasar los logos y las imágenes a retocar como referencia hubo que subirlos al bucket, a `landing-tmp/`.
  Esos 15 archivos ya se borraron.
- Los originales pagos (las imágenes en PNG, las escenas de video, la música y los archivos con que se armaron los
  videos, 104 MB) están en el repo de la app, en `storage/app/landing-originals/`, que git no guarda. Se quedaron
  ahí al separar la web porque los scripts que los generaron usan la app.
- El revisor de código del proyecto corrió sobre esta versión (26/11/2026), con 16 observaciones.
  - Aplicado: los nombres de código en inglés, los nombres de variables por lo que contienen, los errores que se
    descartaban sin dejar rastro, el bloque de estilos que volvía a definir reglas (quedó integrado en cada regla),
    el botón de sonido que describía un estado, y lo que el doc escribía como pedido del usuario sin serlo.
  - A medias: quedan algunas líneas del script que encadenan operaciones.
  - Esperan la decisión del usuario: la técnica sin Vue, Google Fonts, las frases sobre el cobro, las marcas
    inventadas frente a la regla de usar las de la base, y el botón de la lista de espera, que entonces no sumaba a
    nadie (ya guarda: ver "Publicación y lista de espera").

## Lo que pidió el usuario (26/11/2026)

- Que sea impactante y moderna, con una UI bien pulida y dinámica.
- Sin abrumar: hay landings con muchísimos efectos que marean, y ese efecto no se busca.
- Que tenga identidad y no sea slop: «Me interesa MUCHO que no se escupa una landing de esas que se ven a 5 cuadras
  que las hizo Claude por que son todas idénticas, eso es clave».
- Con fotos y movimientos secundarios, como los de las referencias: «te las pasé para algo».
- Del tamaño que deba ser: no se busca que sea corta.
- Todo queda preparado para cuando haya precio, también los botones.
- Sobre la primera versión (26/11/2026): más presencia del logo y de la marca; sacar la fila de fotos de personas y
  dejar las publicaciones sueltas, más variadas y llamativas; el bloque celeste del cierre «es un asco»; mostrar más
  que Nuvads te recuerda y tiene un cerebro con toda tu información («se podría hasta mostrar un perfil de mi marca
  editado ficticio»), cómo estudia tus cosas, los chats de WhatsApp y qué busca de tu competencia; más animaciones
  modernas; los cuadrados blancos que aparecen «son raros»; y mostrar el precio para dejarlo preparado.
- Sobre la tercera versión (26/11/2026): «Está mejor, pero aún le falta».
  - «El color oscuro + amarillo lo detesto». Un selector abajo a la derecha para variar tonos de oscuro, «al menos 5
    o 6 propuestas», y otras opciones de color si las hay.
  - El logo «está medio tirado en el aire»: que se vea «más "Woow!"», con un destaque y, si se puede, una animación.
  - El header «está muy apelotonado y con un look and feel muy IA».
  - El texto "Demostración · Alba Odontología · datos de ejemplo" estaba «tirado así nomás en el aire».
  - El hilo: clickeable también a la izquierda, más largo, con su Instagram o sus publicidades y alguna cosa más.
  - Las tiras de imágenes de los costados están bien pero tienen poco alto: expandirlas bastante.
  - El cerebro le gusta, pero lo ve «muy "TABLA"» y medio confuso.
  - El carrusel de "Cada idea te dice de dónde salió", de 5 imágenes, y que se pueda desplazar con el mouse.
  - Las imágenes de ejemplo, lo más importante: «estamos vendiendo contenido, y lo que mostramos es IN-SUBIBLE».
    Que se vean profesionales, «con logos inventados, con paleta de colores definida, como se verían en la
    realidad». No hacer todo de la clínica: sumar una marca de «sistema de gestión de ventas» (sin decir CRM) con
    sus piezas de Clienty 36, 37 y 42 reversionadas, sin su logo ni sus palabras. Recordar que hay fechas
    especiales.
  - Cambiar el nombre "Alba" por algo más profesional: «no le vendo esto a mi tía».
  - Uno o dos videos nuevos, hechos con minimax, «algo profesional, con sonido, con los textos y efectos y con el
    logo de cierre como vendemos».
  - El footer «está totalmente roto con un logo gigante».
  - Usar agentes adversariales que vean estas cosas antes que él.
- Sobre la cuarta versión (26/11/2026): «ME ENCANTA». Un ajuste en la apertura: quedó demasiado cargada con dos
  filas de imágenes a cada costado. Dejar una sola, con el sombreado de antes y más aire en el medio; el alto
  visible, «el 80 masomenos». El detalle lo dejó a criterio de la sesión.

## Referencias

Landings que le agradan al usuario. No hace falta copiarlas: son estilos dinámicos y modernos, pero navegables y
claros.

- https://www.100ads.ai/
- https://gettakecontrol.app/en/
- https://savetoshelf.com/

Lo que se ve en cada una, recorridas a 1280 px el 26/11/2026. Es lo observado, no lo acordado para Nuvads.

100ads (fondo blanco, títulos en Hanken Grotesk gruesa con una parte en cursiva Instrument Serif, botón rojo):

- Detrás de la parte de arriba giran muy lento tres anillos enormes con unas cien miniaturas de anuncios, que asoman
  por los bordes; cada miniatura se mantiene derecha y se balancea apenas.
- Miniaturas de anuncios metidas dentro del título, entre dos palabras.
- A la derecha del título, un video del producto por dentro, que arranca solo y sin sonido ("Tocá para escuchar").
- Una galería de anuncios terminados, en tarjetas, con videos que se reproducen al tocarlos.
- Cada sección aparece suave al llegar a ella.

TakeControl (fondo gris cálido, letra Figtree, botones negros, barra de arriba flotante):

- Arriba, el teléfono con la app quieto en el centro y un anillo de tarjetas que gira alrededor y pasa por la
  pantalla; el título se desvanece al bajar.
- Tarjetas grandes con fotos de gente en situaciones reales (una mujer hablándole al teléfono, dos personas en la
  montaña, una mano escaneando un ticket), con piezas de la app flotando encima.
- Tarjetas con mini pantallas de la app sobre un fondo de puntos o de cuadrícula.
- Cada texto de tarjeta abre con una frase en negro y sigue en gris.
- "Inside the app": una lista de pestañas que avanza sola, con una línea de progreso, y el teléfono cambia de pantalla.
- Una grilla chica de ícono y dos líneas para el resto de las funciones, y una tabla que la compara con otra app.

Shelf (fondo blanco roto, letra Switzer, verde como acento, lista de espera arriba y al final):

- Una palabra del título se resalta sola, como con un marcador.
- Debajo, la app simulada: la búsqueda se escribe sola y se abren los resultados.
- "You save all over the place": doce etiquetas con los lugares donde se guarda (Instagram, YouTube, PDF, nota de
  voz) caen y se amontonan como objetos, y después bajan por una línea a "un solo lugar".
- Tres pasos, cada uno con un dibujo chico que se mueve en bucle.
- Sin fotos.

## Acordado

- Como 100ads.ai: la plataforma no se usa sin pagar. Es una variable clave: no se prueba sin pagar (26/11/2026).
- Por ahora la landing lleva una lista de espera (26/11/2026).
- Se deja diseñada para cuando haya precio y gateway de pago (26/11/2026).
- A quién le habla (26/11/2026): amplio, porque Nuvads no está anichado de entrada.
  - Público principal: gente con negocios o emprendimientos que no sabe, no quiere o no puede promocionar seguido y
    mantener activas sus redes. No es el comerciante de barrio: «No quiero apuntar a doña rosa, ni a roberto, es una
    persona más profesional pero que le cuestan las redes».
  - Nicho a explorar: agencias que tienen el compromiso de subir cierta cantidad de contenido a las redes de sus
    clientes. La agencia no va como marca inventada: no se le apunta para que haga su propio contenido, sino el de
    sus clientes.
- Los mensajes hacen foco en todo lo que Nuvads ofrece (26/11/2026):
  - La exploración completa de la marca: sus redes, sus mensajes, su información, sus logos, colores y tipografías,
    y el análisis de toda su competencia.
  - Después, todo lo generativo: la resolución del contenido, con imágenes, carruseles y videos.
- La promesa central (26/11/2026): Nuvads conoce a fondo tu marca y tu competencia, y con eso crea tu contenido. La
  landing se arma en esos dos actos: primero te conoce, después crea.
- La landing aclara todo lo que Nuvads explora, lo propio y lo ajeno (26/11/2026). De la competencia se aclara qué
  se busca en sus páginas, sus redes y sus publicidades de Meta.
- El primer acto se muestra en dos bloques, "tu marca" y "tu competencia", cada uno con qué lee y qué queda sabiendo
  (26/11/2026).
- El segundo acto se muestra en tres bloques: de dónde salen las ideas, qué hace con cada una y cómo queda como tú
  quieres (26/11/2026).
- Las secciones, en este orden (26/11/2026):
  1. Apertura: la promesa, el botón y el producto a la vista.
  2. Te conoce: tu marca y tu competencia.
  3. Crea: de dónde salen las ideas, qué hace con cada una, cómo queda como tú quieres.
  4. Ejemplos: publicaciones reales hechas con Nuvads.
  5. Precio: por ahora, la lista de espera.
  6. Preguntas frecuentes.
  7. Cierre: la promesa otra vez, con el botón.
- Sin amarillo (26/11/2026): «El color oscuro + amarillo lo detesto».
- Cómo se ve (26/11/2026): fondo oscuro pero no tan oscuro, partiendo de un gris azulado profundo, con la letra
  Archivo y el azul de la app. El tono exacto se ajusta al ver el boceto. Riesgo que marcó la sesión: gris azulado
  oscuro con botón azul es la receta de las landings que se ven todas iguales, así que el tono se elige viendo
  opciones y no se da por hecho.
- La identidad (26/11/2026; lo propuso la sesión, el usuario: «Dale»). Sale del material propio de Nuvads, no de
  adornos, como en las tres referencias:
  1. La página se construye con publicaciones: las imágenes, carruseles y videos de las marcas inventadas son el
     color y la textura de la landing, en el fondo, dentro de los títulos y en movimiento.
  2. Fotos de negocios de verdad, en su lugar de trabajo, con piezas de Nuvads flotando encima.
  3. Un gesto propio que se repite: el hilo que va de algo que Nuvads leyó del negocio (una reseña, un posteo) a la
     publicación terminada.
  4. Una voz en los títulos: frases cortas y con postura, y una segunda letra para resaltar, que se suma a Archivo.
- Lo que no va: fondo azul oscuro con brillos, título centrado con degradado, tres columnas de íconos, tarjetas de
  vidrio y todo apareciendo de abajo hacia arriba.
- La sección Precio queda diseñada con su botón de pago; hoy ese lugar lo ocupa la lista de espera (26/11/2026).
- La idea general, propuesta por la sesión (el usuario: «masomenos de acuerdo»): la landing es la demostración. Como
  no se prueba sin pagar, el visitante ve a Nuvads trabajar con una marca inventada; lo que se ve son las pantallas
  reales de la app.
- Las marcas y los contenidos que muestra la landing son inventados, no reales (26/11/2026): «hay que inventar
  contenidos y marcas no reales para la landing». Son seis, para que haya variedad:
  - Una clínica dental, la protagonista: tiene Instagram, reseñas de Google, chats con pacientes y otras clínicas
    compitiendo en su zona.
  - Una empresa de software: sin local ni reseñas de Google.
  - Un sistema de gestión de ventas, con las piezas de Clienty reversionadas (26/11/2026). Dónde va lo dejó a
    criterio de la sesión: «Donde te parezca, pero es fundamental que entonces las imágenes que aparecen primero
    estén buenísimas».
  - Un estudio de arquitectura: vive de la imagen.
  - Un estudio contable: el más serio; su contenido es de explicar.
  - Una marca de productos físicos con tienda online, por ejemplo de cosmética: la única que vende productos y no
    servicios.
  - Una nutricionista: una sola persona que es su propia marca.
- El movimiento se limita a mostrar el producto trabajando (26/11/2026). Lo propuso la sesión y el usuario lo dejó a
  su criterio: «si te parece bien está ok, usá bien tu criterio».
  - Se mueve lo que explica algo: una marca siendo explorada, una idea convirtiéndose en publicación, un carrusel que
    avanza, un video que se reproduce.
  - Cada sección aparece suave al llegar a ella, una sola vez.
  - No se mueve nada decorativo: sin fondos animados, sin elementos que siguen al cursor, sin la página desplazándose
    a distinta velocidad que el contenido.

## Lo que explora Nuvads hoy

Inventario sacado de los docs del cerebro y de la competencia, para saber qué tiene que aclarar la landing.

Lo propio, la marca. Qué lee:

- Sitio web: sus páginas, y de ahí el logo, los colores y las letras.
- Instagram: los últimos posteos, con sus imágenes, lo que se dice en los reels, los me gusta y los comentarios.
- Anuncios de Meta: los anuncios de la marca, con lo que se dice en sus videos y cuántos días llevan corriendo.
- Reseñas de Google: lo que elogian y de qué se quejan los clientes, y cómo cambia con el tiempo.
- Conversaciones de WhatsApp: lo que preguntan los clientes y lo que les frena la compra.
- Audio: el dueño cuenta su negocio hablando.
- Fotos y documentos que sube el dueño.

Lo propio, la marca. Qué queda sabiendo (las secciones de Mi marca):

- Tu negocio: quién eres y lo que vendes.
- Tu público: quiénes te compran.
- Lo que dicen tus clientes: qué valoran, de qué se quejan, qué preguntan.
- De qué hablas hoy y qué publicaciones te funcionan mejor.
- Tu manera de hablar: tus palabras, tu trato, lo que nunca dices.
- Identidad visual: logos, colores y letras.

Lo ajeno, la competencia. Qué lee de cada competidor:

- Sitio web: sus páginas, para saber qué vende, a qué precio y con qué promociones, y cómo se presenta.
- Instagram: sus últimos posteos, con sus imágenes, lo que se dice en sus reels, los me gusta y los comentarios.
- Anuncios de Meta: sus publicidades, con lo que se dice en sus videos y cuántos días llevan corriendo, que es la
  señal de cuáles le funcionan.
- Reseñas de Google: lo que elogian y de qué se quejan sus clientes, su puntaje, y cuánto y qué tan rápido responde.

Lo ajeno, la competencia. Qué queda sabiendo:

- De cada competidor: qué vende (con precios y promociones), qué dice que lo hace distinto, a quién le habla, cómo
  comunica, qué le funciona y dónde falla.
- De todos juntos, cruzados con la marca: qué les funciona, dónde fallan y qué puede hacer la marca con eso.

## Lo que genera Nuvads hoy

Inventario sacado de los docs de Crear y de videos, para saber qué tiene que aclarar la landing.

De dónde salen las ideas:

- De lo que Nuvads sabe del negocio, por temas: Reseñas de clientes, Consejo útil, Mitos y verdades, Glosario del
  rubro, Cómo es comprarte, Ventajas del negocio, Historia del negocio, Cliente ideal, Preguntas frecuentes, Dudas
  antes de comprarte, Datos del negocio, Casos de clientes, Posteo que funcionó, Lo que vendes, Queja resuelta y Tu
  equipo, según tus clientes.
- De las fechas especiales del país de la marca que se vienen en los próximos 30 días.
- De un posteo o un anuncio que funcionó, propio o de la competencia: "Ideas como este posteo".
- De lo que quiera el dueño: Mi propia idea, con sus palabras y sus imágenes de referencia.

Qué hace con una idea:

- Una sola imagen o un carrusel, vertical o cuadrado, con lo que dice cada imagen y el texto del posteo ya escritos.
- Un video vertical, de dos tipos: Textos animados (frases y gráficos en movimiento, para leer) e Historia en escenas
  (una situación que pasa de principio a fin, con sonido).

Cómo queda como el dueño quiere:

- El estilo: 21 para las imágenes y 11 para Historia en escenas (ilustración plana, 3D, papel recortado, collage,
  cómic, acuarela, neón, foto generada y más), o uno escrito por él.
- Los colores: los de su marca, los que elija Nuvads u otros. El logo y las letras de su marca.
- La calidad: media para probar, alta para publicar, máxima.
- Cambia lo que quiera: el texto de cada imagen, un retoque sobre una imagen, otra versión, cuál versión va en la
  publicación. En un video revisa el guion antes de generarlo y pide correcciones después.
- Todo lo hecho queda en Biblioteca.

## Pendiente

- Que el usuario revise la cuarta versión y lo que decidió la sesión al construirla: cómo se ve cada sección, los
  nombres y los contenidos de las marcas, los dos videos y la segunda letra.
- Que elija el fondo y el acento con el selector; después se saca el selector.
- Que apruebe la técnica (sin Vue) y decida si las letras siguen viniendo de Google Fonts.
- Las fotos de negocios del punto 2 de la identidad: la landing no tiene fotos de negocios con piezas flotando.
  Falta que el usuario decida si vuelven.
- `ElevenLabsHelper::generateSoundEffect` devolvió 422 al llamarlo desde tinker: la API no acepta el formato
  `mp3_48000_192` en ese pedido. No se tocó: el helper lo está cambiando otra sesión.
- Dónde se guardan los originales pagos, que hoy están en una carpeta temporal.
- Nadie escuchó los videos: el nivel de la música y de los efectos se ajustó midiendo, no oyendo.

Lo que `PRODUCT.md` deja abierto y la landing necesita:

- El precio y la forma de cobro: sin definir.
- El logo es provisorio.
