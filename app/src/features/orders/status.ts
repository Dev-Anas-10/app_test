export type OrderStatus =
  | 'pending_review'
  | 'awaiting_payment'
  | 'payment_under_review'
  | 'paid'
  | 'purchasing'
  | 'shipped'
  | 'delivered'
  | 'rejected'
  | 'cancelled';

type Group = 'review' | 'approved' | 'closed';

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
  { group: 'closed', title: 'مرفوضة أو ملغية' },
];

/** The steps of a normal order, and the statuses that count as each one. */
export const ORDER_STEPS: { label: string; statuses: OrderStatus[] }[] = [
  { label: 'المراجعة', statuses: ['pending_review'] },
  { label: 'الموافقة والدفع', statuses: ['awaiting_payment', 'payment_under_review'] },
  { label: 'الشراء من شي إن', statuses: ['paid', 'purchasing'] },
  { label: 'التوصيل', statuses: ['shipped'] },
  { label: 'الاستلام', statuses: ['delivered'] },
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
