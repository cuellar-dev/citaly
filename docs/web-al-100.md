# Citaly al 100 % — todo lo programable que falta

**Creado el 02-12-2026.** Copia idéntica en el backend: `backend-citaly-main/Doc/WEB_AL_100.md` (la que ve Erdwin). Si cambias una, copia el archivo entero a la otra.

## Para qué sirve este documento

1. **La lista completa** de lo que se puede programar (front y backend) para que la web esté al 100 %. Cada punto dice **dónde** está, **qué problema** hay y **cómo se arregla**, con la **fecha** en que se apuntó. Cuando se hace, se marca ✅ con la fecha.
2. **El historial de cambios del backend.** Desde el 02-12-2026, **cada vez que se toque el backend** (código, rutas, migraciones, pruebas, scripts) se escribe aquí una entrada en «Historial de cambios», arriba del todo, con la fecha, qué pasaba, qué se hizo, los archivos, la rama o PR y cómo se comprobó. Está escrito para leerlo sin IA y sin que nadie lo explique.

**Fuera de esta lista** (no es código o depende de cuentas de terceros): alojamiento y dominio, correo con Resend, Turnstile, Cloudinary de producción, la licencia de la fuente Merchant Copy, aplicar migraciones en Neon y fusionar PR. Se nombran al final para no olvidarlos.

Leyenda: ✅ hecho · ⬜ pendiente · 🟡 a medias. **F** = front, **B** = backend.

---

## Resumen (02-12-2026)

| Grupo | Qué es | Estado |
|---|---|---|
| A. Datos reales | Que con backend nada salga de la demo ni sea inventado | **6 de 10 hechos** (02-12-2026) |
| B. Antes de abrir | Baratos y necesarios: errores, robots, CI, red lenta | 1 de 6 |
| C. Backend que falta | Moderación, push, seguridad pequeña | 0 de 7 |
| D. Calidad y accesibilidad | Lectores de pantalla, tamaños, pruebas | 0 de 7 |
| E. Producto | Carta, apartados por tipo de local | 0 de 4 |

---

## A. Datos reales: con backend, nada inventado ni de la demo

| # | Dónde | Problema | Solución | Estado |
|---|---|---|---|---|
| A1 | F `src/services/locales.js` | `mezclar()` rellenaba con la demo lo que el servidor no traía: un local real salía con **opiniones inventadas**, fotos, descripción, mesas y servicios de ejemplo. (02-12-2026) | Quitar `mezclar()`: manda solo el servidor. Un hueco se ve con el estado vacío que ya existe («Aún nadie ha opinado»). | ✅ 02-12-2026 |
| A2 | F `src/pages/Busqueda.jsx` + B nueva ruta | La búsqueda solo miraba la demo y las fichas ya abiertas: **un local nuevo no salía** hasta que alguien abría su ficha. (02-12-2026) | B: `GET /api/descubre/buscar` (texto, categoría, zona). F: Búsqueda pide los resultados al servidor y las filas de abajo al feed. | ✅ 02-12-2026 |
| A3 | F `src/components/DetalleLocal/LocalesCercanos.jsx` | «Cerca de aquí» solo enseñaba locales de la demo o ya vistos. (02-12-2026) | `GET /api/descubre/buscar?lat=&lng=&excluir=`: el servidor los da ordenados por cercanía. | ✅ 02-12-2026 |
| A4 | F `src/components/Perfil/DatosPerfil.jsx` | Los favoritos del perfil que no se habían visto en esa visita (otro móvil, local nuevo) no salían. (02-12-2026) | `GET /api/descubre/buscar?ids=`: una sola petición con los que faltan. | ✅ 02-12-2026 |
| A5 | F `src/components/Ayuda/FormContacto.jsx` + B | El formulario «Escríbenos» guardaba el mensaje en el móvil y **no llegaba a nadie**. (02-12-2026) | B: `POST /api/contacto` y tabla `contacto_mensajes` (019). F: lo manda al servidor, con trampa para robots. | ✅ 02-12-2026 |
| A6 | F `src/pages/SeccionDescubre.jsx` | El «+» de una fila de Descubre buscaba los locales en la demo: con backend la lista salía vacía o corta. (02-12-2026) | Los resúmenes del feed se guardan (`recordarResumenes`) y `getAllLocales` los incluye. | ✅ 02-12-2026 |
| A7 | F `src/pages/NuevoLocal.jsx:188` + B | «Ya existe un local con ese nombre» se comprueba contra los locales que el móvil conoce, no contra todos. (02-12-2026) | B: al crear (`POST /api/local`), si hay otro aprobado con el mismo nombre en el mismo municipio, avisar (409 `NOMBRE_REPETIDO` o un aviso en la respuesta). F: enseñar ese aviso. | ⬜ |
| A8 | F `src/utils/citasVista.js:119` y `MisCitas/ResumenCliente.jsx`, `SuscripcionesCliente.jsx` | Mis citas toma WhatsApp, teléfono y dirección de `getLocalById`, que solo tiene las fichas abiertas en esa visita. Con backend, una cita de un local no abierto sale **sin botones de contacto**. (02-12-2026) | Que `GET /api/citas` (Mis citas) traiga `local_telefono`, `local_whatsapp` y `local_direccion` junto a `local_nombre`, y usarlos en `citasVista`. | ⬜ |
| A9 | F `src/pages/Favoritos.jsx:50` | Los favoritos no vistos se piden **uno a uno** (`cargarLocal` por id): con 20 favoritos, 40 peticiones (ficha + opiniones) en la red de Cuba. (02-12-2026) | Usar `GET /api/descubre/buscar?ids=` (una petición) y guardar con `recordarResumenes`; `estadoApertura` ya funciona con el resumen (trae horario y días). | ⬜ |
| A10 | F `src/pages/Equipo.jsx` + B | Los mensajes de contacto se guardan pero **nadie los puede leer** sin entrar a la base. (02-12-2026) | B: `GET /api/admin/contacto` y `PATCH /api/admin/contacto/:id` (estado `leido` / `respondido`), con el mismo portero del panel (código, auditoría). F: pestaña «Mensajes» en `/equipo`. | ⬜ |

