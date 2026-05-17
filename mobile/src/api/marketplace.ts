import client from './client';
import {
  MarketplaceLoyaltyStatus,
  MarketplaceOrderResult,
  MarketplaceOrdersResponse,
  MarketplaceSnapshot,
  MarketplaceStoreDetails,
} from '../types';

export const getMarketplaceSnapshot = () =>
  client.get<MarketplaceSnapshot>('/marketplace/snapshot');

export const getMarketplaceStore = (storeSlug: string) =>
  client.get<MarketplaceStoreDetails>(`/marketplace/stores/${storeSlug}`);

export const createMarketplaceOrder = (
  storeSlug: string,
  body: {
    payment_method: 'wallet' | 'external';
    customer_name?: string;
    customer_phone?: string;
    customer_email?: string;
    notes?: string;
    currency?: string;
    items: Array<{
      product_id?: string;
      product_name: string;
      unit_price: number;
      quantity: number;
      image_url?: string | null;
    }>;
  },
) => client.post<MarketplaceOrderResult>(`/marketplace/stores/${storeSlug}/orders`, body);

export const getMarketplaceLoyaltyStatus = () =>
  client.get<MarketplaceLoyaltyStatus>('/marketplace/loyalty-status');

export const getMarketplaceOrders = () =>
  client.get<MarketplaceOrdersResponse>('/marketplace/my-orders');
