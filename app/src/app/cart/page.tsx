import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm';
import { Field } from '@/components/Field';
import { CartSummary, ProductGrid } from '@/components/home/CartResults';
import { Header } from '@/components/home/Header';
import { cartForm } from '@/content/home';
import { sendOrder } from '@/features/cart/actions';
import { extractCart } from '@/features/cart/extract';
import { GOVERNORATES } from '@/features/cart/governorates';
import { sealCart } from '@/features/cart/sealed-cart';
import { findSheinLink } from '@/features/cart/shein-link';
import { getUser } from '@/lib/session';
import styles from './cart.module.css';

export const metadata: Metadata = { title: 'منتجات سلتك | لوفيرا' };

interface CartPageProps {
  searchParams: Promise<{ link?: string | string[] }>;
}

export default async function CartPage({ searchParams }: CartPageProps) {
  const user = await getUser();
  if (!user) redirect('/signup');

  const { link: value } = await searchParams;
  const link = typeof value === 'string' ? findSheinLink(value.slice(0, 5000)) : null;
  const result = link ? await extractCart(link) : { error: cartForm.errors.invalid };

  if ('error' in result) {
    return (
      <>
        <Header />
        <main className="narrowPage">
          <h1>السلة ما اتقرتش</h1>
          <p>{result.error}</p>
          <Link href="/" className="primaryButton">
            تجربة رابط تاني
          </Link>
        </main>
      </>
    );
  }

  const { cart } = result;
  const canSend = cart.items.some((item) => item.available);

  return (
    <>
      <Header />
      <main className={`container ${styles.page}`}>
        <ProductGrid items={cart.items} />
        <div className={styles.checkout}>
          <CartSummary cart={cart} />
          <section className={styles.send}>
            {canSend ? (
              <>
                <div>
                  <h2>ابعتي طلبك للمشرف</h2>
                  <p className="muted">المشرف هيراجع التوافر والمقاسات والسعر النهائي قبل الدفع.</p>
                </div>
                <ActionForm action={sendOrder} submitLabel="إرسال للمشرف للمراجعة">
                  <input type="hidden" name="cart" value={sealCart(cart, user.id)} />
                  <Field label="اسم المستلم">
                    <input
                      name="name"
                      autoComplete="name"
                      maxLength={100}
                      required
                      defaultValue={user.full_name}
                    />
                  </Field>
                  <Field label="رقم الموبايل">
                    <input
                      name="phone"
                      type="tel"
                      dir="ltr"
                      autoComplete="tel"
                      placeholder="01012345678"
                      required
                      defaultValue={user.phone ?? ''}
                    />
                  </Field>
                  <Field label="المحافظة">
                    <select name="governorate" required defaultValue={user.governorate ?? ''}>
                      <option value="">اختاري المحافظة</option>
                      {GOVERNORATES.map((governorate) => (
                        <option key={governorate}>{governorate}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="العنوان بالتفصيل">
                    <textarea
                      name="address"
                      autoComplete="street-address"
                      maxLength={500}
                      required
                      defaultValue={user.address ?? ''}
                    />
                  </Field>
                  <Field label="ملاحظات (اختياري)">
                    <textarea
                      name="notes"
                      maxLength={1000}
                      placeholder="مثلاً: عايزة قطعتين من الفستان"
                    />
                  </Field>
                </ActionForm>
              </>
            ) : (
              <>
                <h2>كل منتجات السلة نفدت</h2>
                <Link href="/" className="primaryButton">
                  تجربة رابط تاني
                </Link>
              </>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
