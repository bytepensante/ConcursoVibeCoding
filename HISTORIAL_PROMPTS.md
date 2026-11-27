# Historial de prompts — Rumbo Puno

## Herramientas de IA utilizadas

- **OpenAI Codex, modelo GPT-6**: diseño e implementación de la base, modelado del catálogo local, documentación y pruebas.
- **Herramientas de Codex**: ejecución de PowerShell y Node.js, edición de archivos mediante `apply_patch`, consulta del reloj UTC, lectura web de las tres fichas MINCETUR proporcionadas y revisión del navegador con `mcp__cua_repl` (capturas, accesibilidad y controles de la web local).
- No se utilizaron subagentes ni generación de imágenes. La ilustración decorativa se escribió como SVG dentro del HTML.

## Skills utilizados

- **sites:sites** (`sites/SKILL.md`, versión instalada 1.2.1-followup): implementación web local con el framework solicitado y guía de vista previa local. Se mantiene esta entrega en el proyecto local conforme al alcance de base y datos.
- **computer-use:computer-use** (versión instalada 26.1120.50957): lectura de las guías de uso y confirmaciones para revisar la interfaz. Se prefirió el navegador integrado mediante `mcp__cua_repl`; no se automatizaron otras aplicaciones de Windows.

## Comprobaciones de esta entrega

- Se consultaron las fichas 1449, 11786 y 2771 de MINCETUR. Esto es revisión documental, no verificación en campo.
- `npm run build`: compilación de producción correcta con Vite 8.4.0.
- `npm test`: cinco pruebas correctas de integridad, procedencia, filtros, relaciones de varios a varios y acceso a Llachón.
- `npm run dev`: arranque correcto y respuesta HTTP 200 en `http://127.0.0.1:5173/`.
- Revisión en navegador con viewport de 390 × 844: sin desbordamiento horizontal; filtros de Juliaca, Santa Lucía y paraderos, limpieza de filtros, fuente 2771, acceso a Llachón sin salida directa y consulta del tramo Puno–Capachica. También se comprobó el ancho de 1280 px sin desbordamiento horizontal y sin errores registrados en consola.
- El entorno no incluía npm en el PATH. Se obtuvo npm temporalmente mediante `pnpm --package=npm dlx npm`; se generó `package-lock.json`. La instalación y el acceso al servidor local requirieron permisos de ejecución fuera del aislamiento de red.
- El proyecto se entrega localmente. No se publicó ni se añadieron datos operativos no documentados.

## Prompt 01

Texto completo recibido, conservando los caracteres de escape del mensaje:

```text
Crea la base de Rumbo Puno, una web en español para encontrar puntos de embarque del transporte local en la región Puno. Usa Vite, JavaScript, HTML, CSS y un catálogo JSON local. Las ciudades de salida iniciales son Puno y Juliaca. El alcance cubre terminales zonales y paraderos pequeños con destinos dentro de la región.\
\
Modela por separado los puntos de embarque, los destinos y las salidas directas. Un punto puede atender varios destinos y un destino puede aparecer en varios puntos. Guarda fuente y estado de verificación por salida. Deja las coordenadas vacías si todavía no se conoce la ubicación precisa.\
\
Carga estos registros iniciales como “Documentado, pendiente de verificar en campo”:\
\- Puno: paradero del Jr. Lampa con Av. Costanera hacia Capachica. Fuente: https\://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=1449\
\- Juliaca: Terminal Zonal Las Mercedes hacia Lampa y Santa Lucía. Fuentes: https\://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=11786 y https\://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=2771\
\- Incluye Llachón como destino del catálogo. La fuente documenta el acceso desde Puno vía Capachica, así que no lo registres como salida directa.\
\
Crea una pantalla inicial adaptada a celular y verifica que el proyecto arranca con npm run dev y compila con npm run build. En esta entrega implementa la base y los datos.\
\
Crea HISTORIAL_PROMPTS.md con las herramientas de IA y los skills realmente utilizados. Guarda el texto completo de este mensaje como Prompt 01. Haz commits únicamente dentro del horario oficial del concurso, de 1:30 p. m. a 4:00 p. m., hora de Perú.
```

