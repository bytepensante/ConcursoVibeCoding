export function tieneCoordenadas(punto) {
  const coordenadas = punto.coordenadas;
  return coordenadas != null
    && Number.isFinite(coordenadas.latitud) && Math.abs(coordenadas.latitud) <= 90
    && Number.isFinite(coordenadas.longitud) && Math.abs(coordenadas.longitud) <= 180;
}

export function puntosDeCiudad(puntos, ciudadId = '') {
  return puntos.filter((punto) => !ciudadId || punto.ciudadId === ciudadId);
}

export function separarUbicaciones(puntos, ciudadId) {
  const deCiudad = puntosDeCiudad(puntos, ciudadId);
  return {
    ubicados: deCiudad.filter(tieneCoordenadas),
    pendientes: deCiudad.filter((punto) => !tieneCoordenadas(punto)),
  };
}
