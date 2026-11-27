import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { puntosDeCiudad, separarUbicaciones, tieneCoordenadas } from '../src/ubicaciones.js';
import { buscarDestinos } from '../src/catalogo.js';

const catalogo = JSON.parse(readFileSync(new URL('../src/data/catalogo.json', import.meta.url), 'utf8'));
const demo = JSON.parse(readFileSync(new URL('../src/data/demo-mapa.json', import.meta.url), 'utf8'));

test('las coordenadas desconocidas o inválidas no se convierten en marcadores', () => {
  for (const coordenadas of [null, undefined, {}, [], { latitud: '', longitud: '' }, { latitud: '-15', longitud: '-70' }, { latitud: 91, longitud: 0 }, { latitud: 0, longitud: -181 }, { latitud: NaN, longitud: 0 }]) {
    assert.equal(tieneCoordenadas({ coordenadas }), false);
  }
  assert.equal(tieneCoordenadas({ coordenadas: { latitud: -15.84, longitud: -70.02 } }), true);
});

test('al cambiar de ciudad solo se incluyen sus puntos y sus pendientes', () => {
  const puno = separarUbicaciones(catalogo.puntosEmbarque, 'puno');
  const juliaca = separarUbicaciones(catalogo.puntosEmbarque, 'juliaca');
  assert.equal(puno.ubicados.length, 4);
  assert.deepEqual(juliaca.ubicados, []);
  assert.deepEqual(puno.pendientes.map((punto) => punto.id), ['puno-lampa-costanera']);
  assert.deepEqual(juliaca.pendientes.map((punto) => punto.id), ['juliaca-las-mercedes']);
});

test('la demo está separada del catálogo y tiene identificación explícita', () => {
  const idsReales = new Set(catalogo.puntosEmbarque.map((punto) => punto.id));
  for (const punto of demo.puntos) {
    assert.equal(punto.simulado, true);
    assert.ok(punto.nombre.includes('Simulado'));
    assert.ok(tieneCoordenadas(punto));
    assert.ok(!idsReales.has(punto.id));
    assert.ok(punto.salidas.every((salida) => salida.estadoVerificacion.includes('Simulado')));
  }
  assert.deepEqual(puntosDeCiudad(demo.puntos, 'puno').map((punto) => punto.id), ['demo-puno']);
  assert.deepEqual(puntosDeCiudad(demo.puntos, 'juliaca').map((punto) => punto.id), ['demo-juliaca']);
  assert.deepEqual(buscarDestinos(catalogo, { ciudadId: 'puno', consulta: 'ejemplo' }), []);
});

test('cada punto documentado georreferenciado exige procedencia de coordenadas', () => {
  for (const punto of catalogo.puntosEmbarque) {
    if (tieneCoordenadas(punto)) {
      assert.ok(punto.fuentesCoordenadas.length > 0);
      for (const fuente of punto.fuentesCoordenadas) {
        if (fuente.tipo === 'pdf') { assert.equal(fuente.archivo, 'terminales de puno.pdf'); assert.ok([1, 2].includes(fuente.pagina)); }
        else assert.equal(new URL(fuente.url).protocol, 'https:');
      }
    } else {
      assert.equal(punto.coordenadas, null);
      assert.deepEqual(punto.fuentesCoordenadas, []);
    }
  }
});

test('Todas las ciudades devuelve los puntos de Puno y Juliaca sin duplicados', () => {
  const puntos = puntosDeCiudad(catalogo.puntosEmbarque, '');
  assert.deepEqual(new Set(puntos.map((punto) => punto.ciudadId)), new Set(['puno', 'juliaca']));
  assert.equal(puntos.length, 6);
  assert.equal(separarUbicaciones(puntos, '').pendientes.length, 2);
  assert.equal(puntosDeCiudad(demo.puntos, '').length, 2);
});
