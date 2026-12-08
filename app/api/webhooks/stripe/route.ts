import { NextRequest, NextResponse } from 'next/server'
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js'
import Stripe from 'stripe'
import { getStripe } from '@/lib/stripe/server'

function getAdminClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !serviceKey) {
        return null
    }
    return createSupabaseAdmin(url, serviceKey)
}

export async function POST(request: NextRequest) {
    const stripe = getStripe()
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
    if (!stripe || !webhookSecret) {
        return NextResponse.json(
            { error: 'Stripe webhook is not configured.' },
            { status: 503 },
        )
    }

    const signature = request.headers.get('stripe-signature')
    if (!signature) {
        return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 })
    }

    const rawBody = await request.text()
    let event: Stripe.Event
    try {
        event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret)
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Invalid webhook signature'
        return NextResponse.json({ error: message }, { status: 400 })
    }

    const admin = getAdminClient()
    if (!admin) {
        return NextResponse.json(
            { error: 'SUPABASE_SERVICE_ROLE_KEY is required for webhook updates.' },
            { status: 503 },
        )
    }

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session
        const userId = session.metadata?.userId
        const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id
        if (userId && customerId) {
            await admin
                .from('subscriptions')
                .update({
                    stripe_customer_id: customerId,
                    plan: 'pro',
                    status: 'active',
                })
                .eq('user_id', userId)
        }
    } else if (
        event.type === 'customer.subscription.updated' ||
        event.type === 'customer.subscription.deleted'
    ) {
        const sub = event.data.object as Stripe.Subscription
        const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer?.id
        if (customerId) {
            const isCanceled = event.type === 'customer.subscription.deleted' || sub.status === 'canceled'
            const itemPeriodEnd = sub.items?.data?.[0]?.current_period_end
            await admin
                .from('subscriptions')
                .update({
                    plan: isCanceled ? 'free' : 'pro',
                    status: sub.status,
                    current_period_end: itemPeriodEnd ? new Date(itemPeriodEnd * 1000).toISOString() : null,
                })
                .eq('stripe_customer_id', customerId)
        }
    }

    return NextResponse.json({ received: true })
}
