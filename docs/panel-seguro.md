# Panel del equipo con código de seguridad (30-11-2026)

**Backend:** rama `nosotros/panel-seguro` del repo `erdwin123/backend-citaly`, migración **017**. La rama es nueva y aparte: sale de `nosotros/mesas-y-pendientes`, porque necesita la cola de revisión y el rechazo con motivo de la 015, que aún no están en `main` (PR #3).
**Front:** en `main`, pantalla `/equipo`.
**Neon:** la 017 **no** está aplicada. Hasta aplicarla, el panel no funciona contra Neon (ver «Pasar a Neon»).

---

## Quién es quién

| | Superadmin (los socios) | Agente (empleados) |
|---|---|---|
| Ver la cola, aprobar y pedir cambios con motivo | ✅ | ✅ |
| Revisar un local del que es dueño o encargado | ❌ | ❌ |
| Correo del dueño | Entero | A medias (`l***@gmail.com`) |
| Dar o quitar «agente» | ✅ | ❌ |
| Resetear el código de un agente | ✅ | ❌ |
| Registro de auditoría | Todo | Solo lo suyo |
| Nombrar o quitar superadmins | ❌ desde la web: **solo con el script del servidor** | ❌ |

Recomendado: que la cuenta de superadmin sea una **cuenta de trabajo aparte**, con correo y contraseña, no la personal de Google.

## Cómo se entra

**La primera vez:**
1. Registrarse en Citaly con la cuenta de trabajo.
2. En el servidor: `node Database/Scripts/superadmin.js correo@ejemplo.com` (en Neon añade `--confirmar`).
3. Entrar en Citaly → Perfil → Seguridad → **Panel del equipo**.
4. Contraseña → aparece un **QR**. Se escanea con Google Authenticator (o Aegis, Microsoft Authenticator…).
5. Salen **10 códigos de respaldo**: se apuntan en papel. Se marca «Ya los guardé», se escribe el primer código y queda activado.

**El día a día:**
- **Entrar con correo y contraseña:** pide el código de la app justo después (o uno de respaldo). Con eso, el panel ya queda abierto.
- **El panel dura 8 horas por dispositivo.** Pasado ese tiempo, o con «Cerrar el panel», vuelve a pedir el código.
- **Entrar con Google:** Better Auth no pide código en ese caso, pero el panel lo pide al abrirse.

**Si alguien pierde el móvil:**
- Entra con un código de respaldo. Cada uno vale una vez.
- Puede generar códigos nuevos desde el panel abierto: los viejos dejan de valer.
- Si es un **agente** y no tiene códigos, un superadmin lo resetea desde la pestaña Equipo: se cierran sus sesiones y tiene que activarlo otra vez.
- Si es un **superadmin**, el otro lo resetea en el servidor: `node Database/Scripts/superadmin.js correo --resetear-codigo`.

## Revisar un local (1-12-2026)

**En la cola**, cada tarjeta lleva la portada (si hay fotos), el tipo, la categoría, la provincia, el dueño y cuándo se envió. Si ya se le pidieron cambios antes, sale **«Reenviado»**. Al tocarla se abre la **ficha entera**:

- **El local:** nombre, tipo, categoría (y la que propone si eligió «otra»), **forma legal** (el alta dice que solo la ve quien revisa) y descripción.
- **Dónde está:** provincia, municipio, calle, entre calles, referencia, dirección completa y punto en el mapa, con enlace a OpenStreetMap.
- **Contacto del local:** WhatsApp (abre wa.me), fijo, correo y las dos declaraciones (es el dueño y acepta las normas).
- **Fotos:** se tocan para verlas en grande. Antes de aprobarlo casi nunca hay, porque se suben al completar la ficha.
- **Lo que ya completó:** horario, intervalo, servicios con precio y duración, comodidades y plano de sala.
- **Otros datos de la ficha:** cualquier campo que no tenga sitio arriba, para que no se escape nada.
- **El dueño y los encargados:** foto, correo (y si está confirmado), teléfono, si entra con contraseña o con Google, cuándo creó la cuenta, su última actividad, sus citas como cliente (y cuántas canceló) y sus otros locales.
- **Historial:** lo que el equipo ya hizo con este local, con lo señalado cada vez.

El agente ve el correo y el teléfono de las cuentas a medias; el superadmin, enteros.

**Señalar.** Cada dato y cada foto tienen una bandera. Al tocarla se pone en rojo y se puede añadir una nota («Pon el nombre del cartel»). La barra de abajo cuenta lo señalado. Con algo señalado no se puede aprobar: se pide cambios o se quitan las marcas. «Pedir cambios» enseña el resumen y deja añadir un mensaje, que es opcional si hay datos señalados.

**El dueño**, en Mi Negocio, ve «Hay que cambiar algo»: el motivo y cada dato señalado con su nota. Los textos (nombre, descripción, calle, entre calles, referencia, WhatsApp, fijo, correo y forma legal) se **corrigen ahí mismo**; las fotos y el resto, en la ficha del local. Con «Corregido: enviar de nuevo» el local vuelve a revisión. El revisor lo ve marcado como «señalado la vez anterior» y con lo que se pidió.

Backend: `GET /api/admin/locales/:id` (la ficha) y `PATCH …/rechazar { motivo?, senalados: [{ campo, etiqueta, valor, nota }] }`, con un máximo de 30 datos, sin HTML y sin repetir campo. Se guarda en `locales.rechazo_senalados` (017) y se borra al aprobar.

## Qué comprueba el servidor (en cada petición del panel)

`Middlewares/admin.middleware.js` → `requiereAdmin(nivel)`:
1. **El rol**, leído de la base cada vez. Quitarlo surte efecto al momento.
2. **El código activado.** Si falta: 403 `ADMIN_2FA_REQUERIDO`.
3. **El código puesto en esta sesión hace menos de 8 horas** (tabla `admin_verificaciones`). Si no: 401 `ADMIN_VERIFICACION_REQUERIDA`.
4. **En las escrituras, `Origin` de la web de Citaly** (`soloDesdeCitaly`). Si falta o es de otro sitio: 403 `ORIGEN_NO_PERMITIDO`.

Las rutas viejas `/api/local/revision`, `/:id/aprobar` y `/:id/rechazar` pasan por el mismo portero. `PATCH /api/usuarios/:id/admin-role` **ya no existe**: dejaba nombrar superadmins desde la web.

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
- Se apunta todo: aprobar, rechazar con motivo, cambios de rol, resetear un código, activar el código, entrar con código, abrir el panel y cada código mal puesto en el panel.
- Cada fila lleva quién, cuándo, IP y `requestId`.
- Un **trigger** impide modificar, borrar o vaciar la tabla, incluso a mano en la base.

**Avisos:**
- Al dueño, `local_aprobado` cuando se aprueba su local.
- A los demás superadmins, `seguridad` cuando cambia un rol o se resetea un código.

## Rutas nuevas (`/api/admin`, todas con sesión)

| Ruta | Quién | Qué |
|---|---|---|
| `GET /estado` | cualquiera | `{ rol, equipo, dosPasos, verificado, verificadoHasta }` |
| `POST /verificar` `{ codigo }` o `{ codigoRespaldo }` | equipo con código | Abre el panel 8 horas en esta sesión |
| `POST /salir` | cualquiera | Cierra el panel en esta sesión |
| `GET /locales/revision` | agente+ | Cola de revisión (con `es_mio`) |
| `PATCH /locales/:id/aprobar` | agente+ | Aprobar (aviso al dueño) |
| `PATCH /locales/:id/rechazar` `{ motivo }` | agente+ | Pedir cambios |
| `GET /auditoria?antes=&limite=` | agente+ | Registro, por páginas |
| `GET /equipo` | superadmin | Miembros, código sí/no, última entrada |
| `POST /equipo` `{ email, rol: 'agente' \| 'cliente' }` | superadmin | Dar o quitar «agente» |
| `POST /equipo/:usuarioId/resetear-codigo` | superadmin | Solo a agentes |

## Pasar a Neon

1. Que Erdwin revise y fusione la PR #3 (015 y 016) y luego esta rama.
2. `pnpm migrate -- --estado` y, si solo falta la 017, `pnpm migrate -- --confirmar`. La 017 solo **añade**: la tabla `twoFactor`, la columna `user."twoFactorEnabled"`, `admin_verificaciones`, `auditoria_admin` con su trigger y dos tipos de aviso.
3. Nombrar a los dos socios con `node Database/Scripts/superadmin.js correo --confirmar` y que cada uno active su código.
4. **Antes de desplegar esta rama:** cualquier agente que ya exista tendrá que activar el código; hasta entonces no ve la cola.

## Pruebas

- **Backend:** `Tests/panelSeguro.test.js`, 26 pruebas (23 + 3 de la ficha y los señalados), todas en verde contra PGlite. La suite entera da **136 de 137**. La que falla (`pendientes015`, «pedir el aviso…») viene de antes y no la toca este cambio: compara la fecha en UTC con la hora de Cuba y falla entre las 00:00 y las 05:00 UTC.
- **Front:** lint y Vitest en verde (69 de 69).
- **Navegador**, en local y a 390 px: activar con QR y códigos de respaldo; panel abierto; pedir cambios y aprobar (avisos al dueño y auditoría comprobados en la base); añadir agente; fila del Perfil; entrar con contraseña + código malo y luego bueno; cerrar el panel y volver a abrirlo; Registro.

## Lo que queda

- Moderar opiniones reportadas. En el backend aún no hay tabla de reportes.
- Llaves de acceso (passkeys) como alternativa al código.
- Avisos de seguridad por correo, cuando haya Resend.
- Los códigos mal puestos **al entrar** no salen en el registro, solo los del panel. Los cuenta y los bloquea Better Auth.
