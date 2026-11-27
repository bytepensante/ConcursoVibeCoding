import fs from 'node:fs';

// Transcripción contrastada con las dos páginas renderizadas del PDF aportado.
// Solo filas Provincia/localidad = Puno; Terminal Privado Turismo Mer excluido.
const filas = [
  { id: 'puno-terminal-terrestre', nombre: 'Terminal Terrestre', tipo: 'terminal_terrestre', pagina: 1, latitud: -15.84362, longitud: -70.01726, referencia: 'Av. Simón Bolívar 1201 / Jr. 1.° de Mayo', destinos: ['Juliaca', 'Arequipa'], observaciones: 'El PDF añade “otras ciudades”, sin identificarlas, y señala fichas próximas agrupadas. No se infieren destinos adicionales.' },
  { id: 'puno-terminal-zonal-sur', nombre: 'Terminal Zonal Sur', tipo: 'terminal_zonal', pagina: 1, latitud: -15.84747, longitud: -70.01504, referencia: 'Jr. Branden 415', destinos: ['Ilave', 'Juli', 'Desaguadero', 'Yunguyo'], observaciones: 'Destinos asignados por la fila del terminal en el PDF. Operación actual pendiente de verificar.' },
  { id: 'puno-terminal-zonal-norte', nombre: 'Terminal Zonal Norte', tipo: 'terminal_zonal', pagina: 1, latitud: -15.84266, longitud: -70.01739, referencia: 'Av. Costanera 209', destinos: ['Juliaca'], observaciones: 'El PDF menciona “zona norte” sin detallar localidades y reportes recientes de operación irregular. No se infieren destinos adicionales.' },
  { id: 'puno-terminal-virgen-fatima', nombre: 'Terminal Virgen de Fátima', tipo: 'terminal', pagina: 2, latitud: -15.84099, longitud: -70.02051, referencia: 'Jr. Rosendo Huirse 198', destinos: ['Juliaca'], observaciones: 'El PDF señala fichas de nombres similares agrupadas. Se conserva un único punto.' },
];
const ruta = new URL('../src/data/catalogo.json', import.meta.url);
const catalogo = JSON.parse(fs.readFileSync(ruta, 'utf8'));
const normalizar = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const slug = (texto) => normalizar(texto).replace(/[^a-z0-9]+/g, '-');
const fuente = (fila) => ({ tipo: 'pdf', archivo: 'terminales de puno.pdf', pagina: fila.pagina, entidad: 'Documento aportado por el usuario', titulo: `terminales de puno.pdf · página ${fila.pagina}`, url: `/fuentes/terminales-de-puno.pdf#page=${fila.pagina}`, seccion: `Provincia / localidad: Puno · ${fila.nombre}`, nota: 'Coordenadas y destinos transcritos del documento. No equivale a verificación en campo.' });
const provincias = { Juliaca: 'San Román', Arequipa: 'Arequipa', Ilave: 'El Collao', Juli: 'Chucuito', Desaguadero: 'Chucuito', Yunguyo: 'Yunguyo' };
const excluidos = catalogo.puntosEmbarque.filter((punto) => /terminal.*privado.*\bmer\b/i.test(punto.nombre)).map((punto) => punto.id);
catalogo.puntosEmbarque = catalogo.puntosEmbarque.filter((punto) => !excluidos.includes(punto.id));
catalogo.salidasDirectas = catalogo.salidasDirectas.filter((salida) => !excluidos.includes(salida.puntoEmbarqueId));
for (const fila of filas) {
  const anterior = catalogo.puntosEmbarque.find((punto) => punto.id === fila.id || (punto.ciudadId === 'puno' && normalizar(punto.nombre) === normalizar(fila.nombre)));
  const id = anterior?.id ?? fila.id;
  const sustento = fuente(fila);
  const punto = { ...anterior, id, ciudadId: 'puno', provincia: 'Puno', nombre: fila.nombre, tipo: fila.tipo, referencia: fila.referencia, observaciones: fila.observaciones, coordenadas: { latitud: fila.latitud, longitud: fila.longitud }, fuentesCoordenadas: [sustento], fuentes: [sustento], referencias: [{ id: `${id}-direccion-pdf`, nombre: fila.referencia, descripcion: `Dirección o referencia publicada para ${fila.nombre} en el PDF. La coordenada del terminal no se atribuye a una entrada o cruce específico.`, estado: 'descripcion_documentada', fuentes: [sustento], coordenadas: null, estadoCoordenadas: 'pendientes', fuentesCoordenadas: [] }] };
  if (anterior) catalogo.puntosEmbarque[catalogo.puntosEmbarque.indexOf(anterior)] = punto;
  else catalogo.puntosEmbarque.push(punto);
  // La asociación terminal–destino es la fila del PDF, sin propagarla a otros puntos.
  catalogo.salidasDirectas = catalogo.salidasDirectas.filter((salida) => salida.puntoEmbarqueId !== id);
  for (const nombre of fila.destinos) {
    let destino = catalogo.destinos.find((destino) => normalizar(destino.nombre) === normalizar(nombre));
    if (!destino) {
      destino = { id: slug(nombre), nombre, provincia: provincias[nombre], region: nombre === 'Arequipa' ? 'Arequipa' : 'Puno' };
      catalogo.destinos.push(destino);
    }
    catalogo.salidasDirectas.push({ id: `${id}-${destino.id}`, puntoEmbarqueId: id, destinoId: destino.id, estadoVerificacion: 'Documentado, pendiente de verificar en campo', fechaVerificacionCampo: null, fuentes: [sustento] });
  }
}
fs.writeFileSync(ruta, JSON.stringify(catalogo, null, 2) + '\n');
console.log(`PDF: ${filas.length} puntos de Puno, ${filas.reduce((total, fila) => total + fila.destinos.length, 0)} salidas explícitas. Catálogo: ${catalogo.puntosEmbarque.length} puntos.`);
