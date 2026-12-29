import { DATE_RANGES, type DateRange, isDate, resolveRange } from '@/lib/dates';
import { isUuid } from '@/lib/form';
import { type OrderStatus, PAYMENT_PLAN, type PaymentPlan, isKeyOf } from '@/lib/labels';

export type SearchParams = Record<string, string | string[] | undefined>;

export const ORDER_TABS = {
  all: { label: 'الكل', statuses: null },
  review: { label: 'مراجعة الطلبات', statuses: ['pending_review'] },
  payment: { label: 'مراجعة الدفع', statuses: ['payment_under_review'] },
  awaiting: { label: 'بانتظار الدفع', statuses: ['awaiting_payment'] },
  expired: { label: 'انتهت مدة الدفع', statuses: ['payment_expired'] },
  paid: { label: 'مدفوع وقيد التنفيذ', statuses: ['paid', 'purchasing', 'shipped'] },
  delivered: { label: 'تم التوصيل', statuses: ['delivered'] },
  closed: { label: 'مرفوض وملغي', statuses: ['rejected', 'cancelled'] },
} as const satisfies Record<string, { label: string; statuses: readonly OrderStatus[] | null }>;

/** The status to show for an order `o`, which tells apart the ones whose time to pay has passed. */
export const SHOWN_STATUS = `CASE
  WHEN o.status = 'awaiting_payment' AND o.payment_due_at < now() THEN 'payment_expired'
  ELSE o.status::text END`;

/** True for orders `o` with a payment that an admin has not checked yet. */
export const HAS_PAYMENT_TO_REVIEW = `EXISTS (
  SELECT 1 FROM payments p WHERE p.order_id = o.id AND p.status = 'submitted'
)`;

export type OrderTab = keyof typeof ORDER_TABS;

export interface OrderFilters {
  tab: OrderTab;
  search: string;
  range: DateRange;
  from: string | null;
  to: string | null;
  /** A shipment id, 'none' for orders outside any shipment, or null for all. */
  shipment: string | null;
  plan: PaymentPlan | null;
  page: number;
}

export function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
}

export function parseOrderFilters(params: SearchParams): OrderFilters {
  const tab = first(params.tab);
  const range = first(params.range);
  const from = first(params.from);
  const to = first(params.to);
  const shipment = first(params.shipment);
  const plan = first(params.plan);
  const page = Number(first(params.page));

  return {
    tab: isKeyOf(ORDER_TABS, tab) ? tab : 'all',
    search: first(params.q).slice(0, 100),
    range: isKeyOf(DATE_RANGES, range) ? range : 'all',
    from: isDate(from) ? from : null,
    to: isDate(to) ? to : null,
    shipment: shipment === 'none' || isUuid(shipment) ? shipment : null,
    plan: isKeyOf(PAYMENT_PLAN, plan) ? plan : null,
    page: Number.isInteger(page) && page > 0 && page < 100_000 ? page : 1,
  };
}

/** Builds an address that keeps the current filters, apart from `changes`. */
export function ordersHref(
  filters: OrderFilters,
  changes: Partial<OrderFilters> = {},
  path = '/orders',
): string {
  const next = { ...filters, ...changes };
  const params = new URLSearchParams();
  if (next.tab !== 'all') params.set('tab', next.tab);
  if (next.search) params.set('q', next.search);
  if (next.range !== 'all') params.set('range', next.range);
  if (next.range === 'custom' && next.from) params.set('from', next.from);
  if (next.range === 'custom' && next.to) params.set('to', next.to);
  if (next.shipment) params.set('shipment', next.shipment);
  if (next.plan) params.set('plan', next.plan);
  if (next.page > 1) params.set('page', String(next.page));

  const text = params.toString();
  return text ? `${path}?${text}` : path;
}

export function likePattern(search: string): string {
  return `%${search.replace(/[\\%_]/g, '\\$&')}%`;
}

/** The WHERE clause for a list of orders `o`, joined to users `u` and shipments `s`. */
export function buildOrderWhere(filters: OrderFilters): { where: string; values: unknown[] } {
  const values: unknown[] = [];
  const conditions: string[] = [];
  const add = (value: unknown) => `$${values.push(value)}`;

  const { statuses } = ORDER_TABS[filters.tab];
  if (filters.tab === 'payment') conditions.push(HAS_PAYMENT_TO_REVIEW);
  else if (statuses) conditions.push(`${SHOWN_STATUS} = ANY(${add([...statuses])}::text[])`);

  const { from, to } = resolveRange(filters.range, filters.from, filters.to);
  if (from) {
    conditions.push(`o.created_at >= (${add(from)}::date::timestamp AT TIME ZONE 'Africa/Cairo')`);
  }
  if (to) {
    conditions.push(`o.created_at < ((${add(to)}::date + 1)::timestamp AT TIME ZONE 'Africa/Cairo')`);
  }

  if (filters.shipment === 'none') conditions.push('o.shipment_id IS NULL');
  else if (filters.shipment) conditions.push(`o.shipment_id = ${add(filters.shipment)}::uuid`);

  if (filters.plan) conditions.push(`o.payment_plan = ${add(filters.plan)}::payment_plan`);

  if (filters.search) {
    const pattern = add(likePattern(filters.search));
    const columns = ['o.order_number', 'o.customer_name', 'o.customer_phone', 'u.email', 's.name'];
    conditions.push(`(${columns.map((column) => `${column} ILIKE ${pattern}`).join(' OR ')})`);
  }

  return { where: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '', values };
}
