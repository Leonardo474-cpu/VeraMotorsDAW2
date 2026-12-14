import { api } from './api';

export async function getAllPages(path) {
  const items = [];
  const visited = new Set();

  let cursor = null;

  do {
    const params = new URLSearchParams({
      limit: '100',
    });

    if (cursor) {
      params.set('cursor', cursor);
    }

    const separator = path.includes('?') ? '&' : '?';

    const page = await api.get(
      `${path}${separator}${params.toString()}`,
    );

    items.push(...page.items);

    cursor = page.next_cursor;

    if (cursor) {
      if (visited.has(cursor)) {
        throw new Error('La paginación devolvió un cursor repetido');
      }

      visited.add(cursor);
    }
  } while (cursor);

  return items;
}
