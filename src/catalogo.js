// Salidas directas enlaza puntos y destinos: no se infieren rutas entre ciudades.
export function buscarPuntos(catalogo, { ciudadId = '', destinoId = '', tipo = '' } = {}) {
  return catalogo.puntosEmbarque
    .filter((punto) => (!ciudadId || punto.ciudadId === ciudadId) && (!tipo || punto.tipo === tipo))
    .map((punto) => ({
      ...punto,
      salidas: catalogo.salidasDirectas.filter((salida) =>
        salida.puntoEmbarqueId === punto.id && (!destinoId || salida.destinoId === destinoId)),
    }))
    .filter((punto) => punto.salidas.length > 0);
}

export function buscarAccesos(catalogo, { ciudadId = '', destinoId = '' } = {}) {
  if (!destinoId) return [];
  return catalogo.accesosDocumentados.filter((acceso) =>
    acceso.destinoId === destinoId && (!ciudadId || acceso.ciudadOrigenId === ciudadId));
}

export function normalizarBusqueda(texto) {
  return String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').trim();
}

// Reconoce destinos aun cuando la ciudad no tenga una salida registrada.
export function buscarDestinos(catalogo, { ciudadId, consulta = '', tipo = '' }) {
  const termino = normalizarBusqueda(consulta);
  return catalogo.destinos
    .filter((destino) => normalizarBusqueda(destino.nombre).includes(termino))
    .map((destino) => ({
      ...destino,
      puntos: buscarPuntos(catalogo, { ciudadId, destinoId: destino.id, tipo }),
      haySalidaDesdeCiudad: buscarPuntos(catalogo, { ciudadId, destinoId: destino.id }).length > 0,
      accesos: buscarAccesos(catalogo, { ciudadId, destinoId: destino.id }),
    }));
}
