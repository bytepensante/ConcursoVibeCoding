import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { tieneCoordenadas } from './ubicaciones.js';
import { referenciasUbicables } from './referencias.js';

// Centros aproximados para encuadrar la ciudad; no son ubicaciones de embarque.
const centros = { puno: [-15.8402, -70.0219], juliaca: [-15.4997, -70.1333] };

export function crearMapa({ elemento, estado, abrirPunto, probarFallo = false }) {
  const mapa = L.map(elemento, { scrollWheelZoom: false, attributionControl: true, zoomControl: false });
  L.control.zoom({ position: 'topleft', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(mapa);
  const capaMarcadores = L.layerGroup().addTo(mapa);
  const capaReferencias = L.layerGroup().addTo(mapa);
  const marcadores = new Map();
  let puntosActuales = new Map();
  let ciudadActual;
  let ultimoPunto;
  let timeoutCarga;
  let fallos = 0;
  let cargadas = 0;

  function encuadrar() {
    const ubicados = [...puntosActuales.values()].filter(tieneCoordenadas).map((punto) => [punto.coordenadas.latitud, punto.coordenadas.longitud]);
    if (!ciudadActual) {
      // Ambas ciudades permanecen en el encuadre incluso sin puntos georreferenciados.
      mapa.fitBounds(L.latLngBounds([...Object.values(centros), ...ubicados]), { padding: [36, 36], maxZoom: 12, animate: false });
    } else if (ubicados.length) {
      mapa.fitBounds(L.latLngBounds(ubicados), { padding: [40, 40], maxZoom: 14, animate: false });
    } else mapa.setView(centros[ciudadActual], 13, { animate: false });
  }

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

  function actualizar(ciudadId, puntos, seleccionado = null) {
    capaMarcadores.clearLayers();
    capaReferencias.clearLayers();
    marcadores.clear();
    puntosActuales = new Map(puntos.map((punto) => [punto.id, punto]));
    for (const punto of puntos.filter(tieneCoordenadas)) {
      const icono = L.divIcon({
        className: `rumbo-marker${punto.simulado ? ' rumbo-marker-demo' : ''}`,
        html: `<span aria-hidden="true">${punto.simulado ? 'S' : '●'}</span>`,
        iconSize: [36, 44], iconAnchor: [18, 40],
      });
      const marcador = L.marker([punto.coordenadas.latitud, punto.coordenadas.longitud], {
        icon: icono, title: punto.nombre, alt: punto.nombre, keyboard: true,
      }).on('click', () => abrirPunto(punto.id)).addTo(capaMarcadores);
      if (punto.simulado) {
        const nombre = document.createElement('span');
        nombre.textContent = punto.nombre;
        marcador.bindTooltip(nombre, { permanent: true, direction: 'bottom', offset: [0, 4], className: 'reference-tooltip' });
      }
      marcadores.set(punto.id, marcador);
    }
    if (ciudadActual !== ciudadId) {
      ciudadActual = ciudadId;
      ultimoPunto = null;
    }
    ultimoPunto = puntosActuales.has(seleccionado) ? seleccionado : null;
    if (ultimoPunto) enfocar(ultimoPunto);
    else encuadrar();
  }

  function enfocar(id) {
    const punto = puntosActuales.get(id);
    if (!punto) return;
    ultimoPunto = id;
    capaReferencias.clearLayers();
    const referencias = referenciasUbicables(punto);
    for (const referencia of referencias) {
      const etiqueta = document.createElement('span');
      etiqueta.textContent = referencia.nombre;
      const contenido = document.createElement('div');
      const titulo = document.createElement('h3');
      titulo.textContent = referencia.nombre;
      const descripcion = document.createElement('p');
      descripcion.textContent = referencia.descripcion || 'Referencia pendiente de confirmar';
      const ayuda = document.createElement('p');
      ayuda.textContent = `Ayuda a llegar a: ${punto.nombre}`;
      contenido.append(titulo, descripcion, ayuda);
      if (punto.simulado) {
        const aviso = document.createElement('strong');
        aviso.textContent = 'Referencia simulada. No usar para viajar.';
        contenido.append(aviso);
      }
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'secondary-button';
      boton.textContent = 'Ver ficha del punto';
      boton.addEventListener('click', () => abrirPunto(punto.id));
      contenido.append(boton);
      L.marker([referencia.coordenadas.latitud, referencia.coordenadas.longitud], {
        icon: L.divIcon({ className: `reference-marker${punto.simulado ? ' reference-marker-demo' : ''}`, html: '<span aria-hidden="true">◆</span>', iconSize: [32, 32], iconAnchor: [16, 16] }),
        title: `Referencia: ${referencia.nombre}`, alt: `Referencia: ${referencia.nombre}`, keyboard: true,
      }).bindTooltip(etiqueta, { permanent: true, direction: 'top', offset: [0, -16], className: 'reference-tooltip' })
        .bindPopup(contenido, { maxWidth: 260, minWidth: 180 }).addTo(capaReferencias);
    }
    const marcador = marcadores.get(id);
    if (marcador) mapa.setView(marcador.getLatLng(), 16, { animate: false });
    else if (referencias.length) mapa.fitBounds(L.latLngBounds(referencias.map((referencia) => [referencia.coordenadas.latitud, referencia.coordenadas.longitud])), { padding: [40, 40], maxZoom: 16, animate: false });
    else encuadrar();
    // Señal de selección visible y accesible, útil también sin teselas.
    for (const [puntoId, item] of marcadores) item.getElement()?.classList.toggle('marker-selected', puntoId === id);
  }

  return {
    actualizar,
    enfocar,
    mostrar() { mapa.invalidateSize({ pan: false }); if (ultimoPunto) enfocar(ultimoPunto); else encuadrar(); },
    reintentar() { base.redraw(); },
  };
}
