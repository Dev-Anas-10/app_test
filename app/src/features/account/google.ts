import 'server-only';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

export interface GoogleProfile {
  subject: string;
  email: string;
  name: string;
}

/** Checks that Google really issued this token, for this website. */
export async function verifyGoogleToken(token: string): Promise<GoogleProfile | null> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return null;

  try {
    const { payload } = await jwtVerify(token, googleKeys, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: clientId,
    });
    if (!payload.sub || typeof payload.email !== 'string' || payload.email_verified !== true) {
      return null;
    }
    const email = payload.email.toLowerCase();
    const name = typeof payload.name === 'string' && payload.name.trim();
    return { subject: payload.sub, email, name: name || email.split('@')[0] };
  } catch (error) {
    console.error('Google token rejected:', error);
    return null;
  }
}