## B. Antes de abrir (baratos)

| # | Dónde | Problema | Solución | Estado |
|---|---|---|---|---|
| B1 | F `ErrorPagina` + `main.jsx` + B | No hay captura de errores: si algo explota en el móvil de un cliente, nadie se entera. (02-12-2026) | B: `POST /api/errores` (tabla con mensaje, pila recortada, ruta, versión, `requestId`; límite de ritmo). F: escuchar `error` y `unhandledrejection` y mandar desde `ErrorPagina`, sin datos personales. | ⬜ |
| B2 | F opiniones + B `OpinionesService` | La trampa para robots está en el registro, el alta de local y (desde hoy) el contacto, pero **no en opiniones**. (02-12-2026) | Campo `web` oculto en el formulario de opinión; el servidor responde bien y no guarda si llega relleno (igual que `ContactoService`). | ⬜ |
| B3 | F `.github/workflows/pages.yml`, `eslint.config.js` | La CI del front solo hace el build. Además `npx eslint .` desde la raíz da cientos de errores de `video/` y `Claude outputs/`. (02-12-2026) | Añadir `video` y `Claude outputs` a `globalIgnores`; añadir `npm run lint` y `npx vitest run` antes del build. | ⬜ |
| B4 | F `src/services/api.js:22`, `Descubre.jsx` | La portada espera hasta **20 s** al feed y no guarda el último: con la red de Cuba es lo que más se nota. (02-12-2026) | Guardar el último feed en `localStorage` y pintarlo al instante; pedir el nuevo detrás. Espera corta (6–8 s) solo para el feed. | ⬜ |
| B5 | B `Models/LocalesModel.js:79` | `GET /api/local?name=` usa `ILIKE '%texto%'` sin escapar `%` y `_`: escribir `%` lo encuentra todo. (02-12-2026) | Escapar como en `DescubreModel.buscarResumen`, o retirar ese filtro ahora que existe `/api/descubre/buscar`. | ⬜ |
| B6 | B `Tests/pendientes015.test.js` | La prueba de «Avísame cuando abra» fallaba los martes (dependía del día). | Arreglada en `main` (`ac3aa1e`). | ✅ 02-12-2026 |

