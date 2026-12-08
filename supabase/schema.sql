-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- USERS TABLE
create table public.users (
  id uuid references auth.users not null primary key,
  email text not null,
  name text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- DOCUMENTS TABLE
create table public.documents (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) not null,
  file_url text not null,
  type text not null, -- 'resume', 'invoice', etc.
  analysis_result jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- SUBSCRIPTIONS TABLE
create table public.subscriptions (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) not null,
  stripe_customer_id text,
  plan text default 'free', -- 'free', 'pro'
  status text default 'active', -- 'active', 'canceled', 'past_due'
  current_period_end timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- USAGE LIMITS TABLE
create table public.usage_limits (
  user_id uuid references public.users(id) not null primary key,
  requests_used int default 0,
  reset_date timestamp with time zone default timezone('utc'::text, now() + interval '1 month'),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- PAYMENTS TABLE
create table public.payments (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) not null,
  stripe_payment_id text,
  amount int,
  currency text default 'usd',
  status text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ENABLE RLS
alter table public.users enable row level security;
alter table public.documents enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_limits enable row level security;
alter table public.payments enable row level security;

-- POLICIES

-- Users
create policy "Users can view their own profile" on public.users
  for select using (auth.uid() = id);

create policy "Users can update their own profile" on public.users
  for update using (auth.uid() = id);

-- Documents
create policy "Users can view their own documents" on public.documents
  for select using (auth.uid() = user_id);

create policy "Users can upload their own documents" on public.documents
  for insert with check (auth.uid() = user_id);

create policy "Users can delete their own documents" on public.documents
  for delete using (auth.uid() = user_id);

-- Subscriptions (Read-only for users, modified by service role/webhooks)
create policy "Users can view their own subscription" on public.subscriptions
  for select using (auth.uid() = user_id);

-- Usage Limits (Read-only for users)
create policy "Users can view their usage limits" on public.usage_limits
  for select using (auth.uid() = user_id);

-- Payments (Read-only for users)
create policy "Users can view their own payments" on public.payments
  for select using (auth.uid() = user_id);

-- TRIGGER FOR NEW USER CREATION (Optional but recommended)
-- This assumes you want to automatically create a user entry in public.users when they sign up via Supabase Auth
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email);
  
  insert into public.usage_limits (user_id)
  values (new.id);
  
  insert into public.subscriptions (user_id)
  values (new.id);
  
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- STORAGE BUCKET POLICIES (Assuming a bucket named 'documents')
-- You need to create the bucket in the dashboard manually or via API, but here are the policies
-- insert into storage.buckets (id, name) values ('documents', 'documents');

-- create policy "Users can upload their own documents" on storage.objects
--   for insert with check ( bucket_id = 'documents' and auth.uid() = owner );

-- create policy "Users can view their own documents" on storage.objects
--   for select using ( bucket_id = 'documents' and auth.uid() = owner );
