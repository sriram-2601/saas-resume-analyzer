import { z } from 'zod'

export const analyzeRequestSchema = z.object({
    documentId: z.string().uuid(),
    fileUrl: z.string().min(1),
})

export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>
