import catalogo from './data/catalogo.json';
import { buscarDestinos } from './catalogo.js';

const origin = document.querySelector('#origin');
const destination = document.querySelector('#destination');
const results = document.querySelector('#results');
const count = document.querySelector('#result-count');
const detail = document.querySelector('#point-detail');
let tipo = '';

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const nombreDestino = (id) => catalogo.destinos.find((destino) => destino.id === id)?.nombre ?? '';
const nombreCiudad = (id) => catalogo.ciudadesSalida.find((ciudad) => ciudad.id === id)?.nombre ?? '';
const icon = (type) => type === 'terminal_zonal'
  ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21h18M5 21V6l7-3 7 3v15M9 21v-5h6v5M9 9h1m4 0h1M9 12h1m4 0h1"/></svg>'
  : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/></svg>';

function fuentesHTML(fuentes = []) {
  if (!fuentes?.length) return '<p class="source-unavailable">Fuente no disponible.</p>';
  return fuentes.map((fuente) => `<div class="source"><a href="${escapeHTML(fuente.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(fuente.entidad)} · ${escapeHTML(fuente.titulo)} <span class="sr-only">(abre en otra pestaña)</span></a><p>${escapeHTML(fuente.seccion ?? '')}${fuente.nota ? `. ${escapeHTML(fuente.nota)}` : ''}</p></div>`).join('');
}

function salidaHTML(salida, { desplegada = false, nivel = 5 } = {}) {
  return `<div class="departure"><div class="departure-heading"><span class="route-dot" aria-hidden="true"></span><h${nivel}>${escapeHTML(nombreDestino(salida.destinoId))}</h${nivel}><span class="direct-label">Directo</span></div><p class="verification"><span aria-hidden="true">◷</span> ${escapeHTML(salida.estadoVerificacion ?? 'Sin estado registrado')}</p>${desplegada ? fuentesHTML(salida.fuentes) : `<details><summary>Consultar fuente</summary>${fuentesHTML(salida.fuentes)}</details>`}</div>`;
}

function puntoHTML(punto) {
  return `<article class="point-card">
    <div class="card-top"><span class="point-icon">${icon(punto.tipo)}</span><span class="city-label">${escapeHTML(nombreCiudad(punto.ciudadId))}</span><span class="type-label">${punto.tipo === 'terminal_zonal' ? 'Terminal zonal' : 'Paradero'}</span></div>
    <h4 class="point-name">${escapeHTML(punto.nombre)}</h4>
    <p class="point-reference">${escapeHTML(punto.referencia)}</p>
    <div class="departures"><p class="small-label">SALIDA DIRECTA DOCUMENTADA</p>${punto.salidas.map((salida) => salidaHTML(salida)).join('')}</div>
    <button type="button" class="secondary-button open-point" data-point="${escapeHTML(punto.id)}" aria-haspopup="dialog" aria-label="Ver detalle de ${escapeHTML(punto.nombre)}">Ver punto y todos sus destinos</button>
    <div class="location-pending">${icon('paradero')}<span>Ubicación precisa pendiente de confirmar</span></div>
  </article>`;
}

function accesoHTML(acceso) {
  return `<aside class="access-note"><span class="access-tag">REFERENCIA DOCUMENTADA · VÍA ${escapeHTML(nombreDestino(acceso.viaDestinoId).toLocaleUpperCase('es'))}</span><p>${escapeHTML(acceso.nota)}</p>${fuentesHTML(acceso.fuentes)}<button type="button" class="secondary-button" data-via="${escapeHTML(acceso.viaDestinoId)}">Ver salida a ${escapeHTML(nombreDestino(acceso.viaDestinoId))}</button></aside>`;
}

function destinoHTML(destino) {
  const ciudad = escapeHTML(nombreCiudad(origin.value));
  let contenido;
  if (destino.puntos.length) {
    contenido = `<div class="point-grid">${destino.puntos.map(puntoHTML).join('')}</div>`;
  } else if (destino.haySalidaDesdeCiudad) {
    contenido = '<div class="empty-state"><h4>No hay puntos de este tipo para el destino</h4><p>Prueba con todos los tipos de punto de embarque.</p><button type="button" class="secondary-button" data-show-types>Ver todos los tipos</button></div>';
  } else {
    contenido = `<div class="empty-state"><h4>No hay una salida directa registrada desde esta ciudad</h4><p>Reconocemos ${escapeHTML(destino.nombre)} en el catálogo, pero no tenemos una salida directa registrada desde ${ciudad}. Esto no significa que no exista transporte.</p></div>`;
  }
  return `<section class="destination-result" aria-labelledby="result-${escapeHTML(destino.id)}"><div class="destination-result-heading"><h3 id="result-${escapeHTML(destino.id)}">${escapeHTML(destino.nombre)}</h3><p>Desde ${ciudad} · ${destino.puntos.length} ${destino.puntos.length === 1 ? 'punto de embarque' : 'puntos de embarque'}</p></div>${contenido}${destino.accesos.map(accesoHTML).join('')}</section>`;
}

