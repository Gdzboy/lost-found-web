export type Item = { id: number; title: string; description: string; place: string; status: 'found' | 'returned'; owner: string | null };
const KEY = 'serverUrl';

export function normalizeUrl(input: string): string {
  const value = input.trim().replace(/\/+$/, '');
  if (!value) throw new Error('Введите адрес сервера');
  return /^https?:\/\//i.test(value) ? value : `http://${value}`;
}
export const saveUrl = (store: Pick<Storage, 'setItem'>, input: string) => store.setItem(KEY, normalizeUrl(input));
export const loadUrl = (store: Pick<Storage, 'getItem'>) => store.getItem(KEY) ?? '';

export async function request<T>(base: string, path: string, method = 'GET', body?: object, send: typeof fetch = fetch): Promise<T> {
  const res = await send(base + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message ?? `Ошибка ${res.status}`);
  return (res.status === 204 ? undefined : await res.json()) as T;
}
