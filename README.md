# SaaS Resume & Document Analyzer

An AI-powered SaaS application for uploading, parsing, and analyzing PDF resumes and documents with user authentication, usage tracking, and dashboard management.

## Features
- Supabase Authentication (`/login`, `/signup`, `/auth/callback`) with route protection middleware
- Drag-and-drop PDF upload & storage (`react-dropzone` + Supabase Storage)
- Automated PDF text extraction (`pdf-parse`) and AI analysis via OpenAI (`/api/analyze`)
- Dashboard for uploaded documents, analysis results, and billing management (`/dashboard`)

## Tech Stack
- **Framework:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **UI Components:** Radix UI / shadcn-style primitives, Lucide Icons
- **Backend & Services:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`), OpenAI API, Zod

## Setup
```bash
npm install
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and OPENAI_API_KEY
# Apply supabase/schema.sql in your Supabase project
npm run dev
```
