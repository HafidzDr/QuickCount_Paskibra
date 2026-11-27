import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from './security';
import { checkRateLimit } from './rateLimit';
import { store } from './store';
import type { User } from '@/types';

export const SESSION_COOKIE_NAME = 'qc_session';

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json(
    { ok: false, error: message, ...extra },
    { status }
  );
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') || '127.0.0.1';
}

export function enforceRateLimit(
  req: NextRequest,
  bucketName: string,
  limit = 60,
  windowMs = 60_000
): NextResponse | null {
  const ip = getClientIp(req);
  const res = checkRateLimit(`${bucketName}:${ip}`, limit, windowMs);
  if (!res.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Terlalu banyak permintaan. Silakan coba beberapa saat lagi.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil((res.resetAt - Date.now()) / 1000)),
        },
      }
    );
  }
  return null;
}

export async function parseJsonBody<T = Record<string, unknown>>(
  req: NextRequest
): Promise<{ data: T | null; error: NextResponse | null }> {
  try {
    const rawText = await req.text();
    if (rawText.length > 100_000) {
      return { data: null, error: jsonError('Ukuran payload melebihi batas.', 413) };
    }
    const data = JSON.parse(rawText, (key, value) => {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        throw new Error('Prototype pollution detected');
      }
      return value;
    }) as T;

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { data: null, error: jsonError('Payload JSON harus berupa objek.', 400) };
    }
    return { data, error: null };
  } catch (err) {
    if (err instanceof Error && err.message === 'Prototype pollution detected') {
      return { data: null, error: jsonError('Payload berbahaya ditolak.', 400) };
    }
    return { data: null, error: jsonError('Format JSON tidak valid.', 400) };
  }
}

export function getSessionUser(req: NextRequest): User | null {
  const authHeader = req.headers.get('authorization');
  let token: string | undefined;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else {
    token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  }

  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;

  const user = store.findUserById(payload.sub);
  if (!user) return null;
  const { passwordHash: _ph, ...safeUser } = user;
  return safeUser;
}

export function requireAuth(req: NextRequest): { user: User; error: null } | { user: null; error: NextResponse } {
  const user = getSessionUser(req);
  if (!user) {
    return { user: null, error: jsonError('Autentikasi diperlukan.', 401) };
  }
  return { user, error: null };
}

export function requireAdmin(req: NextRequest): { user: User; error: null } | { user: null; error: NextResponse } {
  const auth = requireAuth(req);
  if (auth.error) return auth;
  if (auth.user.role !== 'ADMIN') {
    return { user: null, error: jsonError('Akses ditolak. Memerlukan hak akses ADMIN.', 403) };
  }
  return auth;
}