## C. Backend que falta (sin contar terceros)

| # | Dónde | Problema | Solución | Estado |
|---|---|---|---|---|
| C1 | B `AdminService` + F `/equipo` | Las opiniones reportadas no las revisa nadie: no hay cola de moderación. (02-12-2026) | Cola de opiniones reportadas en el panel del equipo: ver, mantener u ocultar con motivo, con auditoría. | ⬜ |
| C2 | B + F `/equipo` | Las categorías solo se cambian por SQL. (02-12-2026) | CRUD de categorías para superadmin (nombre, modo, `en_feed`), con auditoría. | ⬜ |
| C3 | B + F service worker | Los avisos solo se ven con la app abierta: no hay notificaciones push. (02-12-2026) | Web Push con claves VAPID propias (no necesita terceros): tabla de suscripciones, envío al crear la notificación, permiso en el front. | ⬜ |
| C4 | B `Middlewares/limiteRitmo.middleware.js` | Los límites de ritmo viven en memoria: con dos servidores cada uno cuenta aparte. (02-12-2026) | Solo si se despliega más de una instancia: guardar los contadores en la base o en Redis. | ⬜ |
| C5 | B + hosting | Un enlace a `/local/:id` en WhatsApp sale con la foto y el título genéricos de Citaly. (02-12-2026) | Que el servidor rellene `og:title`, `og:image` y `og:description` del local al servir `/local/:id`. | ⬜ |
| C6 | B | Sin alertas cuando el servidor da errores 5xx. (02-12-2026) | Con el hosting: aviso (correo o Telegram) si hay más de N errores 5xx en 5 minutos; los logs ya llevan `requestId`. | ⬜ |
| C7 | B | Descubre: el ranking no se ha probado con uso real. (02-12-2026) | Revisar tras las primeras semanas con datos de `impresiones` y ajustar pesos. | ⬜ |

## D. Calidad y accesibilidad

| # | Dónde | Problema | Solución | Estado |
|---|---|---|---|---|
| D1 | F `TarjetaLocal`, `TarjetaLocalCompacta`, `HeroeLocal`, `CarruselHeroe`, `TarjetaFavorito` | El lector de pantalla solo dice «Ver X» y se salta el resto de la tarjeta (11 `aria-label="Ver …"`). (02-12-2026) | Enlace estirado: el `<Link>` solo en el nombre, con `::after { inset: 0 }` cubriendo la tarjeta. | ⬜ |
| D2 | F CSS | 26 reglas con texto de 10 px y 80 entre 10 y 11 px: se lee mal en móviles pequeños. (02-12-2026) | Subir a 12 px como mínimo (11 solo en etiquetas en mayúsculas). | ⬜ |
| D3 | F tema claro | Contraste del tema claro sin comprobar. (02-12-2026) | Pasar las combinaciones de color por un comprobador (4,5:1 texto, 3:1 iconos). | ⬜ |
| D4 | F | Sin probar con TalkBack (Android). (02-12-2026) | Recorrer reservar, Mis citas y Mi Negocio con TalkBack y arreglar lo que salga. | ⬜ |
| D5 | F `src/plano/` | Faltan pruebas de `validarPlano`, mesas por capacidad y juntas. (02-12-2026) | Pruebas unitarias con vitest. | ⬜ |
| D6 | F `src/index.css:28` | La fuente Merchant Copy va en TTF (más pesada que WOFF2). (02-12-2026) | Pasarla a WOFF2 (la licencia es aparte: ver «Fuera de esta lista»). | ⬜ |
| D7 | F `docs/paginas.txt` | Parado desde el 31-08: despista. (02-12-2026) | Ponerlo al día o borrarlo. | ⬜ |

## E. Producto (no bloquea la V1)

