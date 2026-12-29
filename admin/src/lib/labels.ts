// The keys match the enum types defined in new-project/db.

export type Tone = 'neutral' | 'warning' | 'info' | 'accent' | 'success' | 'danger';

export const ORDER_STATUS = {
  pending_review: { label: 'بانتظار المراجعة', tone: 'warning' },
  awaiting_payment: { label: 'بانتظار الدفع', tone: 'info' },
  // Not in the database: awaiting_payment after its time to pay has passed.
  payment_expired: { label: 'انتهت مدة الدفع', tone: 'danger' },
  payment_under_review: { label: 'مراجعة الدفع', tone: 'accent' },
  paid: { label: 'مدفوع', tone: 'success' },
  purchasing: { label: 'جاري الشراء من شي إن', tone: 'success' },
  shipped: { label: 'مع المندوب', tone: 'success' },
  delivered: { label: 'تم التوصيل', tone: 'neutral' },
  rejected: { label: 'مرفوض', tone: 'danger' },
  cancelled: { label: 'ملغي', tone: 'danger' },
} as const satisfies Record<string, { label: string; tone: Tone }>;

export type OrderStatus = keyof typeof ORDER_STATUS;

/** Orders with a confirmed payment, in the order they are fulfilled. */
export const PAID_STATUSES = ['paid', 'purchasing', 'shipped', 'delivered'] as const;

export function isPaid(status: OrderStatus): boolean {
  return (PAID_STATUSES as readonly OrderStatus[]).includes(status);
}

export const ITEM_STATUS = {
  available: 'متاح',
  out_of_stock: 'نفد من شي إن',
  rejected: 'مرفوض',
} as const;

export type ItemStatus = keyof typeof ITEM_STATUS;

export const SHIPMENT_STATUS = {
  preparing: { label: 'قيد التجهيز والتجميع', tone: 'warning' },
  purchased: { label: 'تم الشراء من شي إن', tone: 'info' },
  in_transit: { label: 'في الشحن الدولي لمصر', tone: 'info' },
  customs: { label: 'في التخليص الجمركي', tone: 'accent' },
  arrived_local: { label: 'وصلت المخزن بمصر', tone: 'success' },
  out_for_delivery: { label: 'جاري التوزيع الداخلي', tone: 'success' },
  completed: { label: 'مكتملة', tone: 'neutral' },
} as const satisfies Record<string, { label: string; tone: Tone }>;

export type ShipmentStatus = keyof typeof SHIPMENT_STATUS;

export const PAYMENT_METHOD = {
  instapay: 'إنستاباي',
  vodafone_cash: 'فودافون كاش',
  other_wallet: 'محفظة أخرى',
  cash_on_delivery: 'كاش عند الاستلام',
} as const;

export type PaymentMethod = keyof typeof PAYMENT_METHOD;

/** The methods that need an account to transfer to. */
export const ACCOUNT_METHOD = {
  instapay: PAYMENT_METHOD.instapay,
  vodafone_cash: PAYMENT_METHOD.vodafone_cash,
  other_wallet: PAYMENT_METHOD.other_wallet,
} as const;

export const PAYMENT_PLAN = {
  full: { label: 'دفع كامل', tone: 'success' },
  deposit: { label: 'ديبوزت 50%', tone: 'warning' },
} as const satisfies Record<string, { label: string; tone: Tone }>;

export type PaymentPlan = keyof typeof PAYMENT_PLAN;

export const PAYMENT_STATUS = {
  submitted: { label: 'بانتظار المراجعة', tone: 'accent' },
  verified: { label: 'مؤكد', tone: 'success' },
  rejected: { label: 'مرفوض', tone: 'danger' },
} as const satisfies Record<string, { label: string; tone: Tone }>;

export type PaymentStatus = keyof typeof PAYMENT_STATUS;

export const ACTOR = {
  customer: 'العميل',
  admin: 'الإدارة',
  system: 'النظام',
} as const;

export type ActorType = keyof typeof ACTOR;

export const ORDER_EVENT = {
  order_created: 'إنشاء الطلب',
  status_changed: 'تغيير الحالة',
  price_updated: 'تعديل السعر',
  payment_submitted: 'إرسال بيانات الدفع',
  payment_verified: 'تأكيد الدفع',
  payment_rejected: 'رفض الدفع',
  shipment_assigned: 'إضافة إلى شحنة',
  shipment_removed: 'إزالة من شحنة',
} as const;

export type OrderEventType = keyof typeof ORDER_EVENT;

/** Narrows text from a form or address bar to one of the keys above. */
export function isKeyOf<T extends object>(labels: T, value: unknown): value is keyof T {
  return typeof value === 'string' && Object.hasOwn(labels, value);
}
