import catalogo from './data/catalogo.json';
import { buscarDestinos } from './catalogo.js';
import demo from './data/demo-mapa.json';
import { puntosDeCiudad, separarUbicaciones, tieneCoordenadas } from './ubicaciones.js';
import { referenciaUbicable, referenciasUbicables } from './referencias.js';

const origin = document.querySelector('#origin');
const destination = document.querySelector('#destination');
const results = document.querySelector('#results');
const count = document.querySelector('#result-count');
const detail = document.querySelector('#point-detail');
const demoToggle = document.querySelector('#show-demo');
const mapStatus = document.querySelector('#map-status');
let tipo = '';
let vista = 'mapa';
let controladorMapa;
let cargaMapa;
let puntoSeleccionado;

function puntosSimulados() {
  return demoToggle.checked ? puntosDeCiudad(demo.puntos, origin.value) : [];
}

function puntosEnMapa() {
  return [...puntosDeCiudad(catalogo.puntosEmbarque, origin.value), ...puntosSimulados()];
}

function actualizarMapa() {
  const { ubicados, pendientes } = separarUbicaciones(catalogo.puntosEmbarque, origin.value);
  const simulados = puntosSimulados();
  document.querySelector('#map-title').textContent = origin.value === 'puno' ? 'Mapa de la provincia de Puno' : origin.value ? `Mapa de ${nombreCiudad(origin.value)}` : 'Mapa de la región Puno';
  document.querySelector('#map-summary').textContent = `${ubicados.length} ${ubicados.length === 1 ? 'punto documentado ubicado' : 'puntos documentados ubicados'} · ${pendientes.length} ${pendientes.length === 1 ? 'ubicación pendiente' : 'ubicaciones pendientes'} de confirmar${simulados.length ? ` · ${simulados.length} ${simulados.length === 1 ? 'punto simulado' : 'puntos simulados'} (S), fuera del catálogo` : ''}`;
  document.querySelector('#map-pending').innerHTML = pendientes.length ? `<h4>Disponibles sin ubicación confirmada</h4><p>Estos puntos siguen en la lista y no tienen marcador.</p>${pendientes.map((punto) => `<button type="button" class="secondary-button" data-point="${escapeHTML(punto.id)}" aria-haspopup="dialog">${escapeHTML(punto.nombre)} · Ubicación pendiente de confirmar</button>`).join('')}` : '';
  document.querySelector('#demo-list').hidden = !simulados.length;
  document.querySelector('#demo-list').innerHTML = simulados.length ? `<h3>Demostración separada · Simulado</h3><p>Puntos y destinos ficticios. No forman parte de los resultados del buscador ni sirven para viajar.</p>${simulados.map((punto) => `<article class="demo-card"><h4>${escapeHTML(punto.nombre)}</h4><p>Ubicación simulada, sin fuente geográfica verificada.</p><button type="button" class="secondary-button" data-point="${escapeHTML(punto.id)}" aria-haspopup="dialog">Ver ficha simulada y centrar mapa</button></article>`).join('')}` : '';
  controladorMapa?.actualizar(origin.value, puntosEnMapa(), puntoSeleccionado);
  const seleccionado = puntosEnMapa().find((punto) => punto.id === puntoSeleccionado);
  document.querySelector('#map-reference-panel').innerHTML = seleccionado
    ? `<p class="small-label">REFERENCIAS DE ${escapeHTML(seleccionado.nombre)}</p>${referenciasHTML(seleccionado)}`
    : '<p>Selecciona un punto para consultar sus referencias. Solo las referencias con coordenadas documentadas reciben un marcador; las simuladas requieren activar la demo.</p>';
}

async function iniciarMapa() {
  if (!cargaMapa) {
    mapStatus.textContent = 'Preparando mapa… La lista y las fichas siguen disponibles.';
    cargaMapa = import('./mapa.js').then(({ crearMapa }) => {
      controladorMapa = crearMapa({
        elemento: document.querySelector('#map'), estado: mapStatus, abrirPunto,
        probarFallo: import.meta.env.DEV && new URLSearchParams(location.search).get('probarMapaSinBase') === '1',
      });
      actualizarMapa();
      return controladorMapa;
    }).catch(() => {
      mapStatus.textContent = 'El mapa no está disponible. Puedes seguir usando la lista y las fichas.';
      mapStatus.dataset.estado = 'error';
      cargaMapa = null;
      return null;
    });
  }
  const mapa = await cargaMapa;
  if (vista === 'mapa') mapa?.mostrar();
  if (puntoSeleccionado) mapa?.enfocar(puntoSeleccionado);
  return mapa;
}