| # | Dónde | Problema | Solución | Estado |
|---|---|---|---|---|
| E1 | F + B | Los restaurantes no tienen **carta**. Es lo más visible que les falta. (02-12-2026) | Tabla `local_secciones (local_id, tipo, orden, visible, datos JSONB)`; carta con categorías, plato, foto, precio, marcas e interruptor «Se acabó hoy». | ⬜ |
| E2 | F + B | No se puede **reprogramar** una cita (hoy: cancelar y reservar otra). (02-12-2026) | Si se quiere: «Cambiar hora» del cliente reutilizando el flujo de «Proponer otra hora» al revés. | ⬜ |
| E3 | F + B | Apartados por tipo de local: aviso del día, corriente/planta, formas de pago, portafolio, horario de clases. (02-12-2026) | Sobre `local_secciones` (E1). Detalle en `docs/analisis-frontend-2026-11-25.md`, «Apartados para la ficha». | ⬜ |
| E4 | F `Busqueda.jsx` | La caja de búsqueda solo busca por nombre. (02-12-2026) | Si los usuarios lo piden: buscar también por servicio («corte», «uñas») en el servidor. | ⬜ |
| E5 | F + B | Los locales de trabajo visual (tatuajes, uñas, cejas…) no pueden **enseñar sus trabajos**. (04-12-2026) | **Catálogo** del local, en lluvia de ideas: botón fijo bien visible en la ficha; tipos de bloque (antes/después, estilo con texto, galería); el dueño lo ordena y lo diseña dentro de unos límites; al reservar, el cliente marca una foto como referencia (igual que al responder un mensaje en WhatsApp). Concreta el «portafolio» de E3. | 🟡 Fase 1 de la web hecha con datos de prueba (05-12-2026); falta 🛠️ backend (020) y Fase 2 |
| E6 | F + B | Idea para una V3 o posterior: **red social de trabajos**. (04-12-2026) | Un muro con los trabajos de todos los catálogos: seguir locales, guardar fotos, explorar por estilo y reservar desde la foto. Se construye sobre E5. | ⬜ |

## Fuera de esta lista (no es código, pero bloquea)

- Aplicar en Neon la **017, la 018 y la 019** (`pnpm migrate -- --estado` y `--confirmar`).
- Fusionar la PR #7 del backend (`nosotros/busqueda-contacto`, búsqueda y contacto).
- Hosting, dominio y reglas de SPA (`docs/pendientes-backend.md` §4).
- Resend (correo), Turnstile, Cloudinary de producción.
- Licencia comercial de Merchant Copy o cambiar de fuente.

---

## Historial de cambios

Del más nuevo al más viejo.

### 05-12-2026 · Catálogo de trabajos, Fase 1 en la web (solo front, datos de prueba) — el backend aún no se toca

**Qué pasaba.** Los locales de trabajo visual (tatuajes, uñas, cejas, pelo) no podían enseñar sus trabajos, y el cliente no tenía forma de decir «quiero esto» al reservar.

**Qué se hizo (solo web, sin commit todavía).** Todo el plan está en `docs/catalogo.md`:
- Página nueva `/local/:id/catalogo` con portada, galerías (6 disposiciones, 5 marcos), antes/después con línea deslizante, bloques de estilo y de proceso, y visor grande.
- El **esquema** del diseño (`src/utils/catalogo.js`): listas cerradas de opciones; lo que no está en la lista se descarta. Probado en `src/utils/catalogo.test.js` (HTML, colores raros, URLs ajenas y contraste del texto).
- Ficha del local: pestaña y sección «Trabajos». Descubre: insignia «N trabajos».
- «Lo quiero así»: la reserva de servicios lleva `?ref=<foto>`, enseña la foto citada como en WhatsApp, deja elegir otra del catálogo, y la cita la guarda. Sale en Mis citas y en la cita del panel del dueño.
- Datos de prueba en `src/data/trabajosDemo.js` (5 locales, cada uno con un ambiente). Panel «Probar diseño», solo en la demo, para cambiar ambiente, fondo, color, tipografía y cada bloque en vivo.

**🛠️ Lo que le toca al backend (pendiente):** migración `020Catalogo.sql` (tablas `catalogos`, `catalogo_bloques`, `catalogo_fotos`, `catalogo_denuncias`, `cita_referencias`), rutas del catálogo, y que `POST /api/citas/servicios` valide y guarde `referencias`. Detalle en `docs/catalogo.md` §3 y §5. **Hoy la web ya manda `referencias` y el servidor actual lo ignora sin fallar** (el controlador solo lee los campos que conoce).

