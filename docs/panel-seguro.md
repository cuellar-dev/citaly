# Panel del equipo con código de seguridad (30-11 y 1-12-2026)

Documento completo de **todo** lo que se hizo para el panel del equipo: qué es, cómo se entra, qué comprueba el servidor, qué cambia para el dueño, qué rutas y tablas hay, qué archivos se tocaron, cómo probarlo y cómo pasarlo a Neon. Hay una copia idéntica en el backend, en `Doc/PANEL_SEGURO.md`.

## Historial de cambios (del más nuevo al más viejo)

Cada vez que se toca el backend del panel se apunta aquí: fecha, qué cambió, en qué archivos y cómo se comprobó. El detalle de cada cosa está en los apartados de abajo.

### 1-12-2026 · Quitar del equipo y resetear código piden confirmar en la tarjeta
- **Qué pasaba:** «Quitar del equipo» parecía no hacer nada. Los dos botones usaban `window.confirm`, que en el navegador de la app (y en algunas apps instaladas en el móvil) no enseña nada y responde «no» al instante. La petición ni llegaba al servidor.
- **Qué se cambió:** la confirmación sale dentro de la tarjeta del agente, con el texto de lo que va a pasar y los botones «No, volver» y «Sí, quitar / Sí, resetear».
- **Archivos:** front `src/pages/Equipo.jsx` y `src/pages/equipo.css` (commit `85c730d`). El backend no cambió.
- **Comprobado** en el navegador y en la base. El agente quitado pasa a cliente. El reseteado sigue de agente, sin código, sin secretos y con 0 sesiones. Las dos acciones salen en la auditoría.

### 1-12-2026 · Ficha entera para revisar y datos señalados
- **Backend:**
  - `GET /api/admin/locales/:id`: local, ficha del alta, fotos, horario, servicios, comodidades, mesas, miembros con su cuenta, sus otros locales e historial.
  - `PATCH …/rechazar` acepta `senalados`.
  - La cola trae `portada` y `veces_rechazado`.
  - Columna nueva `locales.rechazo_senalados` en la 017. Aprobar la borra.
  - El aviso al dueño dice cuántos datos se marcaron.
  - Archivos: `Services/AdminService.js`, `Controller/AdminController.js`, `Routes/AdminRouter.js`, `Models/LocalesModel.js`, `Services/localServices.js`, `Database/Migrations/017PanelSeguro.sql` y `Tests/panelSeguro.test.js` (+3 pruebas). Commit `12c4b5c`.
- **Front:**
  - Ficha de revisión con bandera en cada dato y cada foto.
  - En Mi Negocio, el local rechazado enseña lo marcado y deja corregirlo y reenviarlo. Antes salía como «aprobado sin completar».
  - Commit `5b68e68`.
- **Comprobado:** 26 de 26 pruebas del panel. En el navegador: señalar el nombre y una foto, pedir cambios, corregir como dueño, y que vuelva a revisión.

### 30-11-2026 · Panel del equipo con código de seguridad
- **Backend:**
  - Plugin `twoFactor` de Better Auth (Google Authenticator).
  - Rutas `/api/admin`.
  - Portero `requiereAdmin` (rol, código, 8 horas por sesión, `Origin`).
  - Auditoría que no se puede borrar.
  - Script `Database/Scripts/superadmin.js`.
  - Fuera `PATCH /api/usuarios/:id/admin-role`.
  - Avisos `local_aprobado` y `seguridad`.
  - Migración 017. Commit `6a944f4`. PR #5.
- **Front:**
  - Paso del código al entrar.
  - Pantalla `/equipo`.
  - Fila «Panel del equipo» en el Perfil.
  - Commit `5014952`.
- **Comprobado:** 23 de 23 pruebas nuevas. Suite entera 136 de 137 (la que falla viene de antes, ver el apartado 12). Probado de punta a punta en el navegador.

---

## Dónde está cada cosa

