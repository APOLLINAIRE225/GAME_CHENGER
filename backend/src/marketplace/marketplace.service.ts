import { BadGatewayException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CreateMarketplaceOrderDto } from './dto/create-marketplace-order.dto';
import { WalletService } from '../wallet/wallet.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MarketplaceReward } from '../entities/marketplace-reward.entity';
import { MarketplaceOrder } from '../entities/marketplace-order.entity';
import { MarketplaceGateway } from './marketplace.gateway';

type HeartbeatPublicProduct = {
  id: string;
  name: string;
  description?: string | null;
  unit: string;
  unit_price: number;
  stock_quantity: number;
  image_url?: string | null;
};

type HeartbeatPublicShop = {
  store: {
    id: string;
    name: string;
    address?: string | null;
    code?: string | null;
  };
  products: HeartbeatPublicProduct[];
};

type HeartbeatPublicOrder = {
  id?: string;
  order_number: string;
  customer_name?: string | null;
  status: 'pending' | 'confirmed' | 'rejected' | 'delivered';
  currency?: string | null;
  total?: number | string | null;
  notes?: string | null;
  staff_notes?: string | null;
  created_at?: string | null;
  source?: 'online' | 'pme';
  external_customer_id?: string | null;
  external_source?: string | null;
};

const MARKETPLACE_REWARD_MILESTONES = [
  { milestone: 3, rewardAmount: 100 },
  { milestone: 5, rewardAmount: 300 },
  { milestone: 10, rewardAmount: 700 },
] as const;

const ELIGIBLE_ORDER_STATUSES = new Set(['confirmed', 'delivered']);

@Injectable()
export class MarketplaceService {
  private readonly heartbeatBaseUrl: string;
  private readonly heartbeatPublicAssetBaseUrl: string;
  private readonly shopSlugs: string[];

  constructor(
    private readonly config: ConfigService,
    private readonly walletService: WalletService,
    private readonly marketplaceGateway: MarketplaceGateway,
    @InjectRepository(MarketplaceReward)
    private readonly marketplaceRewards: Repository<MarketplaceReward>,
    @InjectRepository(MarketplaceOrder)
    private readonly marketplaceOrders: Repository<MarketplaceOrder>,
  ) {
    this.heartbeatBaseUrl = (
      this.config.get<string>('HEARTBEAT_API_BASE_URL')?.trim() ||
      'https://saasapi.coredeskafrica.cloud/api/v1'
    ).replace(/\/+$/, '');
    this.heartbeatPublicAssetBaseUrl = (
      this.config.get<string>('HEARTBEAT_PUBLIC_ASSET_BASE_URL')?.trim() ||
      this.heartbeatBaseUrl.replace(/\/api\/v1$/, '')
    ).replace(/\/+$/, '');

    this.shopSlugs = (this.config.get<string>('HEARTBEAT_PUBLIC_SHOPS') || '')
      .split(',')
      .map((slug) => slug.trim())
      .filter(Boolean);
  }

  async getSnapshot() {
    if (this.shopSlugs.length === 0) {
      return {
        source: 'heartbeat',
        connected: false,
        stores: [],
        featuredOffers: [],
      };
    }

    const stores = (
      await Promise.all(
        this.shopSlugs.map(async (slug) => {
          try {
            return { sourceSlug: slug, store: await this.fetchStore(slug) };
          } catch {
            return null;
          }
        }),
      )
    ).filter(
      (item): item is { sourceSlug: string; store: HeartbeatPublicShop } => !!item,
    );

    const mappedStores = stores.map(({ sourceSlug, store }) => ({
      slug: sourceSlug,
      sourceSlug,
      id: store.store.id,
      name: store.store.name,
      address: store.store.address ?? null,
      code: store.store.code ?? null,
      productCount: store.products.length,
      heroProduct: store.products[0] ? this.mapProduct(store.products[0], store.store) : null,
    }));

    const featuredOffers = stores
      .flatMap(({ sourceSlug, store }) =>
        store.products.slice(0, 4).map((product, index) => ({
          id: `${store.store.id}:${product.id}`,
          type: index === 0 ? 'flash_deal' : product.stock_quantity <= 3 ? 'low_stock' : 'featured_product',
          badge: index === 0 ? 'Flash Deal' : product.stock_quantity <= 3 ? 'Stock limite' : 'Top produit',
          title: product.name,
          subtitle: store.store.name,
          price: Number(product.unit_price),
          currency: 'XOF',
          stock: Number(product.stock_quantity),
          imageUrl: this.resolveImageUrl(product.image_url),
          store: {
            id: store.store.id,
            name: store.store.name,
            slug: sourceSlug,
          },
          product: this.mapProduct(product, store.store),
        })),
      )
      .sort((a, b) => a.price - b.price)
      .slice(0, 8);

    return {
      source: 'heartbeat',
      connected: stores.length > 0,
      stores: mappedStores,
      featuredOffers,
    };
  }

