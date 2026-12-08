import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getStripe } from '@/lib/stripe/server'

export async function GET() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: subscription } = await supabase
        .from('subscriptions')
        .select('plan, status, current_period_end')
        .eq('user_id', user.id)
        .single()

    const plan = subscription?.plan || 'free'
    const status = subscription?.status || 'active'
    return NextResponse.json({
        plan,
        status,
        isPro: plan === 'pro' && status === 'active',
        currentPeriodEnd: subscription?.current_period_end ?? null,
    })
}

export async function POST(request: NextRequest) {
    const stripe = getStripe()
    if (!stripe) {
        return NextResponse.json(
            { error: 'Stripe is not configured. Set STRIPE_SECRET_KEY in environment.' },
            { status: 503 },
        )
    }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = (await request.json().catch(() => ({}))) as { priceId?: string }
    const priceId = body.priceId || process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin

    const { data: subscription } = await supabase
        .from('subscriptions')
        .select('stripe_customer_id, plan, status')
        .eq('user_id', user.id)
        .single()

    if (subscription?.stripe_customer_id && subscription.plan === 'pro' && subscription.status === 'active') {
        const portalSession = await stripe.billingPortal.sessions.create({
            customer: subscription.stripe_customer_id,
            return_url: `${appUrl}/dashboard/billing`,
        })
        return NextResponse.json({ url: portalSession.url })
    }

    if (!priceId) {
        return NextResponse.json(
            { error: 'Missing Stripe price ID. Set NEXT_PUBLIC_STRIPE_PRO_PRICE_ID.' },
            { status: 400 },
        )
    }

    const checkoutSession = await stripe.checkout.sessions.create({
        mode: 'subscription',
        customer: subscription?.stripe_customer_id || undefined,
        customer_email: subscription?.stripe_customer_id ? undefined : user.email,
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: `${appUrl}/dashboard/billing?success=1`,
        cancel_url: `${appUrl}/dashboard/billing?canceled=1`,
        metadata: { userId: user.id },
    })

    return NextResponse.json({ url: checkoutSession.url })
}
