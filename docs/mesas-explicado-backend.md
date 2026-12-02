# Reservas de mesa: «la mesa la da el local» — explicado para el backend

**Para:** Erdwin (backend).
**De:** Luis, con Claude.
**Fecha:** 02-12-2026. El trabajo se hizo la madrugada del 01-12-2026.
**Dónde está:**
- Front: `cuellar-dev/citaly`, rama `main`, commit `020c6ad`.
- Backend: `erdwin123/backend-citaly`, rama `nosotros/mesas-asignar`, commit `509e623`, en la **PR #6** contra `main`: https://github.com/erdwin123/backend-citaly/pull/6
- Migración nueva: `Database/Migrations/018MesaLaDaElLocal.sql`. **No está aplicada en Neon.**
- El documento técnico corto (rutas, archivos, pruebas) es `docs/mesas-asignar.md`, con copia en el backend en `Doc/MESAS_ASIGNAR.md`. **Este documento es el largo:** cuenta qué se decidió, por qué así y no de otra forma, qué se hizo en seguridad y qué falta. Se puede leer sin haber visto nada antes.

---

## Índice

1. [Resumen en un minuto](#1-resumen-en-un-minuto)
2. [Por qué se cambió](#2-por-qué-se-cambió)
3. [Cómo funciona ahora, paso a paso](#3-cómo-funciona-ahora-paso-a-paso)
4. [Las decisiones, una por una (y por qué no la otra opción)](#4-las-decisiones-una-por-una-y-por-qué-no-la-otra-opción)
5. [Seguridad: qué se hizo y por qué](#5-seguridad-qué-se-hizo-y-por-qué)
6. [Lo que cambia en el backend, archivo por archivo](#6-lo-que-cambia-en-el-backend-archivo-por-archivo)
7. [Rutas: qué se manda y qué vuelve](#7-rutas-qué-se-manda-y-qué-vuelve)
8. [La migración 018](#8-la-migración-018)
9. [Lo que se guarda en la ficha del local](#9-lo-que-se-guarda-en-la-ficha-del-local)
10. [Lo que cambia en el front (lo que te afecta)](#10-lo-que-cambia-en-el-front-lo-que-te-afecta)
11. [Pruebas: qué se probó y cómo](#11-pruebas-qué-se-probó-y-cómo)
12. [Problemas conocidos y lo que falta (léelo antes de fusionar)](#12-problemas-conocidos-y-lo-que-falta-léelo-antes-de-fusionar)
13. [Cómo desplegarlo](#13-cómo-desplegarlo)

---

## 1. Resumen en un minuto

- **Antes:** el cliente elegía su mesa en el plano. Citaly decidía qué mesas le «valían» a cada grupo.
- **Ahora:** el cliente dice **cuántos van, el día y la hora** (y si quiere, qué le gusta: ventana, terraza…). La reserva nace **pendiente y sin mesa**. El dueño **la acepta dándole mesa**, y eso **no tiene vuelta atrás**.
- Solo se puede reservar **lo que se puede sentar**: si a esa hora el grupo no cabe (por aforo o porque no queda mesa), la hora no se ofrece y el servidor responde 409.
- El cliente tiene que reservar con **2 horas** de antelación; el dueño tiene hasta **1 hora antes** para dar la mesa. Si no la da, la reserva se cancela sola.
- El dueño puede activar **«Dar mesas solo»**: Citaly da la mesa sola en los casos que él elija. **Juntar mesas siempre lo decide una persona.**
- Cuando el cliente recibe la mesa, le llega el aviso **«Tu mesa está lista»** y ve una tarjeta con su mesa, fotos de su zona y cómo llegar desde la puerta.

---

## 2. Por qué se cambió

Luis lo habló con su socio el 01-12-2026. Lo que no cuadraba:

1. **No es como reservan los restaurantes.** En la mayoría, uno dice «somos 4 a las 9» y el local le da sitio. Elegir la mesa concreta es raro.
2. **Citaly tenía que decidir si un grupo «cabía» en una mesa** (5 personas en una mesa de 4 que admite 6, ¿sí o no?). Eso es una decisión del local, no nuestra. Hacerlo nosotros era poco realista y daba problemas: el cliente veía mesas apagadas sin entender por qué.
3. **Pero tampoco queríamos asignar una mesa a ciegas.** El cliente quiere sentir que esa mesa es suya. Por eso, cuando el local se la da, se la enseñamos «bonita»: nombre, zona, fotos, cómo es y cómo llegar.

---

## 3. Cómo funciona ahora, paso a paso

### 3.1. El cliente reserva

1. Elige cuántos van (de 1 al máximo que cabe en el local).
2. Elige día y hora. Salen apagadas:
   - las que ya pasaron;
   - las que faltan **menos de 2 h** (`MESA_MUY_PRONTO`);
   - las que están **llenas para su grupo** (ver 3.2).
3. Opcional: qué le gusta (solo se ofrecen rasgos que tiene alguna mesa del local: ventana, al aire libre, con vista, accesible, trona, privado, enchufe), si celebran algo y una nota corta.
4. Pulsa «Pedir mesa». El front llama a `POST /api/citas/mesa` **sin mesa**.
5. El servidor crea la reserva en estado **0 (pendiente)** con `mesa_id = NULL`, avisa al local (`reserva_nueva`) y le programa el aviso «se acaba el plazo» (`mesa_por_vencer`).
6. El cliente ve «¡Reserva enviada! Ahora el local te prepara una mesa a tu medida».

### 3.2. ¿Cuándo cabe un grupo? (lo más importante del servidor)

Una hora se puede reservar para un grupo **solo si se cumplen las dos cosas**:

1. **Aforo:** las personas que ya hay en ese turno + el grupo nuevo no pasan del máximo que puso el dueño (si puso uno).
2. **Mesas:** queda alguna mesa (o mesas que el dueño marcó como unibles) para ese grupo, **contando también las reservas que aún esperan mesa**.

El punto 2 tiene truco: las reservas pendientes no tienen mesa, pero ya «ocupan» sitio. Para saber si cabe uno más, el servidor las **sienta de mentira** (`simularTurno` en `Utils/planoReserva.js`): cada grupo que espera se sienta en la mejor mesa que le tocaría, empezando por los grupos más grandes (son los que más cuesta sentar). Si después de eso queda mesa para el nuevo, entra; si no, 409 `SIN_MESA_PARA_GRUPO`. Si falla el aforo, 409 `AFORO_LLENO`.

Las mesas cerradas por un día libre (016) cuentan como ocupadas. Las mesas «solo en el local» **no** se usan en esta cuenta (están para quien llega sin reserva).

Ejemplo de por qué hacen falta las dos cosas: 10 mesas de 4 y aforo 40. Llegan diez parejas: ocupan 20 de 40 plazas, pero no queda ninguna mesa. Con solo el aforo, entraría una reserva más que nadie podría sentar.

### 3.3. El dueño da la mesa

En Mi Negocio, en un local de mesas:

- Arriba, la tira de días (como siempre).
- Debajo, **`‹ 11:00 ›`**: flechas para pasar de turno. Puntos debajo marcan los turnos con reservas esperando mesa.
- El aforo del turno con una barra (si hay aforo). Pasado lo cómodo avisa «estás cerca del límite». Si quedan plazas pero ninguna mesa libre, lo explica.
- El plano (o planos, si hay pisos o partes aparte) con las mesas **dadas** y **libres** a esa hora. Tocar una mesa dada enseña quién viene.
- **«Esperan mesa»:** las reservas nuevas de ese turno, con lo que pidieron y cuánto plazo queda (en rojo si quedan 30 min o menos).
- «Aceptar y dar mesa» → Citaly **sugiere** una mesa (la más justa para el grupo y, a igualdad, la que tiene lo que pidió el cliente). El dueño puede tocar otra, o **varias para juntar** (hasta 4, del mismo piso o parte). Se le explica el caso («Justo: Mesa 6 es para 4», «Irán un poco apretados…») y, antes de darla, sale **«No tiene vuelta atrás»** y tiene que confirmar.
- El front llama a `PATCH /api/citas/:id/local/:localId/confirmar` con `{ nuevoEstado: 1, mesaIds }`.
- El servidor comprueba todo otra vez (ver 5.4), guarda las mesas, pasa la reserva a **1** y manda al cliente **`mesa_asignada`**.

### 3.4. El cliente recibe la mesa

- Aviso «Tu mesa en ‹Local› está lista: Mesa 6, en la terraza. Te esperan el …».
- En Mis citas, la tarjeta **«Tu mesa»**: nombre en grande, zona, rasgos, fotos de su zona (si el dueño subió), el plano con un **camino a puntos desde la entrada**, una frase «Entrando, a la derecha, al fondo», qué decir en la puerta, cuántos minutos le guardan la mesa si llega tarde y el consumo mínimo.
- Después confirma «Voy pa allá» (1 → 2), como siempre.

### 3.5. Plazos y caducidad

- El cliente no puede reservar con menos de **2 h**.
- El dueño tiene hasta **1 h antes** para dar la mesa (antes eran 15 min desde que llegaba la reserva; en servicios sigue siendo así).
- **90 min antes** (30 min antes de que se acabe su plazo) le sale al dueño «Se acaba el plazo para dar una mesa».
- Si llega 1 h antes y sigue sin mesa, la tarea de cada minuto la cancela (`cancelada_por = 'tiempo'`) y avisa: al cliente «El local no llegó a darte mesa», al local «Reserva sin mesa cancelada».

### 3.6. «Dar mesas solo»

Es el antiguo «Aceptar solo» (misma columna `locales.aceptar_solo`), pero en locales de mesas abre sus opciones. En la pantalla **recomendamos que las mesas las dé una persona** (organiza mejor la sala). Si el dueño lo enciende, elige para cada caso «Lo miro yo» o «Que la dé Citaly»:

| Caso | Qué es | Ejemplo | Por defecto |
| --- | --- | --- | --- |
| `justa` | el grupo es justo lo cómodo de la mesa | 4 en una de 4 | Citaly |
| `menos` | menos que lo cómodo, pero llega al mínimo | 3 en una de 4 (desde 2) | el dueño |
| `mas` | más que lo cómodo, sin pasar de «apretados» | 5 en una de 4 que aguanta 6 | el dueño |
| `bajo` | menos que el mínimo de la mesa | 1 en una de mínimo 2 | el dueño |
| juntar | hay que unir mesas | 9 personas | **siempre el dueño** (no se puede cambiar) |

Cuando entra una reserva, el servidor busca la mejor mesa libre. **El caso lo marca esa mejor opción.** Si el dueño dijo «Citaly» para ese caso, se la da al momento (la reserva nace en 1 y el cliente recibe `mesa_asignada`). Si no, queda pendiente para el dueño.

Además, Citaly **nunca** da mesa sola si:
- hay que juntar mesas;
- con esa reserva se pasa de lo cómodo del aforo (en un aforo con rango);
- la única mesa es «solo en el local»;
- dándola dejaría sin sitio a alguien que ya esperaba mesa.

### 3.7. «Proponer otra hora» en mesas

Sigue funcionando. Diferencias:
- La hora propuesta tiene que dejar 2 h de margen.
- Si el cliente dice «Me vale», la reserva se mueve a la hora nueva y **vuelve a 0 (espera mesa)**, con su plazo de nuevo. No pasa a 2, porque aún no tiene mesa.

### 3.8. Lo que NO cambia

- Las reservas de **servicios**: igual que antes.
- El **cliente express** en mesas: el dueño sigue eligiendo la mesa al apuntarlo.
- Las reservas de mesa **de antes de la 018**: ya tienen mesa. Se aceptan como siempre, sin mandar mesas. Si se intenta darles otra mesa, 409 `MESA_YA_DADA`.

---

## 4. Las decisiones, una por una (y por qué no la otra opción)

Las marcadas **(Luis)** las eligió Luis expresamente. Las demás son decisiones técnicas nuestras, con el porqué.

### 4.1. El cliente no elige mesa **(Luis)**
- **Elegido:** el cliente dice personas, hora y gustos; el local da la mesa.
- **Descartado:** seguir eligiendo mesa (ver la sección 2), o asignar la mesa automáticamente siempre (le quita el control al local, que es quien conoce su sala).

### 4.2. Para saber si cabe un grupo: aforo **y** mesas **(Luis aprobó)**
- **Elegido:** las dos cosas a la vez (3.2).
- **Descartado: solo aforo.** Deja entrar reservas que nadie puede sentar (el ejemplo de las diez parejas).
- **Descartado: solo mesas.** El dueño quiere poder decir «no más de 40 a la vez» aunque tenga más sillas (personal, cocina).
- Luis pidió además **explicarle al dueño** el caso en que quedan plazas pero no mesas. Está en el formulario del aforo y en la sala.

### 4.3. Aforo fijo o en rango **(Luis)**
- **Elegido:** sin tope, un número (40) o un rango (35 a 40). Con rango, hasta 35 todo normal; de 35 a 40 se avisa «estás cerca del límite» y «Dar mesas solo» deja de dar mesa sola.
- Se guarda en `ficha.reservaMesa.aforo = { max, seguro }` (`seguro` es el primer número; `null` si es fijo).

### 4.4. Sentar «de mentira» a los que esperan mesa (técnica)
- **Elegido:** `simularTurno`: los pendientes se sientan en la mejor mesa que les tocaría, de mayor a menor grupo.
- **Descartado: reservar una mesa escondida al crear la reserva.** Sería elegir la mesa por el dueño sin decírselo, y si luego él elige otra, habría que «mover» la escondida. Más estado, más errores.
- **Descartado: no contar los pendientes.** Se llenaría de reservas que luego no caben.
- **Descartado: un emparejamiento óptimo** (probar todas las combinaciones). Es mucho más costoso y difícil de explicar. Con mesas de restaurante, el reparto «mayor grupo primero, mesa más justa» acierta casi siempre. **Límite conocido:** en casos raros puede decir «no cabe» cuando un reparto más listo sí cabría, o el dueño puede luego repartir distinto de lo simulado. Por eso el dueño siempre puede dar **cualquier** mesa libre: la simulación solo decide si se acepta la reserva, no qué mesa se da.

### 4.5. Qué mesa sugiere Citaly (técnica)
Orden: primero el caso (`justa` → `menos` → `mas` → `bajo` → juntar), luego la que tiene más de lo que pidió el cliente, luego las que se reservan por Citaly antes que las «solo en el local», luego la que menos sobra, luego la de menos mesas.
- **Por qué no al azar** (Luis lo mencionó como «random»): una pareja en una mesa de 6 deja sin sitio a un grupo después. La más justa aprovecha mejor la sala.

### 4.6. 2 horas para reservar, 1 hora para dar la mesa **(Luis)**
- Luis propuso 1 o 2 horas para el dueño y que el cliente no pudiera reservar en las 2 horas siguientes. Elegimos 1 h para el dueño: así siempre tiene al menos 1 h de margen (2 h − 1 h) y el cliente se entera de su mesa con 1 h por delante.
- Constantes compartidas en `Utils/planoReserva.js`: `ANTELACION_MESA_MIN = 120`, `PLAZO_ASIGNAR_MIN = 60`, `AVISO_PLAZO_MIN = 30`.

### 4.7. Dar la mesa no tiene vuelta atrás **(Luis)**
- Luis prefirió no dejar cambiar la mesa una vez dada, y avisar muy claro al dueño. Así el cliente nunca recibe «te cambiamos de mesa».
- El servidor lo hace cumplir: si la reserva ya tiene mesas → 409 `MESA_YA_DADA`; y no se puede volver a aceptar algo que ya está en 1.

### 4.8. Aceptar = dar mesa, en la **misma ruta** de confirmar (técnica)
- **Elegido:** `PATCH …/confirmar` acepta un `mesaIds` opcional. En mesas es obligatorio (salvo reservas viejas que ya traen mesa).
- **Descartado: una ruta nueva** (`…/dar-mesa`). Habría dos caminos para pasar de 0 a 1, y la máquina de estados (`actualizarEstadoCita`) dejaría de estar en un solo sitio. Con una sola ruta se reutilizan los permisos (`verifyRole(['dueno','encargado'])`), el límite de ritmo, el bloqueo de la fila y el control de que la reserva es de ese local.

### 4.9. `mesa_id` puede ser NULL, con un CHECK más fino (técnica)
- **Elegido:** el CHECK `citas_tipo_mesa_check` deja `mesa_id` NULL en una reserva con lugar **solo** si está en 0, 3 o 4. En 1 y 2 sigue obligando a tener mesa.
- **Descartado: quitar el CHECK.** Perderíamos la garantía de que una reserva aceptada siempre tiene mesa.
- **Descartado: una mesa «comodín» de mentira.** Ensucia los datos y el índice `citas_mesa_horario_activa_idx`.

### 4.10. La caducidad de mesas se calcula en JavaScript, no en SQL (técnica)
- La hora de la cita es «de pared» (hora de Cuba, sin zona). La tarea de cada minuto busca las pendientes de mesa de hoy y mañana y calcula en JS, con el mismo `instanteDeHoraLocal` que usa el resto del backend, cuáles ya pasaron su plazo. Luego las cancela en SQL por id.
- **Descartado: `(fecha + horario) AT TIME ZONE 'America/Havana'` en SQL.** Dependería de que la base tenga los datos de zonas horarias (en PGlite no está garantizado) y tendríamos la regla de la hora en dos sitios.

### 4.11. El aviso «se acaba el plazo» es una notificación programada (técnica)
- **Elegido:** se crea al momento con `programada_para` = 30 min antes del fin del plazo (el sistema de notificaciones ya solo enseña las que llegaron a su hora). Se **borra** al dar la mesa, al cancelar o al caducar.
- **Descartado: una tarea nueva cada minuto que busque reservas por vencer.** Más código y más consultas para lo mismo.

### 4.12. Lógica compartida copiada en el backend (como ya hacíamos)
- `src/plano/modelo.js` → `Utils/planoModelo.js` y `src/plano/reserva.js` → `Utils/planoReserva.js`, copiados tal cual con una cabecera.
- **Por qué:** front y servidor tienen que decidir **exactamente igual** si un grupo cabe y qué mesa se sugiere; si no, el front ofrecería horas que el servidor rechaza.
- **Descartado (por ahora): un paquete compartido.** Es lo correcto a la larga, pero cambia cómo se instalan los dos proyectos. Mientras tanto, la regla es: **si cambia uno de esos dos archivos en el front, se copia al backend y se corre `Tests/mesas.test.js`**.

### 4.13. El dueño puede usar las mesas «solo en el local» (técnica)
- Al dar mesa a mano, sí: son suyas y para eso las guarda. Citaly nunca las usa sola, ni cuenta con ellas para aceptar reservas.

### 4.14. Fotos por zona, no por mesa **(Luis)**
- Por zona (Terraza, Salón… y cada parte aparte): mucho menos trabajo para el dueño y casi igual de útil para el cliente. Hasta 4 por zona. Se recomienda mucho en pantalla.

### 4.15. Partes aparte en el plano **(Luis)**
- Además de hasta 3 pisos, hasta 3 «partes aparte» (zona de atrás, patio, pasillo) con su nombre, tamaño y forma, porque una zona trasera unida por un pasillo cuesta dibujarla dentro de la sala. Viven dentro del mismo plano (`pisos` con `parte: true`), así el servidor las valida con la misma función (`validarPlano`) y no hace falta tabla nueva.

### 4.16. «Aceptar solo» se convierte en «Dar mesas solo» **(Luis)**
- Misma columna `aceptar_solo`. En locales de servicios sigue siendo «Aceptar solo». En mesas, con los casos de 3.6 guardados en `ficha.reservaMesa.casos`.

### 4.17. Encargados que dan mesas **(Luis: «ya lo veremos»)**
- Hoy solo el dueño lo hace desde el panel. La ruta ya deja pasar a los `encargado` de `local_miembros`; falta invitar a encargados y su panel. Anotado como pendiente.

---

## 5. Seguridad: qué se hizo y por qué

La idea general: **el front solo ayuda; el que decide es el servidor.** Todo lo que el front comprueba, el servidor lo vuelve a comprobar, porque cualquiera puede llamar a la API saltándose la pantalla.

### 5.1. Quién puede hacer qué
| Acción | Quién | Cómo se comprueba |
| --- | --- | --- |
| Reservar mesa | cualquier cuenta con sesión | `requireAuth`; **el dueño o un encargado no pueden reservar en su local** (403 `RESERVA_PROPIA`, ya existía) |
| Dar mesa / rechazar / proponer hora | dueño o encargado **de ese local** | `verifyRole(['dueno','encargado'])` sobre el `:localId` de la ruta **y además** el servidor comprueba que la reserva es de ese local (400 `LOCAL_ID_MISMATCH`) **antes** de tocar ninguna mesa. Sin eso, el dueño de un local podría dar mesas en reservas de otro poniendo su propio `localId` en la ruta |
| «Me vale» / cancelar como cliente | solo el cliente de la reserva | `validarPermisoCita` (ya existía) |
| Ver cómo va cada turno (`mesas-ocupadas`) | público si el local es público; si no, solo su dueño o encargados (404 a los demás) | ya existía (F-13) |

### 5.2. Privacidad
- `GET /api/local/:id/mesas-ocupadas` ahora devuelve también `personas` y `esperando` por turno. **Son solo números** (cuántas personas, y cuántas tiene cada grupo que espera). Ni nombres, ni ids de usuario, ni ids de cita. La prueba lo comprueba («sin datos de quién reservó»).
- El cuadrito del dueño con «quién viene» sale de su propia lista de citas (`GET /api/citas/local/:id`, solo dueño/encargado). No se expone nada nuevo al público.

### 5.3. Lo que manda el cliente al reservar
- **`mesaIds`:** si llega, **400 `MESA_LA_DA_EL_LOCAL`**. Se rechaza a propósito en vez de ignorarlo: un front viejo (o alguien probando) no debe creer que eligió mesa.
- **`preferencias`:** solo ids de una lista cerrada (`RASGOS` del plano: `ventana`, `exterior`, `accesible`, `ninos`, `enchufe`, `fumadores`, `vista`, `privado`), sin repetir y como mucho tantos como rasgos hay. Cualquier otra cosa → 400. Se guardan en `citas.preferencias TEXT[]`. Así nunca entra texto libre por ahí.
- **`personas`:** entero de 1 a 60 (ya existía).
- **`notas_cliente`:** como mucho 300 caracteres (ya existía). El front junta la ocasión («Cumpleaños») y la nota en ese campo.
- **Hora:** solo `HH:MM`, que exista en el turno del local, que no haya pasado, 90 días como mucho (ya existía) **y al menos 2 h por delante** (nuevo, `MESA_MUY_PRONTO`).

### 5.4. Lo que manda el dueño al dar mesa (`darMesas` en `CitasService.js`)
Se comprueba todo en el servidor, aunque el front ya lo haya mirado:
1. `mesaIds` es una lista de 1 a 4 textos de hasta 40 caracteres, sin repetir (400).
2. Cada mesa existe en el plano y está activa (409 `MESA_NO_VALE`).
3. Si son varias, todas del mismo piso o parte (409 `MESA_NO_VALE`).
4. Ninguna está ya dada a esa hora, ni cerrada por un día libre (409 `TABLE_NOT_AVAILABLE`).
5. Caben: suma de «apretados» (o de «cómoda» si la mesa no tiene apretados) ≥ personas (409 `NO_CABEN`).
6. La reserva está pendiente (0), es de ese local y **no ha pasado su plazo** (409 `CITA_CADUCADA`).
7. La reserva no tenía ya mesas (409 `MESA_YA_DADA`).

### 5.5. Carreras (dos cosas a la vez)
- **Reservar y dar mesa usan el mismo candado por local y día** (`bloquearDiaDelLocal`, un `pg_advisory_xact_lock`). Dos reservas a la misma hora, o una reserva y un «dar mesa», esperan su turno. Así no pueden colarse dos grupos en el último hueco. La prueba «4 reservas a la vez para la última mesa libre: entra una sola» lo comprueba.
- **Al aceptar, la fila de la cita se bloquea** (`SELECT … FOR UPDATE`, ya existía), así la tarea de caducidad no puede cancelarla mientras el dueño le da mesa. La tarea usa `FOR UPDATE SKIP LOCKED`: si la fila está ocupada, la deja para el minuto siguiente.
- **Todo dentro de una transacción.** Si algo falla a mitad (por ejemplo, el aviso), no queda una mesa dada a medias.
- **Red de seguridad en la base:** el índice único `citas_mesa_horario_activa_idx` (de antes) sigue impidiendo dos citas activas con la misma primera mesa a la misma hora, aunque fallara todo lo demás.

### 5.6. «Dar mesas solo» no puede hacer daño
- Solo da mesa en los casos que el dueño eligió. Lo que llega de la ficha se normaliza (`casosDe`): cualquier valor que no sea exactamente `'auto'` cuenta como «lo mira el dueño». Si alguien mete basura en `ficha.reservaMesa.casos`, el resultado es el seguro: no se da mesa sola.
- El aforo se lee igual de forma defensiva (`aforoDe`): si no es un número positivo, se ignora; si `seguro` no es menor que `max`, se trata como aforo fijo.
- Nunca junta mesas, nunca usa «solo en el local», nunca pasa de lo cómodo del aforo y nunca deja sin sitio a quien ya esperaba (lo comprueba simulando el turno con la mesa ya dada).

### 5.7. El plano y los textos
- El plano solo entra por `PUT /api/local/:id/plano` (dueño o encargado) y **siempre** pasa por `validarPlano` (ya existía): solo tipos de pieza conocidos, números enteros recortados a sus rangos, textos sin caracteres de control ni `<` `>`, y límites (150 piezas, 80 mesas, 3 pisos…). Las partes aparte se validan con la misma función: como mucho 3, tamaño y forma de una lista cerrada, nombre limpio de 16 caracteres, ids sin repetir. **No hay forma de colar dibujo libre ni HTML.**
- En el front, nada de esto se pinta como HTML: el plano es SVG generado desde números y los textos van como texto (React los escapa).

### 5.8. Avisos
- `mesa_asignada` va **solo** al cliente de la reserva. `mesa_por_vencer` va a los dueños y encargados del local (los mismos que reciben `reserva_nueva`). Los textos no incluyen datos de otros clientes.
- Los avisos programados se borran al cancelar, al dar mesa y al caducar, para que nadie reciba «se acaba el plazo» de algo que ya no existe.

### 5.9. Límite de ritmo
- Sin cambios: reservar mesa usa `limites.reservar` (10 intentos cada 10 min por cuenta) y dar mesa usa `limites.cambiarCita` (60 cada 10 min), como el resto de rutas de citas.

### 5.10. Errores
- Todos los errores nuevos son `crearError` con un código propio y un mensaje para la persona, sin detalles internos ni mensajes de Postgres.

### 5.11. Fotos de las zonas (arreglado el 02-12-2026)
- Al principio el servidor **no validaba `ficha.fotosZonas`** y guardar la galería las borraba. Las dos cosas se arreglaron el 02-12-2026 en `main` del backend: ahora solo se aceptan fotos subidas a Citaly, con topes (6 zonas × 4 fotos), y la galería las respeta. Detalle en la sección 12.1.

---

## 6. Lo que cambia en el backend, archivo por archivo

| Archivo | Qué cambia |
| --- | --- |
| `Database/Migrations/018MesaLaDaElLocal.sql` | Nueva (ver sección 8). |
| `Utils/planoModelo.js` | Copia nueva del front: partes aparte (`pisos` con `parte`, `tamano`, `forma`; `LIMITES.partes = 3`), medidas por piso o parte, `zonasConFoto`, `zonaIdDe`, `resumenEspacio`. |
| `Utils/planoReserva.js` | Copia nueva del front: `casoDe`, `opcionesParaDueno`, `sugerirMesa`, `simularTurno`, `aforoDe`, `estadoAforo`, `cabeGrupo`, `casosDe`, `asignarSolo` y las constantes de plazos. `opcionesParaGrupo` sigue ahí (ya no la usa la reserva). |
| `Services/CitasService.js` | `createCitaConLugar` sin mesa (con `preferencias`, 2 h, cabe el grupo, «Dar mesas solo»); `darMesas`; `actualizarEstadoCita` acepta dando mesa y usa el plazo de mesa; `proponerHora` con plazos de mesa; `aceptarHora` deja la reserva sin mesa en 0; `caducarVencidas` caduca las de mesa 1 h antes; `avisarReservaNueva` manda `mesa_asignada` o programa `mesa_por_vencer`. Se quitó `comprobarMesasElegidas` (ya no se elige mesa). |
| `Services/DisponibilidadService.js` | `reservasMesaDelTurno` (cómo va un turno: mesas dadas, personas, los que esperan, mesas cerradas), `comprobarCabeGrupo` (aforo y mesas, 409), `comprobarHuecoParaCita` también para reservas sin mesa. |
| `Services/NotificacionesServices.js` | `crearNotificacionMesaAsignada`, `crearAvisoMesaPorVencer`, `crearNotificacionMesaNoDadaUsuario`, `crearNotificacionMesaNoDadaLocal`. |
| `Services/MesasService.js` | Los turnos que salen solo por un día libre llevan `personas: 0` y `esperando: []`. |
| `Models/MesasModel.js` | `getMesasOcupadas` devuelve `mesas` (ya dadas), `personas` y `esperando` por turno. |
| `Models/CitasModel.js` | Campo `preferencias` en lectura y al crear; `aceptarPropuestaSinMesa`; `caducarVencidas(minutos, executor, mesasVencidas)` (la regla de 15 min ahora solo para servicios). |
| `Models/NotificacionesModel.js` | Tipos `mesa_asignada` y `mesa_por_vencer` en la lista permitida; `borrarAvisosMesaPorVencer`; `borrarRecordatoriosFuturos` también borra `mesa_por_vencer`. |
| `Controller/CitasController.js` | POST mesa: 400 si llega `mesaIds`, pasa `preferencias`. Confirmar: pasa `mesaIds` (solo en la ruta del local). |
| `Utils/validaciones.js` | `validarCitaPayload`: una cita con lugar en 0 puede no traer `mesa_id`. |
| `Tests/mesas.test.js` | Reescritas las pruebas de reservar mesa (ver sección 11). |
| `Tests/panel016.test.js` | La prueba de mesa cerrada ya no manda `mesaIds` y espera `SIN_MESA_PARA_GRUPO`. |
| `Doc/MESAS_ASIGNAR.md` | Copia de `docs/mesas-asignar.md`. |

---

## 7. Rutas: qué se manda y qué vuelve

### `POST /api/citas/mesa`
Manda:
```json
{ "local_id": "…", "fecha": "2026-12-05", "horario": "20:00", "personas": 4,
  "preferencias": ["ventana"], "notas_cliente": "Cumpleaños · vamos con un carrito" }
```
Vuelve (201): la cita con `estado_reserva: 0`, `mesa_id: null`, `mesas: []`, `preferencias`. Si «Dar mesas solo» la asignó: `estado_reserva: 1` y `mesas: [{ id, nombre, capacidad, ubicacion }]` (`id` es el id de la pieza en el plano, p. ej. `m-6`).
Errores: 400 `MESA_LA_DA_EL_LOCAL`, 400 `VALIDATION_ERROR`, 409 `MESA_MUY_PRONTO`, 409 `AFORO_LLENO`, 409 `SIN_MESA_PARA_GRUPO`, 409 `LOCAL_SIN_PLANO`, 409 `LOCAL_SIN_MESAS`, 409 `DIA_CERRADO`, 409 `DEMASIADAS_PENDIENTES`, 403 `RESERVA_PROPIA`, más los de siempre (turno, cierre, 90 días…).

### `PATCH /api/citas/:citaId/local/:localId/confirmar`
Manda: `{ "nuevoEstado": 1, "mesaIds": ["m-2", "m-3"] }`
Vuelve (200): la cita en 1 con `mesas`.
Errores: 400 `EMPTY_TABLES_LIST` (sin mesas), 400 `DUPLICATE_TABLE_ID`, 400 `VALIDATION_ERROR`, 400 `LOCAL_ID_MISMATCH`, 409 `MESA_NO_VALE`, 409 `TABLE_NOT_AVAILABLE`, 409 `NO_CABEN`, 409 `MESA_YA_DADA`, 409 `CITA_CADUCADA`, 409 `INVALID_CITA_TRANSITION`, 403 (no es dueño/encargado).

### `GET /api/local/:id/mesas-ocupadas?desde=&hasta=` (o `?fecha=`)
Cada turno:
```json
{ "fecha": "2026-12-05", "horario": "20:00", "hasta": "21:00",
  "mesas": ["m-1"], "personas": 6, "esperando": [4] }
```
`mesas`: las ya dadas (y las cerradas por un día libre). `personas`: todas las del turno. `esperando`: personas de cada reserva que aún no tiene mesa, de mayor a menor.

### `PATCH …/proponer-hora` y `PATCH /api/citas/:citaId/usuario/aceptar-hora`
Ver 3.7. Error nuevo en proponer: 409 `MESA_MUY_PRONTO`.

### Avisos nuevos (`GET /api/notificaciones`)
`mesa_asignada` (al cliente) y `mesa_por_vencer` (al local, aparece a su hora). El front los pinta como «Tu mesa» (verde) y «Dar la mesa» (mostaza).

---

## 8. La migración 018

`Database/Migrations/018MesaLaDaElLocal.sql`. Va en una transacción (si algo falla, no cambia nada) y se puede aplicar dos veces sin problema.

1. **`citas_tipo_mesa_check`**: antes, una reserva con lugar siempre tenía `mesa_id`. Ahora puede ser NULL si está en 0 (espera mesa), 3 (cancelada sin llegar a tenerla) o 4 (hora propuesta). En 1 y 2, obligatoria.
2. **`citas.preferencias TEXT[] NOT NULL DEFAULT '{}'`**: lo que pidió el cliente.
3. **`notificaciones_tipo_check`**: añade `mesa_asignada` y `mesa_por_vencer` (mantiene todos los de la 017).

**Es segura con los datos de ahora:** solo añade una columna con valor por defecto y afloja un CHECK. Las reservas existentes ya cumplen el CHECK nuevo.
**Ojo si algún día hubiera que deshacerla:** volver al CHECK viejo fallaría si ya hay reservas sin mesa (en 0, 3 o 4). Habría que cancelarlas o borrarlas antes.

---

## 9. Lo que se guarda en la ficha del local

La ficha es el JSON libre del front (`locales.ficha`); el backend la guarda mezclando (`ficha || cambios`).

- `ficha.reservaMesa.aforo = { "max": 40, "seguro": 35 }` (`seguro: null` si es fijo; `aforo: null` sin tope).
- `ficha.reservaMesa.casos = { "justa": "auto", "menos": "dueno", "mas": "dueno", "bajo": "dueno" }`. Solo cuenta con `aceptar_solo = true`.
- `ficha.fotosZonas = { "<id de zona o de parte>": ["https://res.cloudinary.com/…", …] }`, hasta 4 por zona. **Ver el problema 12.1.**
- Las partes aparte van dentro del plano, no en la ficha.

---

## 10. Lo que cambia en el front (lo que te afecta)

- `src/plano/reserva.js` y `src/plano/modelo.js`: el original de las copias del backend.
- `src/services/reservasApi.js`: POST de mesa sin `mesaIds`, con `preferencias`; lee `personas` y `esperando` de `mesas-ocupadas`.
- `src/services/citasNegocio.js`: `asignarMesaApi(localId, citaId, mesaIds)`; lee `mesas`, `preferencias` y `notas_cliente` de cada cita.
- `src/services/misCitasApi.js`: sin `mesas`, la cita no tiene mesa (`mesa: null`).
- `src/services/notificaciones.js`: `mesa_asignada` → «tuMesa»; `mesa_por_vencer` → «darMesa» (la cuenta atrás usaría `n.mesa_vence`, que el backend **no** manda todavía; sin ella el aviso sale sin cuenta atrás, el texto ya dice el plazo).
- `src/services/localesApi.js`: antes de guardar, sube a Cloudinary las fotos `data:` de `fotosZonas` con la misma firma que la galería.
- Sin backend (modo demo), todo funciona con datos del navegador (`src/services/mesasDemo.js`); no afecta al servidor.

---

## 11. Pruebas: qué se probó y cómo

### Front (01-12-2026)
- `npx vitest run`: 81 pruebas bien. 11 nuevas en `src/plano/reserva.test.js` (casos, sugerencia, simulación, aforo, «Dar mesas solo», partes aparte).
- `npx eslint src` limpio y `npx vite build` bien.
- En el navegador, modo demo: reservar sin mesa → «preparando tu mesa» → en Mi Negocio sugiere la mesa, pide confirmar y la da → en Mis citas sale «Tu mesa» con el camino desde la entrada.

### Backend (01-12-2026)
Base PGlite nueva (las 18 migraciones se aplicaron bien, también la 018), backend en local. **Nunca contra Neon.**
`Tests/mesas.test.js`, reescrito, prueba:
- reservar sin mesa: 201, pendiente, sin mesa, con preferencias; aviso al dueño; `mesa_por_vencer` programado; `mesas-ocupadas` con `personas` y `esperando`; **sin datos de nadie**; 400 con `mesaIds`; 400 con preferencias raras;
- dar mesa: sin mesas 400; con mesa 200 y aviso `mesa_asignada`; el aviso del plazo se borra; no se cambia después; mesa ya dada 409; mesa inexistente 409; repetida 400; `NO_CABEN`; mesa «solo en el local» sí; juntar sí; **el dueño de otro local no puede**;
- solo se reserva si cabe: 20 personas 409; tres parejas entran y la cuarta no (aunque nadie tenga mesa dada); aforo 6 → `AFORO_LLENO`;
- menos de 2 h → `MESA_MUY_PRONTO` (solo corre si en Cuba es entre las 11:00 y las 21:00; esa noche se saltó);
- mismas reglas que servicios (turno, segundos, cierre, personas, notas, 90 días, reserva propia, local de servicios, sin sesión);
- **4 reservas a la vez para la última mesa: entra una sola**;
- cancelar libera el sitio y borra el aviso del plazo;
- «Proponer otra hora» y «Me vale» → vuelve a 0 a la hora nueva y luego se da mesa;
- «Dar mesas solo»: caso justo → mesa al momento; caso del dueño → pendiente; 7 personas (juntar) → pendiente;
- sin mesa 1 h antes → se cancela sola (`tiempo`) y avisa (espera a la tarea de cada minuto, hasta 80 s).

Resultado de la suite completa esa noche: **106 bien, 1 saltada (la de las 2 h, por la hora), 1 fallo** en «Avísame cuando abra», que no tocamos y que ya está arreglado en `main` (`ac3aa1e`).

### Lo que NO se probó
- Nada contra Neon.
- El front contra el backend de verdad (solo en demo), y en especial subir fotos de zonas.
- Ver salir en vivo el aviso `mesa_por_vencer` a su hora (se comprobó que la fila se crea y se borra).

---

## 12. Problemas conocidos y lo que falta (léelo antes de fusionar)

### 12.1. Fotos de zonas: sin validar en el servidor y se podían borrar solas — ✅ ARREGLADO el 02-12-2026 (en `main` del backend)
Al repasar todo para este documento (02-12-2026) encontramos dos fallos. **Se arreglaron el mismo día, directo en `main` del backend** (no hace falta esperar a la PR #6: tocan archivos que la PR no toca). Detalle completo en la entrada del 02-12-2026 de `docs/mesas-asignar.md`.
1. **Seguridad (antes):** `validarFicha` (en `Services/localServices.js`) comprobaba que `ficha.urls` y `ficha.url` fueran de Cloudinary, pero **no miraba `ficha.fotosZonas`**. Un dueño, llamando a la API a mano, podía guardar cualquier URL. Esas fotos se enseñan a sus clientes en «Tu mesa». No ejecutaban código (van en `<img>`), pero podían ser fotos de otra web o una imagen para saber quién la abre.
   **Ahora:** si llega `ficha.fotosZonas`, tiene que ser un objeto con **6 zonas como mucho**, cada clave un id de pieza o parte del plano (`/^[A-Za-z0-9_-]{1,40}$/`) y cada valor una lista de **4 fotos como mucho**, todas de nuestra nube de Cloudinary (`validarUrlCloudinary`). Si no, 400. **Por qué así:** es exactamente la misma regla que ya tenía la galería (solo fotos subidas a Citaly), con topes para que nadie infle la ficha. **Por qué no otra cosa:** limpiar en silencio las URLs malas haría creer al dueño que se guardaron; rechazar con 400 es lo que ya hace la galería.
2. **Fotos que se perdían (antes):** las fotos de zonas se suben con la misma firma que la galería, así que quedan registradas en `local_imagenes`. Al guardar la galería, `MediaService.sincronizarConFicha` **borraba de la base y de Cloudinary toda foto registrada que no estuviera en `ficha.urls`**, y las de las zonas no estaban ahí. Además gastaban el cupo de 10 fotos del local.
   **Ahora:** `sincronizarConFicha` recibe también las fotos de las zonas y **las conserva** (nunca son portada y van detrás de las de la galería). La sincronización corre si cambia la galería **o** las zonas; para lo que no llega usa lo ya guardado en la ficha. Un local viejo sin galería en la ficha no se sincroniza (si no, se borrarían todas sus fotos). El cupo sube de 10 a **34** (10 de galería + 6 × 4 de zonas).
   **Por qué así y no con una columna nueva** («esta foto es de zona») en `local_imagenes`: la ficha ya es la que manda sobre qué fotos existen (decisión de la 016); añadir otra fuente de verdad obligaría a migrar y a mantener las dos de acuerdo. Con la ficha basta: lo que está en la galería o en las zonas se queda; lo demás se borra.
   - El front aplica el mismo tope de 6 zonas antes de enviar, para que el dueño no se encuentre un 400.
   - Prueba nueva en `Tests/panel016.test.js`: «fotos de zonas: solo de Cloudinary, con tope, y guardar la galería no las borra».

### 12.2. Otros pendientes
- **Fusionar la PR #6** y aplicar en Neon **la 017 y la 018** (ver sección 13).
- **Encargados del local** con permiso de dar mesas (4.17).
- **`mesa_vence` en las notificaciones** para que el aviso «Dar la mesa» tenga cuenta atrás en el front (hoy sale sin ella).
- **Copias del plano:** si alguien cambia `src/plano/modelo.js` o `src/plano/reserva.js` en el front, hay que copiarlos al backend (4.12).
- El **título del commit `509e623`** lleva un carácter invisible al principio (un BOM). Es solo estético; se puede arreglar al fusionar con «Squash and merge» escribiendo el título de nuevo.
- En la demo del front, el editor de la sala de Al Medio se queda en el primer paso (ya pasaba antes; no afecta al backend).
- El video de presentación sigue enseñando al cliente eligiendo mesa.

---

## 13. Cómo desplegarlo

1. Revisar y fusionar la **PR #6** en `main`. (El arreglo de las fotos de zonas, 12.1, ya está en `main` y se metió también en la rama de la PR, así que no hay conflictos.)
2. Antes de tocar Neon, hacer una rama o copia de la base en Neon.
3. `pnpm migrate -- --estado` → tiene que decir que faltan **017** y **018**.
4. `pnpm migrate -- --confirmar` → aplica las dos, en orden.
5. Desplegar el backend.
6. El front de `main` ya usa todo esto. Ojo: **hasta que el backend esté desplegado, reservar mesa desde el front de `main` falla**, porque el backend viejo pide `mesaIds` y el front ya no los manda.
