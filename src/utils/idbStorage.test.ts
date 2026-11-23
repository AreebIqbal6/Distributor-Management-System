import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const mockIdb = new Map<string, any>();

vi.mock('idb-keyval', () => ({
  get: vi.fn(async (key: string) => mockIdb.get(key)),
  set: vi.fn(async (key: string, val: any) => { mockIdb.set(key, val); }),
  del: vi.fn(async (key: string) => { mockIdb.delete(key); }),
}));

import { idbGet, idbSet, idbDel, migrateLargeKeysToIndexedDB } from './idbStorage';

describe('Enterprise IndexedDB Storage Utility', () => {
  beforeEach(() => {
    localStorage.clear();
    mockIdb.clear();
    vi.clearAllMocks();
    (globalThis as any).indexedDB = {};
  });

  afterEach(() => {
    delete (globalThis as any).indexedDB;
  });

  it('returns fallback value when key does not exist', async () => {
    const fallback = { items: [] };
    const result = await idbGet('non_existent_key', fallback);
    expect(result).toEqual(fallback);
  });

  it('stores and retrieves data successfully', async () => {
    const products = [
      { id: 'p1', name: 'Product 1', price: 100 },
      { id: 'p2', name: 'Product 2', price: 250 },
    ];

    const saved = await idbSet('test_products', products);
    expect(saved).toBe(true);

    const retrieved = await idbGet('test_products', []);
    expect(retrieved).toEqual(products);
  });

  it('transparently retrieves from localStorage when migrating', async () => {
    const legacyOrders = [{ id: 'ord-1', total: 500 }];
    localStorage.setItem('shaheen_orders', JSON.stringify(legacyOrders));

    const retrieved = await idbGet('shaheen_orders', []);
    expect(retrieved).toEqual(legacyOrders);
  });

  it('deletes keys cleanly', async () => {
    await idbSet('key_to_delete', 'value123');
    const deleted = await idbDel('key_to_delete');
    expect(deleted).toBe(true);

    const check = await idbGet('key_to_delete', null);
    expect(check).toBeNull();
  });

  it('migrates large keys from localStorage to free up the 5MB browser quota', async () => {
    const largeArray = Array.from({ length: 2000 }, (_, i) => ({
      id: `p_${i}`,
      name: `Catalog Item Description #${i}`,
      barcode: `8901234567${i}`,
      price: 150 + i,
      stock: 50,
    }));

    localStorage.setItem('large_catalog_test', JSON.stringify(largeArray));
    expect(localStorage.getItem('large_catalog_test')).not.toBeNull();

    await migrateLargeKeysToIndexedDB(['large_catalog_test']);

    // Key should have been migrated to IndexedDB and pruned from localStorage to free space
    const retrieved = await idbGet('large_catalog_test', []);
    expect(retrieved.length).toBe(2000);
    expect(localStorage.getItem('large_catalog_test')).toBeNull();
  });
});
