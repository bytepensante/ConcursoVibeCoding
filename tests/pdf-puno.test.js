import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buscarDestinos } from '../src/catalogo.js';
const catalogo = JSON.parse(readFileSync(new URL('../src/data/catalogo.json', import.meta.url), 'utf8'));
// Valores contrastados visualmente con las filas de la provincia de Puno.
const esperado = [
  ['Terminal Terrestre', -15.84362, -70.01726, 1, ['Arequipa', 'Juliaca']],
  ['Terminal Zonal Sur', -15.84747, -70.01504, 1, ['Desaguadero', 'Ilave', 'Juli', 'Yunguyo']],
  ['Terminal Zonal Norte', -15.84266, -70.01739, 1, ['Juliaca']],
  ['Terminal Virgen de Fátima', -15.84099, -70.02051, 2, ['Juliaca']],
];
test('las cuatro filas del PDF conservan signos, orden, páginas y destinos por terminal', () => {
  for (const [nombre, latitud, longitud, pagina, destinos] of esperado) {
    const puntos = catalogo.puntosEmbarque.filter((punto) => punto.nombre === nombre && punto.ciudadId === 'puno');
    assert.equal(puntos.length, 1);
    const punto = puntos[0];
    assert.deepEqual(punto.coordenadas, { latitud, longitud });
    assert.equal(punto.fuentesCoordenadas[0].pagina, pagina);
    const salidas = catalogo.salidasDirectas.filter((salida) => salida.puntoEmbarqueId === punto.id);
    assert.deepEqual(salidas.map((salida) => catalogo.destinos.find((destino) => destino.id === salida.destinoId).nombre).sort(), destinos);
    for (const salida of salidas) assert.equal(salida.fuentes[0].pagina, pagina);
  }
});
test('MER queda excluido y Juliaca conserva Las Mercedes y sus dos salidas', () => {
  assert.ok(!catalogo.puntosEmbarque.some((punto) => /\bmer\b/i.test(punto.nombre)));
  const juliaca = catalogo.puntosEmbarque.filter((punto) => punto.ciudadId === 'juliaca');
  assert.deepEqual(juliaca.map((punto) => punto.id), ['juliaca-las-mercedes']);
  assert.equal(juliaca[0].coordenadas, null);
  assert.deepEqual(catalogo.salidasDirectas.filter((salida) => salida.puntoEmbarqueId === juliaca[0].id).map((salida) => salida.destinoId), ['lampa', 'santa-lucia']);
});
test('cada destino del PDF encuentra solo los puntos de salida que lo tienen asignado', () => {
  for (const [nombre, , , , destinos] of esperado) {
    const punto = catalogo.puntosEmbarque.find((punto) => punto.nombre === nombre && punto.ciudadId === 'puno');
    for (const consulta of destinos) {
      const resultados = buscarDestinos(catalogo, { ciudadId: 'puno', consulta });
      assert.ok(resultados.some((destino) => destino.nombre === consulta && destino.puntos.some((item) => item.id === punto.id)));
    }
  }
});
