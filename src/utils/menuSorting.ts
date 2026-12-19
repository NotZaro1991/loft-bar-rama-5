import { ProductDoc } from '../types/catalog';

/**
 * Returns the effective display/calculation price for a menu product.
 * Inquiry-only items without a positive numeric price sort to the end.
 */
export function getEffectiveMenuPrice(product: ProductDoc): number {
  if (product.specialPrice !== null && product.specialPrice > 0) {
    return product.specialPrice;
  }
  if (product.regularPrice > 0) {
    return product.regularPrice;
  }
  return Number.MAX_SAFE_INTEGER;
}

/**
 * Strips trailing or parenthesized "พิเศษ" / "ธรรมดา" / "Special" / "Extra"
 * markers so regular and special variants of the same dish share one base key.
 */
export function getBaseDishName(nameTh: string): string {
  return nameTh
    .trim()
    .replace(/\s*\(\s*(?:พิเศษ|ธรรมดา|special|extra|regular)\s*\)\s*/gi, ' ')
    .replace(/\s*(?:พิเศษ|ธรรมดา|special|extra)\s*$/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function isSpecialDishVariant(nameTh: string): boolean {
  return /(?:\(\s*(?:พิเศษ|special|extra)\s*\)|(?:พิเศษ|special|extra)\s*$)/i.test(
    nameTh.trim()
  );
}

/**
 * Sorts menu items by price (low -> high by default, or high -> low) while
 * keeping same-named dishes and their "พิเศษ" (special) variants adjacent,
 * always ordered from lower price to higher price within the dish pair/group.
 */
export function sortMenuProductsByPriceGrouped(
  items: ProductDoc[],
  direction: 'asc' | 'desc' = 'asc'
): ProductDoc[] {
  if (items.length <= 1) return [...items];

  const groups = new Map<string, ProductDoc[]>();
  for (const item of items) {
    const baseName = getBaseDishName(item.nameTh);
    const groupKey = `${item.categoryId}::${baseName}`;
    const bucket = groups.get(groupKey);
    if (bucket) {
      bucket.push(item);
    } else {
      groups.set(groupKey, [item]);
    }
  }

  const normalizedGroups = Array.from(groups.entries()).map(([, bucket]) => {
    // Within the same dish family (e.g. ข้าวกะเพรา + ข้าวกะเพรา (พิเศษ)),
    // always keep regular before special and order strictly from lower -> higher price.
    const sortedBucket = [...bucket].sort((a, b) => {
      const priceDiff = getEffectiveMenuPrice(a) - getEffectiveMenuPrice(b);
      if (priceDiff !== 0) return priceDiff;
      const specialDiff =
        (isSpecialDishVariant(a.nameTh) ? 1 : 0) - (isSpecialDishVariant(b.nameTh) ? 1 : 0);
      if (specialDiff !== 0) return specialDiff;
      return a.nameTh.localeCompare(b.nameTh, 'th');
    });

    const prices = sortedBucket.map(getEffectiveMenuPrice);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const sortName = getBaseDishName(sortedBucket[0].nameTh);

    return {
      items: sortedBucket,
      minPrice,
      maxPrice,
      sortName,
    };
  });

  normalizedGroups.sort((a, b) => {
    if (direction === 'asc') {
      if (a.minPrice !== b.minPrice) return a.minPrice - b.minPrice;
      // Tie-break equal minPrice by maxPrice ascending so e.g. ฿89 singles come before {฿89, ฿99} pair
      if (a.maxPrice !== b.maxPrice) return a.maxPrice - b.maxPrice;
      return a.sortName.localeCompare(b.sortName, 'th');
    }
    if (a.maxPrice !== b.maxPrice) return b.maxPrice - a.maxPrice;
    if (a.minPrice !== b.minPrice) return b.minPrice - a.minPrice;
    return a.sortName.localeCompare(b.sortName, 'th');
  });

  return normalizedGroups.flatMap((group) => group.items);
}
