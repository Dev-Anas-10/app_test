export type OrderStatus =
  | 'pending_review'
  | 'awaiting_payment'
  /** Not in the database: `awaiting_payment` after its time to pay has passed. */
  | 'payment_expired'
  | 'payment_under_review'
  | 'paid'
  | 'purchasing'
  | 'shipped'
  | 'delivered'
  | 'rejected'
  | 'cancelled';

type Group = 'review' | 'approved' | 'expired' | 'closed';

/** What each status in the database means to the customer. */
export const ORDER_STATUS: Record<
  OrderStatus,
  { label: string; description: string; group: Group }
> = {
  pending_review: {
    label: 'في المراجعة',
    description: 'المشرف بيراجع التوافر والمقاسات والأسعار. أول ما يوافق هتقدري تدفعي من هنا.',
    group: 'review',
  },
  awaiting_payment: {
    label: 'اتوافق عليه',
    description: 'المشرف وافق على طلبك، وفاضل الدفع.',
    group: 'approved',
  },
  payment_expired: {
    label: 'انتهت مدة الدفع',
    description:
      'الوقت المحدد للدفع خلص، والأسعار ممكن تكون اتغيّرت. كلّمينا من زرار الدعم عشان نفتح الدفع تاني، أو لو كنتي حوّلتي بالفعل.',
    group: 'expired',
  },
  payment_under_review: {
    label: 'في انتظار تأكيد الدفع',
    description: 'وصلتنا بيانات التحويل، والمشرف بيتأكد من المبلغ.',
    group: 'approved',
  },
  paid: {
    label: 'الدفع اتأكد',
    description: 'الدفع اتأكد، وهنشتري منتجاتك من شي إن.',
    group: 'approved',
  },
  purchasing: {
    label: 'بنشتري المنتجات',
    description: 'بنشتري منتجاتك من شي إن ونجهزها للشحن.',
    group: 'approved',
  },
  shipped: {
    label: 'في الطريق ليكِ',
    description: 'طلبك مع المندوب.',
    group: 'approved',
  },
  delivered: {
    label: 'اتسلّم',
    description: 'طلبك وصل. نتمنى يعجبك.',
    group: 'approved',
  },
  rejected: { label: 'مرفوض', description: 'المشرف ما قدرش يقبل الطلب.', group: 'closed' },
  cancelled: { label: 'ملغي', description: 'الطلب اتلغى.', group: 'closed' },
};

export const ORDER_GROUPS: { group: Group; title: string }[] = [
  { group: 'review', title: 'في المراجعة' },
  { group: 'approved', title: 'اتوافق عليها' },
  { group: 'expired', title: 'انتهت مدة الدفع' },
  { group: 'closed', title: 'مرفوضة أو ملغية' },
];

/** The steps of a normal order, the statuses that count as each one, and its icon. */
export const ORDER_STEPS: { label: string; statuses: OrderStatus[]; icon: string }[] = [
  {
    label: 'المراجعة',
    statuses: ['pending_review'],
    icon: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4 4',
  },
  {
    label: 'الدفع',
    statuses: ['awaiting_payment', 'payment_expired', 'payment_under_review'],
    icon: 'M3 6h18v12H3zM3 10h18M7 15h3',
  },
  {
    label: 'الشراء',
    statuses: ['paid', 'purchasing'],
    icon: 'M5 8h14l1 12H4zM9 8a3 3 0 0 1 6 0',
  },
  {
    label: 'التوصيل',
    statuses: ['shipped'],
    icon: 'M22 6H10v10h12zM10 9H6l-4 4v3h8M17.5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm-11 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  },
  { label: 'الاستلام', statuses: ['delivered'], icon: 'M3 11 12 4l9 7v9H3zM9 20v-6h6v6' },
];

export const SHIPMENT_STATUS = {
  preparing: 'بتتجهز للشحن',
  purchased: 'اتشترت من شي إن',
  in_transit: 'في الشحن الدولي لمصر',
  customs: 'في التخليص الجمركي',
  arrived_local: 'وصلت المخزن في مصر',
  out_for_delivery: 'بتتوزع على العملاء',
  completed: 'اكتملت',
} as const;
