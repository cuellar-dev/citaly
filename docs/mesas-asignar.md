# Mesas: el cliente no elige mesa, la da el local

Documento del cambio de las reservas de mesa. Escrito para leerlo sin ayuda: qué cambia, por qué, cómo funciona, qué rutas y qué migración, qué archivos se tocaron, cómo se probó y qué falta.

- **Front:** repo `cuellar-dev/citaly`, rama `main`.
- **Backend:** repo `erdwin123/backend-citaly`, rama **`nosotros/mesas-asignar`** (sale de `nosotros/panel-seguro`, que a su vez va encima de `nosotros/mesas-y-pendientes`). Subida al principio **sin PR**, como pidió Luis; el 02-12-2026 se abrió la **PR #6** contra `main` (https://github.com/erdwin123/backend-citaly/pull/6), con un solo commit, porque `nosotros/panel-seguro` ya está en `main`.
- **Migración:** `Database/Migrations/018MesaLaDaElLocal.sql`. **NO está aplicada en Neon.**
- Copia idéntica de este archivo en el backend: `Doc/MESAS_ASIGNAR.md`.

---

## Historial de cambios

### 02-12-2026 · Fotos de zonas: se validan en el servidor y la galería ya no las borra

**Qué pasaba.** Al escribir `docs/mesas-explicado-backend.md` se vieron dos fallos en las fotos de las zonas (`ficha.fotosZonas`, las que ve el cliente en «Tu mesa»):
1. **Seguridad:** `validarFicha` (`Services/localServices.js`) comprobaba que `ficha.urls` y `ficha.url` fueran de Cloudinary, pero no miraba `ficha.fotosZonas`. Un dueño, llamando a la API a mano, podía guardar cualquier URL (fotos de otra web, o una imagen para saber quién la abre).
2. **Se perdían fotos:** las fotos de zonas se suben con la misma firma que la galería y quedan en `local_imagenes`. Al guardar la galería, `MediaService.sincronizarConFicha` borraba de la base y de Cloudinary toda foto que no estuviera en `ficha.urls`, y las de las zonas no estaban. Además gastaban el cupo de 10 fotos del local.

