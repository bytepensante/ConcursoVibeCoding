# Rumbo Puno

Web en español para encontrar puntos de embarque del transporte local dentro de la región Puno. Vite, JavaScript, HTML y CSS, sin backend. El catálogo es local; el mapa interactivo usa Leaflet instalado con npm y teselas externas de OpenStreetMap.

## Ejecutar

Requiere Node.js 20.19+ o 22.12+ y npm.

```sh
npm ci
npm run dev
```

Abre la URL local que imprime Vite, normalmente `http://127.0.0.1:5173/`. Mantén el servidor en ejecución mientras usas la aplicación. Abrir `index.html` con doble clic (`file://`) permite ver los estilos y un aviso de ayuda, pero el catálogo y los filtros requieren el servidor de Vite.

`npm ci` instala las versiones del archivo `package-lock.json`. Usa `npm install` si necesitas cambiar dependencias. No se necesitan claves, archivo `.env` ni configuración de backend. Solo el mapa base necesita conexión a Internet; el buscador y las fichas usan el catálogo local.

Para generar y revisar la versión de producción:

```sh
npm run build
npm run preview
```

`dist/` contiene la web compilada. `npm test` comprueba integridad del catálogo, relaciones, fuentes y filtros, incluida la distinción entre salidas directas y el acceso a Llachón.

`npm run preview` sirve la compilación, normalmente en `http://127.0.0.1:4173/`. No abras el HTML de `dist/` directamente. Si un puerto está ocupado, usa la URL que imprima Vite.

## Estructura del proyecto

```text
index.html                    Pantalla y estructura accesible
src/main.js                   Buscador, fichas y alternancia de vistas
src/catalogo.js               Consultas y normalización de nombres
src/ubicaciones.js            Validación y separación de ubicaciones
src/referencias.js            Referencias y requisitos para dibujar sus marcadores
src/mapa.js                   Leaflet, marcadores y fallos del mapa base
src/style.css                 Estilos adaptables a celular y escritorio
src/data/catalogo.json        Registros documentados
src/data/demo-mapa.json       Ejemplos ficticios separados y optativos
tests/                        Pruebas de catálogo, búsqueda y ubicaciones
HISTORIAL_PROMPTS.md           Mensajes íntegros, herramientas y verificaciones
```

## Modelo de datos

El catálogo está en `src/data/catalogo.json`:

- `ciudadesSalida`: Puno y Juliaca.
- `puntosEmbarque`: ubicación de embarque, ciudad, tipo y referencia. `coordenadas: null` significa ubicación precisa desconocida; nunca se sustituye por `0,0` ni por un centro urbano.
- Las coordenadas conocidas usan `{ "latitud": número, "longitud": número }` y `fuentesCoordenadas` conserva su procedencia, separada de las fuentes de las salidas. Los dos puntos iniciales permanecen sin coordenadas: no se pudo comprobar su posición precisa.
- Cada punto admite varias `referencias`: `{ id, nombre, descripcion, estado, fuentes, coordenadas, estadoCoordenadas, fuentesCoordenadas }`. `fuentes` respalda la descripción; `fuentesCoordenadas` respalda la posición. Solo se dibuja una referencia real con coordenadas válidas, estado `documentadas` y fuente geográfica. Una descripción documental no basta para ubicarla.
- `destinos`: localidades de destino, independientes de los puntos de embarque.
- `salidasDirectas`: relación entre `puntoEmbarqueId` y `destinoId`. Un punto puede tener varios destinos y un destino varios puntos. Cada salida tiene sus propias fuentes, estado y fecha de verificación en campo (actualmente `null`). No representa una hora de salida.
- `accesosDocumentados`: contexto de acceso con tramo intermedio, separado de las salidas directas. No alimenta el listado de servicios directos.

Para ampliar el catálogo, reutiliza los IDs de puntos y destinos existentes y agrega una relación en `salidasDirectas` solo cuando una fuente respalde ese tramo. Conserva la procedencia por salida. Una verificación documental no equivale a una visita de campo.

## Registros iniciales

