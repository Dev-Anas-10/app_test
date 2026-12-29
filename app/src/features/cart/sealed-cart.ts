import 'server-only';
import { randomUUID } from 'node:crypto';
import { isSigned, sign } from '@/lib/signing';
import type { Cart } from './cart';

const VALID_FOR_MS = 2 * 60 * 60 * 1000;

interface SealedCart {
  /** Becomes the order's id, so sending the same cart twice makes one order. */
  orderId: string;
  userId: string;
  expiresAt: number;
  cart: Cart;
}

/**
 * Packs a cart so the browser can hold it until the customer sends it. The
 * signature means its prices cannot be changed on the way back.
 */
export function sealCart(cart: Cart, userId: string): string {
  const content: SealedCart = {
    orderId: randomUUID(),
    userId,
    expiresAt: Date.now() + VALID_FOR_MS,
    cart,
  };
  const text = Buffer.from(JSON.stringify(content)).toString('base64url');
  return `${text}.${sign('cart', text)}`;
}

/** Unpacks a cart, or returns null if it was changed, is too old or belongs to someone else. */
export function openCart(sealed: string, userId: string): SealedCart | null {
  const [text, signature] = sealed.split('.');
  if (!text || !signature || !isSigned('cart', text, signature)) return null;

  const content: SealedCart = JSON.parse(Buffer.from(text, 'base64url').toString());
  return content.userId === userId && content.expiresAt > Date.now() ? content : null;
}
