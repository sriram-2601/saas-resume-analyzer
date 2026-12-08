import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/server'
import { Check, CreditCard, Loader2 } from 'lucide-react'
import BillingButton from './billing-button' // Client component

export const dynamic = 'force-dynamic'

export default async function BillingPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const { data: subscription } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user?.id)
        .single()

    const isPro = subscription?.plan === 'pro' && subscription?.status === 'active'

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <div className="flex items-center justify-between space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Billing</h2>
                <p className="text-muted-foreground">
                    Manage your subscription and billing details.
                </p>
            </div>

            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-2 mt-8">
                {/* Free Plan */}
                <Card className={!isPro ? 'border-primary' : ''}>
                    <CardHeader>
                        <CardTitle>Free Plan</CardTitle>
                        <CardDescription>Perfect for trying out the analyzer.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">$0<span className="text-sm font-normal text-muted-foreground">/mo</span></div>
                        <ul className="mt-4 space-y-2">
                            <li className="flex items-center"><Check className="mr-2 h-4 w-4 text-green-500" /> 5 Analyses per month</li>
                            <li className="flex items-center"><Check className="mr-2 h-4 w-4 text-green-500" /> Basic Analysis</li>
                        </ul>
                    </CardContent>
                    <CardFooter>
                        {isPro ? (
                            <Button className="w-full" variant="outline" disabled>Downgrade</Button>
                        ) : (
                            <Button className="w-full" variant="outline" disabled>Current Plan</Button>
                        )}

                    </CardFooter>
                </Card>

                {/* Pro Plan */}
                <Card className={isPro ? 'border-primary' : ''}>
                    <CardHeader>
                        <CardTitle>Pro Plan</CardTitle>
                        <CardDescription>For power users who need more.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">$19<span className="text-sm font-normal text-muted-foreground">/mo</span></div>
                        <ul className="mt-4 space-y-2">
                            <li className="flex items-center"><Check className="mr-2 h-4 w-4 text-green-500" /> Unlimited Analyses</li>
                            <li className="flex items-center"><Check className="mr-2 h-4 w-4 text-green-500" /> Advanced Insights</li>
                            <li className="flex items-center"><Check className="mr-2 h-4 w-4 text-green-500" /> Priority Support</li>
                        </ul>
                    </CardContent>
                    <CardFooter>
                        <BillingButton isPro={isPro} />
                    </CardFooter>
                </Card>
            </div>
        </div>
    )
}
