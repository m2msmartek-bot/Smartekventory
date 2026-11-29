const test = require('node:test');
const assert = require('node:assert/strict');
const { filterInventory } = require('../smartekventory/inventory-filters.js');
const rows = [
  {sku:'A', verf:5, inb:0, unf:2},
  {sku:'B', verf:0, inb:3, unf:1},
  {sku:'C', verf:0, inb:0, unf:0},
  {sku:'D', verf:null, inb:null, unf:null}
];
test('combines available, inbound and unsellable filters without changing input', () => {
  const result = filterInventory(rows, {availability:'none', inbound:'yes', unsellable:'yes'});
  assert.deepEqual(result.map(r => r.sku), ['B']);
  assert.equal(rows.length, 4);
});
test('unknown quantities do not count as zero or positive', () => {
  assert.deepEqual(filterInventory(rows, {availability:'none'}).map(r=>r.sku), ['B','C']);
  assert.deepEqual(filterInventory(rows, {inbound:'no'}).map(r=>r.sku), ['A','C']);
});
test('default filters leave all records visible', () => {
  assert.deepEqual(filterInventory(rows, {}).map(r=>r.sku), ['A','B','C','D']);
});


test('recognizes the report summary without discarding real products', () => {
  const { isSummaryRow } = require('../smartekventory/inventory-filters.js');
  assert.equal(isSummaryRow({sku:' Summe ', asin:'', titel:'', verf:2361}), true);
  assert.equal(isSummaryRow({sku:'Summe', asin:'B123', titel:'Artikel'}), false);
  assert.equal(isSummaryRow({sku:'other', asin:'', titel:''}), false);
});
