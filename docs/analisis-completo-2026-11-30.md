# Análisis completo de Citaly (front + backend) — 30-11-2026

**Fuera del análisis, a petición:** todo lo que necesita credenciales o cuentas de terceros (correo con Resend, Google, Turnstile, Cloudinary de producción) y el alojamiento y el dominio.

**Cómo se hizo:** comprobado en el código de hoy, no copiado de los documentos anteriores. Front: `eslint`, `vitest` y `vite build`, más búsquedas en `src/`. Backend: ramas y PR en GitHub, CI de la PR #3, rutas y migraciones. Las pruebas de API del backend no se volvieron a correr (necesitan la base PGlite aparte). La CI de la PR #3 pasa.

---

## Resumen

| Parte | % | Comentario |
|---|---|---|
| Front (pantallas, diseño, calidad) | **≈ 84 %** | Igual que el 25-11: desde entonces se trabajó la conexión, no los pendientes de calidad. |
| Backend (código escrito) | **≈ 95 %** | Sin contar correo, Turnstile ni hosting. Con ellos sería el ≈ 91 % del 28-11. |
| Backend **en `main`** | **≈ 75 %** | La 015 y la 016 están en Neon y el front las usa, pero su código sigue en la PR #3, sin fusionar. |
| Conexión front ↔ backend | **≈ 80 %** | Búsqueda, cercanos y parte de la ficha siguen leyendo la demo. |
| **Total V1 (sin credenciales ni hosting)** | **≈ 87 %** | Pesos: front 45, backend 40, conexión 15. |

Estado medido hoy:
- Front: lint de `src/` limpio, **69/69 pruebas**, build bien.
- `npx eslint .` desde la raíz da **1816 errores**: vienen de `video/` y `Claude outputs/`, que no están ignorados.
- Backend: PR #3 abierta con la CI en verde. La PR #4 (016) se fusionó **dentro de la rama de la #3**, no en `main`.

---

## 1. Lo más grave: `main` del backend va por detrás del front y de Neon

