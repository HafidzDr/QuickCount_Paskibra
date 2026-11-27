import { NextRequest } from 'next/server';
import { jsonOk, requireAuth } from '@/lib/authGuard';

export async function GET(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  return jsonOk({ user: auth.user });
}