function cambiarVista(nuevaVista) {
  vista = nuevaVista;
  document.body.classList.toggle('map-view', vista === 'mapa');
  document.querySelector('#list-panel').hidden = vista !== 'lista';
  document.querySelector('#map-panel').hidden = vista !== 'mapa';
  document.querySelector('#show-list').setAttribute('aria-pressed', String(vista === 'lista'));
  document.querySelector('#show-map').setAttribute('aria-pressed', String(vista === 'mapa'));
  if (vista === 'mapa') void iniciarMapa();
}

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const nombreDestino = (id) => catalogo.destinos.find((destino) => destino.id === id)?.nombre ?? '';
const nombreCiudad = (id) => id ? catalogo.ciudadesSalida.find((ciudad) => ciudad.id === id)?.nombre ?? '' : 'Todas las ciudades';
const ambitoSalida = () => origin.value ? `desde ${nombreCiudad(origin.value)}` : 'en Puno y Juliaca';
const etiquetaTipo = (punto) => ({ terminal_zonal: 'Terminal zonal', terminal_terrestre: 'Terminal terrestre', terminal: 'Terminal', paradero: 'Paradero' })[punto.tipo] ?? 'Punto de embarque';
const icon = (type) => type === 'terminal_zonal'
  ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21h18M5 21V6l7-3 7 3v15M9 21v-5h6v5M9 9h1m4 0h1M9 12h1m4 0h1"/></svg>'
  : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/></svg>';

function fuentesHTML(fuentes = []) {
  if (!fuentes?.length) return '<p class="source-unavailable">Fuente no disponible.</p>';
  return fuentes.map((fuente) => `<div class="source"><a href="${escapeHTML(fuente.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(fuente.entidad)} · ${escapeHTML(fuente.titulo)} <span class="sr-only">(abre en otra pestaña)</span></a><p>${escapeHTML(fuente.seccion ?? '')}${fuente.nota ? `. ${escapeHTML(fuente.nota)}` : ''}</p></div>`).join('');
}

function referenciasHTML(punto) {
  const referencias = punto.referencias ?? [];
  return `<section class="point-references"><h3>Referencias para llegar</h3>${referencias.length ? referencias.map((referencia) => {
    const ubicable = referenciaUbicable(referencia, punto);
    const pendiente = referencia.estado === 'pendiente' || !referencia.nombre || !referencia.descripcion;
    return `<article class="reference-card"><h4>${escapeHTML(referencia.nombre || 'Referencia pendiente de confirmar')}</h4><p>${escapeHTML(referencia.descripcion || 'Referencia pendiente de confirmar')}</p>${pendiente ? '<p class="reference-pending">Referencia pendiente de confirmar</p>' : ''}<p class="reference-location">${punto.simulado ? 'Simulado · ' : ''}${ubicable ? punto.simulado ? 'Coordenadas ficticias: marcador de demostración ◆.' : 'Coordenadas documentadas: marcador de referencia ◆.' : 'Solo descripción: sin marcador ni coordenadas documentadas.'}</p>${fuentesHTML(referencia.fuentes)}${!punto.simulado && ubicable ? `<p class="small-label">FUENTE DE LAS COORDENADAS</p>${fuentesHTML(referencia.fuentesCoordenadas)}` : ''}</article>`;
  }).join('') : '<p class="reference-pending">Referencia pendiente de confirmar</p>'}</section>`;
}

function salidaHTML(salida, { desplegada = false, nivel = 5, simulado = false } = {}) {
  return `<div class="departure"><div class="departure-heading"><span class="route-dot" aria-hidden="true"></span><h${nivel}>${escapeHTML(salida.destinoNombre ?? nombreDestino(salida.destinoId))}</h${nivel}><span class="direct-label">${simulado ? 'Simulado' : 'Directo'}</span></div><p class="verification"><span aria-hidden="true">◷</span> ${escapeHTML(salida.estadoVerificacion ?? 'Sin estado registrado')}</p>${desplegada ? fuentesHTML(salida.fuentes) : `<details><summary>Consultar fuente</summary>${fuentesHTML(salida.fuentes)}</details>`}</div>`;
}

function puntoHTML(punto) {
  return `<article class="point-card">
    <div class="card-top"><span class="point-icon">${icon(punto.tipo)}</span><span class="city-label">${escapeHTML(nombreCiudad(punto.ciudadId))}</span><span class="type-label">${escapeHTML(etiquetaTipo(punto))}</span></div>
    <h4 class="point-name">${escapeHTML(punto.nombre)}</h4>
    <p class="point-reference">${escapeHTML(punto.referencia)}</p>
    <div class="departures"><p class="small-label">SALIDA DIRECTA DOCUMENTADA</p>${punto.salidas.map((salida) => salidaHTML(salida)).join('')}</div>
    <button type="button" class="secondary-button open-point" data-point="${escapeHTML(punto.id)}" aria-haspopup="dialog" aria-label="Ver detalle de ${escapeHTML(punto.nombre)}">Ver punto y todos sus destinos</button>
    <div class="location-pending">${icon('paradero')}<span>${tieneCoordenadas(punto) ? 'Ubicación disponible en el mapa' : 'Ubicación pendiente de confirmar'}</span></div>
  </article>`;
}