| | Dónde | Commits |
|---|---|---|
| **Backend** | Rama `nosotros/panel-seguro` de `erdwin123/backend-citaly`, **PR [#5](https://github.com/erdwin123/backend-citaly/pull/5)** | `6a944f4` (panel, código, auditoría, script), `12c4b5c` (ficha entera y datos señalados) |
| **Front** | `main` de `cuellar-dev/citaly` | `5014952` (panel y código), `5b68e68` (ficha, señalar y Mi Negocio) |
| **Migración** | `Database/Migrations/017PanelSeguro.sql` | **Sin aplicar en Neon** |

La PR #5 va **contra `nosotros/mesas-y-pendientes`** (PR #3), no contra `main`, porque usa la cola de revisión y el rechazo con motivo de la 015. Orden: fusionar primero la #3; GitHub pasará la #5 sola a `main`.

**Ojo:** el front de `main` ya trae `/equipo`. Mientras el backend desplegado no tenga esta rama, esa página da error. A los clientes no les afecta: no les sale en ningún sitio.

---

## 1. Quién es quién

| | Superadmin (los socios) | Agente (empleados) |
|---|---|---|
| Ver la cola, abrir la ficha entera, aprobar y pedir cambios | ✅ | ✅ |
| Revisar un local del que es dueño o encargado | ❌ | ❌ |
| Correo y teléfono de las cuentas | Enteros | A medias (`l***@gmail.com`, `+535*****45`) |
| Dar o quitar «agente» | ✅ | ❌ |
| Resetear el código de un agente | ✅ | ❌ |
| Registro de auditoría | Todo | Solo lo suyo |
| Nombrar o quitar superadmins | ❌ desde la web: **solo con el script del servidor** | ❌ |

Recomendado: que la cuenta de superadmin sea una **cuenta de trabajo aparte**, con correo y contraseña, no la personal de Google.

## 2. Cómo se entra

**La primera vez:**
1. Registrarse en Citaly con la cuenta de trabajo.
2. En el servidor: `node Database/Scripts/superadmin.js correo@ejemplo.com` (en Neon añade `--confirmar`).
3. Entrar en Citaly → Perfil → Seguridad → **Panel del equipo**.
4. Contraseña → aparece un **QR**. Se escanea con Google Authenticator (o Aegis, Microsoft Authenticator…). Si no se puede escanear, «No puedo escanearlo» enseña la clave para escribirla a mano.
5. Salen **10 códigos de respaldo**: se apuntan en papel. Se marca «Ya los guardé», se escribe el primer código y queda activado.

**El día a día:**
- **Entrar con correo y contraseña:** después de la contraseña, la pantalla de entrar pide el código de la app (o uno de respaldo). Con eso, el panel ya queda abierto.
- **El panel dura 8 horas por dispositivo.** Pasado ese tiempo, o con «Cerrar el panel», vuelve a pedir el código.
- **Entrar con Google:** Better Auth no pide código en ese caso, pero el panel lo pide al abrirse.

**Si alguien pierde el móvil:**
- Entra con un código de respaldo. Cada uno vale una vez.
- Con el panel abierto puede generar códigos nuevos («Códigos de respaldo nuevos»): los viejos dejan de valer.
- Si es un **agente** y no tiene códigos, un superadmin lo resetea desde la pestaña Equipo: se cierran sus sesiones y tiene que activarlo otra vez.
- Si es un **superadmin**, el otro lo resetea en el servidor: `node Database/Scripts/superadmin.js correo --resetear-codigo`.

## 3. El panel (`/equipo`)

Tres pestañas:
- **Revisión:** la cola y la ficha de cada local (ver punto 4).
- **Equipo** (solo superadmin): añadir un agente por su correo (tiene que tener cuenta), quitarlo, resetear su código. Se ve quién tiene el código activado y su última entrada.
- **Registro:** la auditoría. El superadmin ve todo; el agente, lo suyo.

**Qué hace cada botón de la pestaña Equipo** (los dos piden confirmar dentro de la propia tarjeta):
- **Resetear código** (solo si el agente ya lo tiene activado): borra su secreto y sus códigos de respaldo, y **cierra todas sus sesiones** en todos sus dispositivos. Sigue siendo agente. Al volver a entrar, el login ya no le pide código y el panel le pide activarlo otra vez con un QR nuevo. Es para cuando pierde el móvil y los códigos de respaldo. Queda en el registro y avisa a los demás superadmins.
- **Quitar del equipo**: lo pasa a cliente. Deja de ver el panel al momento, porque el rol se mira en cada petición y se borran sus verificaciones. Su cuenta, sus citas y sus locales siguen igual. Queda en el registro y avisa a los demás superadmins. Para volver a ponerlo, se añade otra vez por su correo.

Arreglo del 1-12: los dos botones usaban `window.confirm`, que en el navegador de la app (y en algunas apps instaladas en el móvil) no enseña nada y responde «no» al instante, así que «Quitar del equipo» parecía no hacer nada. Ahora la confirmación sale dentro de la tarjeta.

Arriba se ve «Abierto hasta las HH:MM» y el botón «Cerrar el panel».

## 4. Revisar un local

**En la cola**, cada tarjeta lleva la portada (si hay fotos), el tipo, la categoría, la provincia, el dueño y cuándo se envió. Si ya se le pidieron cambios antes, sale **«Reenviado»**; si el local es tuyo, sale **«Tuyo»**. Al tocarla se abre la **ficha entera**:

- **El local:** nombre, tipo, categoría (y la que propone si eligió «otra»), **forma legal** (el alta dice que solo la ve quien revisa; antes no se enseñaba) y descripción.
- **Dónde está:** provincia, municipio, calle, entre calles, referencia, dirección completa y punto en el mapa, con enlace a OpenStreetMap.
- **Contacto del local:** WhatsApp (abre wa.me), fijo, correo y las dos declaraciones (es el dueño y acepta las normas).
- **Fotos:** se tocan para verlas en grande. Antes de aprobarlo casi nunca hay: el dueño solo rellena el alta antes de la revisión, y las fotos, el horario y los servicios los pone **después** de que lo aprobemos.
- **Lo que ya completó:** horario, intervalo, servicios con precio y duración, comodidades y plano de sala.
- **Otros datos de la ficha:** cualquier campo que no tenga sitio arriba, para que no se escape nada.
- **El dueño y los encargados:** foto, correo (y si está confirmado), teléfono, si entra con contraseña o con Google, cuándo creó la cuenta, su última actividad, sus citas como cliente (y cuántas canceló) y sus otros locales.
- **Historial:** lo que el equipo ya hizo con este local, con lo señalado cada vez.

**Señalar.**
1. Cada dato y cada foto tienen una bandera. Al tocarla se pone en rojo y se puede añadir una nota («Pon el nombre del cartel»).
2. La barra fija de abajo cuenta lo señalado. Con algo señalado no se puede aprobar: se pide cambios o se quitan las marcas.
3. «Pedir cambios» enseña el resumen y deja añadir un mensaje, que es opcional si hay datos señalados. «Mandar al dueño» lo envía.
4. Si el local vuelve, los datos de la vez anterior salen con la etiqueta «señalado la vez anterior» y, arriba, lo que se pidió.

## 5. Lo que ve el dueño (Mi Negocio)

- **Antes de este cambio**, un local rechazado salía como «aprobado, falta completar» y el dueño no veía nunca el motivo. Arreglado.
- Ahora ve **«Hay que cambiar algo»**: el motivo y cada dato señalado con su nota (y la foto, si es una foto).
- **Se corrigen ahí mismo:** nombre, descripción, calle, entre calles, referencia, WhatsApp, fijo, correo y forma legal. Al cambiar la calle, la dirección completa se vuelve a montar.
- **No se corrigen ahí:** fotos, horario, servicios y **categoría**, porque se guardan aparte. Sale «Esto se cambia en la ficha del local».
- Con **«Corregido: enviar de nuevo»** el local vuelve a revisión (el servidor lo hace al recibir el cambio).
- En el selector de sus locales sale con el punto rojo «Hay que cambiar algo».
- **Avisos:** `local_rechazado` («Te marcamos N datos en Mi Negocio…») y, al aprobarlo, `local_aprobado` («Ya está aprobado»). Los dos llevan a Mi Negocio.

## 6. Qué comprueba el servidor (en cada petición del panel)

`Middlewares/admin.middleware.js` → `requiereAdmin(nivel)`:
1. **El rol**, leído de la base cada vez. Quitarlo surte efecto al momento.
2. **El código activado.** Si falta: 403 `ADMIN_2FA_REQUERIDO`.
3. **El código puesto en esta sesión hace menos de 8 horas** (tabla `admin_verificaciones`). Si no: 401 `ADMIN_VERIFICACION_REQUERIDA`.
4. **En las escrituras, `Origin` de la web de Citaly** (`soloDesdeCitaly`). Si falta o es de otro sitio: 403 `ORIGEN_NO_PERMITIDO`.

Las rutas viejas `/api/local/revision`, `/:id/aprobar` y `/:id/rechazar` siguen existiendo, pero pasan por el mismo portero. `PATCH /api/usuarios/:id/admin-role` **ya no existe**: dejaba nombrar superadmins desde la web. `GET /api/usuarios/:id` pasa a exigir superadmin con código.

**Huecos cerrados en Better Auth** (`Config/auth.js`, `protegerSegundoFactor`):
- Solo el equipo puede activar el código.
- Nadie del equipo se lo quita a sí mismo.
- Con el código activado no se puede volver a sacar el QR, porque eso permitiría copiar el secreto.
- Para generar códigos de respaldo nuevos hace falta el panel abierto.
- Los códigos por correo o SMS están apagados.
- No se ofrece «recordar este dispositivo».

**Límites de intentos:**
- Panel: 5 códigos cada 15 minutos por cuenta. Con la sesión abierta Better Auth no limita, por eso lo hacemos nosotros.
- Al entrar: 10 intentos cada 15 minutos. Además, el plugin bloquea la cuenta 15 minutos tras 10 fallos seguidos.

**Auditoría** (`auditoria_admin`):
- Se apunta todo: aprobar, pedir cambios (con motivo y datos señalados), cambios de rol, resetear un código, activar el código, entrar con código, abrir el panel y cada código mal puesto en el panel. El script del servidor también apunta lo suyo.
- Cada fila lleva quién, cuándo, IP y `requestId`.
- Un **trigger** impide modificar, borrar o vaciar la tabla, incluso a mano en la base.

**Avisos:** al dueño, `local_aprobado` y `local_rechazado`; a los demás superadmins, `seguridad` cuando cambia un rol o se resetea un código.

## 7. Rutas (`/api/admin`, todas con sesión)

| Ruta | Quién | Qué |
|---|---|---|
| `GET /estado` | cualquiera | `{ rol, equipo, dosPasos, verificado, verificadoHasta }` |
| `POST /verificar` `{ codigo }` o `{ codigoRespaldo }` | equipo con código | Abre el panel 8 horas en esta sesión |
| `POST /salir` | cualquiera | Cierra el panel en esta sesión |
| `GET /locales/revision` | agente+ | Cola de revisión (con `portada`, `veces_rechazado` y `es_mio`) |
| `GET /locales/:id` | agente+ | La ficha entera: local, fotos, horario, servicios, comodidades, mesas, miembros con su cuenta, historial |
| `PATCH /locales/:id/aprobar` | agente+ | Aprobar (aviso al dueño; borra el motivo y lo señalado) |
| `PATCH /locales/:id/rechazar` `{ motivo?, senalados? }` | agente+ | Pedir cambios. `senalados`: `[{ campo, etiqueta, valor, nota }]`, máximo 30, sin HTML y sin repetir campo. Sin señalados, el motivo es obligatorio (5–500) |
| `GET /auditoria?antes=&limite=` | agente+ | Registro, por páginas |
| `GET /equipo` | superadmin | Miembros, código sí/no, última entrada |
| `POST /equipo` `{ email, rol: 'agente' \| 'cliente' }` | superadmin | Dar o quitar «agente» |
| `POST /equipo/:usuarioId/resetear-codigo` | superadmin | Solo a agentes |

Y de Better Auth (`/api/auth/two-factor/…`): `enable`, `verify-totp`, `verify-backup-code`, `generate-backup-codes`.

## 8. La migración 017 (solo añade, no borra ni cambia nada)

- Tabla `"twoFactor"` y columna `"user"."twoFactorEnabled"` (las del plugin; el secreto va cifrado con `BETTER_AUTH_SECRET`).
- `admin_verificaciones`: qué sesión puso el código y cuándo.
- `auditoria_admin` con sus dos triggers (sin `UPDATE`/`DELETE` ni `TRUNCATE`).
- `locales.rechazo_senalados` (JSONB): los datos señalados al pedir cambios.
- Dos tipos de aviso nuevos: `local_aprobado` y `seguridad`.

## 9. Archivos tocados

**Backend:**
- Nuevos: `Controller/AdminController.js`, `Services/AdminService.js`, `Middlewares/admin.middleware.js`, `Routes/AdminRouter.js`, `Database/Migrations/017PanelSeguro.sql`, `Database/Scripts/superadmin.js`, `Tests/panelSeguro.test.js`.
- Cambiados: `App.js` (monta `/api/admin`), `Config/auth.js` (plugin, protecciones y límites), `Middlewares/authMiddleware.js` (`req.sessionId`), `Middlewares/limiteRitmo.middleware.js` (`codigoPanel` y `panel`), `Models/LocalesModel.js` y `Services/localServices.js` (aprobar avisa y borra lo señalado; rechazar guarda lo señalado), `Models/NotificacionesModel.js` (tipos nuevos), `Routes/LocalRouter.js` y `Routes/UsuariosRouter.js` (portero nuevo; fuera `admin-role`), `Tests/ayudas.js` (`crearEquipo()` y `codigoTotp()`), `Tests/pendientes015.test.js` (el agente necesita código), `Tests/LEEME.md`.

**Front:**
- Nuevos: `src/pages/Equipo.jsx`, `src/pages/equipo.css`, `src/services/equipo.js`, `src/components/Equipo/FichaRevision.jsx`, `src/components/Equipo/fichaRevision.css`, `src/components/Negocio/MiLocal/EstadoRechazado.jsx`.
- Cambiados:
  - `src/pages/Auth.jsx`, `auth.css` y `src/services/auth.js`: paso del código al entrar.
  - `src/components/Perfil/DatosPerfil.jsx`: fila «Panel del equipo».
  - `src/App.jsx`, `src/paginas.js`, `src/utils/metaRutas.js` y `src/utils/momentoActualizar.js`: la ruta `/equipo`.
  - `src/services/notificaciones.js`: avisos nuevos.
  - `src/services/localesApi.js`: `rechazoSenalados`.
  - `src/pages/MiNegocio.jsx`, `SelectorMisLocales.jsx` y `miLocal.css`: local rechazado.

## 10. Pasar a Neon

1. Que Erdwin revise y fusione la PR #3 (015 y 016) y luego la #5.
2. `pnpm migrate -- --estado` y, si solo falta la 017, `pnpm migrate -- --confirmar`.
3. Nombrar a los dos socios con `node Database/Scripts/superadmin.js correo --confirmar` y que cada uno active su código.
4. **Antes de desplegar:** cualquier agente que ya exista tendrá que activar el código; hasta entonces no ve la cola.

## 11. Cómo probarlo en local

1. **Base de pruebas:** desde `scripts/bd-local`, `$env:BD_LOCAL_DATOS = "$env:TEMP\citaly-bd-pruebas"; $env:BD_LOCAL_PUERTO = '5434'; node servidor.mjs`. Aplica la 017 sola.
2. **Backend** en `backend-citaly-main`, con la rama `nosotros/panel-seguro`:
   ```powershell
   $env:DATABASE_URL='postgres://postgres:postgres@127.0.0.1:5434/postgres'; $env:DATABASE_SSL='false'; $env:PORT='1235'; $env:BETTER_AUTH_URL='http://localhost:1235'; $env:NODE_ENV='development'; $env:RESEND_API_KEY=''; node Server.js
   ```
3. **Web:** crear `.env.panel.local` en la raíz del front con `VITE_API_URL=http://localhost:1235` y lanzar `pnpm exec vite --mode panel --port 5174`. También existe la configuración `panel-pruebas` en `.claude/launch.json`.
4. Registrarse en `http://localhost:5174`, nombrarse superadmin con `node Database/Scripts/superadmin.js correo` (con la misma `DATABASE_URL`) y abrir Perfil → Panel del equipo.
5. Para tener un local que revisar: registrarse con otra cuenta y dar de alta un local en Mi Negocio.

## 12. Pruebas hechas

- **Backend:** `Tests/panelSeguro.test.js`, 26 pruebas, todas en verde contra PGlite (las 23 primeras y 3 de la ficha y los señalados). La suite entera se corrió antes de añadir la ficha y dio **136 de 137**. La que falla (`pendientes015`, «pedir el aviso…») viene de antes y no la toca este cambio: compara la fecha en UTC con la hora de Cuba y falla entre las 00:00 y las 05:00 UTC.
- **Front:** lint y Vitest en verde (69 de 69), y el build.
- **Navegador**, en local y a 390 px:
  - activar con QR y códigos de respaldo;
  - pedir cambios y aprobar (avisos al dueño y auditoría comprobados en la base);
  - añadir un agente y la fila del Perfil;
  - entrar con contraseña + código malo y luego bueno;
  - cerrar el panel y volver a abrirlo, y el Registro;
  - abrir la ficha entera, señalar el nombre con nota y una foto, y pedir cambios;
  - como dueño: ver lo señalado en Mi Negocio, corregir el nombre y reenviarlo, y que vuelva a «En revisión».

## 13. Lo que queda

- La categoría no se corrige desde Mi Negocio (va aparte). Si se señala, el dueño lo ve, pero tiene que escribirnos.
- Moderar opiniones reportadas. En el backend aún no hay tabla de reportes.
- Llaves de acceso (passkeys) como alternativa al código.
- Avisos de seguridad por correo, cuando haya Resend.
- Los códigos mal puestos **al entrar** no salen en el registro, solo los del panel. Los cuenta y los bloquea Better Auth.
