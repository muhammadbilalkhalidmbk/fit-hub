import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { parseCsv, toCsv } from '../../src/utils/csv.js';

const columns = [
  { key: 'id', header: 'Order' },
  { key: 'name', header: 'Customer' },
  { key: 'total', header: 'Total' },
];

describe('csv', () => {
  it('writes a header line and one line per row', () => {
    const csv = toCsv([{ id: 'A1', name: 'Ali', total: 2500 }], columns);
    assert.equal(csv, 'Order,Customer,Total\r\nA1,Ali,2500');
  });

  it('writes only the header for an empty list', () => {
    assert.equal(toCsv([], columns), 'Order,Customer,Total');
  });

  it('quotes cells that contain commas, quotes or line breaks', () => {
    const csv = toCsv([{ id: 'A1', name: 'Khan, "Ali"\nJr', total: 1 }], columns);
    assert.equal(csv, 'Order,Customer,Total\r\nA1,"Khan, ""Ali""\nJr",1');
  });

  it('writes null and undefined as empty cells', () => {
    assert.equal(toCsv([{ id: 'A1', name: null }], columns), 'Order,Customer,Total\r\nA1,,');
  });

  it('neutralises spreadsheet formulas but keeps negative numbers', () => {
    const csv = toCsv([{ id: '=SUM(A1)', name: '@cmd', total: -50 }], columns);
    assert.equal(csv, "Order,Customer,Total\r\n'=SUM(A1),'@cmd,-50");
  });

  it('round-trips through parseCsv', () => {
    const rows = [{ id: 'A1', name: 'Khan, "Ali"\nJr', total: 10 }, { id: 'A2', name: 'Sara', total: 20 }];
    const parsed = parseCsv(toCsv(rows, columns));
    assert.deepEqual(parsed, [['Order', 'Customer', 'Total'], ['A1', 'Khan, "Ali"\nJr', '10'], ['A2', 'Sara', '20']]);
  });

  it('reads Unix and Windows line endings and a missing final newline', () => {
    assert.deepEqual(parseCsv('a,b\nc,d\r\ne,f'), [['a', 'b'], ['c', 'd'], ['e', 'f']]);
  });

  it('returns no rows for empty text', () => {
    assert.deepEqual(parseCsv(''), []);
  });

  it('can be saved to and loaded from a real file', async () => {
    const file = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'fithub-')), 'orders.csv');
    await fs.writeFile(file, toCsv([{ id: 'A1', name: 'Ali', total: 5 }], columns), 'utf8');
    const loaded = parseCsv(await fs.readFile(file, 'utf8'));
    assert.deepEqual(loaded[1], ['A1', 'Ali', '5']);
    await fs.rm(path.dirname(file), { recursive: true });
  });
});
