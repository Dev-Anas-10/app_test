import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import instapay from '@/assets/instapay.png';
import vodafoneCash from '@/assets/vodafone-cash.png';
import { ActionForm } from '@/components/ActionForm';
import { ContactFields } from '@/components/ContactFields';
import { Field } from '@/components/Field';
import { PaymentCountdown } from '@/components/PaymentCountdown';
import { Header } from '@/components/home/Header';
import { OrderItems } from '@/features/orders/OrderItems';
import { getOrder } from '@/features/orders/queries';
import { submitPayment } from '@/features/payments/actions';
import {
  type PaymentPlan,
  VODAFONE_CASH_FEE_PERCENT,
  amountDue,
  paymentFee,
} from '@/features/payments/amounts';
import { type PaymentAccount, listPaymentAccounts } from '@/features/payments/queries';
import { formatEgp } from '@/lib/format';
import { getUser } from '@/lib/session';
import styles from './pay.module.css';

export const metadata: Metadata = { title: 'الدفع | لوفيرا' };

const METHODS = {
  instapay: { name: 'إنستاباي', identifier: 'عنوان الدفع', logo: instapay },
  vodafone_cash: { name: 'فودافون كاش', identifier: 'رقم المحفظة', logo: vodafoneCash },
  other_wallet: { name: 'محفظة أخرى', identifier: 'رقم المحفظة', logo: null },
};

const PLANS: PaymentPlan[] = ['full', 'deposit'];

export default async function PayPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) redirect('/login');

  const { id } = await params;
  const [result, accounts] = await Promise.all([getOrder(id, user.id), listPaymentAccounts()]);
  if (!result) redirect('/orders');
  const { order, items } = result;
  // Also covers an order whose time to pay has passed. Its page explains that.
  if (order.status !== 'awaiting_payment') redirect(`/orders/${order.id}`);

  return (
    <>
      <Header />
      <main className={styles.page}>
        <Link href={`/orders/${order.id}`}>تفاصيل الطلب</Link>
        <div>
          <h1>
            الدفع لطلب <bdi>{order.order_number}</bdi>
          </h1>
          <p className="muted">راجعي منتجاتك وأسعارها الأول، وبعدين كمّلي الدفع تحت.</p>
        </div>

        {order.seconds_left !== null && <PaymentCountdown secondsLeft={order.seconds_left} />}
        <OrderItems title="المنتجات اللي هتدفعي تمنها" order={order} items={items} />

        {accounts.length === 0 ? (
          <p className={styles.card}>
            بيانات الدفع مش متاحة دلوقتي. تواصلي معانا من زرار الدعم فوق واذكري رقم الطلب.
          </p>
        ) : (
          <ActionForm action={submitPayment.bind(null, order.id)} submitLabel="تم الدفع">
            <input type="hidden" name="total" value={order.total_egp} />

            <fieldset className={styles.card}>
              <legend>هتدفعي كام؟</legend>
              {PLANS.map((plan) => (
                <label key={plan} className={styles.choice}>
                  <input
                    type="radio"
                    name="plan"
                    value={plan}
                    required
                    defaultChecked={plan === 'full'}
                  />
                  <span>
                    <strong>
                      {plan === 'full' ? 'ادفعي المبلغ كامل' : 'ادفعي 50% والباقي عند الاستلام'}
                    </strong>
                    {plan === 'deposit' && (
                      <span className="muted">
                        الباقي {formatEgp(order.total_egp - amountDue(plan, order.total_egp))}{' '}
                        تدفعيه كاش للمندوب.
                      </span>
                    )}
                  </span>
                  <strong className={styles.amount}>
                    {formatEgp(amountDue(plan, order.total_egp))}
                  </strong>
                </label>
              ))}
            </fieldset>

            <fieldset className={styles.card}>
              <legend>هتحوّلي إزاي؟</legend>
              {accounts.map((account, index) => (
                <AccountChoice
                  key={account.id}
                  account={account}
                  total={order.total_egp}
                  isFirst={index === 0}
                />
              ))}
            </fieldset>

            <fieldset className={styles.card}>
              <legend>هنوصّل الطلب لمين وفين؟</legend>
              <ContactFields user={user} required />
            </fieldset>

            <fieldset className={styles.card}>
              <legend>بعد ما تحوّلي</legend>
              <Field label="رقم عملية الدفع">
                <input name="reference" dir="ltr" autoComplete="off" maxLength={100} required />
              </Field>
              <p className="muted">
                هتلاقيه في رسالة تأكيد التحويل. المشرف هيراجع المبلغ ويأكد الدفع.
              </p>
            </fieldset>
          </ActionForm>
        )}
      </main>
    </>
  );
}

interface AccountChoiceProps {
  account: PaymentAccount;
  total: number;
  isFirst: boolean;
}

function AccountChoice({ account, total, isFirst }: AccountChoiceProps) {
  const { name, identifier, logo } = METHODS[account.method];
  const fee = paymentFee(account.method, total);
  return (
    <div className={styles.account}>
      <label className={styles.choice}>
        <input type="radio" name="account" value={account.id} required defaultChecked={isFirst} />
        <span>
          <strong>{name}</strong>
          {fee > 0 && (
            <span className="muted">رسوم دفع فودافون كاش {VODAFONE_CASH_FEE_PERCENT}%</span>
          )}
        </span>
        {logo && <Image src={logo} alt="" className={styles.logo} sizes="90px" />}
      </label>
      {/* Shown by the stylesheet for the chosen account only. */}
      <div className={styles.transfer}>
        {/* The stylesheet shows the amounts of the chosen plan only. */}
        {PLANS.map((plan) => (
          <dl key={plan} className={styles.sums} data-plan={plan}>
            {fee > 0 && (
              <>
                <div>
                  <dt>{plan === 'full' ? 'إجمالي الطلب' : '50% من الطلب'}</dt>
                  <dd>{formatEgp(amountDue(plan, total))}</dd>
                </div>
                <div>
                  <dt>رسوم فودافون كاش ({VODAFONE_CASH_FEE_PERCENT}% من الإجمالي)</dt>
                  <dd>{formatEgp(fee)}</dd>
                </div>
              </>
            )}
            <div className={styles.due}>
              <dt>المبلغ اللي هتحوّليه</dt>
              <dd>{formatEgp(amountDue(plan, total) + fee)}</dd>
            </div>
          </dl>
        ))}
        <p>
          حوّلي على {identifier}:
          <bdi className={styles.identifier}>{account.account_identifier}</bdi>
        </p>
        {account.account_name && <p>باسم: {account.account_name}</p>}
        {account.payment_url && (
          <a
            href={account.payment_url}
            target="_blank"
            rel="noopener noreferrer"
            className="pillButton"
          >
            فتح {name} للتحويل
          </a>
        )}
        {account.instructions && <p className="muted">{account.instructions}</p>}
      </div>
    </div>
  );
}
