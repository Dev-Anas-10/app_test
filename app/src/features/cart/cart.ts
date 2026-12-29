import { RELIABLE_FASHION_IMAGES } from '@/features/shein-scraper/shein-extractor';
import type { ExtractedCartResult, GoodItem } from '@/features/shein-scraper/types';
import type { Pricing } from './pricing';

export interface CartItem {
  name: string;
  image: string | null;
  url: string | null;
  goodsId: string | null;
  sku: string | null;
  color: string | null;
  size: string | null;
  quantity: number;
  /** Prices are null when SHEIN's price could not be read. */
  priceSar: number | null;
  priceEgp: number | null;
  /** The prices before the discount, when there is one. */
  originalPriceSar: number | null;
  originalPriceEgp: number | null;
  discountPercent: number | null;
  available: boolean;
}

export interface Cart {
  /** The link the customer pasted. */
  link: string;
  /** The same cart on SHEIN's website. */
  sourceUrl: string;
  shareCode: string | null;
  groupId: string | null;
  items: CartItem[];
  pricing: Pricing;
  subtotal: number;
  serviceFee: number;
  total: number;
}

// What the scraper writes when SHEIN gives no colour or size.
const NO_VARIANT = 'حسب الاختيار';

function variant(value: string | undefined): string | null {
  return value && !value.startsWith(NO_VARIANT) ? value : null;
}

/** The scraper fills in a made-up price when it finds none, so check the source. */
function hasRealPrice(item: GoodItem): boolean {
  return item.sourceCurrency === 'SAR' && Number(item.sourcePrice) > 0 && item.originalPrice > 0;
}

function toCartItem(item: GoodItem): CartItem {
  const priced = hasRealPrice(item);
  const priceSar = Number(item.sourcePrice);
  const originalPriceSar = Number(item.sourceOriginalPrice);
  const originalPriceEgp = item.originalPriceBeforeDiscount ?? 0;
  const discounted =
    priced && originalPriceSar > priceSar && originalPriceEgp > item.originalPrice;

  return {
    name: item.name || 'منتج شي إن',
    // The scraper also uses stock photos for products without a picture.
    image: RELIABLE_FASHION_IMAGES.includes(item.image) ? null : item.image,
    url: item.url || null,
    goodsId: item.goodsId ? String(item.goodsId) : null,
    sku: item.sku || null,
    color: variant(item.color),
    size: variant(item.size),
    quantity: item.quantity,
    priceSar: priced ? priceSar : null,
    priceEgp: priced ? item.originalPrice : null,
    originalPriceSar: discounted ? originalPriceSar : null,
    originalPriceEgp: discounted ? originalPriceEgp : null,
    discountPercent: discounted ? (item.discountPercent ?? null) : null,
    available: item.status !== 'out_of_stock',
  };
}

/** Turns the scraper's result into a cart, or null if it found nothing real. */
export function toCart(link: string, result: ExtractedCartResult, pricing: Pricing): Cart | null {
  // Only a real cart has sheinProducts. Anything else is a guess from one page.
  const found = result.sheinProducts ? result.items : result.items.filter(hasRealPrice);
  if (!found.length) return null;

  const items = found.map(toCartItem);
  const subtotal = items
    .filter((item) => item.available)
    .reduce((sum, item) => sum + item.quantity * (item.priceEgp ?? 0), 0);
  const serviceFee = Math.round((subtotal * pricing.service_fee_percent) / 100);

  return {
    link,
    sourceUrl: result.extractedLink || link,
    shareCode: result.shareCode || null,
    groupId: result.groupId || null,
    items,
    pricing,
    subtotal,
    serviceFee,
    total: subtotal + serviceFee + pricing.shipping_fee_egp,
  };
}