## Incidencia de CSS — seguimiento del Prompt 01

```text
No esta funcionando el css
```

### Cambios y verificación

- Se detectó que la página se había abierto mediante `file://`. El CSS dependía de un import desde el módulo JavaScript de Vite, que no se ejecuta de esa forma.
- Se enlazó el CSS directamente en el HTML con una ruta relativa, se retiró el import duplicado de JavaScript y se agregó un aviso para abrir la aplicación con el servidor local cuando se accede al archivo directamente.
- Se aclaró en README que el servidor debe mantenerse activo para usar el catálogo y los filtros.
- Se ejecutaron `npm run build` y `npm test`: compilación correcta y cinco pruebas aprobadas.
- Se abrió `http://127.0.0.1:5173/` y se comprobó visualmente la interfaz con estilos y el catálogo cargado. Se dejó la vista local abierta con Vite en ejecución para continuar la revisión del usuario.
- Se usaron las mismas herramientas de Codex y el navegador integrado descritos arriba; no se incorporaron otros skills ni herramientas de IA.

## Prompt 02

Texto completo recibido, conservando los caracteres de escape del mensaje:

```text
Continúa Rumbo Puno en el mismo proyecto. Implementa el selector de ciudad de salida y el buscador de destinos. La búsqueda debe aceptar coincidencias parciales e ignorar mayúsculas y tildes. Para cada destino, muestra todos los puntos de la ciudad elegida con una salida directa registrada.\
\
Al abrir un resultado, muestra el nombre del punto de embarque, la referencia para llegar y su lista de destinos. Cada salida debe mostrar su estado y su fuente cuando exista. Distingue entre “Destino no encontrado” y “No hay una salida directa registrada desde esta ciudad”.\
\
Comprueba estos casos: Juliaca + Lampa devuelve Las Mercedes; Puno + Capachica devuelve el paradero del Jr. Lampa con Av. Costanera; Puno + “Llachon” reconoce Llachón y explica que no hay salida directa registrada. En este último caso puedes mostrar el recorrido vía Capachica como referencia documentada.\
\
Verifica el buscador en una pantalla de celular y guarda este mensaje íntegro como Prompt 02 en HISTORIAL_PROMPTS.md.
```

### Implementación

- Selector de ciudad de salida (Puno o Juliaca), búsqueda de texto parcial que normaliza mayúsculas, tildes y espacios exteriores, y resultados agrupados por destino.
- Cada destino muestra todos los puntos de la ciudad seleccionada con salida directa registrada. Se distingue un destino desconocido, un destino sin salida directa desde la ciudad y un filtro de tipo sin puntos.
- El detalle de un punto muestra su nombre, referencia y todos sus destinos con estado y fuente por salida. No depende del término buscado.
- Se conserva el acceso a Llachón vía Capachica como referencia documental, separado de las salidas directas.
- Herramientas y skills: los mismos ya descritos en este historial. Sin subagentes, generación de imágenes ni nuevas consultas externas de datos.

### Verificación del Prompt 02

- `npm test`: 11 pruebas aprobadas, incluyendo coincidencia parcial, normalización, los tres casos solicitados y múltiples puntos por destino sin mezclar ciudades.
- `npm run build`: compilación correcta.
- Navegador integrado con viewport de **390 × 844**: Juliaca + `Lampa` devuelve Las Mercedes; Puno + `cApAcHiCa` devuelve el paradero del Jr. Lampa con Av. Costanera; Puno + `Llachon` reconoce Llachón, muestra que no hay salida directa registrada desde esa ciudad y ofrece la referencia vía Capachica con ficha 1449.
- Se comprobó además `Atlantis` → **Destino no encontrado** y Juliaca + `  LAM  ` → Lampa / Las Mercedes.
- El detalle de Las Mercedes muestra la referencia, Lampa con ficha 11786 y Santa Lucía con ficha 2771, con sus estados. Se verificaron el cierre con Escape y el enfoque del botón de cierre.
- La vista móvil y el diálogo no presentan desbordamiento horizontal. No se registraron errores de consola durante la comprobación.

