import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeCatalogName,
  filterCatalogOptions,
} from './catalogSearch.js';

const brands = [
  'Toyota',
  'Tesla',
  'Tata',
  'Mercedes-Benz',
  'Citroën',
  'Hyundai',
];

test('normaliza mayúsculas y espacios', () => {
  assert.equal(
    normalizeCatalogName(' TOYOTA '),
    'toyota',
  );
});

test('normaliza tildes', () => {
  assert.equal(
    normalizeCatalogName('Citroën'),
    'citroen',
  );
});

test('no sugiere opciones con texto vacío', () => {
  assert.deepEqual(
    filterCatalogOptions(brands, ''),
    [],
  );
});

test('no sugiere opciones con espacios', () => {
  assert.deepEqual(
    filterCatalogOptions(brands, '   '),
    [],
  );
});

test('busca desde la primera letra', () => {
  assert.deepEqual(
    filterCatalogOptions(brands, 'T'),
    ['Tata', 'Tesla', 'Toyota'],
  );
});

test('actualiza coincidencias por prefijo', () => {
  assert.deepEqual(
    filterCatalogOptions(brands, 'To'),
    ['Toyota'],
  );
});

test('ignora diferencias de mayúsculas', () => {
  assert.deepEqual(
    filterCatalogOptions(brands, 'TOY'),
    ['Toyota'],
  );
});

test('no busca por contenido', () => {
  assert.deepEqual(
    filterCatalogOptions(brands, 'yota'),
    [],
  );
});

test('encuentra nombres sin escribir tildes', () => {
  assert.deepEqual(
    filterCatalogOptions(brands, 'citroen'),
    ['Citroën'],
  );
});

test('filtra modelos por prefijo', () => {
  assert.deepEqual(
    filterCatalogOptions(
      ['Yaris', 'Camry', 'Corolla', 'Corolla Cross'],
      'Cor',
    ),
    ['Corolla', 'Corolla Cross'],
  );
});

test('no modifica la lista original', () => {
  const options = ['Toyota', 'Tata', 'Tesla'];

  filterCatalogOptions(options, 'T');

  assert.deepEqual(
    options,
    ['Toyota', 'Tata', 'Tesla'],
  );
});
