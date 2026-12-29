// The types the scraper needs, copied from old-project/lib/types.ts.

export type ItemStatus = 'available' | 'out_of_stock' | 'price_changed' | 'approved' | 'rejected';

export interface SheinCartProduct {
  goods_id: string;
  goods_sn: string;
  name: string;
  image: string;
  original_price: string;
  sale_price: string;
  discount_percent?: number;
  currency: string;
  selected_variant: string;
  sku_code: string;
  sold_out: boolean;
}

export interface GoodItem {
  id: string;
  name: string;
  image: string;
  originalUrl?: string;
  url?: string;
  goodsId?: string | number;
  sku?: string;
  color?: string;
  size?: string;
  originalPrice: number;    // Base price in EGP (current price after discount)
  originalPriceBeforeDiscount?: number; // Retail price before discount in EGP (if discounted)
  discountPercent?: number; // Calculated discount percentage (e.g. 25 for 25% off)
  currency: string;         // 'EGP'
  quantity: number;
  subtotal: number;
  status?: ItemStatus;
  adminComment?: string;    // Comment by admin specifically for this good
  sourcePrice?: string;     // e.g. "35.20"
  sourceCurrency?: string;  // e.g. "SAR" or "USD"
  sourceOriginalPrice?: string; // e.g. "44.00"
}

/** Only the order fields that normalizeOrderLinks reads. */
export interface Order {
  extractedLink: string;
  cartShareCode?: string;
  cartGroupId?: string;
  items: GoodItem[];
}

export interface ExtractedCartResult {
  rawInput: string;
  extractedLink: string;
  title: string;
  description: string;
  coverImage?: string;
  shareCode?: string;
  groupId?: string;
  landingUrl?: string;
  items: GoodItem[];
  sheinProducts?: SheinCartProduct[];
  itemsSubtotal: number;
  dynamicFeePercent: number;
  dynamicFeeAmount: number;
  totalCash: number;
  currency: string;
  sourceCurrency?: string;
  totalSavingsAmount?: number;
}