**Qué se cambió** (backend, **directo en `main`**, a petición de Luis; no depende de la PR #6):
- `Services/localServices.js`:
  - `validarFicha`: si llega `ficha.fotosZonas` tiene que ser un objeto con **6 zonas como mucho** (`MAX_ZONAS_CON_FOTOS`), cada clave un id de pieza o parte (`/^[A-Za-z0-9_-]{1,40}$/`) y cada valor una lista de **4 fotos como mucho** (`MAX_FOTOS_POR_ZONA`), todas de `https://res.cloudinary.com/<nuestra nube>/` (`validarUrlCloudinary`). Si no, 400 `VALIDATION_ERROR`. `null` se acepta (borra las fotos de zonas).
  - Al actualizar el local, la sincronización de fotos corre si cambia la galería **o** las fotos de zonas. Para lo que no llega usa lo ya guardado en la ficha (las dos listas). Un local viejo sin galería en la ficha no se sincroniza (borraría todas sus fotos).
- `Services/MediaService.js`:
  - `sincronizarConFicha(localId, urls, portada, executor, deZonas = [])`: las fotos de las zonas se conservan; nunca son portada y van detrás de las de la galería (`orden`). Solo se borra lo que no está ni en la galería ni en las zonas.
  - El cupo de fotos registradas por local pasa de 10 a **34** (10 de galería + 6 zonas × 4). Cuántas van en cada sitio lo controla `validarFicha`; lo que se sube y no acaba en la ficha se borra al sincronizar.
- Front: `src/utils/mesas.js` (`MAX_ZONAS_CON_FOTOS = 6`) y `ContenidoMesas.jsx` (no deja añadir fotos a una 7.ª zona y lo explica), para que el dueño no se encuentre un 400.
- `Tests/panel016.test.js`: prueba nueva «fotos de zonas: solo de Cloudinary, con tope, y guardar la galería no las borra».

**Archivos tocados:** backend `Services/localServices.js`, `Services/MediaService.js`, `Tests/panel016.test.js`, `Doc/MESAS_ASIGNAR.md`; front `src/utils/mesas.js`, `src/components/Negocio/modales/ContenidoMesas.jsx`, `docs/mesas-asignar.md`, `docs/mesas-explicado-backend.md`.

**Cómo se comprobó:** base PGlite nueva con las migraciones de `main` (001–017), backend de `main` en local. Prueba nueva: Unsplash → 400; no objeto → 400; id raro → 400; 5 fotos en una zona → 400; 7 zonas → 400; galería + zona guardadas: la de la zona se queda detrás y sin ser portada, la que sobraba se borra; guardar solo la galería ya **no** borra la de la zona; vaciar las zonas sí la quita. `panel016` + `validacion` + unitarias: **47/47**. `mesas`, `propuestas`, `reservas`, `fugas`, `opiniones`, `profesionales`, `cuenta`, `panelSeguro`: **83/83**. Front: `vitest` y `eslint` bien.

**Lo que NO se comprobó:** subir fotos de zonas de verdad a Cloudinary desde el front contra el backend (las pruebas meten las fotos en la base a mano). Nada en Neon (este cambio no lleva migración).

### 02-12-2026 · PR #6 abierta contra `main`

**Qué pasaba.** La rama `nosotros/mesas-asignar` estaba en GitHub sin PR, así que nada de esto estaba en `main` del backend, aunque el front de `main` ya lo usa.

**Qué se hizo.** Se abrió la PR #6 (`nosotros/mesas-asignar` → `main`). Como `nosotros/panel-seguro` y `nosotros/mesas-y-pendientes` ya entraron en `main` el 01-12-2026 (PR #5 y #3), la PR solo lleva el commit `509e623`. La prueba «Avísame cuando abra» que fallaba ya está arreglada en `main` (`ac3aa1e`). No se tocó código.

**Qué falta.** Que Erdwin la revise y la fusione; después, aplicar en Neon la 017 y la 018 (`pnpm migrate -- --estado` y `--confirmar`).

### 01-12-2026 · La mesa la da el local (018)

**Qué pasaba.** Al reservar en un restaurante, el cliente elegía su mesa en el plano. Para eso Citaly tenía que decidir qué mesas «valían» para cada grupo (cómoda, apretada, juntas), y eso no es como reservan los restaurantes: allí uno dice cuántos van y a qué hora, y el local le da sitio.

**Qué se cambió (decidido por Luis y su socio el 01-12-2026):**

1. **El cliente** dice cuántos van, el día y la hora, y si quiere, qué le gusta de la mesa (junto a la ventana, al aire libre, accesible…) y si celebran algo. No elige mesa. Le decimos «Reserva enviada, el local te prepara la mesa».
2. **Solo se puede reservar lo que se puede sentar.** Una hora sale apagada si:
   - con ese grupo se pasa del **aforo** del local (si el dueño puso uno), o
   - no queda ninguna mesa (ni mesas juntas) para ese grupo, **contando las reservas que aún esperan mesa** (se sientan «de mentira» en la mejor que les tocaría).
   - o faltan **menos de 2 horas**: el local necesita ese margen para dar la mesa.
3. **El dueño** acepta y da mesa a la vez, en Mi Negocio:
   - día (la tira de siempre) → **‹ 11:00 ›** (flechas para pasar de turno) → el plano (o planos) con las mesas dadas y libres a esa hora → debajo, **«Esperan mesa»** con las reservas nuevas de ese turno.
   - «Aceptar y dar mesa»: Citaly **sugiere** la mesa (la más justa; si el cliente pidió algo, la que lo tiene), y el dueño puede tocar la que quiera, o **varias para juntar** (hasta 4, del mismo piso o parte).
   - Antes de dar la mesa sale un aviso: **no tiene vuelta atrás**.
   - Tocar una mesa ya dada enseña un cuadrito con quién viene (nombre, personas, estado, nota, llamar y WhatsApp).
   - El aforo del turno se ve con una barra; pasado lo cómodo avisa «estás cerca del límite»; si quedan plazas pero ninguna mesa libre, lo explica.
4. **Plazo del dueño:** hasta **1 hora antes** de la reserva (antes eran 15 minutos). 90 minutos antes le llega «Se acaba el plazo para dar una mesa». Si no la da, la reserva se cae sola y se avisa a los dos.
5. **El cliente recibe «Tu mesa está lista»** (aviso nuevo `mesa_asignada`) y en Mis citas ve la tarjeta **«Tu mesa»**: el nombre en grande, la zona, cómo es (rasgos), **fotos de su zona** si el dueño las subió, el plano con **el camino desde la entrada**, «cómo llegar» en una frase («Entrando, a la derecha, al fondo»), qué decir en la puerta, la tolerancia si llega tarde y el consumo mínimo.
6. **«Dar mesas solo»** (sustituye a «Aceptar solo» en los locales de mesas, misma columna `aceptar_solo`). Recomendamos que lo haga una persona (se dice en la pantalla). Si el dueño lo enciende, elige para cada caso «Lo miro yo» o «Que la dé Citaly»:
   - **justa**: van justo lo cómodo de la mesa (4 en una de 4);
   - **menos**: van menos que lo cómodo pero llegan al mínimo (3 en una de 4);
   - **más**: van más que lo cómodo sin pasar de «apretados» (5 en una de 4 que aguanta 6);
   - **bajo**: van menos que el mínimo (1 en una de mínimo 2);
   - **juntar mesas**: **siempre** una persona, no se puede cambiar.
   El caso lo marca la mejor mesa libre. Citaly tampoco da mesa sola si con esa reserva se pasa de lo cómodo del aforo, ni usa mesas «solo en el local», ni deja sin sitio a quien ya esperaba.
7. **Aforo** en «Reservas de mesa» (antes «Precio de la reserva»): sin tope, un número fijo (p. ej. 40) o un rango (p. ej. 35 a 40: hasta 35 normal, de 35 a 40 avisa). Se explica el caso de fallo: quedan plazas pero no mesas → la hora se cierra.
8. **Fotos por zona** (nuevo en Mi Negocio → Mesas → «Fotos de tus zonas»): hasta 4 por cada «Zona» del plano (Terraza, Salón…) y por cada parte aparte. Se recomienda mucho, con un aviso amarillo mientras no haya ninguna.
9. **Partes aparte en el plano**: además de hasta 3 pisos, hasta **3 partes aparte** (zona de atrás, patio, pasillo…), cada una con su nombre, tamaño y forma. En el editor: paso «Tu local» → «Partes aparte». En todos los planos, con más de un piso o parte, se ve como una **galería** (se desliza, flechas, puntos, y cada hoja dice «4 mesas · 16 personas · 2 libres»).
10. **«Proponer otra hora»** sigue en mesas. Si el cliente dice «Me vale», la reserva pasa a la hora nueva y **vuelve a esperar mesa** (0), con el plazo de nuevo. La hora propuesta tiene que dejar 2 h de margen.

**Qué NO cambia:** las reservas de servicios; el cliente express (el dueño sigue eligiendo la mesa); las reservas de mesa de antes de la 018 (ya tienen mesa y se aceptan como siempre, sin mandar mesas).

**Archivos tocados (front):**
- `src/plano/reserva.js` — la lógica compartida con el servidor: `casoDe`, `opcionesParaDueno`, `sugerirMesa`, `simularTurno`, `aforoDe`, `estadoAforo`, `cabeGrupo`, `casosDe`, `asignarSolo`, y las constantes `ANTELACION_MESA_MIN` (120), `PLAZO_ASIGNAR_MIN` (60), `AVISO_PLAZO_MIN` (30).
- `src/plano/reserva.test.js` — pruebas nuevas (casos, sugerencia, simulación, aforo, asignar solo, partes aparte).
- `src/plano/modelo.js` — partes aparte (`pisos` con `parte: true, tamano, forma`; `LIMITES.partes = 3`; `espacioDe`, `pisosReales`, `partesAparte`; `dimensiones/recortes/contorno` por piso), `zonasConFoto`, `zonaIdDe`, `resumenEspacio`.
- `src/plano/llegar.js` (nuevo) — `comoLlegar` y `caminoA`.
- `src/plano/Plano.jsx`, `VisorPlano.jsx` (galería), `VistaGrande.jsx`, `plano.css`, `visorPlano.css` — tamaño por parte, camino, estado `reservada`.
- `src/plano/editor/EditorPlano.jsx`, `Lienzo.jsx`, `problemas.js`, `editor.css` — partes aparte.
- `src/pages/ReservarConLugar.jsx`, `src/components/Reserva/reserva.css` — reserva sin mesa, «A tu gusto».
- `src/hooks/useReserva.js`, `src/utils/reservaHorarios.js`, `src/components/SelectorHorario/*` — estado de hora `pronto` (menos de 2 h).
- `src/components/Negocio/SalaTurno.jsx`, `negocioMesas.css` — la sala del dueño nueva.
- `src/pages/MiNegocio.jsx` — dar mesa, rechazar, «Dar mesas solo», modales nuevos.
- `src/components/Negocio/modales/ContenidoMesas.jsx` — aforo, «Dar mesas solo» con casos, «Fotos de tus zonas».
- `src/components/Negocio/ResumenNegocio.jsx` — el interruptor se llama «Dar mesas solo» en mesas.
- `src/components/CitaLugar/CitaLugar.jsx`, `citaLugar.css` (nuevo), `src/components/CitaCard/TarjetaCita.jsx` — «Tu mesa» y «El local te está preparando la mesa».
- `src/services/reservasApi.js` (POST sin `mesaIds`, con `preferencias`; `mesas-ocupadas` con `personas` y `esperando`), `citasNegocio.js` (`asignarMesaApi`, `mesaIds`, `preferencias`, `notas`), `misCitasApi.js`, `notificaciones.js` (`mesa_asignada` → «tuMesa», `mesa_por_vencer` → «darMesa»), `localesApi.js` (sube a Cloudinary las fotos de `fotosZonas`), `mesasDemo.js` (nuevo, solo demo).
- `src/utils/estadosCita.js` (`venceElPlazoDeMesa`, `esperaMesa`, caducidad de mesas, «Me vale» en mesas), `citasVista.js`, `mesas.js` (`aforo`, `MAX_FOTOS_ZONA`), `src/data/reservasMesaDemo.js` (las pendientes de demo ya no tienen mesa), `src/components/Notificaciones/FilaNoti.jsx`.

**Archivos tocados (backend, rama `nosotros/mesas-asignar`):**
- `Database/Migrations/018MesaLaDaElLocal.sql` (nueva).
- `Utils/planoModelo.js`, `Utils/planoReserva.js` — copias nuevas de `src/plano/modelo.js` y `src/plano/reserva.js` (01-12-2026).
- `Services/CitasService.js` — `createCitaConLugar` sin mesa, `darMesas`, aceptar con mesa, plazos de mesa, «Me vale» sin mesa, caducidad de mesas, avisos.
- `Services/DisponibilidadService.js` — `reservasMesaDelTurno`, `comprobarCabeGrupo`, `comprobarHuecoParaCita` para reservas sin mesa.
- `Services/NotificacionesServices.js` — `crearNotificacionMesaAsignada`, `crearAvisoMesaPorVencer`, `crearNotificacionMesaNoDadaUsuario/Local`.
- `Services/MesasService.js`, `Models/MesasModel.js` — `mesas-ocupadas` con `personas` y `esperando`.
- `Models/CitasModel.js` — columna `preferencias`, `aceptarPropuestaSinMesa`, `caducarVencidas(…, mesasVencidas)`.
- `Models/NotificacionesModel.js` — tipos nuevos, `borrarAvisosMesaPorVencer`, `borrarRecordatoriosFuturos` también borra `mesa_por_vencer`.
- `Controller/CitasController.js` — POST mesa con `preferencias` (y 400 si llega `mesaIds`), confirmar con `mesaIds`.
- `Utils/validaciones.js` — una cita con lugar pendiente puede no tener `mesa_id`.
- `Tests/mesas.test.js` (reescritas las de reservar), `Tests/panel016.test.js` (una prueba ya no manda mesa).

**Cómo se comprobó (01-12-2026, de madrugada):**
- Front: `npx vitest run` → **81 pruebas, todas bien** (11 nuevas en `src/plano/reserva.test.js`). `npx eslint src` limpio. `npx vite build` bien.
- Front en el navegador (modo demo, sin backend): reservar 4 personas a las 20:00 con «Cumpleaños» → «Reserva enviada»; en Mis citas sale «El local te está preparando la mesa» con el plazo; en Mi Negocio (Al Medio) la sala a las 8:00 PM enseña «3 esperan mesa», al aceptar sugiere Mesa 6 («Justo: Mesa 6 es para 4»), pide confirmar («No tiene vuelta atrás») y la da; en Mis citas aparece «Tu mesa: Mesa 6» con el plano, el camino desde la entrada y «Entrando, a la derecha, al fondo».
- Backend: base PGlite nueva (puerto 5436) con las 18 migraciones (la 018 se aplica bien), backend en el 1237. `node --test` con `mesas`, `panel016`, `propuestas`, `reservas`, `avisos`, `fugas`, `pendientes015`, `opiniones`, `validacion`, `profesionales`, `cuenta`, `panelSeguro` y las unitarias de `Utils`: **106 bien, 1 saltada, 1 falla**:
  - saltada: «con menos de 2 horas no se reserva mesa» (solo corre si en Cuba es entre las 11:00 y las 21:00);
  - falla: «Avísame cuando abra · el servidor calcula cuándo abre» (espera el día 9 y sale el 2). Es de `AvisosAperturaService`, que **no se tocó**; depende de la hora del día en que se corre. Queda para mirar aparte.
  - Las de fotos de `panel016` necesitan el mismo `CLOUDINARY_CLOUD_NAME` en el backend y en las pruebas.

**Lo que NO se comprobó:**
- Nada contra Neon. **La 018 no está aplicada en Neon.**
- El front contra el backend de verdad (solo en demo). En particular, subir fotos de zonas a Cloudinary.
- El editor de la sala con partes aparte en el navegador: en Al Medio (demo) el editor se queda en el paso «Empezar» porque las plantillas salen bloqueadas por las reservas de ejemplo y no hay «la sala que ya tienes» (pasaba antes de este cambio). Las partes se comprobaron con pruebas del modelo.
- Que el aviso «se acaba el plazo» le salga al dueño a su hora (se programa con `programada_para`; está la fila, no se esperó a verlo).

---

## Rutas (backend)

| Ruta | Qué hace ahora |
| --- | --- |
| `POST /api/citas/mesa` `{ local_id, fecha, horario, personas, preferencias?, notas_cliente? }` | Crea la reserva **sin mesa** (0). Si llega `mesaIds` → **400 `MESA_LA_DA_EL_LOCAL`**. `preferencias`: ids de rasgo del plano (`ventana`, `exterior`, `accesible`, `ninos`, `enchufe`, `fumadores`, `vista`, `privado`); otro valor → 400. Con «Dar mesas solo» y caso permitido, nace aceptada (1) con su mesa y el cliente recibe `mesa_asignada`. |
| `PATCH /api/citas/:id/local/:localId/confirmar` `{ nuevoEstado: 1, mesaIds }` | En mesas, **aceptar es dar mesa**. Sin `mesaIds` → 400 `EMPTY_TABLES_LIST`. |
| `GET /api/local/:id/mesas-ocupadas` | Cada turno trae además `personas` (todas las del turno) y `esperando` (personas de cada reserva sin mesa). Sin datos de nadie. |
| `PATCH …/proponer-hora` | En mesas: plazo hasta 1 h antes y la hora nueva con 2 h de margen (`MESA_MUY_PRONTO`). |
| `PATCH /api/citas/:id/usuario/aceptar-hora` | En una reserva de mesa sin mesa: pasa a la hora nueva y vuelve a **0** (espera mesa). |

**Errores nuevos:** `AFORO_LLENO` (409), `SIN_MESA_PARA_GRUPO` (409, ya existía), `MESA_MUY_PRONTO` (409), `MESA_LA_DA_EL_LOCAL` (400), `NO_CABEN` (409), `MESA_YA_DADA` (409), `MESA_NO_VALE` (409: no existe o mesas de pisos distintos), `TABLE_NOT_AVAILABLE` (409), `CITA_CADUCADA` (409, en mesas = pasó la hora límite).

**Reglas de «dar mesa»:** cualquier mesa del plano (también «solo en el local»); juntas, hasta 4 y del mismo piso/parte; libres a esa hora (ni dadas, ni cerradas por un día libre); que quepan (suma de «apretados», o de «cómoda» si no tiene apretados); antes de 1 h de la reserva.

**Caducidad (tarea de cada minuto):** las de servicios siguen con 15 min. Las de mesa pendientes caducan 1 h antes de su hora (hora de Cuba, calculada en `CitasService.caducarVencidas`), con `cancelada_por = 'tiempo'` y avisos «El local no llegó a darte mesa» / «Reserva sin mesa cancelada».

**Avisos:** `mesa_asignada` (al cliente) y `mesa_por_vencer` (al dueño y encargados, programado 30 min antes de que se acabe el plazo; se borra al dar mesa o cancelar).

## Migración 018

`018MesaLaDaElLocal.sql`, idempotente y en transacción. Solo añade y afloja:
1. `citas_tipo_mesa_check`: una reserva con lugar puede no tener `mesa_id` si está en 0, 3 o 4. En 1 y 2, siempre con mesa.
2. `citas.preferencias TEXT[] NOT NULL DEFAULT '{}'`.
3. `notificaciones_tipo_check` con `mesa_asignada` y `mesa_por_vencer`.

Orden para Neon (cuando se quiera): fusionar `nosotros/mesas-y-pendientes` (PR #3), `nosotros/panel-seguro` y `nosotros/mesas-asignar`; `pnpm migrate -- --estado`; `pnpm migrate -- --confirmar` (aplica 017 y 018).

## Dónde se guarda lo del dueño (front → `ficha` del local)

- `ficha.reservaMesa.aforo = { max, seguro }` (`seguro` null si es un número fijo).
- `ficha.reservaMesa.casos = { justa, menos, mas, bajo }` con `'auto'` o `'dueno'` (por defecto justa `auto`, el resto `dueno`). Se usa solo con `aceptar_solo = true`.
- `ficha.fotosZonas = { [idZona o idParte]: [url, …] }` (hasta 4 por zona; en el servidor, URLs de Cloudinary).
- Las partes aparte van dentro del plano (`PUT /api/local/:id/plano`).

## Pendiente

- **Encargados del local** (pidió Luis dejarlo anotado, 01-12-2026): hoy solo el dueño da mesas desde el panel. Queda por decidir si en la V1 entran cuentas de empleados del local con el permiso «dar mesas» (el backend ya tiene `local_miembros` con rol `encargado`, y las rutas de confirmar ya los dejan pasar; falta la parte de invitarlos y el panel).
- Aplicar la 018 en Neon (ver arriba).
- Probar el front contra el backend de verdad y la subida de fotos de zonas.
- El editor de Al Medio (demo) se queda en «Empezar» (ver arriba).
- La prueba de «Avísame cuando abra» que depende de la hora.
- El video de presentación sigue enseñando que el cliente elige mesa.
