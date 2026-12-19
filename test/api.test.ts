import { describe, expect, test, vi } from 'vitest';
import { loadUrl, normalizeUrl, request, saveUrl } from '../src/api';

describe('адрес сервера', () => {
  test('добавляет протокол и убирает слэш', () => {
    expect(normalizeUrl(' localhost:3000/ ')).toBe('http://localhost:3000');
    expect(() => normalizeUrl('  ')).toThrow();
  });
  test('сохраняется и читается', () => {
    const data = new Map<string, string>();
    const store = { setItem: (k: string, v: string) => void data.set(k, v), getItem: (k: string) => data.get(k) ?? null };
    expect(loadUrl(store)).toBe('');
    saveUrl(store, 'localhost:3000');
    expect(loadUrl(store)).toBe('http://localhost:3000');
  });
});
describe('запросы', () => {
  test('отправляет JSON', async () => {
    const send = vi.fn().mockResolvedValue(new Response('{"id":1}', { status: 201 }));
    expect(await request('http://a', '/items', 'POST', { title: 'x' }, send)).toEqual({ id: 1 });
    expect(send).toHaveBeenCalledWith('http://a/items', expect.objectContaining({ method: 'POST', body: '{"title":"x"}' }));
  });
  test('принимает пустой ответ 204', async () => {
    const send = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    expect(await request('http://a', '/items/1', 'DELETE', undefined, send)).toBeUndefined();
  });
  test('показывает ошибку сервера', async () => {
    const send = vi.fn().mockResolvedValue(new Response('{"message":"Item not found"}', { status: 404 }));
    await expect(request('http://a', '/items/9', 'GET', undefined, send)).rejects.toThrow('Item not found');
  });
});
