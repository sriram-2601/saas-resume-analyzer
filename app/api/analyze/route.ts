import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import OpenAI from 'openai'
import { analyzeRequestSchema } from '@/lib/validations'
import { PDFParse } from 'pdf-parse'

// Initialize OpenAI
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
})

// Polyfill DOMMatrix for pdf-parse (required for Node environment)
if (typeof DOMMatrix === 'undefined') {
    (globalThis as Record<string, unknown>).DOMMatrix = class DOMMatrixPolyfill {
        constructor() { }
        a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
        isIdentity = true;
        flipX() { return this; }
        flipY() { return this; }
        inverse() { return this; }
        multiply() { return this; }
        rotate() { return this; }
        scale() { return this; }
        translate() { return this; }
    }
}

export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient()
        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const validation = analyzeRequestSchema.safeParse(body)

        if (!validation.success) {
            return NextResponse.json({ error: 'Invalid request body', details: validation.error.flatten() }, { status: 400 })
        }

        const { documentId, fileUrl } = validation.data

        // CHECK USAGE LIMITS
        const { data: limits } = await supabase
            .from('usage_limits')
            .select('*')
            .eq('user_id', user.id)
            .single()

        // Check subscription status
        const { data: subscription } = await supabase
            .from('subscriptions')
            .select('plan, status')
            .eq('user_id', user.id)
            .single()

        const isPro = true; // subscription?.plan === 'pro' && subscription?.status === 'active'
        // Default limit 5 for free, unlimited for pro
        const limit = isPro ? Infinity : 5

        if ((limits?.requests_used || 0) >= limit) {
            return NextResponse.json({
                error: 'Usage limit exceeded',
                code: 'LIMIT_EXCEEDED',
                isPro,
                limit
            }, { status: 429 })
        }

        // 1. Download file from Storage
        const { data: fileData, error: downloadError } = await supabase.storage
            .from('documents')
            .download(fileUrl)

        if (downloadError) {
            console.error('Download error:', downloadError)
            return NextResponse.json({ error: 'Failed to download file' }, { status: 500 })
        }

        // 2. Extract Text
        const arrayBuffer = await fileData.arrayBuffer()
        const buffer = Buffer.from(arrayBuffer)
        let textContent = ''

        if (fileUrl.toLowerCase().endsWith('.pdf')) {
            try {
                // Use v2 API
                const parser = new PDFParse({ data: buffer })
                const data = await parser.getText()
                textContent = data.text
                await parser.destroy()
            } catch (pdfError) {
                console.error('PDF parsing error:', pdfError)
                throw new Error('Failed to parse PDF content')
            }
        } else {
            textContent = buffer.toString('utf-8')
        }

        // 3. Call OpenAI
        const completion = await openai.chat.completions.create({
            messages: [
                { role: 'system', content: 'You are a helpful assistant that analyzes resumes and invoices. Return the result in JSON format with keys: summary, key_skills (array), and improvement_suggestions (array).' },
                { role: 'user', content: `Analyze the following document content:\n\n${textContent.substring(0, 3000)}` }
            ],
            model: 'gpt-4o-mini',
            response_format: { type: "json_object" },
        })

        const analysisResult = JSON.parse(completion.choices[0].message.content || '{}')

        // 4. Update Database
        const { error: updateError } = await supabase
            .from('documents')
            .update({
                analysis_result: analysisResult,
                // status: 'completed' // if we added status column
            })
            .eq('id', documentId)

        if (updateError) {
            console.error('Update error:', updateError)
            return NextResponse.json({ error: 'Failed to save analysis' }, { status: 500 })
        }

        // 5. Update Usage Limits
        if (limits) {
            await supabase
                .from('usage_limits')
                .update({ requests_used: (limits.requests_used || 0) + 1 })
                .eq('user_id', user.id)
        }

        return NextResponse.json({ success: true, data: analysisResult })

    } catch (error: unknown) {
        console.error('Analysis error:', error)
        const message = error instanceof Error ? error.message : 'Internal Server Error'
        return NextResponse.json({ error: message }, { status: 500 })
    }
}
