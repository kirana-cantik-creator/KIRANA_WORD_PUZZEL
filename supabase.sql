-- Jalankan di Supabase > SQL Editor
create table public.saves (user_id uuid primary key references auth.users on delete cascade, data jsonb not null, updated_at timestamptz default now());
create table public.scores (user_id uuid primary key references auth.users on delete cascade, name text check (char_length(name) <= 20), stars int check (stars between 0 and 6000), level int check (level between 1 and 2000));
create table public.weekly_scores (week date, user_id uuid references auth.users on delete cascade, name text check (char_length(name) <= 20), score int check (score between 0 and 1000000), primary key (week, user_id));
alter table public.saves enable row level security;
alter table public.scores enable row level security;
alter table public.weekly_scores enable row level security;
create policy "simpanan sendiri" on public.saves for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "baca skor" on public.scores for select using (true);
create policy "tulis skor sendiri" on public.scores for insert with check (auth.uid() = user_id);
create policy "ubah skor sendiri" on public.scores for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "baca mingguan" on public.weekly_scores for select using (true);
create policy "tulis mingguan sendiri" on public.weekly_scores for insert with check (auth.uid() = user_id);
create policy "ubah mingguan sendiri" on public.weekly_scores for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
