import 'server-only';
import { extractSheinGoods } from '@/features/shein-scraper/shein-extractor';
import { UNEXPECTED_ERROR } from '@/lib/action';
import { type Cart, toCart } from './cart';
import { getPricing } from './pricing';

const TIME_LIMIT_MS = 45_000;

function timeLimit(): Promise<never> {
  return new Promise((_resolve, reject) => {
    setTimeout(() => reject(new Error('SHEIN took too long to answer.')), TIME_LIMIT_MS).unref();
  });
}

/** Reads a SHEIN link that has passed findSheinLink, priced in EGP. */
export async function extractCart(link: string): Promise<{ cart: Cart } | { error: string }> {
  try {
    const pricing = await getPricing();
    const result = await Promise.race([
      extractSheinGoods(
        link,
        pricing.service_fee_percent,
        undefined,
        undefined,
        pricing.sar_to_egp_rate,
        pricing.profit_margin_percent,
      ),
      timeLimit(),
    ]);
    const cart = toCart(link, result, pricing);
    return cart
      ? { cart }
      : { error: 'مقدرناش نقرا المنتجات من الرابط ده. اعملي مشاركة للسلة من جديد وجرّبي بالرابط الجديد.' };
  } catch (error) {
    console.error('Cart extraction failed:', error);
    return { error: UNEXPECTED_ERROR };
  }
}
