import { NextResponse } from 'next/server';

export function GET() {
  return NextResponse.json({ status: 'ok', service: '{{slug}}', ts: new Date().toISOString() });
}
