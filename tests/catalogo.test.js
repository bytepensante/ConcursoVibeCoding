import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buscarAccesos, buscarDestinos, buscarPuntos, normalizarBusqueda } from '../src/catalogo.js';

const catalogo = JSON.parse(readFileSync(new URL('../src/data/catalogo.json', import.meta.url), 'utf8'));

test('el catálogo inicial conserva entidades únicas y referencias válidas', () => {
  for (const key of ['ciudadesSalida', 'puntosEmbarque', 'destinos', 'salidasDirectas', 'accesosDocumentados']) {
    const ids = catalogo[key].map((item) => item.id);
    assert.equal(ids.length, new Set(ids).size, `IDs duplicados en ${key}`);
  }
  assert.equal(catalogo.puntosEmbarque.length, 6);
  assert.equal(catalogo.destinos.length, 10);
  assert.equal(catalogo.salidasDirectas.length, 11);
  for (const punto of catalogo.puntosEmbarque) {
    assert.ok(catalogo.ciudadesSalida.some((ciudad) => ciudad.id === punto.ciudadId));
    assert.ok(punto.coordenadas === null || (punto.coordenadas.latitud < 0 && punto.coordenadas.longitud < 0));
  }
  for (const salida of catalogo.salidasDirectas) {
    assert.ok(catalogo.puntosEmbarque.some((punto) => punto.id === salida.puntoEmbarqueId));
    assert.ok(catalogo.destinos.some((destino) => destino.id === salida.destinoId));
    assert.equal(salida.estadoVerificacion, 'Documentado, pendiente de verificar en campo');
    assert.equal(salida.fechaVerificacionCampo, null);
    assert.ok(salida.fuentes.length > 0);
    for (const fuente of salida.fuentes) {
      if (fuente.tipo === 'pdf') { assert.ok([1, 2].includes(fuente.pagina)); assert.equal(fuente.archivo, 'terminales de puno.pdf'); continue; }
      const url = new URL(fuente.url);
      assert.equal(url.protocol, 'https:');
      assert.equal(url.hostname, 'consultasenlinea.mincetur.gob.pe');
    }
  }
});

test('cada salida conserva su ficha de sustento específica', () => {
  const fichas = { 'puno-capachica': '1449', 'juliaca-lampa': '11786', 'juliaca-santa-lucia': '2771' };
  for (const salida of catalogo.salidasDirectas.filter((salida) => fichas[salida.id])) {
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
  assert.equal(catalogo.puntosEmbarque.length, 6);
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

test('la búsqueda normaliza mayúsculas, tildes y espacios exteriores', () => {
  assert.equal(normalizarBusqueda('  LLACHÓN  '), 'llachon');
  assert.equal(normalizarBusqueda('Llachó\u0301n'), 'llachon');
  for (const consulta of ['santa lucia', 'SANTA LUCÍA', '  Lucí  ']) {
    const destinos = buscarDestinos(catalogo, { ciudadId: 'juliaca', consulta });
    assert.deepEqual(destinos.map((destino) => destino.id), ['santa-lucia']);
    assert.equal(destinos[0].puntos[0].id, 'juliaca-las-mercedes');
  }
});

test('Juliaca + Lampa y coincidencia parcial devuelven Las Mercedes', () => {
  for (const consulta of ['Lampa', 'LAM', 'ampa']) {
    const [destino] = buscarDestinos(catalogo, { ciudadId: 'juliaca', consulta });
    assert.equal(destino.id, 'lampa');
    assert.deepEqual(destino.puntos.map((punto) => punto.id), ['juliaca-las-mercedes']);
  }
});

test('Puno + Capachica devuelve el paradero de Lampa con Costanera', () => {
  const [destino] = buscarDestinos(catalogo, { ciudadId: 'puno', consulta: 'cApAcHiCa' });
  assert.equal(destino.id, 'capachica');
  assert.deepEqual(destino.puntos.map((punto) => punto.id), ['puno-lampa-costanera']);
});

test('distingue destino desconocido de Llachón reconocido sin salida directa', () => {
  assert.deepEqual(buscarDestinos(catalogo, { ciudadId: 'puno', consulta: 'Atlantis' }), []);
  const [destino] = buscarDestinos(catalogo, { ciudadId: 'puno', consulta: 'Llachon' });
  assert.equal(destino.nombre, 'Llachón');
  assert.equal(destino.haySalidaDesdeCiudad, false);
  assert.deepEqual(destino.puntos, []);
  assert.equal(destino.accesos[0].viaDestinoId, 'capachica');
  const [desdeJuliaca] = buscarDestinos(catalogo, { ciudadId: 'juliaca', consulta: 'Llachon' });
  assert.deepEqual(desdeJuliaca.accesos, []);
});

test('para cada destino devuelve todos los puntos de la ciudad, sin mezclar ciudades', () => {
  const ampliado = structuredClone(catalogo);
  ampliado.puntosEmbarque.push({ ...ampliado.puntosEmbarque[1], id: 'otro-punto-juliaca' });
  ampliado.salidasDirectas.push({ ...ampliado.salidasDirectas[1], id: 'otra-salida-lampa', puntoEmbarqueId: 'otro-punto-juliaca' });
  const destinos = buscarDestinos(ampliado, { ciudadId: 'juliaca', consulta: 'a' });
  const lampa = destinos.find((destino) => destino.id === 'lampa');
  assert.deepEqual(lampa.puntos.map((punto) => punto.id), ['juliaca-las-mercedes', 'otro-punto-juliaca']);
  for (const destino of destinos) {
    for (const punto of destino.puntos) {
      assert.equal(punto.ciudadId, 'juliaca');
      assert.ok(punto.salidas.every((salida) => salida.destinoId === destino.id));
    }
  }
});

test('un filtro de tipo no convierte una salida existente en una salida ausente', () => {
  const [destino] = buscarDestinos(catalogo, { ciudadId: 'juliaca', consulta: 'Lampa', tipo: 'paradero' });
  assert.equal(destino.haySalidaDesdeCiudad, true);
  assert.deepEqual(destino.puntos, []);
});

test('buscar sin elegir ciudad conserva todos los puntos y sus salidas directas', () => {
  const destinos = buscarDestinos(catalogo, { ciudadId: '', consulta: '' });
  const ids = new Set(destinos.flatMap((destino) => destino.puntos.map((punto) => punto.id)));
  assert.deepEqual(ids, new Set(catalogo.puntosEmbarque.map((punto) => punto.id)));
  const lampa = buscarDestinos(catalogo, { ciudadId: '', consulta: 'LAM' });
  assert.equal(lampa[0].puntos[0].ciudadId, 'juliaca');
});
