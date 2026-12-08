import Stripe from 'stripe'

let cachedStripe: Stripe | null = null

export function getStripe(): Stripe | null {
    const apiKey = process.env.STRIPE_SECRET_KEY
    if (!apiKey) {
        return null
    }
    if (!cachedStripe) {
        cachedStripe = new Stripe(apiKey, {
            typescript: true,
        })
    }
    return cachedStripe
}
