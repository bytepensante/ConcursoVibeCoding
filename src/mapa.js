import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { tieneCoordenadas } from './ubicaciones.js';

// Centros aproximados para encuadrar la ciudad; no son ubicaciones de embarque.
const centros = { puno: [-15.8402, -70.0219], juliaca: [-15.4997, -70.1333] };

export function crearMapa({ elemento, estado, abrirPunto, probarFallo = false }) {
  const mapa = L.map(elemento, { scrollWheelZoom: false, attributionControl: true, zoomControl: false });
  L.control.zoom({ position: 'topleft', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(mapa);
  const capaMarcadores = L.layerGroup().addTo(mapa);
  const marcadores = new Map();
  let ciudadActual;
  let ultimoPunto;
  let timeoutCarga;
  let fallos = 0;
  let cargadas = 0;

  // El fallo forzado solo se habilita en desarrollo para comprobar tileerror.
  const base = L.tileLayer(probarFallo
    ? '/__mapa-base-no-disponible__/{z}/{x}/{y}.png'
    : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
  });

  const informarFallo = () => {
    estado.textContent = 'No se pudo cargar todo el mapa base. Los marcadores, la lista y las fichas siguen disponibles.';
    estado.dataset.estado = 'error';
  };
  base.on('loading', () => {
    fallos = 0;
    cargadas = 0;
    clearTimeout(timeoutCarga);
    estado.textContent = 'Cargando mapa base… Puedes seguir usando la lista y las fichas.';
    estado.dataset.estado = 'cargando';
    timeoutCarga = setTimeout(informarFallo, 12000);
  });
  base.on('tileload', () => { cargadas += 1; });
  base.on('tileerror', () => { fallos += 1; informarFallo(); });
  base.on('load', () => {
    clearTimeout(timeoutCarga);
    if (fallos || !cargadas) informarFallo();
    else {
      estado.textContent = 'Mapa base cargado. Toca un marcador para abrir su ficha.';
      estado.dataset.estado = 'listo';
    }
  });
  base.addTo(mapa);

  function actualizar(ciudadId, puntos) {
    capaMarcadores.clearLayers();
    marcadores.clear();
    for (const punto of puntos.filter(tieneCoordenadas)) {
      const icono = L.divIcon({
        className: `rumbo-marker${punto.simulado ? ' rumbo-marker-demo' : ''}`,
        html: `<span aria-hidden="true">${punto.simulado ? 'S' : '●'}</span>`,
        iconSize: [36, 44], iconAnchor: [18, 40],
      });
      const marcador = L.marker([punto.coordenadas.latitud, punto.coordenadas.longitud], {
        icon: icono, title: punto.nombre, alt: punto.nombre, keyboard: true,
      }).on('click', () => abrirPunto(punto.id)).addTo(capaMarcadores);
      marcadores.set(punto.id, marcador);
    }
    if (ciudadActual !== ciudadId) {
      ciudadActual = ciudadId;
      ultimoPunto = null;
      mapa.setView(centros[ciudadId], 13, { animate: false });
    }
    if (ultimoPunto && !marcadores.has(ultimoPunto)) {
      ultimoPunto = null;
      mapa.setView(centros[ciudadId], 13, { animate: false });
    }
    if (ultimoPunto && marcadores.has(ultimoPunto)) enfocar(ultimoPunto);
  }

  function enfocar(id) {
    const marcador = marcadores.get(id);
    if (!marcador) return;
    ultimoPunto = id;
    mapa.setView(marcador.getLatLng(), 16, { animate: false });
    // Señal de selección visible y accesible, útil también sin teselas.
    for (const [puntoId, item] of marcadores) item.getElement()?.classList.toggle('marker-selected', puntoId === id);
  }

  return {
    actualizar,
    enfocar,
    mostrar() { mapa.invalidateSize({ pan: false }); if (ultimoPunto) enfocar(ultimoPunto); },
    reintentar() { base.redraw(); },
  };
}
