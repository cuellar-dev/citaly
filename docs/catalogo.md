# Catálogo de trabajos — todo lo pensado

> Lluvia de ideas del 04-12-2026, ya ordenada. Es la fuente de verdad del catálogo.
> En `docs/web-al-100.md` vive como **E5** (catálogo) y **E6** (red social de trabajos).
>
> Las partes del **SERVIDOR** van marcadas con un cartel grande: **🛠️ BACKEND**.
> Todo lo demás es de la web (front).
>
> **Dónde nos quedamos y qué sigue:** `docs/catalogo-siguiente.md`.

---

## 0. La idea en una frase

Los locales de trabajo visual (tatuajes, uñas, cejas, pestañas, pelo, barbería, maquillaje…) enseñan sus trabajos en un **catálogo bonito, que el dueño diseña a su gusto**, y el cliente reserva **desde la foto que le gustó** («Lo quiero así»). El dueño recibe la cita **con esa foto citada**, como un mensaje respondido en WhatsApp.

**Por qué:** a un tatuador o a una manicurista nadie los elige por el nombre: los elige por lo que ha visto de su trabajo. Hoy eso vive en Instagram y la reserva va por otro lado. Con el catálogo, ver y reservar pasan en el mismo sitio, y el dueño sabe qué trabajos atraen a la gente.

---

## 1. Dónde aparece

### 1.1 En la ficha del local

- **Pestaña «Trabajos»** en la barra de pestañas que se pega arriba al bajar (`PestanasLocal.jsx`), con su número: «Trabajos 38».
  - En locales visuales va **la primera**, antes que Servicios: la ficha está pensada como un embudo y lo que más convence es el trabajo.
  - Solo sale si el local tiene catálogo con fotos.
- **Sección «Trabajos»** justo bajo las cifras: una tira de miniaturas (la primera grande) y el botón **«Ver catálogo completo»**. Tocar una miniatura abre esa foto en grande dentro del catálogo.
- **No se añade un botón flotante más**: la barra de abajo con «Reservar» ya está fija, y dos botones flotando se pisan.

### 1.2 En Descubre

- **Insignia «38 trabajos»** sobre la foto de la tarjeta. Solo informativa: la tarjeta entera ya es un enlace a la ficha, y meter un botón dentro de un enlace es HTML inválido (y en 152 px quedaría un botón diminuto).
- **Fila «Trabajos recientes»** (Fase 3): fotos de trabajos en vez de locales; tocar una abre el catálogo en esa foto. Es el primer paso de la red social.

### 1.3 Su propia página

- `/local/:id/catalogo`, y `/local/:id/catalogo?foto=<id>` abre una foto en grande.
- **Enlace para compartir**: el dueño lo pone en la bio de Instagram y le trae clientes directamente a Citaly.

---

## 2. Tipos de bloque

El catálogo es una lista de **bloques** que el dueño ordena. Cada tipo tiene su forma de subir y su forma de verse.

| Bloque | Qué es | Cómo sube el dueño | Fase |
|---|---|---|---|
| **Portada** | Foto grande + frase de presentación arriba del todo. | 1 foto + 80 caracteres. Elige dónde va el texto (arriba, centro, abajo). | 1 |
| **Galería** | Fotos sueltas. | Elige varias a la vez. | 1 |
| **Antes / después** | Dos fotos con una línea que se arrastra para comparar. | Sube 2; se marcan solas por orden como antes y después; un botón ⇄ las intercambia. | 1 |
| **Estilo** | Una colección: portada, nombre del estilo, texto, sus fotos y «Reservar este estilo» (precio desde y duración). | Título, texto, fotos y servicio enlazado. | 2 (en la demo ya se ve) |
| **Proceso** | De 3 a 5 fotos numeradas, del boceto al resultado. | Sube en orden; se numeran solas. | 2 (en la demo ya se ve) |
| **Diseños disponibles** | Diseños listos para hacer, con «disponible» o «ya hecho» (los «flash» de los tatuadores). | Foto + interruptor disponible. | 2 |
| **Opinión + trabajo** | Una reseña real junto a la foto de ese trabajo. | Elige una opinión de sus citas. | 2 |
| **Colores / materiales** | Esmaltes, tintas o tonos que tiene. | Muestras de color con nombre. | 2 |
| Vídeo corto | — | Más adelante: cuesta guardarlo y servirlo. | — |

**Cada foto** lleva: título (opcional), servicio enlazado (opcional), etiquetas de estilo (de una lista por rubro + hasta 3 libres de 20 caracteres), punto de enfoque para recortar, «destacada», y en antes/después su papel (antes o después).