function accesoHTML(acceso) {
  return `<aside class="access-note"><span class="access-tag">REFERENCIA DOCUMENTADA · VÍA ${escapeHTML(nombreDestino(acceso.viaDestinoId).toLocaleUpperCase('es'))}</span><p>${escapeHTML(acceso.nota)}</p>${fuentesHTML(acceso.fuentes)}<button type="button" class="secondary-button" data-via="${escapeHTML(acceso.viaDestinoId)}">Ver salida a ${escapeHTML(nombreDestino(acceso.viaDestinoId))}</button></aside>`;
}

function destinoHTML(destino) {
  let contenido;
  if (destino.puntos.length) {
    contenido = `<div class="point-grid">${destino.puntos.map(puntoHTML).join('')}</div>`;
  } else if (destino.haySalidaDesdeCiudad) {
    contenido = '<div class="empty-state"><h4>No hay puntos de este tipo para el destino</h4><p>Prueba con todos los tipos de punto de embarque.</p><button type="button" class="secondary-button" data-show-types>Ver todos los tipos</button></div>';
  } else {
    contenido = `<div class="empty-state"><h4>${origin.value ? 'No hay una salida directa registrada desde esta ciudad' : 'No hay una salida directa registrada en estas ciudades'}</h4><p>Reconocemos ${escapeHTML(destino.nombre)} en el catálogo, pero no tenemos una salida directa registrada ${escapeHTML(ambitoSalida())}. Esto no significa que no exista transporte.</p></div>`;
  }
  return `<section class="destination-result" aria-labelledby="result-${escapeHTML(destino.id)}"><div class="destination-result-heading"><h3 id="result-${escapeHTML(destino.id)}">${escapeHTML(destino.nombre)}</h3><p>${escapeHTML(ambitoSalida())} · ${destino.puntos.length} ${destino.puntos.length === 1 ? 'punto de embarque' : 'puntos de embarque'}</p></div>${contenido}${destino.accesos.map(accesoHTML).join('')}</section>`;
}

function render() {
  const destinos = buscarDestinos(catalogo, { ciudadId: origin.value, consulta: destination.value, tipo });
  const puntosUnicos = new Set(destinos.flatMap((destino) => destino.puntos.map((punto) => punto.id)));
  count.textContent = `${destinos.length} ${destinos.length === 1 ? 'destino' : 'destinos'} · ${puntosUnicos.size} ${puntosUnicos.size === 1 ? 'punto' : 'puntos'} ${ambitoSalida()}`;
  results.innerHTML = destinos.length ? destinos.map(destinoHTML).join('') : `<div class="empty-state"><span class="empty-icon">${icon('paradero')}</span><h3>Destino no encontrado</h3><p>No encontramos coincidencias para “${escapeHTML(destination.value.trim())}”. Prueba con una parte del nombre o consulta los destinos del catálogo.</p><button type="button" class="secondary-button" id="empty-reset">Ver destinos del catálogo</button></div>`;
  document.querySelector('#reset-filters').hidden = !destination.value && !tipo;
}

function reset() {
  destination.value = '';
  setType('');
  render();
}

