create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'staff', 'admin')),
  is_blocked boolean not null default false,
  blocked_at timestamptz,
  blocked_by uuid references public.profiles (id),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  barcode text not null unique,
  price numeric(12,2) not null check (price >= 0),
  category text not null,
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  is_active boolean not null default true,
  import_source text,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shopping_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  qr_code_value text not null unique default encode(gen_random_bytes(8), 'hex'),
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'PAID', 'VERIFIED')),
  total_amount numeric(12,2) not null default 0,
  item_count integer not null default 0,
  payment_reference text unique,
  checked_out_at timestamptz,
  verified_at timestamptz,
  verified_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.shopping_sessions (id) on delete cascade,
  product_id uuid not null references public.products (id),
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, product_id)
);

create table if not exists public.wallet_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  balance numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  wallet_id uuid not null references public.wallet_accounts (id) on delete cascade,
  session_id uuid references public.shopping_sessions (id),
  amount numeric(12,2) not null,
  entry_type text not null check (entry_type in ('credit', 'debit')),
  status text not null default 'completed' check (status in ('pending', 'completed', 'failed')),
  reference text not null unique,
  description text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.shopping_sessions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  payment_method text not null,
  payment_reference text not null unique,
  amount numeric(12,2) not null,
  status text not null default 'completed' check (status in ('pending', 'completed', 'failed')),
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'info',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.shopping_session_members (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.shopping_sessions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  member_role text not null default 'member' check (member_role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  unique (session_id, user_id)
);

create table if not exists public.reward_points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  session_id uuid references public.shopping_sessions (id) on delete set null,
  points integer not null,
  reference text not null unique,
  reason text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  cadence_days integer not null default 14 check (cadence_days > 0),
  is_active boolean not null default true,
  next_due_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists public.receipt_scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  source_text text not null,
  parsed_items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.heatmap_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  session_id uuid references public.shopping_sessions (id) on delete set null,
  event_type text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.exit_verification_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.shopping_sessions (id) on delete cascade,
  staff_id uuid not null references public.profiles (id) on delete cascade,
  scanned_items jsonb not null default '[]'::jsonb,
  mismatch_count integer not null default 0,
  notes text,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products for each row execute function public.set_updated_at();
drop trigger if exists shopping_sessions_updated_at on public.shopping_sessions;
create trigger shopping_sessions_updated_at before update on public.shopping_sessions for each row execute function public.set_updated_at();
drop trigger if exists cart_items_updated_at on public.cart_items;
create trigger cart_items_updated_at before update on public.cart_items for each row execute function public.set_updated_at();
drop trigger if exists wallet_accounts_updated_at on public.wallet_accounts;
create trigger wallet_accounts_updated_at before update on public.wallet_accounts for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'phone')
  on conflict (id) do nothing;

  insert into public.wallet_accounts (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.is_admin_user(check_user_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.profiles
    where id = check_user_id
      and role = 'admin'
  );
$$;

create or replace function public.is_session_member(session_ref uuid, check_user_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.shopping_sessions s
    left join public.shopping_session_members m on m.session_id = s.id
    where s.id = session_ref
      and (
        s.user_id = check_user_id
        or m.user_id = check_user_id
        or public.is_admin_user(check_user_id)
        or exists (select 1 from public.profiles p where p.id = check_user_id and p.role = 'staff')
      )
  );
$$;

create or replace function public.handle_new_session_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.shopping_session_members (session_id, user_id, member_role)
  values (new.id, new.user_id, 'owner')
  on conflict (session_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_session_created_add_owner on public.shopping_sessions;
create trigger on_session_created_add_owner after insert on public.shopping_sessions for each row execute function public.handle_new_session_member();

create or replace function public.join_shared_session(session_lookup_in text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  session_row public.shopping_sessions;
begin
  select * into session_row
  from public.shopping_sessions
  where status = 'ACTIVE'
    and (id::text = session_lookup_in or qr_code_value = session_lookup_in)
  order by created_at desc
  limit 1;

  if session_row.id is null then
    raise exception 'Shared shopping session not found';
  end if;

  insert into public.shopping_session_members (session_id, user_id, member_role)
  values (session_row.id, auth.uid(), 'member')
  on conflict (session_id, user_id) do nothing;

  return session_row.id;
end;
$$;

create or replace function public.create_active_shopping_session()
returns public.shopping_sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  auth_user_row auth.users;
  existing_session public.shopping_sessions;
  created_session public.shopping_sessions;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to create a shopping session';
  end if;

  select *
  into auth_user_row
  from auth.users
  where id = auth.uid();

  if auth_user_row.id is null then
    raise exception 'Authenticated user not found';
  end if;

  insert into public.profiles (id, full_name, phone)
  values (
    auth_user_row.id,
    coalesce(auth_user_row.raw_user_meta_data ->> 'full_name', auth_user_row.email),
    auth_user_row.raw_user_meta_data ->> 'phone'
  )
  on conflict (id) do nothing;

  select *
  into existing_session
  from public.shopping_sessions
  where user_id = auth.uid()
    and status = 'ACTIVE'
  order by created_at desc
  limit 1;

  if existing_session.id is not null then
    return existing_session;
  end if;

  insert into public.shopping_sessions (user_id, status)
  values (auth.uid(), 'ACTIVE')
  returning * into created_session;

  return created_session;
end;
$$;

create or replace function public.sync_session_totals()
returns trigger
language plpgsql
as $$
declare
  session_ref uuid;
begin
  session_ref := coalesce(new.session_id, old.session_id);

  update public.shopping_sessions
  set
    total_amount = coalesce((select sum(quantity * unit_price) from public.cart_items where session_id = session_ref), 0),
    item_count = coalesce((select sum(quantity) from public.cart_items where session_id = session_ref), 0),
    updated_at = now()
  where id = session_ref;

  return coalesce(new, old);
end;
$$;

drop trigger if exists cart_items_sync_session on public.cart_items;
create trigger cart_items_sync_session after insert or update or delete on public.cart_items for each row execute function public.sync_session_totals();

create or replace function public.top_up_wallet(amount_in numeric, reference_in text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  wallet_row public.wallet_accounts;
  auth_user_row auth.users;
begin
  if amount_in <= 0 then
    raise exception 'Top up amount must be positive';
  end if;

  select *
  into auth_user_row
  from auth.users
  where id = auth.uid();

  if auth_user_row.id is null then
    raise exception 'Authenticated user not found';
  end if;

  insert into public.profiles (id, full_name, phone)
  values (
    auth_user_row.id,
    coalesce(auth_user_row.raw_user_meta_data ->> 'full_name', auth_user_row.email),
    auth_user_row.raw_user_meta_data ->> 'phone'
  )
  on conflict (id) do nothing;

  insert into public.wallet_accounts (user_id)
  values (auth.uid())
  on conflict (user_id) do nothing;

  select * into wallet_row from public.wallet_accounts where user_id = auth.uid() for update;
  if wallet_row.id is null then
    raise exception 'Wallet account not found';
  end if;

  update public.wallet_accounts set balance = balance + amount_in where id = wallet_row.id;

  insert into public.wallet_transactions (user_id, wallet_id, amount, entry_type, reference, description)
  values (auth.uid(), wallet_row.id, amount_in, 'credit', reference_in, 'Wallet top-up');

  insert into public.notifications (user_id, title, message, type)
  values (auth.uid(), 'Wallet updated', 'Your wallet was credited with ' || amount_in::text || ' INR.', 'success');
end;
$$;

create or replace function public.process_flashcart_checkout(
  session_id_in uuid,
  payment_method_in text,
  payment_reference_in text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  session_row public.shopping_sessions;
  wallet_row public.wallet_accounts;
  total_amount_out numeric(12,2);
  payment_reference_out text;
begin
  select * into session_row from public.shopping_sessions where id = session_id_in and user_id = auth.uid() for update;

  if session_row.id is null then
    raise exception 'Shopping session not found';
  end if;

  if session_row.status <> 'ACTIVE' then
    raise exception 'This shopping session is no longer payable';
  end if;

  select coalesce(sum(quantity * unit_price), 0) into total_amount_out from public.cart_items where session_id = session_row.id;
  if total_amount_out <= 0 then
    raise exception 'Cannot checkout an empty cart';
  end if;

  payment_reference_out := coalesce(payment_reference_in, format('WALLET-%s', replace(gen_random_uuid()::text, '-', '')));

  if exists(select 1 from public.payment_transactions where session_id = session_row.id) then
    raise exception 'A payment already exists for this session';
  end if;

  if payment_method_in = 'wallet' then
    select * into wallet_row from public.wallet_accounts where user_id = auth.uid() for update;
    if wallet_row.balance < total_amount_out then
      raise exception 'Insufficient wallet balance';
    end if;

    update public.wallet_accounts set balance = balance - total_amount_out where id = wallet_row.id;

    insert into public.wallet_transactions (user_id, wallet_id, session_id, amount, entry_type, reference, description)
    values (auth.uid(), wallet_row.id, session_row.id, -total_amount_out, 'debit', payment_reference_out, 'Checkout payment');
  end if;

  insert into public.payment_transactions (session_id, user_id, payment_method, payment_reference, amount)
  values (session_row.id, auth.uid(), payment_method_in, payment_reference_out, total_amount_out);

  insert into public.reward_points_ledger (user_id, session_id, points, reference, reason)
  values (
    auth.uid(),
    session_row.id,
    greatest(floor(total_amount_out / 20)::integer, 5),
    format('REWARD-%s', replace(gen_random_uuid()::text, '-', '')),
    'Checkout reward'
  );

  update public.shopping_sessions
  set status = 'PAID', total_amount = total_amount_out, payment_reference = payment_reference_out, checked_out_at = now()
  where id = session_row.id;

  insert into public.notifications (user_id, title, message, type)
  values (auth.uid(), 'Payment successful', format('Session %s was paid successfully using %s.', session_row.id, payment_method_in), 'success');

  return jsonb_build_object(
    'session_id', session_row.id,
    'total_amount', total_amount_out,
    'payment_reference', payment_reference_out,
    'message', 'Payment completed successfully'
  );
end;
$$;

create or replace function public.verify_paid_session(session_lookup_in text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  staff_role text;
  session_row public.shopping_sessions;
begin
  select role into staff_role from public.profiles where id = auth.uid();
  if staff_role not in ('staff', 'admin') then
    raise exception 'You are not allowed to verify sessions';
  end if;

  select * into session_row
  from public.shopping_sessions
  where id::text = session_lookup_in or qr_code_value = session_lookup_in
  for update;

  if session_row.id is null then
    raise exception 'Session not found';
  end if;

  if session_row.status = 'ACTIVE' then
    raise exception 'Payment is not completed yet';
  end if;

  update public.shopping_sessions
  set status = 'VERIFIED', verified_at = now(), verified_by = auth.uid()
  where id = session_row.id;

  return jsonb_build_object(
    'session_id', session_row.id,
    'status', 'VERIFIED',
    'payment_status', 'completed',
    'total_amount', session_row.total_amount,
    'checked_out_at', session_row.checked_out_at,
    'verified_at', now()
  );
end;
$$;

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.shopping_sessions enable row level security;
alter table public.cart_items enable row level security;
alter table public.wallet_accounts enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.notifications enable row level security;
alter table public.shopping_session_members enable row level security;
alter table public.reward_points_ledger enable row level security;
alter table public.subscriptions enable row level security;
alter table public.receipt_scans enable row level security;
alter table public.heatmap_events enable row level security;
alter table public.exit_verification_logs enable row level security;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
for select using (auth.uid() = id or public.is_admin_user(auth.uid()));

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles
for update using (auth.uid() = id or public.is_admin_user(auth.uid()));

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read" on public.products
for select using (is_active = true or public.is_admin_user(auth.uid()));

drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write" on public.products
for all using (public.is_admin_user(auth.uid()))
with check (public.is_admin_user(auth.uid()));

drop policy if exists "shopping_sessions_own_or_staff" on public.shopping_sessions;
create policy "shopping_sessions_own_or_staff" on public.shopping_sessions
for select using (
  auth.uid() = user_id
  or public.is_session_member(id, auth.uid())
);

drop policy if exists "shopping_sessions_own_insert" on public.shopping_sessions;
create policy "shopping_sessions_own_insert" on public.shopping_sessions
for insert with check (auth.uid() = user_id);

drop policy if exists "shopping_sessions_own_update" on public.shopping_sessions;
create policy "shopping_sessions_own_update" on public.shopping_sessions
for update using (
  auth.uid() = user_id
  or public.is_session_member(id, auth.uid())
);

drop policy if exists "cart_items_access" on public.cart_items;
create policy "cart_items_access" on public.cart_items
for select using (
  public.is_session_member(session_id, auth.uid())
);

drop policy if exists "cart_items_write_own" on public.cart_items;
create policy "cart_items_write_own" on public.cart_items
for all using (
  exists (select 1 from public.shopping_sessions s where s.id = session_id and s.status = 'ACTIVE' and public.is_session_member(s.id, auth.uid()))
)
with check (
  exists (select 1 from public.shopping_sessions s where s.id = session_id and s.status = 'ACTIVE' and public.is_session_member(s.id, auth.uid()))
);

drop policy if exists "wallet_accounts_own" on public.wallet_accounts;
create policy "wallet_accounts_own" on public.wallet_accounts
for select using (auth.uid() = user_id);

drop policy if exists "wallet_transactions_own" on public.wallet_transactions;
create policy "wallet_transactions_own" on public.wallet_transactions
for select using (auth.uid() = user_id);

drop policy if exists "payment_transactions_own_or_staff" on public.payment_transactions;
create policy "payment_transactions_own_or_staff" on public.payment_transactions
for select using (
  auth.uid() = user_id
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'staff')
  or public.is_admin_user(auth.uid())
);

drop policy if exists "notifications_own" on public.notifications;
create policy "notifications_own" on public.notifications
for select using (auth.uid() = user_id);

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications
for update using (auth.uid() = user_id);

drop policy if exists "shopping_session_members_access" on public.shopping_session_members;
create policy "shopping_session_members_access" on public.shopping_session_members
for select using (auth.uid() = user_id or public.is_session_member(session_id, auth.uid()));

drop policy if exists "shopping_session_members_join" on public.shopping_session_members;
create policy "shopping_session_members_join" on public.shopping_session_members
for insert with check (auth.uid() = user_id or public.is_admin_user(auth.uid()));

drop policy if exists "reward_points_ledger_own_or_admin" on public.reward_points_ledger;
create policy "reward_points_ledger_own_or_admin" on public.reward_points_ledger
for select using (auth.uid() = user_id or public.is_admin_user(auth.uid()));

drop policy if exists "subscriptions_own" on public.subscriptions;
create policy "subscriptions_own" on public.subscriptions
for select using (auth.uid() = user_id);

drop policy if exists "subscriptions_write_own" on public.subscriptions;
create policy "subscriptions_write_own" on public.subscriptions
for all using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "receipt_scans_own" on public.receipt_scans;
create policy "receipt_scans_own" on public.receipt_scans
for select using (auth.uid() = user_id);

drop policy if exists "receipt_scans_write_own" on public.receipt_scans;
create policy "receipt_scans_write_own" on public.receipt_scans
for insert with check (auth.uid() = user_id);

drop policy if exists "heatmap_events_insert_authenticated" on public.heatmap_events;
create policy "heatmap_events_insert_authenticated" on public.heatmap_events
for insert with check (auth.uid() = user_id or user_id is null);

drop policy if exists "heatmap_events_admin_read" on public.heatmap_events;
create policy "heatmap_events_admin_read" on public.heatmap_events
for select using (public.is_admin_user(auth.uid()));

drop policy if exists "exit_verification_logs_staff_or_admin" on public.exit_verification_logs;
create policy "exit_verification_logs_staff_or_admin" on public.exit_verification_logs
for select using (
  public.is_admin_user(auth.uid())
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'staff')
);

drop policy if exists "exit_verification_logs_staff_insert" on public.exit_verification_logs;
create policy "exit_verification_logs_staff_insert" on public.exit_verification_logs
for insert with check (
  public.is_admin_user(auth.uid())
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'staff')
);

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read" on storage.objects
for select using (bucket_id = 'product-images');

drop policy if exists "product_images_admin_write" on storage.objects;
create policy "product_images_admin_write" on storage.objects
for insert with check (
  bucket_id = 'product-images'
  and public.is_admin_user(auth.uid())
);

alter table public.products add column if not exists import_source text;
alter table public.products add column if not exists metadata jsonb not null default '{}'::jsonb;

alter table public.shopping_sessions add column if not exists payment_provider text;
alter table public.shopping_sessions add column if not exists gateway_order_id text unique;

alter table public.payment_transactions add column if not exists payment_provider text;
alter table public.payment_transactions add column if not exists gateway_order_id text;
alter table public.payment_transactions add column if not exists gateway_payment_id text;
alter table public.payment_transactions add column if not exists gateway_signature text;
alter table public.profiles add column if not exists is_blocked boolean not null default false;
alter table public.profiles add column if not exists blocked_at timestamptz;
alter table public.profiles add column if not exists blocked_by uuid references public.profiles (id);

create unique index if not exists payment_transactions_gateway_order_id_key
on public.payment_transactions (gateway_order_id)
where gateway_order_id is not null;

create unique index if not exists payment_transactions_gateway_payment_id_key
on public.payment_transactions (gateway_payment_id)
where gateway_payment_id is not null;