---

## 3. «Lo quiero así»: reservar con una foto de referencia (lo más fuerte)

### 3.1 Cómo se ve

1. En cada foto del catálogo (y en el visor grande) hay un botón **«Lo quiero así»**.
2. Lleva a la reserva: `/local/:id/reservar-cita?ref=<fotoId>`. Si la foto tiene servicio enlazado, **ese servicio sale ya marcado**.
3. Arriba de la reserva aparece la foto **citada como un mensaje respondido de WhatsApp**: barra de color a la izquierda, miniatura, «Tu referencia», título de la foto, y una ✕ para quitarla.
4. Si el cliente llegó sin foto: **«¿Tienes una referencia? Elígela del catálogo»** abre un selector con las fotos del local.
5. La referencia sale en el **resumen** de la reserva, en **Mis citas**, en la **cita del panel del dueño** y en el **aviso de nueva reserva** que le llega al dueño.

### 3.2 Reglas

- En la V1 se marca **1 foto**. Los datos ya permiten hasta 3 para cuando lo queramos.
- Si el dueño borra la foto después, la cita **conserva su referencia** (se guarda una copia).
- Solo sirven fotos **del mismo local**. Nunca se acepta una URL mandada por el cliente.

---

> # 🛠️ BACKEND — «Lo quiero así»
>
> **Esto es del servidor y se hace más adelante.** Hoy la web ya manda `referencias: [fotoId]` al reservar; el servidor actual lo **ignora sin fallar** (el controlador solo lee los campos que conoce), así que no rompe nada.
>
> **Migración `020Catalogo.sql`** (junto con las tablas del catálogo, §6):
>
> ```sql
> CREATE TABLE cita_referencias (
>   id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
>   cita_id      UUID NOT NULL REFERENCES citas(id) ON DELETE CASCADE,
>   foto_id      UUID REFERENCES catalogo_fotos(id) ON DELETE SET NULL,
>   url_copia    TEXT NOT NULL,          -- la sacamos NOSOTROS de catalogo_fotos.url
>   texto_copia  VARCHAR(60),            -- título de la foto en ese momento
>   orden        SMALLINT NOT NULL DEFAULT 0,
>   creada_en    TIMESTAMPTZ NOT NULL DEFAULT now(),
>   UNIQUE (cita_id, foto_id)
> );
> CREATE INDEX ON cita_referencias (foto_id);   -- para «Lo más pedido»
> ```
>
> **Por qué una tabla y no una columna en `citas`:** permite varias fotos por cita sin otra migración, guarda una copia aunque la foto se borre, y «Lo más pedido» sale con un `GROUP BY foto_id`.
>
> **`POST /api/citas/servicios`** acepta `referencias: [fotoId]` (opcional). Dentro de la **misma transacción** que crea la cita:
> 1. Que sea un array de como mucho `MAX_REFERENCIAS` (1 en V1) ids (UUID).
> 2. Cada foto **existe, es del mismo `local_id` que la cita y está visible**. Si no → **400** y no se crea la cita.
> 3. `url_copia` y `texto_copia` se copian **de la base de datos**, nunca del cuerpo de la petición.
>
> **Leer la referencia:** `GET` de Mis citas y de las citas del panel del dueño devuelven `referencias: [{ fotoId, url, texto }]`. El aviso de nueva cita al dueño incluye la miniatura.
>
> **Pruebas:** foto de otro local → 400; foto oculta → 400; más de 1 → 400; sin referencias → igual que hoy; borrar la foto → la cita sigue con `url_copia`.

---

## 4. Diseño: mucha libertad, pero fácil de comprobar

### 4.1 La idea central

**El dueño nunca escribe CSS ni HTML. Elige opciones, y cada opción es un valor de una lista cerrada.** Su catálogo se guarda como datos:

```json
{
  "v": 1,
  "ambiente": {
    "base": "tinta",
    "fondo": { "tipo": "degradado", "id": "carbon" },
    "acento": "#e11d48",
    "tipografia": "tinta",
    "esquinas": "suaves",
    "separacion": "normal"
  },
  "portada": { "foto": "f1", "frase": "Tinta fina, pulso firme.", "posicion": "abajo" },
  "bloques": [
    { "id": "b1", "tipo": "galeria", "titulo": "Lo último", "disposicion": "mosaico", "marco": "sin", "proporcion": "original", "fotos": ["f2", "f3"] }
  ]
}
```