function setType(value) {
  tipo = value;
  document.querySelectorAll('[data-type]').forEach((button) => {
    const active = button.dataset.type === tipo;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function abrirPunto(id) {
  const punto = puntosEnMapa().find((item) => item.id === id);
  if (!punto) return;
  puntoSeleccionado = punto.id;
  actualizarMapa();
  // El detalle conserva todas las salidas del punto, independientemente de la búsqueda.
  const salidas = punto.simulado ? punto.salidas : catalogo.salidasDirectas.filter((salida) => salida.puntoEmbarqueId === punto.id);
  const ubicacion = punto.simulado ? '<p class="demo-warning">Simulado: coordenadas, punto y destino ficticios. No usar para viajar.</p>' : tieneCoordenadas(punto) ? `<p>Coordenadas: ${punto.coordenadas.latitud}, ${punto.coordenadas.longitud}</p>${fuentesHTML(punto.fuentesCoordenadas)}` : '<p class="catalog-footnote">Ubicación pendiente de confirmar</p>';
  document.querySelector('#point-detail-content').innerHTML = `<p class="eyebrow">${escapeHTML(nombreCiudad(punto.ciudadId))} · ${punto.simulado ? 'SIMULADO' : escapeHTML(etiquetaTipo(punto).toLocaleUpperCase('es'))}</p><h2 id="point-detail-title">${escapeHTML(punto.nombre)}</h2><section class="detail-reference"><h3>Referencia del punto de embarque</h3><p>${escapeHTML(punto.referencia)}</p>${ubicacion}${punto.observaciones ? `<p class="catalog-footnote">${escapeHTML(punto.observaciones)}</p>` : ''}</section>${referenciasHTML(punto)}<section class="detail-departures"><h3>Todos los destinos de este punto</h3><p class="detail-caption">${punto.simulado ? 'Demostración separada del catálogo documentado.' : 'Salidas directas registradas. Confirma el servicio antes de viajar.'}</p>${salidas.map((salida) => salidaHTML(salida, { desplegada: true, nivel: 4, simulado: punto.simulado })).join('')}</section>`;
  if (tieneCoordenadas(punto) || referenciasUbicables(punto).length) {
    cambiarVista('mapa');
    document.querySelector('#map-panel').scrollIntoView({ behavior: 'instant', block: 'start' });
  }
  detail.showModal();
}

function renderCatalogoDestinos() {
  const destinos = buscarDestinos(catalogo, { ciudadId: origin.value });
  document.querySelector('#destination-list').innerHTML = destinos.map((destino) => {
    const resumen = destino.puntos.length
      ? `${destino.puntos.length} ${destino.puntos.length === 1 ? 'punto con salida directa' : 'puntos con salida directa'} ${escapeHTML(ambitoSalida())}`
      : `Sin salida directa registrada ${escapeHTML(ambitoSalida())}${destino.accesos.length ? ` · Referencia vía ${escapeHTML(nombreDestino(destino.accesos[0].viaDestinoId))}` : ''}`;
    return `<button class="destination-card" type="button" data-destination="${escapeHTML(destino.id)}"><span class="destination-topline">PROVINCIA DE ${escapeHTML(destino.provincia.toLocaleUpperCase('es'))}</span><strong>${escapeHTML(destino.nombre)}</strong><span>${resumen}</span><span class="destination-cta">Buscar ${escapeHTML(ambitoSalida())}</span></button>`;
  }).join('');
}

document.querySelector('#search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  render();
  cambiarVista('lista');
  document.querySelector('#resultados').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
});
origin.addEventListener('change', () => {
  puntoSeleccionado = null;
  render();
  actualizarMapa();
  renderCatalogoDestinos();
});
destination.addEventListener('input', render);
document.querySelector('.filter-bar').addEventListener('click', (event) => {
  const button = event.target.closest('[data-type]');
  if (!button) return;
  setType(button.dataset.type);
  render();
});
document.querySelector('#reset-filters').addEventListener('click', () => { reset(); cambiarVista('lista'); });
results.addEventListener('click', (event) => {
  if (event.target.closest('#empty-reset')) reset();
  const via = event.target.closest('[data-via]');
  if (via) {
    destination.value = nombreDestino(via.dataset.via);
    setType('');
    render();
  }
  if (event.target.closest('[data-show-types]')) {
    setType('');
    render();
  }
});
document.querySelector('#destination-list').addEventListener('click', (event) => {
  const button = event.target.closest('[data-destination]');
  if (!button) return;
  destination.value = nombreDestino(button.dataset.destination);
  setType('');
  render();
  cambiarVista('lista');
  document.querySelector('#buscador').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  destination.focus({ preventScroll: true });
});
document.querySelector('#resultados').addEventListener('click', (event) => {
  const point = event.target.closest('[data-point]');
  if (point) abrirPunto(point.dataset.point);
});
document.querySelector('#show-list').addEventListener('click', () => cambiarVista('lista'));
document.querySelector('#back-to-list').addEventListener('click', () => cambiarVista('lista'));
document.querySelector('#show-map').addEventListener('click', () => cambiarVista('mapa'));
document.querySelector('#retry-map').addEventListener('click', async () => {
  if (controladorMapa) controladorMapa.reintentar();
  else await iniciarMapa();
});
demoToggle.addEventListener('change', () => { puntoSeleccionado = null; actualizarMapa(); });
detail.addEventListener('close', () => {
  if (vista === 'mapa') {
    document.querySelector('#show-map').focus({ preventScroll: true });
    document.querySelector('#map-panel').scrollIntoView({ behavior: 'instant', block: 'start' });
  }
});
render();
actualizarMapa();
renderCatalogoDestinos();
cambiarVista('mapa');
