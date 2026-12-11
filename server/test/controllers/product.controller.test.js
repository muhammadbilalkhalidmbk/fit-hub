import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { createProduct, deleteProduct, getProduct, listMyProducts, listProducts, updateProduct } from '../../src/controllers/product.controller.js';
import { Order } from '../../src/models/Order.js';
import { Product } from '../../src/models/Product.js';
import { Seller } from '../../src/models/Seller.js';
import { User } from '../../src/models/User.js';

const fakeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.body = body; return res; };
  return res;
};
const sid = (value) => ({ value, equals: (o) => o === value || o?.value === value, toString: () => value });

let lastFilter;
let lastChain;

beforeEach(() => {
  mock.method(process.stderr, 'write', () => true);
  mock.method(User, 'find', () => ({ distinct: async () => [] }));
  mock.method(Seller, 'find', () => ({ distinct: async () => [sid('s1')] }));
});
afterEach(() => mock.restoreAll());

function stubList(products, total = products.length) {
  lastChain = {};
  mock.method(Product, 'find', (filter) => {
    lastFilter = filter;
    const chain = {
      populate: (...a) => { lastChain.populate = a; return chain; },
      sort: (s) => { lastChain.sort = s; return chain; },
      skip: (n) => { lastChain.skip = n; return chain; },
      limit: async (n) => { lastChain.limit = n; return products; },
    };
    return chain;
  });
  mock.method(Product, 'countDocuments', async () => total);
}

describe('listProducts', () => {
  const run = (query, user = null) => { const res = fakeRes(); return listProducts({ validatedQuery: query, user }, res).then(() => res); };

  it('shows only active products of visible sellers to the public', async () => {
    stubList([]);
    await run({});
    assert.equal(lastFilter.isActive, true);
    assert.ok(lastFilter.seller.$in);
  });

  it('applies category, seller and search filters', async () => {
    stubList([]);
    await run({ category: 'supplement', seller: 's9', search: 'whey' });
    assert.equal(lastFilter.category, 'supplement');
    assert.deepEqual(lastFilter.$and, [{ seller: 's9' }]);
    assert.equal(lastFilter.$or.length, 2);
  });

  it('paginates and sorts', async () => {
    stubList([{}, {}], 25);
    const res = await run({ sort: 'price-asc', page: 3, limit: 10 });
    assert.deepEqual(lastChain.sort, { price: 1 });
    assert.equal(lastChain.skip, 20);
    assert.deepEqual(res.body.pagination, { page: 3, limit: 10, total: 25, pages: 3 });
  });

  it('reports at least one page when there are no results', async () => {
    stubList([], 0);
    assert.equal((await run({ page: 1, limit: 12 })).body.pagination.pages, 1);
  });

  it('gives admins an unfiltered view only when they ask for scope=all', async () => {
    stubList([]);
    await run({ scope: 'all' }, { role: 'admin' });
    assert.deepEqual(lastFilter, {});
    await run({ scope: 'all' }, { role: 'customer' });
    assert.equal(lastFilter.isActive, true);
  });
});

describe('getProduct', () => {
  const product = (extra = {}) => ({ _id: sid('p1'), isActive: true, category: 'supplement', seller: { _id: sid('s1'), user: 'su1' }, ...extra });
  const run = (doc, user = null) => {
    mock.method(Product, 'findById', () => ({ populate: async () => doc }));
    mock.method(Product, 'find', () => ({ populate: () => ({ limit: async () => [] }) }));
    const res = fakeRes();
    return getProduct({ params: { id: 'p1' }, user }, res).then(() => res);
  };

  it('shows a public product with related items', async () => {
    const res = await run(product());
    assert.deepEqual(res.body.related, []);
  });

  it('hides an inactive product from the public but not from its owner or an admin', async () => {
    await assert.rejects(run(product({ isActive: false })), (e) => e.statusCode === 404);
    await assert.doesNotReject(run(product({ isActive: false }), { _id: 'su1', role: 'seller' }));
    await assert.doesNotReject(run(product({ isActive: false }), { _id: 'a', role: 'admin' }));
  });

  it('hides products of sellers who are not visible', async () => {
    await assert.rejects(run(product({ seller: { _id: sid('hidden'), user: 'x' } })), (e) => e.statusCode === 404);
  });

  it('returns 404 for an unknown id', async () => {
    await assert.rejects(run(null), (e) => e.statusCode === 404);
  });
});