- **Un solo archivo de reglas** (`src/utils/catalogo.js` en la web; el servidor tendrá su copia). Dice qué propiedades existen y qué valores admite cada una. **Lo que no esté en la lista se descarta y lo que falte se rellena con el valor por defecto.** Comprobar si algo es seguro = comprobar listas.
- **Añadir opciones a lo grande es barato:** un fondo, un marco o una tipografía nueva = una línea en ese archivo + su clase CSS. Sin migración (el diseño va en un JSONB).
- **`"v": 1`**: si un día cambia el formato, se sabe qué catálogos son viejos y se convierten sin romperlos.
- **La pantalla traduce cada valor a clases y variables CSS escritas por nosotros.** Nunca se mete texto del dueño en un `style`.

### 4.2 Todo lo que puede tocar el dueño

**Nivel catálogo (el ambiente):**

| Propiedad | Opciones | Cómo se controla |
|---|---|---|
| Ambiente base | `claro`, `tinta` (oscuro), `pastel`, `editorial`, `neon` (suave), `natural` | Lista de ids |
| Fondo | `liso` (color) · `degradado` (`atardecer`, `oceano`, `lavanda`, `carbon`, `durazno`, `bosque`) · `textura` (`papel`, `grano`, `puntos`, `lineas`) · `foto` propia | Color: hex que cumple `^#[0-9a-f]{6}$`. Degradado/textura: ids. Foto: **solo de su carpeta de Cloudinary** (en la demo, también Unsplash), con un velo automático para que el texto se lea |
| Color de acento | **Rueda de color libre** | Hex comprobado. El color del texto encima **lo calculamos nosotros** (claro u oscuro según la luminosidad) |
| Tipografía | `moderna`, `redonda`, `editorial`, `elegante`, `maquina`, `tinta` | Ids; fuentes servidas por nosotros (Outfit, Quicksand y fuentes del sistema: nada que descargar) |
| Esquinas | `rectas`, `suaves`, `redondas` | Id |
| Separación | `compacta`, `normal`, `aireada` | Id |
| Portada | foto, frase, posición del texto | Foto del catálogo; texto plano de 80 como mucho |
| Logo / firma | su imagen | Fase 2. Cloudinary, tamaño máximo |

**Nivel bloque (cada sección puede salirse del ambiente):**

| Propiedad | Opciones |
|---|---|
| Fondo propio | `heredar` · `superficie` · `acento` · `invertido` |
| Disposición (galería) | `cuadricula2`, `cuadricula3`, `mosaico`, `carrusel`, `destacada` (una grande + pequeñas), `tira` |
| Ancho | `normal` / `completo` |
| Marco de fotos | `sin`, `fino`, `polaroid`, `sombra`, `arco` |
| Proporción | `cuadrada`, `vertical`, `horizontal`, `original` |
| Alineación del texto | `izquierda` / `centro` |
| Título y texto | Texto plano (60 y 600 caracteres como mucho), con saltos de línea. Se pinta como texto de React, **nunca como HTML** |
| Animación de entrada | `ninguna`, `aparecer`, `deslizar` (siempre `ninguna` si el usuario pide menos movimiento) |

**Nivel foto:** título, servicio enlazado, etiquetas de estilo, punto de enfoque, destacada, papel (antes/después).

**Lo que siempre se queda fijo:** la cabecera de Citaly, el botón Reservar, «Lo quiero así» y que el texto se lea. Nada de código, fuentes externas ni enlaces fuera de Citaly.

**Topes:** 20 bloques y unas 60 fotos por local; 12 fotos por bloque; límite de subidas por hora.

**Resultado:** el dueño curioso que combina foto de fondo, mosaico, marcos polaroid y tipografía elegante tendrá algo muy distinto del que deja la plantilla, pero **ninguno puede romper nada**.

---

## 5. Que sea sencillo de hacer (el editor del dueño — Fase 2)

1. **Arranque en 3 pasos:** eliges rubro → eliges ambiente (con vista previa) → subes tus fotos. Sale un catálogo ya armado con la **plantilla de su rubro**. En dos minutos tiene algo bonito.
2. **Edición sobre el propio catálogo:** se ve tal como lo verá el cliente. Entre bloque y bloque, un «+». Al tocar un bloque se abre un panel desde abajo con las opciones **como miniaturas dibujadas**, no como nombres.
3. **Subida rápida:** varias fotos a la vez, comprimidas en el móvil antes de subir (WebP), recorte automático al centro; con el punto de enfoque se corrige. **Antes/después:** subes 2, se marcan solas, ⇄ para intercambiar, y se ve la línea deslizante al momento.
4. **Borrador y «Publicar»:** los cambios no se ven hasta publicar. Deshacer, y vista móvil / ordenador.
5. **Consejos amables:** «Tus fotos de cejas no tienen antes/después, ¿añades uno? Es lo que más reservas trae». Sin obligar.

