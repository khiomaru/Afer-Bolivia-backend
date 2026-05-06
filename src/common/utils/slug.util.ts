export const generateSlug = (text: string, sku?: string): string => {
  let slug = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (sku) {
    const skuSlug = sku
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/[\s-]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!slug.endsWith(skuSlug)) {
      slug = `${slug}-${skuSlug}`;
    }
  }

  return slug;
};
