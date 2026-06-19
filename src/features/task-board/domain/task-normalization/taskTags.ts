export function normalizeTags(value: string | string[]): string[] {
  const tags = Array.isArray(value) ? value : value.split(',');

  return Array.from(
    new Set(
      tags
        .map((tag) => tag.trim().replace(/^#/, '').toLowerCase())
        .filter(Boolean),
    ),
  );
}
