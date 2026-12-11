import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json({ message: 'Leads endpoint ready' }, { status: 501 });
}