function render() {
  const destinos = buscarDestinos(catalogo, { ciudadId: origin.value, consulta: destination.value, tipo });
  const puntosUnicos = new Set(destinos.flatMap((destino) => destino.puntos.map((punto) => punto.id)));
  count.textContent = `${destinos.length} ${destinos.length === 1 ? 'destino' : 'destinos'} · ${puntosUnicos.size} ${puntosUnicos.size === 1 ? 'punto' : 'puntos'} desde ${nombreCiudad(origin.value)}`;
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
  const punto = catalogo.puntosEmbarque.find((item) => item.id === id && item.ciudadId === origin.value);
  if (!punto) return;
  // El detalle conserva todas las salidas del punto, independientemente de la búsqueda.
  const salidas = catalogo.salidasDirectas.filter((salida) => salida.puntoEmbarqueId === punto.id);
  document.querySelector('#point-detail-content').innerHTML = `<p class="eyebrow">${escapeHTML(nombreCiudad(punto.ciudadId))} · ${punto.tipo === 'terminal_zonal' ? 'TERMINAL ZONAL' : 'PARADERO'}</p><h2 id="point-detail-title">${escapeHTML(punto.nombre)}</h2><section class="detail-reference"><h3>Referencia para llegar</h3><p>${escapeHTML(punto.referencia)}</p><p class="catalog-footnote">Ubicación precisa pendiente de confirmar.</p></section><section class="detail-departures"><h3>Todos los destinos de este punto</h3><p class="detail-caption">Salidas directas registradas. Confirma el servicio antes de viajar.</p>${salidas.map((salida) => salidaHTML(salida, { desplegada: true, nivel: 4 })).join('')}</section>`;
  detail.showModal();
}

document.querySelector('#destination-list').innerHTML = catalogo.destinos.map((destino) => {
  const salidas = catalogo.salidasDirectas.filter((salida) => salida.destinoId === destino.id);
  const acceso = catalogo.accesosDocumentados.find((item) => item.destinoId === destino.id);
  return `<button class="destination-card" type="button" data-destination="${escapeHTML(destino.id)}"><span class="destination-topline">PROVINCIA DE ${escapeHTML(destino.provincia.toLocaleUpperCase('es'))}</span><strong>${escapeHTML(destino.nombre)}</strong><span>${salidas.length ? `${salidas.length} ${salidas.length === 1 ? 'salida directa documentada' : 'salidas directas documentadas'}` : acceso ? `Vía ${escapeHTML(nombreDestino(acceso.viaDestinoId))} · Sin salida directa registrada` : 'Sin salida directa registrada'}</span><span class="destination-cta">Buscar desde ${escapeHTML(nombreCiudad(origin.value))}</span></button>`;
}).join('');

document.querySelector('#search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  render();
  document.querySelector('#resultados').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
});
origin.addEventListener('change', () => {
  render();
  document.querySelectorAll('.destination-cta').forEach((element) => { element.textContent = `Buscar desde ${nombreCiudad(origin.value)}`; });
});
destination.addEventListener('input', render);
document.querySelector('.filter-bar').addEventListener('click', (event) => {
  const button = event.target.closest('[data-type]');
  if (!button) return;
  setType(button.dataset.type);
  render();
});
document.querySelector('#reset-filters').addEventListener('click', reset);
results.addEventListener('click', (event) => {
  if (event.target.closest('#empty-reset')) reset();
  const via = event.target.closest('[data-via]');
  if (via) {
    destination.value = nombreDestino(via.dataset.via);
    setType('');
    render();
  }
  const point = event.target.closest('[data-point]');
  if (point) abrirPunto(point.dataset.point);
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
  document.querySelector('#buscador').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  destination.focus({ preventScroll: true });
});
render();
