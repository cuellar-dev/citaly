# Catálogo de trabajos — dónde nos quedamos y qué sigue

> **Para un chat nuevo:** lee este archivo entero y después `docs/catalogo.md`, que es la fuente de verdad del diseño, las tablas y las rutas.
> No hace falta leer nada más para seguir.
> Actualizado el **05-12-2026**.

---

## 1. Qué es, en dos líneas

Los locales de trabajo visual (tatuajes, uñas, cejas, pelo…) enseñan sus trabajos en un catálogo que el dueño diseña a su gusto, dentro de unas listas cerradas y seguras.
El cliente reserva desde la foto que le gustó (**«Lo quiero así»**), y el dueño recibe la cita con esa foto citada, como una respuesta de WhatsApp. Esto es lo más importante del catálogo para el usuario.

En `docs/web-al-100.md` es la fila **E5** (🟡). La red social de trabajos es la **E6**, que queda para la V3 o más adelante.

---

## 2. Estado actual

| Parte | Estado |
|---|---|
| **Fase 1 web** (página del catálogo, pestaña y tira en la ficha, visor, «Lo quiero así» hasta la cita, insignia en Descubre) | ✅ Hecha **con datos de prueba**, sin servidor. Está en `main`, en el commit «Catálogo de trabajos, Fase 1 web…» |
| Arreglos visuales del 05-12 (fundido de la portada y barra de reserva sin cortes) | ✅ Hechos y revisados en el navegador |
| 🛠️ **Backend** (migración `020Catalogo.sql`, rutas, `referencias` al reservar) | ❌ Sin empezar |
| **Fase 2** (editor del dueño) | ❌ Sin empezar |
| Lint (`npx eslint src`) y tests (`npx vitest run`, 91) | ✅ Pasan |

**Fuera del commit, a propósito:** `.claude/launch.json`, `video/` y `Claude outputs/` son de otros temas.

