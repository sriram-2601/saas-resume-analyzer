'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import Link from 'next/link'

export default function AuthForm({ type }: { type: 'login' | 'signup' }) {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()
    const supabase = createClient()

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            if (type === 'signup') {
                const { error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        emailRedirectTo: `${location.origin}/auth/callback`,
                    },
                })
                if (error) throw error
                // Check if email confirmation is required (Supabase default)
                // Ideally show a message to check email, but for dev we might have auto-confirm on?
                // Assuming auto-confirm OFF for production readiness, let's show a message or redirect.
                // But for many quick starts, it logs you in if auto-confirm is on.
                // Let's assume we need to show a success message.
                if (type === 'signup') {
                    // Show success message
                    setError(null)
                    alert('Signup successful! Please check your email to confirm your account (or disable email confirmation in Supabase to login immediately).')
                    router.push('/login')
                }
            } else {
                const { error } = await supabase.auth.signInWithPassword({
                    email,
                    password,
                })
                if (error) throw error
                router.refresh()
                router.push('/dashboard')
            }
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Authentication failed')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Card className="w-[350px]">
            <CardHeader>
                <CardTitle>{type === 'login' ? 'Login' : 'Sign Up'}</CardTitle>
                <CardDescription>
                    {type === 'login'
                        ? 'Enter your email below to login to your account'
                        : 'Create an account to get started'}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleAuth}>
                    <div className="grid w-full items-center gap-4">
                        <div className="flex flex-col space-y-1.5">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="m@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                        <div className="flex flex-col space-y-1.5">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>
                        {error && (
                            <Alert variant="destructive">
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        )}
                    </div>
                    <div className="mt-4 flex justify-between">
                        {/* Additional links if needed */}
                    </div>
                    <Button className="w-full mt-4" type="submit" disabled={loading}>
                        {loading ? 'Loading...' : type === 'login' ? 'Login' : 'Sign Up'}
                    </Button>
                </form>
            </CardContent>
            <CardFooter className="flex justify-center">
                <p className="text-sm text-muted-foreground">
                    {type === 'login' ? "Don't have an account? " : "Already have an account? "}
                    <Link href={type === 'login' ? '/signup' : '/login'} className="underline text-primary">
                        {type === 'login' ? 'Sign up' : 'Login'}
                    </Link>
                </p>
            </CardFooter>
        </Card>
    )
}
