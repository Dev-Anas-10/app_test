'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { type ActionState, UNEXPECTED_ERROR, text } from '@/lib/action';
import { query } from '@/lib/db';
import { GOVERNORATES } from '@/features/cart/governorates';
import { UNMATCHABLE_HASH, hashPassword, verifyPassword } from '@/lib/password';
import { readPhone } from '@/lib/phone';
import { endSession, getUser, startSession } from '@/lib/session';
import { verifyGoogleToken } from './google';

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 200;

interface Account {
  id: string;
  password_hash: string | null;
}

function readPassword(form: FormData): string {
  const value = form.get('password');
  return typeof value === 'string' ? value : '';
}

export async function signUp(_state: ActionState, form: FormData): Promise<ActionState> {
  const name = text(form, 'name', 100);
  const email = text(form, 'email').toLowerCase();
  const password = readPassword(form);

  if (!name) return { error: 'اكتبي اسمك.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'اكتبي بريد إلكتروني صحيح.' };
  if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    return { error: `كلمة المرور لازم تكون ${MIN_PASSWORD_LENGTH} حروف أو أكتر.` };
  }

  try {
    const passwordHash = await hashPassword(password);
    const [account] = await query<Account>(
      `INSERT INTO users (full_name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO NOTHING
       RETURNING id, password_hash`,
      [name, email, passwordHash],
    );
    if (!account) return { error: 'البريد ده عليه حساب بالفعل. سجّلي دخول بيه.' };
    await startSession(account.id, account.password_hash);
  } catch (error) {
    console.error('Sign-up failed:', error);
    return { error: UNEXPECTED_ERROR };
  }
  redirect('/');
}

export async function logIn(_state: ActionState, form: FormData): Promise<ActionState> {
  const email = text(form, 'email').toLowerCase();
  const password = readPassword(form);
  if (!email || !password || password.length > MAX_PASSWORD_LENGTH) {
    return { error: 'اكتبي البريد الإلكتروني وكلمة المرور.' };
  }

  try {
    const [account] = await query<Account>('SELECT id, password_hash FROM users WHERE email = $1', [
      email,
    ]);
    const matches = await verifyPassword(password, account?.password_hash ?? UNMATCHABLE_HASH);
    if (!account || !matches) return { error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' };
    await startSession(account.id, account.password_hash);
  } catch (error) {
    console.error('Login failed:', error);
    return { error: UNEXPECTED_ERROR };
  }
  redirect('/');
}

/** Signs in with Google, creating the account the first time. */
export async function continueWithGoogle(token: string): Promise<ActionState> {
  try {
    const profile = await verifyGoogleToken(token);
    if (!profile) return { error: 'مقدرناش نتأكد من حساب جوجل. جرّبي تاني.' };

    let [account] = await query<Account>(
      'SELECT id, password_hash FROM users WHERE google_subject = $1',
      [profile.subject],
    );
    // Linking removes the old password: whoever chose it never proved that the
    // email was theirs. Admin accounts are never linked, since they need theirs.
    account ??= (
      await query<Account>(
        `INSERT INTO users (full_name, email, google_subject)
         VALUES ($1, $2, $3)
         ON CONFLICT (email) DO UPDATE
           SET google_subject = EXCLUDED.google_subject, password_hash = NULL
           WHERE users.role = 'customer' AND users.google_subject IS NULL
         RETURNING id, password_hash`,
        [profile.name, profile.email, profile.subject],
      )
    )[0];
    if (!account) return { error: 'الحساب ده لازم يدخل بكلمة المرور.' };
    await startSession(account.id, account.password_hash);
  } catch (error) {
    console.error('Google login failed:', error);
    return { error: UNEXPECTED_ERROR };
  }
  redirect('/');
}

/** Saves the details that fill in the next order's form. */
export async function updateProfile(_state: ActionState, form: FormData): Promise<ActionState> {
  const user = await getUser();
  if (!user) redirect('/login');

  const name = text(form, 'name', 100);
  const phoneText = text(form, 'phone', 30);
  const phone = phoneText ? readPhone(phoneText) : null;
  const governorate = text(form, 'governorate', 50);
  const address = text(form, 'address', 500);
  if (!name) return { error: 'اكتبي اسمك.' };
  if (phoneText && !phone) return { error: 'اكتبي رقم موبايل مصري صحيح، زي 01012345678.' };
  if (governorate && !GOVERNORATES.includes(governorate)) return { error: 'اختاري المحافظة.' };

  try {
    await query(
      'UPDATE users SET full_name = $2, phone = $3, governorate = $4, address = $5 WHERE id = $1',
      [user.id, name, phone, governorate || null, address || null],
    );
  } catch (error) {
    console.error('Saving the profile failed:', error);
    return { error: UNEXPECTED_ERROR };
  }
  revalidatePath('/', 'layout');
  return { success: 'تم حفظ بياناتك.' };
}

export async function logOut(): Promise<void> {
  await endSession();
  redirect('/');
}
