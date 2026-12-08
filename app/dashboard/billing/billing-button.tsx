'use client'

import { Button } from '@/components/ui/button'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'

export default function BillingButton({ isPro }: { isPro: boolean }) {
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const handleSubscribe = async () => {
        setLoading(true)
        setError(null)
        try {
            const response = await fetch('/api/subscription', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    priceId: process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID,
                }),
            })
            const data = (await response.json()) as { url?: string; error?: string }
            if (response.ok && data.url) {
                window.location.href = data.url
            } else {
                setError(data.error || 'Failed to create checkout session')
            }
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Billing request failed')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="w-full space-y-2">
            <Button className="w-full" onClick={handleSubscribe} disabled={loading}>
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : isPro ? 'Manage Subscription' : 'Upgrade to Pro'}
            </Button>
            {error && <p className="text-xs text-destructive text-center">{error}</p>}
        </div>
    )
}
