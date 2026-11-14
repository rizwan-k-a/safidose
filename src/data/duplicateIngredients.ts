import type { Medicine } from '../types.ts';

export function findDuplicateIngredients(selected: Medicine[]): Array<{ ingredient: string; medicines: Medicine[] }> {
  const grouped = new Map<string, Medicine[]>();
  for (const item of selected) {
    for (const ingredient of item.ingredients.flatMap((value) => value.split(';'))) {
      const key = ingredient.trim().toLowerCase();
      const items = grouped.get(key) ?? [];
      items.push(item);
      grouped.set(key, items);
    }
  }
  return Array.from(grouped.entries())
    .filter(([, items]) => items.length > 1)
    .map(([ingredient, items]) => ({ ingredient, medicines: items }));
}
