import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buscarAccesos, buscarPuntos } from '../src/catalogo.js';

const catalogo = JSON.parse(readFileSync(new URL('../src/data/catalogo.json', import.meta.url), 'utf8'));

test('el catálogo inicial conserva entidades únicas y referencias válidas', () => {
  for (const key of ['ciudadesSalida', 'puntosEmbarque', 'destinos', 'salidasDirectas', 'accesosDocumentados']) {
    const ids = catalogo[key].map((item) => item.id);
    assert.equal(ids.length, new Set(ids).size, `IDs duplicados en ${key}`);
  }
  assert.equal(catalogo.puntosEmbarque.length, 2);
  assert.equal(catalogo.destinos.length, 4);
  assert.equal(catalogo.salidasDirectas.length, 3);
  for (const punto of catalogo.puntosEmbarque) {
    assert.ok(catalogo.ciudadesSalida.some((ciudad) => ciudad.id === punto.ciudadId));
    assert.equal(punto.coordenadas, null);
  }
  for (const salida of catalogo.salidasDirectas) {
    assert.ok(catalogo.puntosEmbarque.some((punto) => punto.id === salida.puntoEmbarqueId));
    assert.ok(catalogo.destinos.some((destino) => destino.id === salida.destinoId && destino.region === 'Puno'));
    assert.equal(salida.estadoVerificacion, 'Documentado, pendiente de verificar en campo');
    assert.equal(salida.fechaVerificacionCampo, null);
    assert.ok(salida.fuentes.length > 0);
    for (const fuente of salida.fuentes) {
      const url = new URL(fuente.url);
      assert.equal(url.protocol, 'https:');
      assert.equal(url.hostname, 'consultasenlinea.mincetur.gob.pe');
    }
  }
});

test('cada salida conserva su ficha de sustento específica', () => {
  const fichas = { 'puno-capachica': '1449', 'juliaca-lampa': '11786', 'juliaca-santa-lucia': '2771' };
  for (const salida of catalogo.salidasDirectas) {
    assert.equal(new URL(salida.fuentes[0].url).searchParams.get('cod_Ficha'), fichas[salida.id]);
  }
});

test('filtra por ciudad, destino y tipo sin mezclar salidas', () => {
  const puntos = buscarPuntos(catalogo, { ciudadId: 'juliaca', destinoId: 'lampa', tipo: 'terminal_zonal' });
  assert.equal(puntos.length, 1);
  assert.equal(puntos[0].id, 'juliaca-las-mercedes');
  assert.deepEqual(puntos[0].salidas.map((salida) => salida.destinoId), ['lampa']);
  assert.equal(buscarPuntos(catalogo, { ciudadId: 'puno', destinoId: 'lampa' }).length, 0);
  assert.equal(buscarPuntos(catalogo, { ciudadId: 'juliaca', tipo: 'paradero' }).length, 0);
});

test('un punto atiende varios destinos y un destino puede tener varios puntos', () => {
  assert.equal(buscarPuntos(catalogo, { ciudadId: 'juliaca' })[0].salidas.length, 2);
  const ampliado = structuredClone(catalogo);
  ampliado.puntosEmbarque.push({ ...ampliado.puntosEmbarque[0], id: 'punto-de-prueba' });
  ampliado.salidasDirectas.push({ ...ampliado.salidasDirectas[0], id: 'salida-de-prueba', puntoEmbarqueId: 'punto-de-prueba' });
  assert.equal(buscarPuntos(ampliado, { destinoId: 'capachica' }).length, 2);
  assert.equal(catalogo.puntosEmbarque.length, 2);
});

test('Llachón nunca se infiere como salida directa; su acceso corresponde a Puno', () => {
  assert.equal(buscarPuntos(catalogo, { destinoId: 'llachon' }).length, 0);
  const accesos = buscarAccesos(catalogo, { ciudadId: 'puno', destinoId: 'llachon' });
  assert.equal(accesos.length, 1);
  assert.equal(accesos[0].viaDestinoId, 'capachica');
  assert.ok(catalogo.destinos.some((destino) => destino.id === accesos[0].viaDestinoId));
  assert.equal(buscarAccesos(catalogo, { ciudadId: 'juliaca', destinoId: 'llachon' }).length, 0);
  assert.equal(buscarAccesos(catalogo).length, 0);
});
