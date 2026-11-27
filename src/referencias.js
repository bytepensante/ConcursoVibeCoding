import { tieneCoordenadas } from './ubicaciones.js';

// Una descripción o unas coordenadas sin procedencia no autorizan un marcador.
export function referenciaUbicable(referencia, punto) {
  if (!tieneCoordenadas(referencia)) return false;
  if (punto.simulado) return referencia.simulado === true && referencia.estadoCoordenadas === 'simuladas';
  return referencia.simulado !== true
    && referencia.estadoCoordenadas === 'documentadas'
    && (referencia.fuentesCoordenadas ?? []).some((fuente) => {
      try { return new URL(fuente.url).protocol === 'https:'; } catch { return false; }
    });
}

export function referenciasUbicables(punto) {
  return (punto.referencias ?? []).filter((referencia) => referenciaUbicable(referencia, punto));
}
