import { MarketplaceOrderHistoryItem } from '../../types';

export type OrderStage =
  | 'pending'
  | 'paid'
  | 'preparing'
  | 'ready'
  | 'delivering'
  | 'delivered'
  | 'cancelled';

export const ORDER_STAGE_META: Record<OrderStage, { label: string; color: string; bg: string }> = {
  pending: { label: 'En attente', color: '#D97706', bg: 'rgba(245,158,11,0.12)' },
  paid: { label: 'Payee', color: '#2563EB', bg: 'rgba(37,99,235,0.12)' },
  preparing: { label: 'En preparation', color: '#7C3AED', bg: 'rgba(124,58,237,0.12)' },
  ready: { label: 'Prete', color: '#0891B2', bg: 'rgba(6,182,212,0.12)' },
  delivering: { label: 'En livraison', color: '#CA8A04', bg: 'rgba(234,179,8,0.12)' },
  delivered: { label: 'Livree', color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
  cancelled: { label: 'Annulee', color: '#DC2626', bg: 'rgba(220,38,38,0.12)' },
};

export function deriveOrderStage(order: MarketplaceOrderHistoryItem): OrderStage {
  const notes = `${order.notes || ''} ${order.staff_notes || ''}`.toLowerCase();

  if (order.status === 'rejected') return 'cancelled';
  if (order.status === 'delivered') return 'delivered';
  if (/livreur|en route|delivery|livraison/.test(notes)) return 'delivering';
  if (/pickup|pick up|prete|prêt|ready|disponible/.test(notes)) return 'ready';
  if (/preparation|preparing|prep/.test(notes)) return 'preparing';
  if (order.status === 'confirmed') return 'paid';
  return 'pending';
}

export function getOrderSearchText(order: MarketplaceOrderHistoryItem) {
  const itemsText = (order.items ?? [])
    .map((item) => `${item.product_name} ${item.product_id || ''}`)
    .join(' ');

  return [
    order.order_number,
    order.store_slug,
    order.customer_name,
    order.customer_phone,
    order.customer_email,
    order.notes,
    order.staff_notes,
    order.status,
    deriveOrderStage(order),
    itemsText,
    order.created_at,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export function getOrderItemCount(order: MarketplaceOrderHistoryItem) {
  return (order.items ?? []).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

export function getPrimaryImage(order: MarketplaceOrderHistoryItem) {
  return order.items?.[0]?.image_url ?? null;
}
