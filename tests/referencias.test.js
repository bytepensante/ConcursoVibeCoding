import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { referenciaUbicable, referenciasUbicables } from '../src/referencias.js';
import { puntosDeCiudad } from '../src/ubicaciones.js';

const catalogo = JSON.parse(readFileSync(new URL('../src/data/catalogo.json', import.meta.url), 'utf8'));
const demo = JSON.parse(readFileSync(new URL('../src/data/demo-mapa.json', import.meta.url), 'utf8'));

test('cada punto documentado conserva referencias propias con fuentes y sin ubicaciones inventadas', () => {
  const ids = new Set();
  for (const punto of catalogo.puntosEmbarque) {
    assert.ok(punto.referencias.length > 0);
    for (const referencia of punto.referencias) {
      assert.ok(!ids.has(referencia.id));
      ids.add(referencia.id);
      assert.ok(referencia.nombre && referencia.descripcion);
      assert.ok(referencia.fuentes.length > 0);
      assert.equal(referencia.coordenadas, null);
      assert.deepEqual(referencia.fuentesCoordenadas, []);
      assert.equal(referenciaUbicable(referencia, punto), false);
    }
  }
});

test('Capachica conserva el cruce documentado por la ficha 1449 como descripción', () => {
  const punto = catalogo.puntosEmbarque.find((punto) => punto.id === 'puno-lampa-costanera');
  const cruce = punto.referencias.find((referencia) => referencia.id === 'cruce-lampa-costanera');
  assert.equal(cruce.estado, 'descripcion_documentada');
  assert.equal(new URL(cruce.fuentes[0].url).searchParams.get('cod_Ficha'), '1449');
  assert.deepEqual(referenciasUbicables(punto), []);
});

test('Las Mercedes conserva el acceso pendiente y solo sus dos fuentes del catálogo', () => {
  const punto = catalogo.puntosEmbarque.find((punto) => punto.id === 'juliaca-las-mercedes');
  const [referencia] = punto.referencias;
  assert.equal(referencia.estado, 'pendiente');
  assert.deepEqual(referencia.fuentes.map((fuente) => new URL(fuente.url).searchParams.get('cod_Ficha')), ['11786', '2771']);
  assert.deepEqual(referenciasUbicables(punto), []);
});

test('un marcador documental requiere coordenadas válidas, estado documentado y fuente geográfica', () => {
  const referencia = { coordenadas: { latitud: -15.84, longitud: -70.02 }, estadoCoordenadas: 'documentadas', fuentesCoordenadas: [] };
  const punto = {};
  assert.equal(referenciaUbicable(referencia, punto), false);
  const documentada = { ...referencia, fuentesCoordenadas: [{ url: 'https://example.org/fuente-de-prueba' }] };
  assert.equal(referenciaUbicable(documentada, punto), true);
  assert.equal(referenciaUbicable({ ...documentada, estadoCoordenadas: 'pendientes' }, punto), false);
  assert.equal(referenciaUbicable({ ...documentada, coordenadas: { latitud: 91, longitud: 0 } }, punto), false);
  assert.equal(referenciaUbicable({ ...documentada, fuentesCoordenadas: [{ url: 'sin-url' }] }, punto), false);
  assert.equal(referenciaUbicable({ ...documentada, simulado: true }, punto), false);
});

test('la demo permite varias referencias, pero solo ubica las simuladas con coordenadas', () => {
  const punto = demo.puntos.find((punto) => punto.ciudadId === 'puno');
  assert.equal(punto.referencias.length, 2);
  assert.deepEqual(referenciasUbicables(punto).map((referencia) => referencia.id), ['demo-cruce-puno']);
  for (const referencia of punto.referencias) assert.equal(referencia.simulado, true);
  assert.equal(referenciaUbicable(punto.referencias[0], {}), false);
  assert.deepEqual(referenciasUbicables({}), []);
});

test('al cambiar de ciudad cambian también las referencias asociadas a sus puntos', () => {
  const puno = puntosDeCiudad(demo.puntos, 'puno').flatMap(referenciasUbicables);
  const juliaca = puntosDeCiudad(demo.puntos, 'juliaca').flatMap(referenciasUbicables);
  assert.deepEqual(puno.map((referencia) => referencia.id), ['demo-cruce-puno']);
  assert.deepEqual(juliaca.map((referencia) => referencia.id), ['demo-cruce-juliaca']);
});
