export function normalizeCatalogName(value) {
  return value
    .trim()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
}

export function filterCatalogOptions(options, query) {
  const prefix = normalizeCatalogName(query);

  if (!prefix) return [];

  return options
    .filter((option) =>
      normalizeCatalogName(option).startsWith(prefix),
    )
    .sort((a, b) => a.localeCompare(b, 'es'));
}
