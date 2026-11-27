import { NextRequest, NextResponse } from 'next/server';
import {
  enforceRateLimit,
  jsonError,
  parseJsonBody,
  SESSION_COOKIE_NAME,
} from '@/lib/authGuard';
import { hashPassword, isValidEmail, sanitizeText, signToken } from '@/lib/security';
import { store } from '@/lib/store';

export async function POST(req: NextRequest) {
  const rateLimited = enforceRateLimit(req, 'auth:register', 10, 60_000);
  if (rateLimited) return rateLimited;

  const { data: body, error } = await parseJsonBody<{
    name?: unknown;
    email?: unknown;
    password?: unknown;
  }>(req);
  if (error || !body) return error!;

  const name = sanitizeText(body.name, 80);
  if (name.length < 2) {
    return jsonError('Nama lengkap minimal 2 karakter.', 400);
  }
  if (!isValidEmail(body.email)) {
    return jsonError('Format alamat email tidak valid.', 400);
  }
  if (typeof body.password !== 'string' || body.password.length < 6) {
    return jsonError('Kata sandi minimal 6 karakter.', 400);
  }

  if (store.findUserByEmail(body.email)) {
    return jsonError('Email sudah terdaftar.', 409);
  }

  const passwordHash = hashPassword(body.password);
  const newUser = store.createUser(name, body.email, passwordHash);
  const token = signToken({ sub: newUser.id, email: newUser.email, role: newUser.role });
  const { passwordHash: _ph, ...safeUser } = newUser;

  const res = NextResponse.json({
    ok: true,
    data: { user: safeUser, token },
  }, { status: 201 });

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 12,
  });

  return res;
}