**Plantillas por rubro:** Tatuajes (tinta oscuro, bloques de estilo y proceso), Uñas (pastel, galería + antes/después + colores), Cejas y pestañas (claro, antes/después primero), Peluquería/Barbería (editorial, galería destacada), Maquillaje (claro, estilo por ocasión).

---

> # 🛠️ BACKEND — Tablas, rutas y seguridad del catálogo
>
> **Todo esto es del servidor y se hace más adelante.** Hoy el catálogo vive en datos de prueba de la web (`src/data/trabajosDemo.js`).
>
> **Migración `020Catalogo.sql`** (ids como el resto de la base: `locales.id` y `usuarios.id` son TEXT; citas, servicios y lo nuevo, UUID):
>
> ```sql
> CREATE TABLE catalogos (
>   local_id        TEXT PRIMARY KEY REFERENCES locales(id) ON DELETE CASCADE,
>   diseno          JSONB NOT NULL,                -- ambiente + portada + orden de bloques (§4)
>   diseno_borrador JSONB,                         -- lo que edita el dueño hasta «Publicar»
>   version         SMALLINT NOT NULL DEFAULT 1,
>   publicado_en    TIMESTAMPTZ,
>   actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
> );
>
> CREATE TABLE catalogo_bloques (
>   id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
>   local_id  TEXT NOT NULL REFERENCES locales(id) ON DELETE CASCADE,
>   tipo      VARCHAR(20) NOT NULL CHECK (tipo IN ('galeria','antesDespues','estilo','proceso','disenos','opinion','colores')),
>   orden     SMALLINT NOT NULL,
>   visible   BOOLEAN NOT NULL DEFAULT true,
>   titulo    VARCHAR(60),
>   texto     VARCHAR(600),
>   servicio_id UUID REFERENCES servicios(id) ON DELETE SET NULL,
>   diseno    JSONB NOT NULL DEFAULT '{}'        -- disposición, marco, fondo… (§4.2)
> );
>
> CREATE TABLE catalogo_fotos (
>   id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
>   local_id   TEXT NOT NULL REFERENCES locales(id) ON DELETE CASCADE,
>   bloque_id  UUID REFERENCES catalogo_bloques(id) ON DELETE SET NULL,
>   public_id  TEXT NOT NULL,                     -- Cloudinary, carpeta del local
>   url        TEXT NOT NULL,                     -- la construye el servidor
>   orden      SMALLINT NOT NULL DEFAULT 0,
>   titulo     VARCHAR(60),
>   servicio_id UUID REFERENCES servicios(id) ON DELETE SET NULL,
>   rol        VARCHAR(8) CHECK (rol IN ('antes','despues')),
>   etiquetas  TEXT[] NOT NULL DEFAULT '{}',
>   enfoque    POINT,                             -- punto de enfoque 0..1
>   destacada  BOOLEAN NOT NULL DEFAULT false,
>   visible    BOOLEAN NOT NULL DEFAULT true,     -- false = oculta por el dueño o por moderación
>   oculta_por_moderacion BOOLEAN NOT NULL DEFAULT false,
>   creada_en  TIMESTAMPTZ NOT NULL DEFAULT now()
> );
> CREATE INDEX ON catalogo_fotos (local_id, visible);
>
> CREATE TABLE catalogo_denuncias (
>   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
>   foto_id UUID NOT NULL REFERENCES catalogo_fotos(id) ON DELETE CASCADE,
>   usuario_id TEXT REFERENCES usuarios(id) ON DELETE SET NULL,
>   motivo VARCHAR(20) NOT NULL,
>   creada_en TIMESTAMPTZ NOT NULL DEFAULT now()
> );
> -- + cita_referencias (§3)
> ```
>
> **Rutas:**
>
> | Ruta | Quién | Qué hace |
> |---|---|---|
> | `GET /api/catalogo/local/:id` | Cualquiera | Catálogo **publicado** + fotos visibles. Cacheable. |
> | `GET /api/catalogo/local/:id/borrador` | Dueño | El borrador para el editor. |
> | `PUT /api/catalogo/local/:id/borrador` | Dueño | Guarda diseño y bloques. **Valida contra el esquema** (abajo). |
> | `POST /api/catalogo/local/:id/publicar` | Dueño | Copia borrador → publicado. |
> | `POST /api/media/catalogo/:id/firma` | Dueño | Firma de subida a Cloudinary en **`citaly/locales/<id>/catalogo/`** (igual que las fotos de zonas). |
> | `POST /api/catalogo/local/:id/fotos` | Dueño | Registra la foto subida: comprueba que el `public_id` está en la carpeta del local. |
> | `PATCH/DELETE /api/catalogo/fotos/:fotoId` | Dueño | Editar o borrar. |
> | `POST /api/catalogo/fotos/:fotoId/denunciar` | Con sesión | Denuncia; a las N denuncias se oculta sola hasta revisarla. |
> | `GET /api/catalogo/local/:id/mas-pedido` | Dueño | «Lo más pedido» (Fase 3). |
>
> **Validación del diseño (lo que hace seguro dar libertad):**
> - Una copia del esquema de `src/utils/catalogo.js` (con zod o a mano). Para cada propiedad: **¿está en la lista?** Si no, 400.
> - Colores: `^#[0-9a-fA-F]{6}$` y nada más.
> - Textos: longitud máxima, sin etiquetas HTML (se guardan tal cual y la web los pinta como texto).
> - Fotos del diseño (portada, fondo): solo ids de `catalogo_fotos` **del mismo local**. Nunca URLs libres.
> - Topes: 20 bloques, 60 fotos por local, 12 por bloque, tamaño del JSON (p. ej. 16 KB).
> - Claves desconocidas → fuera (no se guardan).
>
> **Derechos y moderación:** al subir, el dueño marca «Son trabajos míos y tengo permiso de mis clientes» (se guarda la fecha). Botón «Denunciar» en el visor; el panel del equipo (017) tiene una lista de fotos denunciadas para ocultar o restaurar.
>
> **Límite de subidas:** N fotos por hora por local (como el resto de límites del servidor).

