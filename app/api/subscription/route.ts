import { NextResponse } from 'next/server';

export async function GET() {
    return NextResponse.json({
        plan: 'pro',
        status: 'active',
        isPro: true
    });
}

export async function POST() {
    return NextResponse.json({ message: 'Subscription management is disabled' });
}
