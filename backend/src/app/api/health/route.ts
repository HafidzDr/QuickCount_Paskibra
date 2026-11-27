import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'quickcount-paskib-backend',
    timestamp: new Date().toISOString(),
  });
}
