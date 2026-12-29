import 'server-only';
import { query } from '@/lib/db';
import type { ACCOUNT_METHOD } from '@/lib/labels';

export interface StoreSettings {
  sar_to_egp_rate: number;
  profit_margin_percent: number;
  service_fee_percent: number;
  shipping_fee_egp: number;
  payment_window_minutes: number;
  support_phone: string | null;
  support_whatsapp: string | null;
  support_email: string | null;
  support_hours: string | null;
  shipment_notice_enabled: boolean;
  shipment_notice_text: string | null;
  shipment_notice_percent: number | null;
  shipment_notice_closes_on: string | null;
}

export async function getSettings(): Promise<StoreSettings> {
  const [settings] = await query<StoreSettings>(
    `SELECT sar_to_egp_rate, profit_margin_percent, service_fee_percent, shipping_fee_egp,
            payment_window_minutes, support_phone, support_whatsapp, support_email, support_hours,
            shipment_notice_enabled, shipment_notice_text, shipment_notice_percent,
            shipment_notice_closes_on
     FROM store_settings`,
  );
  return settings;
}

export interface PaymentAccount {
  id: string;
  method: keyof typeof ACCOUNT_METHOD;
  account_name: string | null;
  account_identifier: string;
  payment_url: string | null;
  instructions: string | null;
  is_active: boolean;
}

export async function listPaymentAccounts(): Promise<PaymentAccount[]> {
  return query<PaymentAccount>(
    `SELECT id, method, account_name, account_identifier, payment_url, instructions, is_active
     FROM payment_accounts
     ORDER BY sort_order, created_at`,
  );
}