**Copia del MD en el backend:** `backend-citaly-main/Doc/WEB_AL_100.md` ya tiene la entrada del catálogo, pero **está sin commit**.
`backend-citaly-main` es otro repositorio y está en la rama `nosotros/busqueda-contacto` (PR #7, abierta). Esa entrada no debe ir a la PR #7: hay que commitearla en la rama del catálogo cuando se empiece el backend, o donde diga el usuario.

---

## 3. Cómo verlo funcionando

```powershell
pnpm exec vite --mode demo --port 5180
```

En `.claude/launch.json` es la configuración **«demo»** (`preview_start {name: "demo"}`). En la demo `hayApi` es `false`, así que todo sale de los datos de prueba.

| Ruta | Qué ver |
|---|---|
| `/local/tinta-negra-studio/catalogo` | Ambiente **tinta** (oscuro), degradado carbón |
| `/local/diva-nails/catalogo` | **Pastel**, degradado lavanda |
| `/local/esmalte-perfecto/catalogo` | **Natural**, textura de papel |
| `/local/glam-studio/catalogo` | **Editorial**, tipografía elegante |
| `/local/aguja-sagrada/catalogo` | **Neón**, con foto de fondo y tipografía de máquina |
| `/local/<id>` | Ficha: la pestaña «Trabajos» va primera y abajo está la tira «Sus trabajos» |
| `/local/<id>/catalogo?foto=<fotoId>` | Abre esa foto en el visor |
| «Lo quiero así» → reserva | Sale la cita de la foto, «Cambiar foto», ✕ y la fila «Referencia» en el resumen |
| `/mis-citas` y el panel del dueño | La cita con la foto («Lo quiere así»). En la demo, las citas de hoy `hoy-1` y `hoy-4` ya la traen |

En la demo hay un botón **«Probar diseño»** (el panel de pruebas) para cambiar en vivo el ambiente, el fondo, el acento, la tipografía, las esquinas y la disposición. Solo sale si `import.meta.env.DEV || !hayApi`.

---

## 4. Mapa de archivos

| Archivo | Para qué |
|---|---|
| `src/utils/catalogo.js` | **El esquema.** Listas cerradas (AMBIENTES, DEGRADADOS, TEXTURAS, TIPOGRAFIAS, DISPOSICIONES, MARCOS…). `normalizarCatalogo()` descarta lo desconocido y rellena por defecto. Calcula el contraste WCAG para el color del texto. `varsAmbiente()` da las variables `--cat-*` y `clasesAmbiente()` las clases. También `trabajosDe` y `rutaQuieroAsi` |
| `src/utils/catalogo.test.js` | Pruebas del esquema, la seguridad y el contraste |
| `src/data/trabajosDemo.js` | Los 5 catálogos de prueba (fotos de Unsplash ya comprobadas). `demoAntes` apaga la foto para fingir el «antes» |
| `src/services/catalogo.js` | `cargarCatalogo`, `useCatalogo(localId)` y la caché. **Aquí se enchufa el servidor** (`GET /api/catalogo/local/:id`) |
| `src/components/Catalogo/CatalogoVista.jsx` | Portada, bloques (galería, antes/después, estilo, proceso) y fotos |
| `src/components/Catalogo/AntesDespues.jsx` | La línea deslizante: un `range` invisible y `clip-path` |
| `src/components/Catalogo/VisorTrabajo.jsx` | La foto en grande, con flechas y Esc |
| `src/components/Catalogo/TiraTrabajos.jsx` | La tira de la ficha: 5 fotos y «Ver catálogo completo» |
| `src/components/Catalogo/CitaReferencia.jsx` | La cita de la foto en la reserva, Mis citas y el panel. También el selector «Elígela del catálogo» |
| `src/components/Catalogo/PanelPruebasCatalogo.jsx` y `pruebas.js` | El panel «Probar diseño» (solo en la demo) |
| `src/components/Catalogo/catalogo.css` | Todos los estilos del catálogo. Abajo están el fundido de la portada (`mask-image`) y `.cat-pagina .local-barra` |
| `src/pages/CatalogoLocal.jsx` | La página `/local/:id/catalogo`, envuelta en `.cat-pagina` con `varsAmbiente` |
| `src/pages/ReservarSinLugar.jsx` | `?ref=<fotoId>` y `referencias` al reservar |
| `src/services/reservasApi.js` y `misCitasApi.js` | Mandan y leen `referencias`. El servidor de hoy **ignora el campo sin fallar** |
| `src/components/Negocio/CitaDueno.jsx` | «· con foto» en la línea y «{nombre} lo quiere así» en el detalle |
| `src/components/Descubre/TarjetaLocalCompacta.jsx` | La insignia «N trabajos» (solo informativa) |
| `docs/catalogo.md` | El plan completo. Las partes del servidor van en carteles **🛠️ BACKEND** |

---

## 5. Qué sigue, por orden

### Paso 1 — Rondas de diseño (lo siguiente, salvo que el usuario diga otra cosa)

El usuario quiere **ir viendo los diseños y corregirlos por rondas** antes de construir el editor. Él manda capturas con lo que no le gusta y se arregla en `catalogo.css` o `trabajosDemo.js`.

Ideas que quedaron sin hacer, para proponer y no para hacer sin preguntar:

- En la demo solo hay **estilo** y **proceso** en algunos catálogos. Se podrían repartir mejor para ver todas las combinaciones.
- Comprobar `aguja-sagrada` (foto de fondo con `background-attachment: fixed`) en un móvil real. En iOS `fixed` no funciona igual.

### Paso 2 — 🛠️ Backend del catálogo

Todo está escrito en `docs/catalogo.md` (§3 y §5, en los carteles BACKEND).

1. **Rama nueva** en `backend-citaly-main`, por ejemplo `nosotros/catalogo`, que salga de `main` y no de la rama de la PR #7.
2. Migración **`020Catalogo.sql`**: `catalogos`, `catalogo_bloques`, `catalogo_fotos`, `catalogo_denuncias` y `cita_referencias`. Los ids van **como el resto de la base**: `locales.id` y `usuarios.id` son TEXT; citas, servicios y las tablas nuevas, UUID. Se aplica con `pnpm migrate`.
3. Rutas `GET/PUT /api/catalogo/...`, la firma de Cloudinary en `citaly/locales/<id>/catalogo/` y las denuncias.
4. `POST /api/citas/servicios` acepta `referencias: [fotoId]`. Solo se admiten fotos visibles **del mismo local**, y la URL la copia el servidor, nunca el cliente.
5. Una copia del esquema de `src/utils/catalogo.js` en el servidor: lo que no esté en la lista devuelve 400.
6. **PR** y entrada fechada en `docs/web-al-100.md` **más la copia idéntica** en `backend-citaly-main/Doc/WEB_AL_100.md` (aquí va también la entrada del catálogo que está sin commit, ver §2).
7. En la web: `src/services/catalogo.js` pide al servidor cuando `hayApi` es `true`, y se quita `demoAntes`.

### Paso 3 — Fase 2: el editor del dueño

Descrito en `docs/catalogo.md` §5: arranque en 3 pasos con plantillas por rubro, edición sobre el propio catálogo con un «+» entre bloques, opciones **como miniaturas dibujadas**, subida de varias fotos comprimidas a WebP, borrador y «Publicar».
Necesita el backend del paso 2. El panel «Probar diseño» ya demuestra que cambiar todo en vivo funciona, y se puede usar como base.

### Paso 4 — Fase 3 y V3

«Lo más pedido» para el dueño, la fila «Trabajos recientes» en Descubre y guardar trabajos favoritos. Después, la red social (E6).

---

## 6. Decisiones ya tomadas (no volver a discutirlas)

- **Dónde va:** pestaña **«Trabajos»** en la barra pegada de la ficha, la primera en locales visuales. **No** va como botón flotante, porque ya está la barra de Reservar.
- **En Descubre** solo va una **insignia** informativa, no un botón: la tarjeta ya es un enlace y un botón dentro de un enlace es HTML inválido.
- **Libertad del dueño** amplia, pero **siempre con listas cerradas**: nada de HTML, CSS libre, fuentes externas ni URLs libres. Los colores son hex validados y el color del texto lo calculamos nosotros.
- **Fotos** solo de `res.cloudinary.com` (la carpeta del local). En la demo también vale `images.unsplash.com`.
- El bloque antes/después **solo** lleva «Lo quiero así». El segundo botón, «Quiero este cambio», se quitó porque hacía lo mismo.
- El fondo de la portada y de la barra de abajo **se funden con el color que eligió el dueño** (`--cat-fondo-abajo`), sin franjas ni cortes.

---

## 7. Reglas del usuario y trampas conocidas

- **Habla en español** con el usuario y explica las cosas claro.
- **No commitear ni hacer push sin que lo pida.** El backend va **en rama aparte y con PR**.
- **Cada cambio de backend** lleva una entrada fechada en `docs/web-al-100.md` y una copia idéntica en `backend-citaly-main/Doc/WEB_AL_100.md`.
- **Nada de chispitas o destellos** (sparkles): no son de la marca.
- **El navegador se usa solo al terminar** algo o en casos puntuales, no a cada cambio.
- **Conexión lenta:** di el tamaño antes de descargar algo grande.
- **No hay Python** en la máquina. Para editar con scripts, usa Node.
- **Varios archivos tienen finales de línea CRLF** (`CitaServicio.jsx`, `CitaDueno.jsx`, `citasNegocioDemo.js`…). Si un reemplazo por texto falla, es eso: detecta el EOL.
- La regla de lint `react-refresh` obliga a sacar a otro archivo lo que no sea un componente (por eso existen `pruebas.js` y `rutaQuieroAsi` en `utils/catalogo.js`).
- Al revisar en el navegador, si haces clics seguidos en el panel de pruebas sin pausas, se pisan unos a otros. No es un fallo de verdad: pon una pausa entre clic y clic.
