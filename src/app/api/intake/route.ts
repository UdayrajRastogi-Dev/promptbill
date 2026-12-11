import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json({ message: 'Intake endpoint ready' }, { status: 501 });
}