describe('seller product management', () => {
  const seller = (extra = {}) => ({ _id: sid('s1'), isApproved: true, ...extra });
  const sellerUser = { _id: 'su1', role: 'seller' };

  it('createProduct stores the product for the approved seller with its image url', async () => {
    mock.method(Seller, 'findOne', async () => seller());
    const created = [];
    mock.method(Product, 'create', async (data) => { created.push(data); return data; });
    const res = fakeRes();
    await createProduct({ user: sellerUser, body: { name: 'Whey' }, file: { filename: 'w.jpg' } }, res);
    assert.equal(res.statusCode, 201);
    assert.equal(created[0].image, '/uploads/images/w.jpg');
  });

  it('createProduct needs an approved seller profile', async () => {
    mock.method(Seller, 'findOne', async () => seller({ isApproved: false }));
    await assert.rejects(createProduct({ user: sellerUser, body: {} }, fakeRes()), (e) => e.statusCode === 403);
    mock.method(Seller, 'findOne', async () => null);
    await assert.rejects(createProduct({ user: sellerUser, body: {} }, fakeRes()), (e) => e.statusCode === 404);
  });

  it('listMyProducts returns the seller\'s products', async () => {
    mock.method(Seller, 'findOne', async () => seller());
    mock.method(Product, 'find', () => ({ sort: async () => [{ _id: 'p1' }] }));
    const res = fakeRes();
    await listMyProducts({ user: sellerUser }, res);
    assert.equal(res.body.products.length, 1);
  });

  const editable = (extra = {}) => ({ _id: 'p1', seller: sid('s1'), image: '/uploads/images/old.jpg', save: async function s() { return this; }, deleteOne: async () => {}, ...extra });

  it('updateProduct applies changes and keeps the old image file while an order still uses it', async () => {
    mock.method(Seller, 'findOne', async () => seller());
    const doc = editable();
    mock.method(Product, 'findById', async () => doc);
    mock.method(Order, 'exists', async () => ({ _id: 'o1' }));
    const res = fakeRes();
    await updateProduct({ user: sellerUser, params: { id: 'p1' }, body: { price: 500 }, file: { filename: 'new.jpg' } }, res);
    assert.equal(doc.price, 500);
    assert.equal(doc.image, '/uploads/images/new.jpg');
  });

  it('updateProduct refuses a seller who does not own the product', async () => {
    mock.method(Seller, 'findOne', async () => seller({ _id: sid('s2') }));
    mock.method(Product, 'findById', async () => editable());
    await assert.rejects(updateProduct({ user: sellerUser, params: { id: 'p1' }, body: {} }, fakeRes()), (e) => e.statusCode === 403);
  });

  it('admins can edit any product', async () => {
    mock.method(Product, 'findById', async () => editable());
    const res = fakeRes();
    await updateProduct({ user: { role: 'admin' }, params: { id: 'p1' }, body: { name: 'X' } }, res);
    assert.equal(res.body.product.name, 'X');
  });

  it('returns 404 for a product that does not exist', async () => {
    mock.method(Product, 'findById', async () => null);
    await assert.rejects(updateProduct({ user: { role: 'admin' }, params: { id: 'zz' }, body: {} }, fakeRes()), (e) => e.statusCode === 404);
  });

  it('deleteProduct removes the product and reports success', async () => {
    mock.method(Seller, 'findOne', async () => seller());
    let deleted = false;
    mock.method(Product, 'findById', async () => editable({ deleteOne: async () => { deleted = true; } }));
    mock.method(Order, 'exists', async () => ({ _id: 'o1' }));
    const res = fakeRes();
    await deleteProduct({ user: sellerUser, params: { id: 'p1' } }, res);
    assert.ok(deleted);
    assert.equal(res.body.message, 'Product deleted');
  });
});
