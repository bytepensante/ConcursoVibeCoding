# Rumbo Puno

Base de una web en español para encontrar puntos de embarque del transporte local dentro de la región Puno. Vite, JavaScript, HTML y CSS, sin backend ni servicios externos en tiempo de ejecución.

## Ejecutar

Requiere Node.js 20.19+ o 22.12+ y npm.

```sh
npm install
npm run dev
```

Abre la URL local que imprime Vite, normalmente `http://127.0.0.1:5173/`. Mantén el servidor en ejecución mientras usas la aplicación. Abrir `index.html` con doble clic (`file://`) permite ver los estilos y un aviso de ayuda, pero el catálogo y los filtros requieren el servidor de Vite.

Para generar y revisar la versión de producción:

```sh
npm run build
npm run preview
```

`dist/` contiene la web compilada. `npm test` comprueba integridad del catálogo, relaciones, fuentes y filtros, incluida la distinción entre salidas directas y el acceso a Llachón.

## Modelo de datos

El catálogo está en `src/data/catalogo.json`:

- `ciudadesSalida`: Puno y Juliaca.
- `puntosEmbarque`: ubicación de embarque, ciudad, tipo y referencia. `coordenadas: null` significa ubicación precisa desconocida; nunca se sustituye por `0,0` ni por un centro urbano.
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

## Interfaz inicial

Diseño adaptable a celular, selector de Puno o Juliaca y búsqueda por nombre completo o parcial, ignorando mayúsculas y tildes (por ejemplo, `Llachon`, `LLACHÓN` o `llach`). Los resultados se agrupan por destino y muestran todos los puntos de la ciudad elegida que tienen una salida directa registrada. Limpiar la búsqueda conserva la ciudad seleccionada.

Se distingue **Destino no encontrado** de **No hay una salida directa registrada desde esta ciudad**. Llachón se reconoce en el catálogo y muestra su acceso documentado desde Puno vía Capachica, sin inferir una salida directa. Un filtro de tipo sin coincidencias tiene su propio mensaje.

El botón **Ver punto y todos sus destinos** abre un detalle con el nombre, referencia para llegar y todas las salidas directas del punto, cada una con su estado y fuente cuando existe. El detalle de Las Mercedes muestra Lampa y Santa Lucía incluso al buscar solo Lampa. Puede cerrarse con el botón o la tecla Escape. La ilustración es decorativa y no representa un mapa ni coordenadas verificadas.

Esta entrega cubre la base y los datos. No incluye horarios, tarifas, reservas, geolocalización ni validaciones de campo. Todo el catálogo se distribuye con la aplicación; no hay consultas a MINCETUR al usar los filtros.

## Historial y commits

`HISTORIAL_PROMPTS.md` conserva el Prompt 01 y las herramientas de IA y skills usados realmente. Los commits se deben realizar únicamente de **13:30 a 16:00, zona `America/Lima` (Perú)**. Comprueba la hora inmediatamente antes de cada commit; fuera de esa franja, deja los cambios sin commit.