**Cómo se comprobó.** `eslint src` sin errores; 91 pruebas pasan; recorrido en el navegador (modo demo, móvil): ficha → catálogo → «Lo quiero así» → reserva → Mis citas con la foto; panel de pruebas cambiando el ambiente.

### 02-12-2026 · Grupo A: búsqueda, cercanos, favoritos y contacto contra el servidor; fuera las opiniones inventadas

**Qué pasaba.** Con backend, varias pantallas seguían leyendo los datos de la demo:
- **La ficha de un local real** se rellenaba con la demo si el servidor no traía algo (opiniones, fotos, descripción, mesas, servicios). Si el backend se sembró con la demo, un local real enseñaba **opiniones inventadas**.
- **La búsqueda** buscaba entre la demo y las fichas abiertas en esa visita: un local nuevo **no salía** hasta que alguien abría su ficha.
- **«Cerca de aquí»**, **los favoritos del perfil** y **el «+» de las filas de Descubre** tenían el mismo problema.
- **El formulario «Escríbenos»** guardaba el mensaje en el móvil y no llegaba a nadie.

**Qué se hizo en el backend** (repo `erdwin123/backend-citaly`, rama **`nosotros/busqueda-contacto`**, sale de `main` en `7860db7`; commit `2f5b8e9`; **PR #7** https://github.com/erdwin123/backend-citaly/pull/7, abierta el 02-12-2026, pendiente de que Erdwin la revise y la fusione):

1. **Ruta nueva `GET /api/descubre/buscar`** (sin sesión, límite de ritmo `buscar`: 60 por minuto y por IP o cuenta). Parámetros, todos opcionales:
   - `q`: texto. Cada palabra tiene que estar en el **nombre** del local, sin importar tildes ni mayúsculas («cafe nandu» encuentra «Café Ñandú»). Hasta 80 letras y 6 palabras. `%` y `_` se buscan tal cual (no son comodines).
   - `categoria`: nombre exacto de la categoría («Barbería»).
   - `zona`: lo que va tras la última coma de la dirección («Vedado»), sin importar mayúsculas.
   - `ids`: lista separada por comas (hasta 100) para pedir esos locales (favoritos).
   - `excluir`: un id que no debe salir (la ficha que estás mirando).
   - `lat` y `lng`: ordena por cercanía a ese punto (los locales sin coordenadas, al final). Tienen que ir las dos.
   - `limite`: 1 a 50 (30 por defecto).
   - Sin `lat`/`lng`, ordena por nota y número de opiniones.
   - Responde `200 { data: { locales: [...] } }` con **la misma forma que el feed** (`id`, `nombre`, `categoria`, `foto`, `nota`, `lat`, `lng`, `dias`, `aceptaReservas`…). Solo locales públicos (activo, aprobado, completo y no oculto). A diferencia del feed, **incluye las categorías con `en_feed = false`**.
   - Errores: `400 VALIDATION_ERROR` si un parámetro no vale (límite fuera de 1–50, `lat` sin `lng`, coordenadas imposibles, más de 6 palabras o 80 letras, ids con caracteres raros o más de 100).
2. **Ruta nueva `POST /api/contacto`** (con o sin sesión, límite `contacto`: 5 cada 30 minutos). Cuerpo: `tipo` (`sugerencia`, `bien` o `queja`), `texto` (10 a 1000 letras, sin HTML), `correo` (opcional, formato válido, hasta 254), `local` (solo se guarda en las quejas, hasta 120) y `web` (**trampa para robots**: si llega relleno se responde igual, `201`, pero no se guarda nada). Responde `201 { data: { recibido: true } }`. Si hay sesión, guarda el id del usuario.
3. **Migración `019Contacto.sql`** (nueva, idempotente, en transacción, solo crea): tabla `contacto_mensajes` (`id`, `tipo`, `texto`, `correo`, `local_texto`, `usuario_id` → `"user"` con `ON DELETE SET NULL`, `estado` `nuevo`/`leido`/`respondido`, `creado_en`) e índice por estado y fecha. **No está aplicada en Neon.**
4. **Arreglo de paso:** el resumen de Descubre (`DescubreModel`) tenía el `SELECT` dentro de `getResumenLocales`; se sacó a `selectResumen()` para que el feed y la búsqueda usen exactamente las mismas columnas. El feed no cambia (sus pruebas pasan igual). El paso de fila a JSON se sacó a `DescubreServices.aResumen()` por lo mismo.

**Archivos tocados (backend):**
- `Database/Migrations/019Contacto.sql` (nuevo).
- `Models/DescubreModel.js` — `selectResumen()`, `FILTRO_PUBLICO_RESUMEN` y `buscarResumen()`; `getResumenLocales` usa `selectResumen('$2')`.
- `Services/DescubreServices.js` — `aResumen()`, `buscar()` y sus topes (`BUSCAR_*`).
- `Controller/DescubreController.js` — `buscar`.
- `Routes/DescubreRouter.js` — `GET /buscar`.
- `Services/ContactoService.js`, `Routes/ContactoRouter.js` (nuevos).
- `App.js` — monta `/api/contacto`.
- `Middlewares/limiteRitmo.middleware.js` — límites `buscar` y `contacto`.
- `Tests/buscarContacto.test.js` (nuevo).

**Qué se hizo en el front** (repo del front, rama `main`):
- `src/services/locales.js` — fuera `mezclar()`: la ficha es solo lo del servidor; sin opiniones, lista vacía. Nuevo almacén de **resúmenes** (`recordarResumenes`, `getResumenLocal`) que `getAllLocales` incluye, para las listas.
- `src/services/descubreApi.js` — `buscarLocalesApi()` para la ruta nueva.
- `src/pages/Busqueda.jsx` — con backend, los resultados los busca el servidor (texto, categoría y zona) y aquí se ordenan y se aplican «abiertos ahora» y la nota; las filas y categorías salen del feed. Estado «No pudimos buscar» con «Intentar otra vez». Tocar una categoría ahora la pone como **filtro** (antes la escribía en la caja, que solo busca en el nombre). Texto del vacío corregido.
- `src/pages/Descubre.jsx` — guarda los resúmenes del feed (para el «+» de las filas).
- `src/components/DetalleLocal/LocalesCercanos.jsx` — con backend, pide los cercanos al servidor.
- `src/components/Perfil/DatosPerfil.jsx` — pide de una vez los favoritos que faltan.
- `src/components/Ayuda/FormContacto.jsx` y `formContacto.css` — manda a `POST /api/contacto`, botón «Enviando…», errores del servidor (400/429) a la vista, trampa `web`.

**Cómo se comprobó (02-12-2026, noche):**
- Backend: base PGlite nueva (puerto 5438, las 19 migraciones aplicadas bien, la 019 incluida), datos de `seed-descubre.js`, backend en el 1239.
  - `node --test Tests/buscarContacto.test.js` → **11 bien**: nombre sin tildes, ocultos fuera, misma forma que el feed, `%` literal, categoría y zona, orden por cercanía con `excluir`, `ids`, 9 casos de 400; contacto sin y con sesión, local solo en quejas, trampa sin guardar, 5 casos de 400.
  - `pendientes015`, `fugas` y `validacion` (tocan el feed) → **24 bien**.
- Front: `npx eslint src` limpio, `npx vitest run` **81 bien**.
- En el navegador, front contra ese backend: un local creado a mano en la base (nadie lo había abierto) **sale al buscar «zafiro»** y al tocar «Barbería»; su ficha enseña «Aún nadie ha opinado» (no opiniones de ejemplo) y «Cerca de aquí» con 3 locales y sus distancias, del servidor; el formulario de Tu opinión responde «¡Recibido!» y el mensaje está en `contacto_mensajes` con estado `nuevo`.

**Lo que NO se comprobó:**
- Nada contra Neon: **la 019 no está aplicada en Neon.** Sin ella, `POST /api/contacto` da error 500.
- El resto de la suite del backend (reservas, mesas, panel…): no se tocó ese código.
- Los favoritos del perfil y el «+» de Descubre con backend, en el navegador (sí el código; comparten la ruta probada).
- Con miles de locales: la búsqueda no usa índice de texto (para la V1 basta; si crece, un índice `pg_trgm` sobre el nombre).