## Prompt 03

Texto completo recibido, conservando los caracteres de escape del mensaje:

```text
Integra un mapa interactivo con Leaflet y un mapa base con atribución visible. Traza marcadores para los puntos de embarque de la ciudad seleccionada. Al tocar un marcador, abre la misma ficha que se usa en el buscador y muestra los destinos del punto. Al elegir un resultado con coordenadas, centra el mapa en su marcador.\
\
Registra la fuente de las coordenadas si puedes comprobarlas. Si un punto queda pendiente de ubicar, mantenlo disponible en la lista y muestra “Ubicación pendiente de confirmar” en su ficha. Si la demo requiere marcadores de ejemplo, identifícalos explícitamente como simulados y mantenlos separados de los registros documentados.\
\
En celular, permite alternar fácilmente entre lista y mapa. Comprueba que cambiar de ciudad actualiza ambas vistas y que el buscador y las fichas siguen funcionando si el mapa base no carga. Guarda este mensaje íntegro como Prompt 03 en HISTORIAL_PROMPTS.md.
```

### Implementación y herramientas del Prompt 03

- Leaflet 1.9.4 instalado desde npm, con teselas de OpenStreetMap y atribución visible. Carga independiente del buscador y las fichas, vista Lista/Mapa, estado de carga, reintento y aviso ante fallos.
- Se consultó la documentación oficial de Leaflet y se buscaron referencias para ubicar los paraderos. Las referencias disponibles no permitieron comprobar la ubicación precisa de los dos puntos documentados; se mantienen `coordenadas: null` y `fuentesCoordenadas: []`.
- Dos ejemplos ficticios, uno por ciudad, en `demo-mapa.json`, fuera del catálogo y del buscador. Demo opcional, desactivada al inicio, con marcadores S y fichas identificadas como simuladas. Sus coordenadas no se atribuyen a los paraderos documentados.
- Se reutiliza la misma ficha desde lista y marcador. Los puntos con coordenadas centran el mapa; los pendientes permanecen accesibles y muestran el texto solicitado.
- Se usaron Codex, PowerShell/Node.js/npm, `apply_patch`, reloj UTC, consulta web y navegador integrado. Se mantienen los skills Sites y Computer Use ya descritos. No se utilizaron subagentes ni generación de imágenes.

### Verificación del Prompt 03

- `npm test`: 15 pruebas aprobadas. Incluyen rechazo de coordenadas inválidas, separación de puntos por ciudad y aislamiento de la demo frente al catálogo y el buscador.
- `npm run build`: compilación correcta; Leaflet se distribuye localmente en un módulo separado.
- Navegador con viewport **390 × 844**: mapa base OpenStreetMap cargado y atribución visible; marcador simulado abre la ficha compartida, identificada como simulada, con su destino ficticio.
- Puno → Juliaca: cambian el título, el marcador simulado (el de Puno desaparece), el punto pendiente y los resultados de la lista. Juliaca + `LAM` sigue mostrando Las Mercedes; su ficha conserva Lampa, Santa Lucía, sus estados y fuentes y el texto **Ubicación pendiente de confirmar**.
- Seleccionar la ficha simulada desde la lista cambia a mapa, centra y resalta el marcador correspondiente. Se comprobó en ambas ciudades.
- Con `?probarMapaSinBase=1` en desarrollo se provocaron errores reales de las imágenes de la capa, se observó el aviso de fallo y se abrió un marcador. Después se cambió a Juliaca, se volvió a Lista, se buscó Lampa y se abrió la ficha documentada de Las Mercedes con sus destinos y fuentes. El fallo de la base no bloqueó esas funciones.
- Los dos puntos documentados siguen sin coordenadas y no reciben marcadores. Los ejemplos se activan explícitamente y nunca se mezclan con los resultados del buscador.

