import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  enforceRateLimit,
  jsonError,
  parseJsonBody,
  SESSION_COOKIE_NAME,
} from '@/lib/authGuard';
import { hashPassword, sanitizeRedirect, signToken } from '@/lib/security';
import { store } from '@/lib/store';

const GOOGLE_CLIENT_ID =
  process.env.GOOGLE_CLIENT_ID ||
  '887049717847-l4isvq48ua9503s30va24n1085596i1p.apps.googleusercontent.com';

interface GoogleTokenInfo {
  aud?: string;
  email?: string;
  email_verified?: string;
  name?: string;
  picture?: string;
}

export async function POST(req: NextRequest) {
  const rateLimited = enforceRateLimit(req, 'auth:google', 20, 60_000);
  if (rateLimited) return rateLimited;

  const { data: body, error } = await parseJsonBody<{
    credential?: unknown;
    redirect?: unknown;
  }>(req);
  if (error || !body) return error!;

  if (typeof body.credential !== 'string' || body.credential.length < 20) {
    return jsonError('Token kredensial Google tidak valid.', 400);
  }

  let info: GoogleTokenInfo;
  try {
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(body.credential)}`
    );
    if (!verifyRes.ok) {
      return jsonError('Verifikasi token Google gagal.', 401);
    }
    info = (await verifyRes.json()) as GoogleTokenInfo;
  } catch {
    return jsonError('Gagal menghubungi layanan verifikasi Google.', 502);
  }

  if (info.aud !== GOOGLE_CLIENT_ID || info.email_verified !== 'true' || !info.email) {
    return jsonError('Akun Google tidak terverifikasi untuk aplikasi ini.', 401);
  }

  let user = store.findUserByEmail(info.email);
  if (!user) {
    const displayName = info.name?.trim() || info.email.split('@')[0];
    user = store.createUser(displayName, info.email, hashPassword(crypto.randomUUID()), 'USER');
    if (info.picture) user.avatarUrl = info.picture;
  } else if (info.picture && !user.avatarUrl) {
    user.avatarUrl = info.picture;
  }

  const token = signToken({ sub: user.id, email: user.email, role: user.role });
  const { passwordHash: _ph, ...safeUser } = user;
  const redirectTo = user.role === 'ADMIN' ? '/admin' : sanitizeRedirect(body.redirect);

  const res = NextResponse.json({
    ok: true,
    data: { user: safeUser, token, redirectTo },
  });

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 12,
  });

  return res;
}