| Ciudad | Punto | Destino directo | Ficha MINCETUR |
| --- | --- | --- | --- |
| Puno | Jr. Lampa con Av. Costanera | Capachica | [1449](https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=1449) |
| Juliaca | Terminal Zonal Las Mercedes | Lampa | [11786](https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=11786) |
| Juliaca | Terminal Zonal Las Mercedes | Santa Lucía | [2771](https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=2771) |

Las tres salidas tienen el estado **Documentado, pendiente de verificar en campo**. Llachón pertenece al catálogo, con acceso desde Puno vía Capachica según la ficha 1449; no se registra como salida directa. Las fichas describen accesos a recursos turísticos y no garantizan el funcionamiento actual del servicio.

Las fuentes de cada salida se guardan en su arreglo `fuentes`, con entidad, título, URL, sección y nota del tramo respaldado. No se usan las coordenadas de un recurso turístico como si fueran las de su paradero. El mapa base y sus datos pertenecen a [OpenStreetMap](https://www.openstreetmap.org/copyright); la integración usa [Leaflet](https://leafletjs.com/).

## Datos pendientes de confirmar

- **Ubicación precisa de ambos puntos**: Jr. Lampa con Av. Costanera (Puno) y Terminal Zonal Las Mercedes (Juliaca). Ambos conservan `coordenadas: null` y `fuentesCoordenadas: []`, por eso no tienen marcadores documentados.
- **Referencia de acceso a Las Mercedes**: su dirección y entrada exactas siguen pendientes. En Puno existe la referencia documental de la intersección, pero falta confirmar el punto de embarque preciso.
- **Operación actual de las tres salidas**: visita de campo pendiente para Puno–Capachica, Juliaca–Lampa y Juliaca–Santa Lucía. `fechaVerificacionCampo` sigue en `null` para todas.
- **Horarios, frecuencias, tarifas y operadores**: no están confirmados y no se publican.
- **Continuación a Llachón**: solo se presenta como referencia documental en dos tramos vía Capachica. El catálogo no acredita una salida directa desde Puno ni confirma la operación actual de esos tramos.

Los dos marcadores de demo son ficticios y no reducen estos pendientes. Una ficha documental o un mapa base no equivale a una verificación en campo.

## Interfaz inicial

La app abre en el **mapa de la provincia de Puno**, con Puno seleccionado y sus cuatro terminales georreferenciados desde el PDF. El buscador permanece visible. Juliaca conserva sus registros anteriores; Todas las ciudades permite la vista conjunta. El paradero hacia Capachica y Las Mercedes siguen sin coordenadas y permanecen en la lista como pendientes.

Diseño adaptable a celular, selector de ciudad y búsqueda por nombre completo o parcial, ignorando mayúsculas y tildes (por ejemplo, `Llachon`, `LLACHÓN` o `llach`). Los resultados se agrupan por destino y muestran todos los puntos de las ciudades elegidas con salida directa registrada. Limpiar la búsqueda conserva el ámbito seleccionado.

Se distingue **Destino no encontrado** de **No hay una salida directa registrada desde esta ciudad**. Llachón se reconoce en el catálogo y muestra su acceso documentado desde Puno vía Capachica, sin inferir una salida directa. Un filtro de tipo sin coincidencias tiene su propio mensaje.

El botón **Ver punto y todos sus destinos** abre un detalle con el nombre, referencia para llegar y todas las salidas directas del punto, cada una con su estado y fuente cuando existe. El detalle de Las Mercedes muestra Lampa y Santa Lucía incluso al buscar solo Lampa. Puede cerrarse con el botón o la tecla Escape. La ilustración es decorativa y no representa un mapa ni coordenadas verificadas.

No incluye horarios, tarifas, reservas, ubicación del usuario ni validaciones de campo. Todo el catálogo se distribuye con la aplicación; no hay consultas a MINCETUR al usar los filtros.

## Mapa y funcionamiento sin mapa base

- Los botones **Lista** y **Mapa** alternan las vistas también en celular. Cambiar de ciudad actualiza los resultados, los puntos pendientes y todos sus marcadores, sin mezclar ciudades. La búsqueda filtra la lista; el mapa muestra los puntos con coordenadas de toda la ciudad.
- El mapa tiene atribución visible a OpenStreetMap y Leaflet. Los centros de ciudad son solo encuadres aproximados, nunca marcadores de embarque.
- Tocar un marcador abre la misma ficha de la lista. Elegir un punto con coordenadas muestra el mapa y lo centra en su marcador; cerrar la ficha permite verlo seleccionado.
- Sin coordenadas, el punto sigue en la lista y su ficha indica **Ubicación pendiente de confirmar**. También se puede abrir desde la lista de pendientes bajo el mapa.
- La demo es opcional y empieza desactivada. **Mostrar puntos simulados (solo demo)** habilita un punto ficticio por ciudad, con marcador naranja **S** y ficha rotulada **Simulado**. Está en `src/data/demo-mapa.json`, separada de los puntos y las salidas documentadas. No representa ubicaciones ni servicios reales, no participa del buscador y no sirve para viajar.
- Leaflet se carga al abrir la aplicación. El catálogo, el buscador y las fichas no esperan las teselas. Ante errores de imágenes o espera prolongada, se informa del fallo y quedan disponibles los marcadores, las fichas, el reintento del mapa base y el regreso a la lista.

Para reproducir un fallo de teselas **solo en desarrollo**, abre `http://127.0.0.1:5173/?probarMapaSinBase=1`. La capa solicita imágenes locales inexistentes para disparar los eventos reales de error de Leaflet. Activa la demo, prueba un marcador, vuelve a Lista, busca Lampa desde Juliaca y abre Las Mercedes. Este parámetro no cambia la capa de producción. No se simula una verificación geográfica.

## Referencias para llegar

La ficha y el panel bajo el mapa muestran las referencias del punto seleccionado. Al cambiar de punto o ciudad se sustituyen, evitando mostrar referencias del punto anterior. Los marcadores de referencia son cuadrados con **◆**, distintos del pin de embarque; llevan el nombre visible. Al tocarlos aparece su descripción, el punto al que ayudan a llegar y el botón para abrir su ficha. Una referencia incompleta muestra **Referencia pendiente de confirmar**. Las referencias escritas permanecen disponibles cuando falla el mapa base.

| Punto | Referencia | Sustento | Ubicación |
| --- | --- | --- | --- |
| Paradero hacia Capachica, Puno | Cruce del Jr. Lampa con Av. Costanera | MINCETUR 1449 | Solo descripción documentada; sin coordenadas ni marcador |
| Las Mercedes, Juliaca | Identificación del Terminal Zonal Las Mercedes en Juliaca | MINCETUR 11786 y 2771 | Descripción del lugar de salida; referencia de acceso precisa pendiente; sin marcador |
| Demo Puno | Cruce de ejemplo · Simulado | Ficticio, sin fuente geográfica | Marcador ◆ solo al activar la demo y seleccionar el punto |
| Demo Juliaca | Cruce de ejemplo · Simulado | Ficticio, sin fuente geográfica | Marcador ◆ solo al activar la demo y seleccionar el punto |
| Demo Puno | Entrada de ejemplo · Simulada | Ficticio | Solo descripción, sin marcador |

No se añadieron mercados, plazas ni entradas reales que no estuvieran respaldados por el catálogo. No hay referencias reales con ubicación precisa confirmada en esta entrega.

## Guion breve para la demo (3 minutos)

1. **Buscar dónde embarcar: Juliaca → Lampa.** Selecciona Juliaca, escribe `LAM` y pulsa **Buscar paradero**. Explica que la coincidencia parcial devuelve el Terminal Zonal Las Mercedes. Abre **Ver punto y todos sus destinos**: muestra la referencia pendiente, Lampa y Santa Lucía con su estado y su fuente propia. Cierra la ficha.
2. **Explorar destinos desde el mapa.** Selecciona Puno y pulsa **Mapa**. Hay cuatro marcadores documentados por el PDF. Toca Terminal Zonal Sur: su ficha muestra Ilave, Juli, Desaguadero y Yunguyo, fuente y página. Cambia de terminal para comprobar su propia lista de destinos. Si activas la demo opcional, aclara que los marcadores naranjas S son ficticios y no corresponden a estos cuatro terminales.
3. **Distinguir destino de salida directa: Puno → Llachón.** Pulsa **Lista**, escribe `Llachon` sin tilde y busca. Muestra que reconoce **Llachón**, pero informa **No hay una salida directa registrada desde esta ciudad**. Revisa la referencia documentada vía Capachica y pulsa **Ver salida a Capachica** para encontrar el paradero del Jr. Lampa con Av. Costanera. Abre su ficha y señala **Ubicación pendiente de confirmar**. Como contraste opcional, busca `Atlantis`: aparece **Destino no encontrado**.

En celular usa los botones **Lista / Mapa**. En escritorio se conservan los mismos pasos y funciones. No presentes el punto simulado como Las Mercedes ni como el paradero de Costanera.

## Verificación de recorridos

Se revisaron ambos recorridos en **celular (390 × 844)** y **escritorio (1440 × 1000)**: búsqueda parcial, nombres sin tildes, cambio de ciudad en lista y mapa, apertura y cierre de fichas, fuentes por salida, destino desconocido, Llachón sin salida directa y puntos sin ubicación confirmada. Con el PDF se comprobaron los cuatro marcadores documentados y sus listas completas de destinos. La demo ficticia continúa separada; las entradas sin coordenadas permanecen en la lista.

La revisión corrigió los resúmenes de las tarjetas del catálogo para que indiquen los puntos con salida directa **desde la ciudad elegida**, en vez de combinar un total global con una acción de búsqueda local. Las comprobaciones y resultados de cada entrega están en el historial.

## Importación del PDF de la provincia de Puno

Fuente: `terminales de puno.pdf`, aportado por el usuario, revisado mediante extracción y renderizado de las dos páginas. La copia consultable se sirve en `/fuentes/terminales-de-puno.pdf`; cada punto nuevo, coordenada y salida guarda el nombre del archivo y la página. El documento es un inventario compilado: sus coordenadas se consideran documentadas, pero no verificadas en campo.

| Punto | Página | Latitud | Longitud | Destinos explícitos |
| --- | --- | --- | --- | --- |
| Terminal Terrestre | 1 | -15.84362 | -70.01726 | Juliaca, Arequipa |
| Terminal Zonal Sur | 1 | -15.84747 | -70.01504 | Ilave, Juli, Desaguadero, Yunguyo |
| Terminal Zonal Norte | 1 | -15.84266 | -70.01739 | Juliaca |
| Terminal Virgen de Fátima | 2 | -15.84099 | -70.02051 | Juliaca |

Se importaron **4 puntos y 8 salidas explícitas**. Ninguno coincidía con las dos entradas previas; se conservaron sus IDs y datos. Resultado: **6 puntos totales, 4 visibles en el mapa, 2 pendientes de ubicación, 10 destinos y 11 salidas**. No se importaron filas de otras provincias ni se añadieron las filas de Juliaca del PDF: Las Mercedes y sus salidas se conservaron.

Terminal Privado Turismo Mer está excluido del catálogo, del buscador y del mapa. La copia original del documento conserva su contenido íntegro, incluida la fila excluida. No se interpretan “otras ciudades” ni “zona norte” como destinos concretos. Arequipa se incluye porque el PDF la asigna expresamente al Terminal Terrestre, ampliando el alcance regional inicial. El Terminal Zonal Norte conserva la observación de operación irregular del PDF.

Pendientes: coordenadas del paradero Jr. Lampa / Av. Costanera y de Las Mercedes; acceso preciso de Las Mercedes; operación actual, frecuencias, horarios, tarifas y operadores de las salidas. Las direcciones del PDF no se convierten en coordenadas de entradas o cruces. Las referencias de acceso continúan solo escritas salvo los ejemplos simulados.

`node scripts/importar-pdf-puno.mjs` reproduce la transcripción revisada, actualiza entradas por ID/nombre y evita duplicados; no es un extractor genérico de PDFs. Si cambia el documento, hay que volver a contrastar sus filas y actualizar la transcripción. Las pruebas comparan nombres, signos, páginas y conjuntos de destinos de las cuatro filas con el catálogo.

## Historial y commits

`HISTORIAL_PROMPTS.md` conserva íntegros los prompts 01–07, el mensaje de corrección del CSS, las herramientas de IA y los skills usados realmente. Los commits se deben realizar únicamente de **13:30 a 16:00, zona `America/Lima` (Perú)**. Comprueba la hora inmediatamente antes de cada commit; fuera de esa franja, deja los cambios sin commit.
