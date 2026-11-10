export const cartStoreId = product => String(product?.business?._id || product?.business || '');

export function groupCartItems(items, getProduct = item => item.product) {
  const groups = new Map();
  for (const item of items) {
    const product = getProduct(item);
    const id = cartStoreId(product);
    if (!groups.has(id)) groups.set(id, { id, name: product?.business?.storeName || 'Unavailable store', items: [], total: 0 });
    const group = groups.get(id);
    group.items.push(item);
    group.total += (product?.price || 0) * item.quantity;
  }
  return [...groups.values()];
}
