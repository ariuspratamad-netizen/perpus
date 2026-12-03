-- BacaRuang: jalankan seluruh SQL ini di Supabase SQL Editor.
-- Auth > Users akan membuat akun; trigger otomatis membuat profile dengan role 'user'.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  category_name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  publisher text,
  publication_year integer check (publication_year is null or publication_year between 1000 and 2100),
  category text,
  description text,
  cover_url text,
  stock integer not null default 0 check (stock >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  book_id uuid not null references public.books(id) on delete restrict,
  loan_date date,
  due_date date,
  return_date date,
  status text not null default 'pending' check (status in ('pending','approved','rejected','returned')),
  created_at timestamptz not null default now()
);

create index if not exists loans_user_id_idx on public.loans(user_id);
create index if not exists loans_book_id_idx on public.loans(book_id);
create index if not exists loans_status_idx on public.loans(status);

-- Buat profil otomatis; role tidak diambil dari metadata pendaftaran.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(id, full_name, email, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email, 'user')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Helper role admin, SECURITY DEFINER untuk menghindari policy recursion.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.books enable row level security;
alter table public.loans enable row level security;

-- Profiles
drop policy if exists "profile read self or admin" on public.profiles;
create policy "profile read self or admin" on public.profiles for select to authenticated
using (id = auth.uid() or public.is_admin());
drop policy if exists "profile update self or admin" on public.profiles;
create policy "profile update self or admin" on public.profiles for update to authenticated
using (id = auth.uid() or public.is_admin())
with check ((id = auth.uid() and role = 'user') or public.is_admin());

-- Books and categories: katalog dapat dibaca publik, perubahan hanya admin.
drop policy if exists "books public read" on public.books;
create policy "books public read" on public.books for select to anon, authenticated using (true);
drop policy if exists "books admin insert" on public.books;
create policy "books admin insert" on public.books for insert to authenticated with check (public.is_admin());
drop policy if exists "books admin update" on public.books;
create policy "books admin update" on public.books for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "books admin delete" on public.books;
create policy "books admin delete" on public.books for delete to authenticated using (public.is_admin());

drop policy if exists "categories public read" on public.categories;
create policy "categories public read" on public.categories for select to anon, authenticated using (true);
drop policy if exists "categories admin all" on public.categories;
create policy "categories admin all" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Loans: pengguna hanya melihat miliknya; operasi perubahan status melalui RPC admin.
drop policy if exists "loans read own or admin" on public.loans;
create policy "loans read own or admin" on public.loans for select to authenticated
using (user_id = auth.uid() or public.is_admin());

-- Fungsi transaksi peminjaman. Semua pengecekan dilakukan di server database.
create or replace function public.request_book_loan(p_book_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Silakan login terlebih dahulu.'; end if;
  if not exists (select 1 from public.books where id=p_book_id and stock > 0) then
    raise exception 'Buku tidak tersedia atau stok habis.';
  end if;
  if exists (select 1 from public.loans where user_id=auth.uid() and book_id=p_book_id and status in ('pending','approved')) then
    raise exception 'Kamu masih memiliki permintaan atau peminjaman aktif untuk buku ini.';
  end if;
  insert into public.loans(user_id,book_id,status)
  values(auth.uid(),p_book_id,'pending') returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.approve_book_loan(p_loan_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_book uuid;
begin
  if not public.is_admin() then raise exception 'Akses admin diperlukan.'; end if;
  select book_id into v_book from public.loans where id=p_loan_id and status='pending' for update;
  if v_book is null then raise exception 'Permintaan tidak ditemukan atau sudah diproses.'; end if;
  update public.books set stock=stock-1 where id=v_book and stock > 0;
  if not found then raise exception 'Stok buku habis.'; end if;
  update public.loans set status='approved', loan_date=current_date, due_date=current_date+14
  where id=p_loan_id and status='pending';
  if not found then raise exception 'Permintaan sudah diproses.'; end if;
end;
$$;

create or replace function public.reject_book_loan(p_loan_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'Akses admin diperlukan.'; end if;
  update public.loans set status='rejected' where id=p_loan_id and status='pending';
  if not found then raise exception 'Permintaan tidak ditemukan atau sudah diproses.'; end if;
end;
$$;

create or replace function public.return_book_loan(p_loan_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_book uuid;
begin
  if not public.is_admin() then raise exception 'Akses admin diperlukan.'; end if;
  update public.loans set status='returned', return_date=current_date
  where id=p_loan_id and status='approved' returning book_id into v_book;
  if v_book is null then raise exception 'Peminjaman aktif tidak ditemukan.'; end if;
  update public.books set stock=stock+1 where id=v_book;
end;
$$;

revoke all on function public.request_book_loan(uuid) from public;
grant execute on function public.request_book_loan(uuid) to authenticated;
revoke all on function public.approve_book_loan(uuid) from public;
grant execute on function public.approve_book_loan(uuid) to authenticated;
revoke all on function public.reject_book_loan(uuid) from public;
grant execute on function public.reject_book_loan(uuid) to authenticated;
revoke all on function public.return_book_loan(uuid) from public;
grant execute on function public.return_book_loan(uuid) to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- Contoh kategori awal (boleh diubah).
insert into public.categories(category_name) values
('Fiksi'),('Nonfiksi'),('Pendidikan'),('Teknologi'),('Sejarah')
on conflict (category_name) do nothing;

-- SETELAH membuat akun melalui halaman register dan memverifikasi email:
-- Jalankan perintah ini di SQL Editor dengan email admin yang benar.
-- update public.profiles set role='admin' where email='email-admin-anda@example.com';