  async getStore(slug: string) {
    const store = await this.fetchStore(slug);
    return {
      slug,
      source: 'heartbeat',
      store: {
        id: store.store.id,
        name: store.store.name,
        address: store.store.address ?? null,
        code: store.store.code ?? null,
      },
      products: store.products.map((product) => this.mapProduct(product, store.store)),
    };
  }

  async createOrder(
    slug: string,
    dto: CreateMarketplaceOrderDto,
    profile?: { id?: string; username?: string; email?: string; phone?: string | null },
  ) {
    const subtotal = dto.items.reduce(
      (sum, item) => sum + Number(item.unit_price) * Number(item.quantity),
      0,
    );

    const payload = {
      customer_name: dto.customer_name?.trim() || profile?.username || 'Anonyme',
      customer_phone: dto.customer_phone?.trim() || profile?.phone || undefined,
      customer_email: dto.customer_email?.trim() || profile?.email || undefined,
      external_customer_id: profile?.id || undefined,
      external_source: 'game_changer',
      notes: dto.notes?.trim() || undefined,
      currency: (dto.currency || 'XOF').toUpperCase(),
      items: dto.items.map((item) => ({
        product_id: item.product_id,
        product_name: item.product_name,
        unit_price: Number(item.unit_price),
        quantity: Number(item.quantity),
        image_url: item.image_url ?? null,
      })),
    };

    let updatedWalletBalance: number | null = null;

    if (dto.payment_method === 'wallet') {
      if (!profile?.id) {
        throw new BadGatewayException('Utilisateur introuvable pour le paiement wallet.');
      }

      const debitResult = await this.walletService.debit(profile.id, subtotal, {
        type: 'marketplace_order',
        reference: `${slug}:${payload.items.map((item) => item.product_id || item.product_name).join(',')}`,
        description: `Commande marketplace ${slug}`,
        metadata: {
          store_slug: slug,
          payment_method: 'wallet',
          items: payload.items,
          subtotal,
        },
      });

      updatedWalletBalance = Number(debitResult.balance);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch(`${this.heartbeatBaseUrl}/public/shop/${slug}/orders`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const text = await response.text();
      let data: any = null;
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = { message: text };
        }
      }

      if (!response.ok) {
        throw new BadGatewayException(
          data?.message || `The Heartbeat a rejeté la commande (${response.status}).`,
        );
      }

      if (profile?.id && data?.order_number) {
        await this.saveLocalMarketplaceOrder({
          user_id: profile.id,
          store_slug: slug,
          heartbeat_order_number: data.order_number,
          heartbeat_order_id: data?.order_id ?? null,
          payment_method: dto.payment_method,
          currency: payload.currency,
          total: subtotal,
          customer_name: payload.customer_name,
          customer_phone: payload.customer_phone,
          customer_email: payload.customer_email,
          notes: payload.notes,
          items: payload.items as Array<Record<string, unknown>>,
        });
      }

      return {
        message: data?.message || 'Commande transmise à la boutique.',
        order_number: data?.order_number ?? null,
        order_id: data?.order_id ?? null,
        store_slug: slug,
        payment_method: dto.payment_method,
        total: subtotal,
        wallet_balance: updatedWalletBalance,
      };
    } catch (error) {
      if (dto.payment_method === 'wallet' && profile?.id) {
        await this.walletService.credit(profile.id, subtotal, {
          type: 'marketplace_order_refund',
          reference: slug,
          description: `Remboursement commande marketplace ${slug}`,
          metadata: {
            store_slug: slug,
            payment_method: 'wallet',
            reason: 'heartbeat_order_failed',
            items: payload.items,
            subtotal,
          },
        });
      }

      if (error instanceof BadGatewayException) throw error;
      throw new BadGatewayException(
        error instanceof Error
          ? `Impossible de transmettre la commande au marketplace: ${error.message}`
          : 'Impossible de transmettre la commande au marketplace.',
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  async getLoyaltyStatus(profile?: {
    id?: string;
    username?: string;
    email?: string;
    phone?: string | null;
  }) {
    if (!profile?.id) {
      throw new BadGatewayException('Utilisateur introuvable.');
    }

    const orders = (
      await Promise.all(
        this.shopSlugs.map(async (slug) =>
          this.fetchOrdersForStore(slug, {
            external_customer_id: profile.id,
            phone: profile.phone?.trim() || undefined,
          }),
        ),
      )
    ).flat();
    const uniqueEligibleOrders = this.extractEligibleOrders(orders);
    const grantedRewards = await this.marketplaceRewards.find({
      where: { user_id: profile.id },
      order: { created_at: 'ASC' },
    });

    const grantedMilestones = new Set(grantedRewards.map((reward) => reward.milestone));
    const newlyGranted: Array<{ milestone: number; reward_amount: number }> = [];

    for (const rule of MARKETPLACE_REWARD_MILESTONES) {
      if (uniqueEligibleOrders.length < rule.milestone || grantedMilestones.has(rule.milestone)) {
        continue;
      }

      await this.walletService.credit(profile.id, rule.rewardAmount, {
        type: 'marketplace_loyalty_bonus',
        reference: `marketplace_milestone_${rule.milestone}`,
        description: `Bonus fidélité marketplace · ${rule.milestone} commandes`,
        metadata: {
          milestone: rule.milestone,
          qualifying_orders: uniqueEligibleOrders.slice(0, rule.milestone),
        },
      });

      const saved = await this.marketplaceRewards.save(
        this.marketplaceRewards.create({
          user_id: profile.id,
          milestone: rule.milestone,
          reward_amount: rule.rewardAmount,
          qualifying_order_count: uniqueEligibleOrders.length,
          metadata: {
            source: 'heartbeat_public_shop_my_orders',
            orders: uniqueEligibleOrders.slice(0, rule.milestone),
          },
        }),
      );

      grantedRewards.push(saved);
      grantedMilestones.add(rule.milestone);
      newlyGranted.push({ milestone: rule.milestone, reward_amount: rule.rewardAmount });
    }

    const nextReward =
      MARKETPLACE_REWARD_MILESTONES.find((rule) => rule.milestone > uniqueEligibleOrders.length) ??
      null;

    return {
      eligible_orders: uniqueEligibleOrders.length,
      reward_currency: 'XOF',
      granted_rewards: grantedRewards.map((reward) => ({
        milestone: reward.milestone,
        reward_amount: Number(reward.reward_amount),
        qualifying_order_count: reward.qualifying_order_count,
        created_at: reward.created_at,
      })),
      next_reward: nextReward,
      newly_granted: newlyGranted,
      sync_message:
        newlyGranted.length > 0
          ? 'Un bonus fidélité marketplace a été crédité dans ton wallet.'
          : undefined,
    };
  }

  async getMyOrders(profile?: {
    id?: string;
    username?: string;
    email?: string;
    phone?: string | null;
  }) {
    if (!profile?.id) {
      throw new BadGatewayException('Utilisateur introuvable.');
    }

    const localOrders = await this.marketplaceOrders.find({
      where: { user_id: profile.id },
      order: { created_at: 'DESC' },
    });

    if (localOrders.length === 0) {
      return {
        orders: [],
        sync_message: 'Aucune commande marketplace enregistree pour ce compte.',
      };
    }

    const byStore = new Map<string, MarketplaceOrder[]>();
    for (const order of localOrders) {
      const bucket = byStore.get(order.store_slug) ?? [];
      bucket.push(order);
      byStore.set(order.store_slug, bucket);
    }

    await Promise.all(
      Array.from(byStore.entries()).map(async ([storeSlug, orders]) => {
        const remoteOrders = await this.fetchOrdersForStore(storeSlug, {
          external_customer_id: profile.id,
          phone: profile.phone?.trim() || undefined,
        });

        if (remoteOrders.length === 0) {
          return;
        }

        const remoteByNumber = new Map(remoteOrders.map((entry) => [entry.order.order_number, entry.order]));

        await Promise.all(
          orders.map(async (localOrder) => {
            const remote = remoteByNumber.get(localOrder.heartbeat_order_number);
            if (!remote) return;

            localOrder.heartbeat_order_id = remote.id ?? localOrder.heartbeat_order_id;
            localOrder.status = remote.status;
            localOrder.currency = (remote.currency || localOrder.currency || 'XOF').toUpperCase();
            localOrder.total = Number(remote.total || localOrder.total || 0);
            localOrder.notes = remote.notes ?? localOrder.notes;
            localOrder.staff_notes = remote.staff_notes ?? localOrder.staff_notes;
            localOrder.heartbeat_created_at = remote.created_at ? new Date(remote.created_at) : localOrder.heartbeat_created_at;
            await this.marketplaceOrders.save(localOrder);
          }),
        );
      }),
    );

    const refreshedOrders = await this.marketplaceOrders.find({
      where: { user_id: profile.id },
      order: { created_at: 'DESC' },
    });

    const mapped = refreshedOrders.map((order) => ({
      id: order.id,
      order_number: order.heartbeat_order_number,
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      customer_email: order.customer_email,
      status: order.status,
      currency: order.currency,
      total: Number(order.total || 0),
      notes: order.notes,
      staff_notes: order.staff_notes,
      created_at: order.heartbeat_created_at?.toISOString() ?? order.created_at?.toISOString() ?? null,
      source: 'online' as const,
      store_slug: order.store_slug,
      payment_method: order.payment_method,
      items: (order.items ?? []).map((item: any) => ({
        product_id: item?.product_id,
        product_name: item?.product_name,
        unit_price: Number(item?.unit_price || 0),
        quantity: Number(item?.quantity || 0),
        image_url: item?.image_url ?? null,
        line_total: Number(item?.unit_price || 0) * Number(item?.quantity || 0),
      })),
      metadata: order.metadata ?? null,
    }));

    return {
      orders: mapped,
    };
  }

  async handleHeartbeatOrderStatusWebhook(body: {
    external_customer_id?: string;
    store_slug?: string;
    order_id?: string;
    order_number?: string;
    status?: 'pending' | 'confirmed' | 'rejected' | 'delivered';
    currency?: string;
    total?: number;
    staff_notes?: string | null;
    updated_at?: string;
  }) {
    if (!body.store_slug || !body.order_number || !body.status) {
      throw new BadGatewayException('Payload webhook marketplace incomplet.');
    }

    const localOrder = await this.marketplaceOrders.findOne({
      where: body.external_customer_id
        ? {
            user_id: body.external_customer_id,
            store_slug: body.store_slug,
            heartbeat_order_number: body.order_number,
          }
        : {
            store_slug: body.store_slug,
            heartbeat_order_number: body.order_number,
          },
      order: { created_at: 'DESC' },
    });

    if (!localOrder) {
      return;
    }

    localOrder.heartbeat_order_id = body.order_id ?? localOrder.heartbeat_order_id;
    localOrder.status = body.status;
    localOrder.currency = (body.currency || localOrder.currency || 'XOF').toUpperCase();
    localOrder.total = Number(body.total ?? localOrder.total ?? 0);
    localOrder.staff_notes = body.staff_notes ?? localOrder.staff_notes;
    if (body.updated_at) {
      const updatedAt = new Date(body.updated_at);
      if (!Number.isNaN(updatedAt.getTime())) {
        localOrder.heartbeat_created_at = localOrder.heartbeat_created_at ?? updatedAt;
      }
    }

    await this.marketplaceOrders.save(localOrder);

    this.marketplaceGateway.emitOrderStatusUpdate(localOrder.user_id, {
      id: localOrder.id,
      order_number: localOrder.heartbeat_order_number,
      store_slug: localOrder.store_slug,
      status: localOrder.status,
      staff_notes: localOrder.staff_notes,
      total: Number(localOrder.total),
      currency: localOrder.currency,
      updated_at: localOrder.updated_at.toISOString(),
    });
  }

  private async fetchStore(slug: string) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);

    try {
      const response = await fetch(`${this.heartbeatBaseUrl}/public/shop/${slug}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Heartbeat responded ${response.status}`);
      }

      return (await response.json()) as HeartbeatPublicShop;
    } finally {
      clearTimeout(timeout);
    }
  }

  private async fetchOrdersByPhone(phone: string) {
    const stores = (
      await Promise.all(
        this.shopSlugs.map(async (slug) => this.fetchOrdersForStore(slug, { phone })),
      )
    ).flat();

    return stores;
  }

  private async fetchOrdersForStore(
    slug: string,
    identifiers: { phone?: string; external_customer_id?: string },
  ) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);

    try {
      const query = new URLSearchParams();
      if (identifiers.external_customer_id) {
        query.set('external_customer_id', identifiers.external_customer_id);
      }
      if (identifiers.phone) {
        query.set('phone', identifiers.phone);
      }

      const response = await fetch(
        `${this.heartbeatBaseUrl}/public/shop/${slug}/my-orders?${query.toString()}`,
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        return [] as Array<{ store_slug: string; order: HeartbeatPublicOrder }>;
      }

      const data = (await response.json()) as HeartbeatPublicOrder[];
      return data.map((order) => ({ store_slug: slug, order }));
    } catch {
      return [] as Array<{ store_slug: string; order: HeartbeatPublicOrder }>;
    } finally {
      clearTimeout(timeout);
    }
  }

  private extractEligibleOrders(
    orders: Array<{ store_slug: string; order: HeartbeatPublicOrder }>,
  ) {
    const seen = new Set<string>();
    const eligible: Array<{
      store_slug: string;
      order_number: string;
      status: string;
      total: number;
      created_at?: string | null;
    }> = [];

    for (const entry of orders) {
      const key = `${entry.store_slug}:${entry.order.order_number}`;
      if (!entry.order.order_number || seen.has(key)) continue;
      if (!ELIGIBLE_ORDER_STATUSES.has(entry.order.status)) continue;

      seen.add(key);
      eligible.push({
        store_slug: entry.store_slug,
        order_number: entry.order.order_number,
        status: entry.order.status,
        total: Number(entry.order.total ?? 0),
        created_at: entry.order.created_at ?? null,
      });
    }

    return eligible.sort((a, b) => {
      const left = a.created_at ? new Date(a.created_at).getTime() : 0;
      const right = b.created_at ? new Date(b.created_at).getTime() : 0;
      return left - right;
    });
  }

  private async saveLocalMarketplaceOrder(input: {
    user_id: string;
    store_slug: string;
    heartbeat_order_number: string;
    heartbeat_order_id?: string | null;
    payment_method: 'wallet' | 'external';
    currency: string;
    total: number;
    customer_name?: string;
    customer_phone?: string;
    customer_email?: string;
    notes?: string;
    items: Array<Record<string, unknown>>;
  }) {
    const existing = await this.marketplaceOrders.findOne({
      where: {
        user_id: input.user_id,
        store_slug: input.store_slug,
        heartbeat_order_number: input.heartbeat_order_number,
      },
    });

    const entity =
      existing ??
      this.marketplaceOrders.create({
        user_id: input.user_id,
        store_slug: input.store_slug,
        heartbeat_order_number: input.heartbeat_order_number,
      });

    entity.heartbeat_order_id = input.heartbeat_order_id ?? entity.heartbeat_order_id ?? null;
    entity.status = 'pending';
    entity.currency = input.currency;
    entity.total = input.total;
    entity.payment_method = input.payment_method;
    entity.customer_name = input.customer_name ?? null;
    entity.customer_phone = input.customer_phone ?? null;
    entity.customer_email = input.customer_email ?? null;
    entity.items = input.items;
    entity.notes = input.notes ?? null;
    entity.metadata = {
      ...(entity.metadata || {}),
      source: 'game_changer_marketplace',
    };

    await this.marketplaceOrders.save(entity);
  }

  private mapProduct(product: HeartbeatPublicProduct, store: HeartbeatPublicShop['store']) {
    return {
      id: product.id,
      name: product.name,
      description: product.description ?? null,
      unit: product.unit,
      unitPrice: Number(product.unit_price),
      stockQuantity: Number(product.stock_quantity),
      imageUrl: this.resolveImageUrl(product.image_url),
      store: {
        id: store.id,
        name: store.name,
      },
    };
  }

  private resolveImageUrl(imageUrl?: string | null) {
    if (!imageUrl) return null;
    if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
    return `${this.heartbeatPublicAssetBaseUrl}${imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`}`;
  }

  private findSourceSlug(storeName: string) {
    return this.shopSlugs.find((slug) => slug === this.slugify(storeName)) ?? this.slugify(storeName);
  }

  private slugify(value: string) {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
}
