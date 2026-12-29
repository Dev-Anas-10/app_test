import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CartResults } from '@/components/home/CartResults';
import { Header } from '@/components/home/Header';
import { cartForm } from '@/content/home';
import { extractCart } from '@/features/cart/extract';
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
  return (
    <>
      <Header />
      <main className={`container ${styles.page}`}>
        <CartResults cart={cart} sealedCart={sealCart(cart, user.id)} />
      </main>
    </>
  );
}
