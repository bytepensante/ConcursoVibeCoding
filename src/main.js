import './style.css';
import catalogo from './data/catalogo.json';
import { buscarAccesos, buscarPuntos } from './catalogo.js';

const origin = document.querySelector('#origin');
const destination = document.querySelector('#destination');
const results = document.querySelector('#results');
const count = document.querySelector('#result-count');
let tipo = '';

const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const nombreDestino = (id) => catalogo.destinos.find((destino) => destino.id === id)?.nombre ?? '';
const nombreCiudad = (id) => catalogo.ciudadesSalida.find((ciudad) => ciudad.id === id)?.nombre ?? '';
const icon = (type) => type === 'terminal_zonal'
  ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21h18M5 21V6l7-3 7 3v15M9 21v-5h6v5M9 9h1m4 0h1M9 12h1m4 0h1"/></svg>'
  : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/></svg>';

function fuentesHTML(fuentes) {
  return fuentes.map((fuente) => `<div class="source"><a href="${escapeHTML(fuente.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(fuente.entidad)} · ${escapeHTML(fuente.titulo)} <span class="sr-only">(abre en otra pestaña)</span></a><p>${escapeHTML(fuente.seccion)}${fuente.nota ? `. ${escapeHTML(fuente.nota)}` : ''}</p></div>`).join('');
}

function puntoHTML(punto) {
  return `<article class="point-card">
    <div class="card-top"><span class="point-icon">${icon(punto.tipo)}</span><span class="city-label">${escapeHTML(nombreCiudad(punto.ciudadId))}</span><span class="type-label">${punto.tipo === 'terminal_zonal' ? 'Terminal zonal' : 'Paradero'}</span></div>
    <h3>${escapeHTML(punto.nombre)}</h3>
    <p class="point-reference">${escapeHTML(punto.referencia)}</p>
    <div class="departures"><p class="small-label">SALIDAS DIRECTAS DOCUMENTADAS</p>${punto.salidas.map((salida) => `<div class="departure"><div class="departure-heading"><span class="route-dot" aria-hidden="true"></span><h4>${escapeHTML(nombreDestino(salida.destinoId))}</h4><span class="direct-label">Directo</span></div><p class="verification"><span aria-hidden="true">◷</span> ${escapeHTML(salida.estadoVerificacion)}</p><details><summary>Consultar fuente</summary>${fuentesHTML(salida.fuentes)}</details></div>`).join('')}</div>
    <div class="location-pending">${icon('paradero')}<span>Ubicación precisa pendiente de confirmar</span></div>
  </article>`;
}

function render() {
  const filtros = { ciudadId: origin.value, destinoId: destination.value, tipo };
  const puntos = buscarPuntos(catalogo, filtros);
  const salidas = puntos.reduce((total, punto) => total + punto.salidas.length, 0);
  count.textContent = `${puntos.length} ${puntos.length === 1 ? 'punto' : 'puntos'} · ${salidas} ${salidas === 1 ? 'salida directa' : 'salidas directas'}`;
  results.innerHTML = puntos.length ? puntos.map(puntoHTML).join('') : `<div class="empty-state"><span class="empty-icon">${icon('paradero')}</span><h3>No hay salidas directas documentadas para esta búsqueda</h3><p>El catálogo es inicial. La ausencia de registros no significa que no exista transporte.</p><button type="button" class="secondary-button" id="empty-reset">Ver todos los puntos</button></div>`;

  const accesos = buscarAccesos(catalogo, filtros);
  for (const acceso of accesos) {
    results.insertAdjacentHTML('beforeend', `<aside class="access-note"><span class="access-tag">ACCESO CON TRAMO INTERMEDIO</span><h3>${escapeHTML(nombreDestino(acceso.destinoId))}, vía ${escapeHTML(nombreDestino(acceso.viaDestinoId))}</h3><p>${escapeHTML(acceso.nota)}</p>${fuentesHTML(acceso.fuentes)}<button type="button" class="secondary-button" data-via="${escapeHTML(acceso.viaDestinoId)}" data-origin="${escapeHTML(acceso.ciudadOrigenId)}">Ver salida a ${escapeHTML(nombreDestino(acceso.viaDestinoId))}</button></aside>`);
  }
  document.querySelector('#reset-filters').hidden = !origin.value && !destination.value && !tipo;
}

function reset() {
  origin.value = '';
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

catalogo.destinos.forEach((destino) => destination.add(new Option(destino.nombre, destino.id)));

document.querySelector('#destination-list').innerHTML = catalogo.destinos.map((destino) => {
  const salidas = catalogo.salidasDirectas.filter((salida) => salida.destinoId === destino.id);
  const acceso = catalogo.accesosDocumentados.find((item) => item.destinoId === destino.id);
  return `<button class="destination-card" type="button" data-destination="${escapeHTML(destino.id)}"><span class="destination-topline">PROVINCIA DE ${escapeHTML(destino.provincia.toLocaleUpperCase('es'))}</span><strong>${escapeHTML(destino.nombre)}</strong><span>${salidas.length ? `${salidas.length} ${salidas.length === 1 ? 'salida directa documentada' : 'salidas directas documentadas'}` : acceso ? `Vía ${escapeHTML(nombreDestino(acceso.viaDestinoId))} · Sin salida directa registrada` : 'Sin salida directa registrada'}</span><span class="destination-cta">${salidas.length ? 'Ver punto de embarque' : 'Consultar acceso documentado'}</span></button>`;
}).join('');

document.querySelector('#search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  render();
  document.querySelector('#resultados').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
});
origin.addEventListener('change', render);
destination.addEventListener('change', render);
document.querySelector('.filter-bar').addEventListener('click', (event) => {
  const button = event.target.closest('[data-type]');
  if (!button) return;
  setType(button.dataset.type);
  render();
});
document.querySelector('#reset-filters').addEventListener('click', reset);
results.addEventListener('click', (event) => {
  if (event.target.closest('#empty-reset')) reset();
  const button = event.target.closest('[data-via]');
  if (button) {
    origin.value = button.dataset.origin;
    destination.value = button.dataset.via;
    setType('');
    render();
  }
});
document.querySelector('#destination-list').addEventListener('click', (event) => {
  const button = event.target.closest('[data-destination]');
  if (!button) return;
  origin.value = '';
  destination.value = button.dataset.destination;
  setType('');
  render();
  document.querySelector('#buscador').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  destination.focus({ preventScroll: true });
});
render();
