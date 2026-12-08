import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Plus, FileText } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function DocumentsPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const { data: documents } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })

    return (
        <div className="h-full flex-1 flex-col space-y-8 p-8 md:flex">
            <div className="flex items-center justify-between space-y-2">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Documents</h2>
                    <p className="text-muted-foreground">
                        Here&apos;s a list of your uploaded documents and their analysis.
                    </p>
                </div>
                <div className="flex items-center space-x-2">
                    <Link href="/dashboard/documents/upload">
                        <Button>
                            <Plus className="mr-2 h-4 w-4" /> Upload Document
                        </Button>
                    </Link>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {documents?.map((doc) => (
                        <Card key={doc.id}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">
                                    {doc.type.toUpperCase()}
                                </CardTitle>
                                <FileText className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-xs text-muted-foreground mb-2">
                                    {new Date(doc.created_at).toLocaleDateString()}
                                </div>
                                <div className="text-sm font-medium truncate">
                                    {doc.file_url.split('/').pop()}
                                </div>
                                {doc.analysis_result && (
                                    <div className="mt-4 text-xs bg-muted p-2 rounded max-h-[100px] overflow-y-auto">
                                        <span className="font-semibold">Summary:</span> {doc.analysis_result.summary}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                    {documents?.length === 0 && (
                        <div className="col-span-full h-[200px] flex items-center justify-center border-2 border-dashed rounded-lg">
                            <div className="text-center text-muted-foreground">
                                No documents found. Upload one to get started.
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
