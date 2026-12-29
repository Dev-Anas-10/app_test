import 'server-only';
import { query } from './db';

export interface Support {
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  hours: string | null;
}

/** The contact details set in the admin dashboard. */
export async function getSupport(): Promise<Support> {
  const [support] = await query<Support>(
    `SELECT support_phone AS phone, support_whatsapp AS whatsapp,
            support_email AS email, support_hours AS hours
     FROM store_settings`,
  );
  return support ?? { phone: null, whatsapp: null, email: null, hours: null };
}
