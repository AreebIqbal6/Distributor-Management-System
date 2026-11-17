import { describe, it, expect, beforeEach, vi } from 'vitest';
import { safeGetJSON, safeSetJSON, safeRemove, safeClearPrefix } from './storage';

describe('Defensive Storage Utility (safeGetJSON & safeSetJSON)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('returns fallback value if key does not exist', () => {
    const result = safeGetJSON('non_existent_key', { count: 0 });
    expect(result).toEqual({ count: 0 });
  });

  it('returns fallback value if storage holds invalid JSON string', () => {
    localStorage.setItem('corrupt_key', '{bad_json: 123');
    const result = safeGetJSON('corrupt_key', [1, 2, 3]);
    expect(result).toEqual([1, 2, 3]);
  });

  it('returns fallback value if storage holds null or empty string', () => {
    localStorage.setItem('empty_key', '   ');
    expect(safeGetJSON('empty_key', 'default')).toBe('default');

    localStorage.setItem('null_key', 'null');
    expect(safeGetJSON('null_key', 'default')).toBe('default');
  });

  it('correctly parses and returns valid JSON objects and arrays', () => {
    const user = { id: 'u1', name: 'Shaheen Admin', role: 'admin' };
    localStorage.setItem('shaheen_user', JSON.stringify(user));
    const result = safeGetJSON('shaheen_user', null);
    expect(result).toEqual(user);

    const items = ['item1', 'item2'];
    localStorage.setItem('shaheen_items', JSON.stringify(items));
    expect(safeGetJSON('shaheen_items', [])).toEqual(items);
  });

  it('safeSetJSON saves valid data and returns true', () => {
    const data = { taxRate: 18, taxName: 'GST' };
    const success = safeSetJSON('shaheen_tax', data);
    expect(success).toBe(true);

    const retrieved = JSON.parse(localStorage.getItem('shaheen_tax') || '{}');
    expect(retrieved).toEqual(data);
  });

  it('safeSetJSON gracefully catches errors and returns false on cyclic data', () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;

    const success = safeSetJSON('cyclic_key', cyclic);
    expect(success).toBe(false);
  });

  it('safeRemove removes an item from storage and returns true', () => {
    localStorage.setItem('to_delete', 'value');
    expect(safeRemove('to_delete')).toBe(true);
    expect(localStorage.getItem('to_delete')).toBeNull();
  });

  it('safeClearPrefix removes all keys matching the prefix', () => {
    localStorage.setItem('shaheen_order_1', 'order1');
    localStorage.setItem('shaheen_order_2', 'order2');
    localStorage.setItem('other_key', 'keep');

    safeClearPrefix('shaheen_order_');
    expect(localStorage.getItem('shaheen_order_1')).toBeNull();
    expect(localStorage.getItem('shaheen_order_2')).toBeNull();
    expect(localStorage.getItem('other_key')).toBe('keep');
  });
});
