import { NextRequest, NextResponse } from 'next/server';
import {
  enforceRateLimit,
  jsonError,
  parseJsonBody,
  SESSION_COOKIE_NAME,
} from '@/lib/authGuard';
import {
  isValidEmail,
  sanitizeRedirect,
  signToken,
  verifyPassword,
} from '@/lib/security';
import { store } from '@/lib/store';

export async function POST(req: NextRequest) {
  const rateLimited = enforceRateLimit(req, 'auth:login', 20, 60_000);
  if (rateLimited) return rateLimited;

  const { data: body, error } = await parseJsonBody<{
    email?: unknown;
    password?: unknown;
    redirect?: unknown;
  }>(req);
  if (error || !body) return error!;

  if (!isValidEmail(body.email)) {
    return jsonError('Format alamat email tidak valid.', 400);
  }
  if (typeof body.password !== 'string' || body.password.length < 4) {
    return jsonError('Kata sandi minimal 4 karakter.', 400);
  }

  const user = store.findUserByEmail(body.email);
  if (!user || !verifyPassword(body.password, user.passwordHash)) {
    return jsonError('Email atau kata sandi salah.', 401);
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
