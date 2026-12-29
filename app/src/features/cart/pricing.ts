import 'server-only';
import { query } from '@/lib/db';

export interface Pricing {
  sar_to_egp_rate: number;
  profit_margin_percent: number;
  service_fee_percent: number;
  shipping_fee_egp: number;
}

/** The current pricing, as set in the admin dashboard. */
export async function getPricing(): Promise<Pricing> {
  const [pricing] = await query<Pricing>(
    `SELECT sar_to_egp_rate, profit_margin_percent, service_fee_percent, shipping_fee_egp
     FROM store_settings`,
  );
  if (!pricing) throw new Error('store_settings is empty. Were the migrations applied?');
  return pricing;
}
