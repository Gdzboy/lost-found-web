import { type Item, loadUrl, request, saveUrl } from './api';
import './style.css';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const server = $<HTMLInputElement>('server');
const search = $<HTMLInputElement>('q');
const filter = $<HTMLSelectElement>('status');
const form = $<HTMLFormElement>('item');
let editing: number | null = null;

const call = <T>(path: string, method?: string, body?: object) => request<T>(loadUrl(localStorage), path, method, body);

async function run(action: () => unknown) {
  $('message').textContent = '';
  try {
    await action();
  } catch (e) {
    $('message').textContent = e instanceof TypeError ? 'Сервер недоступен. Проверьте адрес и запущен ли контейнер.' : (e as Error).message;
  }
}

// textContent вместо innerHTML защищает от XSS
function el(tag: string, content: string) {
  const node = document.createElement(tag);
  node.textContent = content;
  return node;
}
function button(label: string, action: () => unknown) {
  const b = el('button', label);
  b.onclick = () => run(action);
  return b;
}
function reset() {
  editing = null;
  form.reset();
  $('submit').textContent = 'Добавить находку';
}

async function refresh() {
  if (!loadUrl(localStorage)) return;
  $('list').replaceChildren();
  const items = await call<Item[]>(`/items?${new URLSearchParams({ q: search.value, ...(filter.value && { status: filter.value }) })}`);
  $('list').replaceChildren(...items.map(card));
  if (!items.length) $('list').append(el('li', 'Ничего не найдено. Добавьте находку или измените поиск.'));
}

function card(item: Item) {
  const li = document.createElement('li');
  li.className = item.status;
  li.append(el('h2', `№${item.id} ${item.title}`), el('p', item.description), el('p', `Где найдено: ${item.place}`));
  if (item.status === 'returned') li.append(el('p', `Выдано: ${item.owner}`));
  else li.append(button('Выдать', async () => {
    const owner = prompt('Кому выдаём?');
    if (!owner?.trim()) return;
    await call(`/items/${item.id}/return`, 'POST', { owner });
    await refresh();
  }));
  li.append(button('Изменить', () => {
    editing = item.id;
    for (const name of ['title', 'description', 'place'] as const) (form.elements.namedItem(name) as HTMLInputElement).value = item[name];
    $('submit').textContent = 'Сохранить изменения';
    form.scrollIntoView();
  }), button('Удалить', async () => {
    if (!confirm(`Удалить «${item.title}»?`)) return;
    await call(`/items/${item.id}`, 'DELETE');
    if (editing === item.id) reset();
    await refresh();
  }));
  return li;
}

$('connect').onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    saveUrl(localStorage, server.value);
    server.value = loadUrl(localStorage);
    reset();
    await refresh();
  });
};
form.onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    if (!loadUrl(localStorage)) throw new Error('Сначала подключитесь к серверу');
    await call(editing ? `/items/${editing}` : '/items', editing ? 'PATCH' : 'POST', Object.fromEntries(new FormData(form)));
    reset();
    await refresh();
  });
};
search.oninput = filter.onchange = () => run(refresh);
server.value = loadUrl(localStorage);
run(refresh);
