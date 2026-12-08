'use client'

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { UploadCloud, File, X, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

export function UploadDropzone() {
    const [file, setFile] = useState<File | null>(null)
    const [uploading, setUploading] = useState(false)
    const [analyzing, setAnalyzing] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const router = useRouter()
    const supabase = createClient()

    const onDrop = useCallback((acceptedFiles: File[]) => {
        setFile(acceptedFiles[0])
        setError(null)
    }, [])

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'application/pdf': ['.pdf'],
            'text/plain': ['.txt'],
        },
        maxFiles: 1,
        multiple: false,
    })

    const removeFile = () => {
        setFile(null)
        setError(null)
    }

    const handleUpload = async () => {
        if (!file) return

        setUploading(true)
        setError(null)

        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Unauthenticated')

            // 1. Upload to Storage
            const fileExt = file.name.split('.').pop()
            const fileName = `${user.id}/${Date.now()}.${fileExt}`
            const { error: uploadError, data: uploadData } = await supabase.storage
                .from('documents')
                .upload(fileName, file)

            if (uploadError) throw uploadError

            // 2. Insert into Database
            const { data: docData, error: dbError } = await supabase
                .from('documents')
                .insert({
                    user_id: user.id,
                    file_url: fileName, // Saving path for now
                    type: file.type.includes('pdf') ? 'resume' : 'invoice', // Simple inference
                    analysis_result: null, // Pending analysis
                })
                .select()
                .single()

            if (dbError) throw dbError

            // 3. Trigger Analysis
            setUploading(false)
            setAnalyzing(true)

            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    documentId: docData.id,
                    fileUrl: fileName,
                }),
            })

            if (!response.ok) {
                const errData = await response.json()
                throw new Error(errData.error || 'Analysis failed')
            }

            router.refresh()
            router.push('/dashboard/documents')

        } catch (err: unknown) {
            console.error(err)
            setError(err instanceof Error ? err.message : 'Something went wrong')
            setUploading(false)
            setAnalyzing(false)
        }
    }

    return (
        <Card className="w-full max-w-md mx-auto">
            <CardContent className="p-6 space-y-4">
                <div
                    {...getRootProps()}
                    className={`
            border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors
            ${isDragActive ? 'border-primary bg-primary/10' : 'border-muted-foreground/25 hover:border-primary/50'}
          `}
                >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center gap-2">
                        <UploadCloud className="h-10 w-10 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">
                            {isDragActive
                                ? "Drop the file here"
                                : "Drag & drop a file here, or click to select"}
                        </p>
                        <p className="text-xs text-muted-foreground/75">
                            PDF or TXT (Max 5MB)
                        </p>
                    </div>
                </div>

                {file && (
                    <div className="flex items-center justify-between p-3 border rounded-md">
                        <div className="flex items-center gap-2 overflow-hidden">
                            <File className="h-4 w-4 shrink-0" />
                            <span className="text-sm truncate max-w-[200px]">{file.name}</span>
                        </div>
                        <Button variant="ghost" size="icon" onClick={removeFile} disabled={uploading || analyzing}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                )}

                {error && (
                    <Alert variant="destructive">
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                <Button
                    className="w-full"
                    onClick={handleUpload}
                    disabled={!file || uploading || analyzing}
                >
                    {uploading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading...
                        </>
                    ) : analyzing ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analyzing with AI...
                        </>
                    ) : (
                        'Start Analysis'
                    )}
                </Button>
            </CardContent>
        </Card>
    )
}