## Prompt 04

Texto completo recibido, conservando los caracteres de escape del mensaje:

```text
Revisa Rumbo Puno contra los dos recorridos principales: buscar un destino y encontrar dónde embarcar, y tocar un punto en el mapa para ver sus destinos. Prueba ambos en pantalla de celular y escritorio. Verifica el cambio de ciudad, la búsqueda sin tildes, el caso sin salida directa y la ficha de un punto con ubicación pendiente. Corrige los fallos que encuentres y ejecuta npm run build.\
\
Completa README.md con los pasos para ejecutar la app, la estructura del catálogo, las fuentes, los datos pendientes de verificar y un guion breve para la demo. El guion debe mostrar la búsqueda Juliaca → Lampa, la exploración de un punto en el mapa y el caso Puno → Llachón.\
\
Guarda este mensaje íntegro como Prompt 04. Comprueba que HISTORIAL_PROMPTS.md contiene las herramientas de IA, los skills realmente utilizados y el texto exacto de los prompts enviados, incluidos los de corrección. Resume qué probaste y qué datos quedan pendientes de confirmar.
```

### Revisión del Prompt 04

- Se probaron ambos recorridos con el navegador integrado en **390 × 844** y **1440 × 1000**: buscar Lampa desde Juliaca y abrir Las Mercedes; tocar un marcador simulado y consultar su destino en la ficha compartida.
- En ambas pantallas se comprobó el cambio de ciudad en lista y mapa, sin conservar el marcador de la ciudad anterior. También se comprobó `Llachon` / `LLACHON`, el mensaje de ausencia de salida directa y la referencia vía Capachica.
- Se verificaron las fichas de Las Mercedes y Jr. Lampa con Av. Costanera: referencia, todos sus destinos, estados, fuentes correspondientes y **Ubicación pendiente de confirmar**. También se distinguió el destino desconocido `Atlantis`.
- Se corrigió una inconsistencia: las tarjetas de destinos mostraban el número global de salidas junto a una búsqueda desde la ciudad seleccionada. Ahora su resumen refleja los puntos con salida directa desde esa ciudad y el acceso intermedio solo cuando corresponde al origen.
- Se corrigió la concordancia singular/plural del resumen de ubicaciones pendientes del mapa.
- README ampliado con instalación reproducible, arranque, compilación, preview, estructura de archivos y catálogo, fuentes, limitaciones de datos y guion de los tres escenarios solicitados.
- Se utilizaron las mismas herramientas de IA y skills enumerados al inicio del historial: Codex, ejecución PowerShell/Node/npm, edición con `apply_patch`, reloj y navegador integrado. No se utilizaron otros modelos, subagentes, generación de imágenes ni nuevos skills.

### Resultado final del Prompt 04

- `npm test`: **15 pruebas aprobadas**. `npm run build`: **compilación correcta**. Sin errores de consola en las pruebas normales y sin desbordamiento horizontal en los tamaños revisados.
- Corrección comprobada en celular y escritorio: Lampa indica **Sin salida directa registrada desde Puno** al elegir Puno y **1 punto con salida directa desde Juliaca** al elegir Juliaca. El buscador y la ficha de Las Mercedes siguen funcionando tras la corrección.
- Auditoría literal del historial: se compararon los cuatro mensajes completos y la corrección **No esta funcionando el css** con los textos originales, normalizando solo los saltos de línea CRLF/LF. Los cinco textos coinciden; los encabezados Prompt 01–04 aparecen una sola vez. Se verificaron las secciones de herramientas y skills frente a lo realmente usado en esta conversación.
- Pendientes conservados: coordenadas de los dos puntos y sus fuentes geográficas, dirección/entrada precisa de Las Mercedes, verificación de campo y operación actual de las tres salidas, horarios, frecuencias, tarifas y operadores. El acceso a Llachón vía Capachica sigue siendo una referencia documental, no una salida directa ni un servicio confirmado.