---

## 6. Fases

| Fase | Qué entra | Dónde |
|---|---|---|
| **1** | Página del catálogo (portada, galería, antes/después; y en la demo ya se ven estilo y proceso), pestaña y sección «Trabajos» en la ficha, visor grande, **«Lo quiero así» hasta la cita** (reserva, resumen, Mis citas), insignia en Descubre. | **Web: hecha con datos de prueba (05-12-2026).** 🛠️ Backend: pendiente (§3 y §5). |
| **2** | Editor completo del dueño (ambientes, fondos, disposiciones, marcos, tipografías), plantillas por rubro, borrador/publicar, bloques de diseños disponibles / opinión / colores, subida de fotos, denunciar. | Web + 🛠️ Backend |
| **3** | «Lo más pedido» para el dueño, fila «Trabajos recientes» en Descubre, guardar trabajos favoritos. | Web + 🛠️ Backend |
| **V3** | **Red social de trabajos** (E6): muro con los trabajos de todos los catálogos, seguir locales, guardar fotos, explorar por estilo y reservar desde la foto. | Web + 🛠️ Backend |

---

## 7. Lo que ya está en la web (Fase 1, datos de prueba)

- `src/utils/catalogo.js` — **el esquema**: listas de valores permitidos, `normalizarCatalogo()` (descarta lo desconocido, rellena por defecto), colores de texto calculados, variables CSS del ambiente.
- `src/data/trabajosDemo.js` — catálogos de prueba: **Tinta Negra Studio** (tatuajes), **Diva Nails** y **Esmalte Perfecto** (uñas), **Glam Studio** (pelo, cejas y maquillaje), **Aguja Sagrada** (tatuajes). Cada uno con un ambiente distinto.
- `src/services/catalogo.js` — de dónde sale el catálogo (hoy, la demo; con 🛠️ backend, `GET /api/catalogo/local/:id`).
- `src/components/Catalogo/` — la vista, los bloques, el visor, la tira de la ficha, la cita de referencia y el **panel de pruebas** (solo en la demo) para cambiar ambiente, fondo, acento, tipografía, esquinas y disposición en vivo.
- `src/pages/CatalogoLocal.jsx` — la página `/local/:id/catalogo`.
- Reserva de servicios: `?ref=<fotoId>`, la cita de referencia, el selector «Elígela del catálogo» y la referencia en el resumen, en Mis citas y en la cita del panel del dueño (en la demo, dos citas de hoy la traen).
- Pruebas del esquema: `src/utils/catalogo.test.js`.
- Cambio tras verlo: el bloque antes/después solo lleva «Lo quiero así» (el segundo botón «Quiero este cambio» hacía lo mismo y sobraba).

**Nota de la demo:** en antes/después, las fotos de prueba son de stock: el «antes» es la misma foto apagada con un filtro (`demoAntes`). Con fotos reales del dueño ese filtro no existe.
