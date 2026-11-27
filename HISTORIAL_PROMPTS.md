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

## Prompt 02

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
