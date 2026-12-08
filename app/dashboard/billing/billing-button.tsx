'use client'

import { Button } from '@/components/ui/button'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'

export default function BillingButton({ isPro }: { isPro: boolean }) {
    const [loading, setLoading] = useState(false)

    const handleSubscribe = async () => {
        setLoading(true)
        try {
            const response = await fetch('/api/subscription', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    priceId: 'price_YOUR_STRIPE_PRICE_ID' // Replace with real ID or env var
                })
            })
            const data = await response.json()
            if (data.url) {
                window.location.href = data.url
            } else {
                console.error('Failed to create checkout session')
            }
        } catch (error) {
            console.error(error)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Button className="w-full" onClick={handleSubscribe} disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : isPro ? 'Manage Subscription' : 'Upgrade to Pro'}
        </Button>
    )
}