- `origin/main` del backend acaba en `339281a`, que llega hasta la migración 014.
- La 015 (mesas, plano, avisos, feed) y la 016 (pausa, express, días libres, suscripciones) están **aplicadas en Neon** y el front de `main` (`61d0c69`) ya las llama.
- Su código está en `nosotros/mesas-y-pendientes` (PR [erdwin123/backend-citaly#3](https://github.com/erdwin123/backend-citaly/pull/3)), que sigue abierta. La #4 se fusionó en esa rama.

**Riesgo:** quien arranque o despliegue el backend desde `main` tiene una base con tablas que su código no conoce, y un front que pide rutas que no existen: plano, mesas ocupadas, `/feed`, suscripciones y avisos de apertura dan 404.

**Arreglo:** que Erdwin revise y fusione la #3 en `main`. Es coordinación, no código, y va antes de todo lo demás.

---

## 2. Conexión front ↔ backend: lo que sigue saliendo de la demo

Con `VITE_API_URL` puesto, estas partes **siguen leyendo `getAllLocales()`**, que mezcla el catálogo de demo con los locales cuya ficha ya se abrió en esa visita (`src/services/locales.js:71`):

| Dónde | Qué pasa con backend real | Arreglo |
|---|---|---|
| `pages/Busqueda.jsx:31` | Un local nuevo de un dueño **no sale en la búsqueda** hasta que alguien abre su ficha. Los locales de demo sí salen. | Que busque en el servidor: `GET /api/local?name=…`, que ya existe y escapa `%`, o una ruta `/api/buscar` con filtros. |
| `DetalleLocal/LocalesCercanos.jsx` | «Cerca de aquí» solo enseña locales de demo o ya vistos. | Pedir los cercanos al servidor (por lat/lng) o sacarlos del `/feed`. |
| `Perfil/DatosPerfil.jsx`, `NuevoLocal.jsx`, `SeccionDescubre.jsx` | Lo mismo en menor grado. | Revisar uno por uno al pasar la búsqueda al servidor. |
| `mezclar()` en `services/locales.js:28` | Si el servidor no trae opiniones, fotos, descripción o mesas, **se rellenan con las de la demo**. En producción, un local real enseñaría opiniones inventadas. | Mezclar solo cuando `hayApi` sea falso o el id venga del sembrado de prueba. Con backend real, un hueco es un hueco: se ven el estado vacío y la foto vacía, que ya existen. |
| `Ayuda/FormContacto.jsx` | El mensaje se guarda en `localStorage` y no llega a nadie. | `POST /api/contacto` que lo guarde en una tabla. El correo, cuando haya Resend. |
| Pantalla del agente | El backend ya tiene la cola (`GET /api/local/revision`), aprobar y rechazar con motivo. En el front no hay pantalla: se aprueba a mano. | Una página `/agente` protegida por rol. |

`opiniones.js` y `usuarios.js` no llaman a la API, pero con backend las pantallas usan `guardarOpinion` del hook, así que esa parte ya va al servidor. Esos dos archivos quedan como camino de la demo.

---

## 3. Front: pendientes del 25-11 que siguen abiertos

| # | Qué | Estado hoy |
|---|---|---|
| 1.8 | CI del front (lint + test + build) | `pages.yml` solo hace build. **Además** el lint de la raíz falla por `video/` y `Claude outputs/`: si se añade a la CI tal cual, sale en rojo. Añadirlos a `globalIgnores` en `eslint.config.js`. |
| 7.1 | Captura de errores | No existe. Sirve un `POST /api/errores` propio, sin terceros: escuchar `error` y `unhandledrejection` y mandar el error desde `ErrorPagina`. El backend ya pone `requestId`. |
| 2.1 / 2.2 | Portada instantánea | La espera subió a **20 s** (`services/api.js:22`). Descubre sigue sin guardar el último feed. Con la red de Cuba es lo que más se nota. |
| 4.2 | Enlace estirado en tarjetas | Sin hacer: 10 `aria-label="Ver …"`. |
| 4.1 | Textos de 10 px | Sin hacer: 26 reglas de 10 px y 80 de 10–11 px. |
| 5.1 | Honeypot | Está en el registro y el alta. Falta en opiniones y contacto. |
| 6.1 | Fuente Merchant Copy | Sigue en TTF y con licencia solo personal (`index.css:28`). |
| 1.5 | Pruebas | Pasaron de 4 a 6 archivos. Faltan `validarPlano`, mesas por capacidad y juntas. |
| 8.1 | Carta para locales de mesas | No existe. Es lo más visible que le falta a un restaurante. |
| 4.3 / 4.4 | Contraste del tema claro y prueba con TalkBack | Sin comprobar. |

Nota de rendimiento: `EscenaTinta3D` (three.js, 548 KB) solo se carga en Nosotros, así que no pesa en la portada. Está bien así.

---

## 4. Backend: lo que queda sin contar terceros

| Qué | % | Falta |
|---|---|---|
| Reservas, mesas, plano, panel del dueño, suscripciones, opiniones | 100 % | — |
| Descubre | 95 % | Probar el ranking con uso real. |
| Avisos | 95 % | Push (sin credenciales, con VAPID propio); el correo queda fuera. |
| Panel del agente | 60 % | Moderar opiniones reportadas y categorías. |
| Búsqueda | — | Sin ruta propia con filtros y cercanía (ver §2). |
| Contacto y errores del front | 0 % | `POST /api/contacto` y `POST /api/errores`. |
| Operación | ≈ 70 % | Hay logs con `requestId`, CI y migraciones con un comando. Faltan alertas de 5xx, que van con el hosting. |

---

## 5. Orden en que lo atacaría

1. **Fusionar la PR #3 en `main` del backend** (Erdwin). Sin esto, todo lo demás se apoya en una rama.
2. **Cortar la demo cuando hay backend:** `mezclar()` sin opiniones ni fotos inventadas, búsqueda y cercanos contra el servidor. Es lo único que haría que la app **mienta** con datos reales. Front + una ruta de búsqueda en el backend.
3. ~~**Pantalla del agente.**~~ **Hecho el 30-11** con segundo factor (Google Authenticator), auditoría y superadmin solo por script: `docs/panel-seguro.md`. El backend está en la rama `nosotros/panel-seguro` (migración 017, sin aplicar en Neon).
4. **Errores y contacto al servidor** (`/api/errores`, `/api/contacto`) y honeypot en opiniones y contacto. Barato, y deja de perder información.
5. **Lint de la raíz y CI del front:** ignorar `video/` y `Claude outputs/`, y añadir lint + test a `pages.yml`. Media hora.
6. **Portada instantánea** (2.1 + 2.2): último feed guardado y espera corta para el feed.
7. **Accesibilidad rápida:** 4.2 y luego 4.1.
8. **Antes de lanzar:** Merchant Copy (6.1), contraste del claro (4.3), TalkBack (4.4), pruebas del plano (1.5).
9. **Producto:** carta (8.1), y después los apartados por tipo de local del análisis del 25-11.

Con 1–5 hechos, el total sube a **≈ 93 %**. Lo que quede ya es pulido, producto y lo que depende de credenciales y hosting.
