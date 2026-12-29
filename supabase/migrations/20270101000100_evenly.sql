-- Evenly, in its own schema: the Supabase project is shared by the portfolio's apps.
create schema if not exists evenly;
grant usage on schema evenly to authenticated, service_role;

create table evenly.groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  -- The invite link. It can't be guessed.
  code text not null unique default left(replace(gen_random_uuid()::text, '-', ''), 14),
  created_at timestamptz not null default now()
);
-- Someone in a group: with an account of their own once they have followed the invite.
create table evenly.people (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references evenly.groups (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default clock_timestamp(),
  unique (group_id, user_id),
  -- So that what follows can only name people of the same group.
  unique (group_id, id)
);
-- Money is in the currency's smallest unit: whole numbers, so nothing is lost to rounding.
create table evenly.expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references evenly.groups (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  category text not null default 'other' check (category in ('food', 'home', 'travel', 'fun', 'shopping', 'other')),
  amount bigint not null check (amount between 1 and 100000000000),
  paid_by uuid not null,
  spent_on date not null default current_date,
  created_at timestamptz not null default clock_timestamp(),
  foreign key (group_id, paid_by) references evenly.people (group_id, id),
  unique (group_id, id)
);
create table evenly.shares (
  group_id uuid not null,
  expense_id uuid not null,
  person_id uuid not null,
  amount bigint not null check (amount >= 0),
  primary key (expense_id, person_id),
  foreign key (group_id, expense_id) references evenly.expenses (group_id, id) on delete cascade,
  foreign key (group_id, person_id) references evenly.people (group_id, id)
);
create table evenly.payments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references evenly.groups (id) on delete cascade,
  from_person uuid not null,
  to_person uuid not null check (to_person <> from_person),
  amount bigint not null check (amount between 1 and 100000000000),
  paid_on date not null default current_date,
  created_at timestamptz not null default clock_timestamp(),
  foreign key (group_id, from_person) references evenly.people (group_id, id),
  foreign key (group_id, to_person) references evenly.people (group_id, id)
);
create index groups_owner_id_idx on evenly.groups (owner_id);
create index people_user_id_idx on evenly.people (user_id);
create index expenses_paid_by_idx on evenly.expenses (group_id, paid_by);
create index shares_expense_idx on evenly.shares (group_id, expense_id);
create index shares_person_idx on evenly.shares (group_id, person_id);
create index payments_from_idx on evenly.payments (group_id, from_person);
create index payments_to_idx on evenly.payments (group_id, to_person);

-- Security definer, so that asking doesn't need permission to read the answer.
create function evenly.is_member(wanted uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from evenly.people where group_id = wanted and user_id = (select auth.uid()));
$$;

alter table evenly.groups enable row level security;
alter table evenly.people enable row level security;
alter table evenly.expenses enable row level security;
alter table evenly.shares enable row level security;
alter table evenly.payments enable row level security;

-- People read and tidy up directly. What has rules of its own goes through the functions below.
grant select, delete on evenly.groups, evenly.people, evenly.expenses, evenly.payments to authenticated;
grant select on evenly.shares to authenticated;
grant update (name) on evenly.groups, evenly.people to authenticated;
grant insert (group_id, name) on evenly.people to authenticated;
grant insert (group_id, from_person, to_person, amount) on evenly.payments to authenticated;
grant all on all tables in schema evenly to service_role;

create policy "Members see their groups" on evenly.groups for select to authenticated using ((select evenly.is_member(id)));
create policy "The owner renames a group" on evenly.groups for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "The owner deletes a group" on evenly.groups for delete to authenticated using (owner_id = (select auth.uid()));
create policy "Members see each other" on evenly.people for select to authenticated using (evenly.is_member(group_id));
create policy "Members add people" on evenly.people for insert to authenticated
  with check (evenly.is_member(group_id) and user_id is null);
create policy "Members correct names" on evenly.people for update to authenticated
  using (evenly.is_member(group_id)) with check (evenly.is_member(group_id));
-- The foreign keys keep anyone who has paid or owes.
create policy "Members remove people without an account" on evenly.people for delete to authenticated
  using (evenly.is_member(group_id) and user_id is null);
create policy "Members see expenses" on evenly.expenses for select to authenticated using (evenly.is_member(group_id));
create policy "Members delete expenses" on evenly.expenses for delete to authenticated using (evenly.is_member(group_id));
create policy "Members see shares" on evenly.shares for select to authenticated using (evenly.is_member(group_id));
create policy "Members see payments" on evenly.payments for select to authenticated using (evenly.is_member(group_id));
create policy "Members record payments" on evenly.payments for insert to authenticated with check (evenly.is_member(group_id));
create policy "Members delete payments" on evenly.payments for delete to authenticated using (evenly.is_member(group_id));

create function evenly.create_group(name text, currency text, my_name text, others text[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  made uuid;
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if (select count(*) from evenly.groups where owner_id = me) >= 50 then raise exception 'Too many groups' using errcode = '54000'; end if;
  if cardinality(others) > 30 then raise exception 'Too many people' using errcode = '54000'; end if;
  insert into evenly.groups (owner_id, name, currency) values (me, btrim(create_group.name), create_group.currency) returning id into made;
  insert into evenly.people (group_id, user_id, name) values (made, me, btrim(my_name));
  insert into evenly.people (group_id, name) select made, btrim(other) from unnest(others) with ordinality o(other, place) where btrim(other) <> '' order by place;
  return made;
end $$;

-- An expense and its shares are saved together, or not at all. `shares` is {person: amount}.
create function evenly.save_expense(
  group_id uuid, expense_id uuid, title text, category text, amount bigint, paid_by uuid, spent_on date, shares jsonb
) returns uuid
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  saved uuid;
begin
  if not evenly.is_member(save_expense.group_id) then raise exception 'Not your group' using errcode = '42501'; end if;
  if (select coalesce(sum(value::bigint), 0) from jsonb_each_text(save_expense.shares)) <> save_expense.amount then
    raise exception 'The shares must add up to the amount' using errcode = '23514';
  end if;
  if expense_id is null then
    if (select count(*) from evenly.expenses e where e.group_id = save_expense.group_id) >= 2000 then
      raise exception 'Too many expenses' using errcode = '54000';
    end if;
    insert into evenly.expenses (group_id, title, category, amount, paid_by, spent_on)
    values (save_expense.group_id, btrim(save_expense.title), save_expense.category, save_expense.amount, save_expense.paid_by, save_expense.spent_on)
    returning id into saved;
  else
    update evenly.expenses e set title = btrim(save_expense.title), category = save_expense.category, amount = save_expense.amount,
      paid_by = save_expense.paid_by, spent_on = save_expense.spent_on
    where e.id = save_expense.expense_id and e.group_id = save_expense.group_id returning id into saved;
    if saved is null then raise exception 'No such expense' using errcode = 'P0002'; end if;
    delete from evenly.shares s where s.expense_id = saved;
  end if;
  insert into evenly.shares (group_id, expense_id, person_id, amount)
  select save_expense.group_id, saved, key::uuid, value::bigint from jsonb_each_text(save_expense.shares) where value::bigint > 0;
  return saved;
end $$;

-- What an invite shows before anyone joins: the group's name, and who hasn't been claimed yet.
create function evenly.peek_group(code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', g.id, 'name', g.name,
    'isMember', evenly.is_member(g.id),
    'free', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name) order by p.created_at)
      from evenly.people p where p.group_id = g.id and p.user_id is null), '[]')
  ) from evenly.groups g where g.code = peek_group.code;
$$;

create function evenly.join_group(code text, person_id uuid, name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  joined uuid;
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select g.id into joined from evenly.groups g where g.code = join_group.code;
  if joined is null then raise exception 'No such group' using errcode = 'P0002'; end if;
  if evenly.is_member(joined) then return joined; end if;
  if person_id is not null then
    update evenly.people p set user_id = me where p.id = join_group.person_id and p.group_id = joined and p.user_id is null;
    if not found then raise exception 'Someone else is that person' using errcode = '23505'; end if;
  else
    if (select count(*) from evenly.people p where p.group_id = joined) >= 60 then raise exception 'The group is full' using errcode = '54000'; end if;
    insert into evenly.people (group_id, user_id, name) values (joined, me, btrim(join_group.name));
  end if;
  return joined;
end $$;

-- Sample data for someone trying the app without an account. Once each.
create function evenly.fill_demo(language text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  ar boolean := language = 'ar';
  trip uuid; flat uuid; p uuid[]; q uuid[];
  item record; saved uuid;
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if exists (select 1 from evenly.groups where owner_id = me) then return; end if;
  if ar then
    trip := evenly.create_group('الربيع في لشبونة', 'EUR', 'كريم', array['عمر', 'توماس', 'كينجي', 'لويس']);
    flat := evenly.create_group('شقة ١٢', 'EUR', 'كريم', array['آدم', 'مازن']);
  else
    trip := evenly.create_group('Lisbon in spring', 'EUR', 'Sam', array['Omar', 'Tomas', 'Kenji', 'Luis']);
    flat := evenly.create_group('Flat 12', 'EUR', 'Sam', array['Adam', 'Marek']);
  end if;
  select array_agg(id order by created_at) into p from evenly.people where group_id = trip;
  select array_agg(id order by created_at) into q from evenly.people where group_id = flat;
  for item in select * from (values
    (trip, 'Apartment, three nights', 'شقة، ثلاث ليالٍ', 'home', 48000, p[1], 9, p),
    (trip, 'Airport taxi', 'تاكسي من المطار', 'travel', 2650, p[2], 9, p),
    (trip, 'Grilled sardines by the river', 'سردين مشوي على النهر', 'food', 11480, p[3], 8, p),
    (trip, 'Tram passes', 'تذاكر الترام', 'travel', 3300, p[4], 8, p),
    (trip, 'Pastries, twice', 'فطائر، مرتين', 'food', 1875, p[5], 7, p[1:3]),
    (trip, 'Surf lesson', 'درس ركوب الأمواج', 'fun', 14000, p[2], 7, array[p[1], p[2], p[4], p[5]]),
    (trip, 'Car to Sintra', 'سيارة إلى سينترا', 'travel', 7240, p[1], 6, p),
    (trip, 'Museum of tiles', 'متحف البلاط', 'fun', 3000, p[4], 6, p[2:4]),
    (trip, 'Last dinner', 'العشاء الأخير', 'food', 16325, p[3], 5, p),
    (flat, 'Rent', 'الإيجار', 'home', 168000, q[2], 12, q),
    (flat, 'Electricity', 'الكهرباء', 'home', 8730, q[1], 10, q),
    (flat, 'Groceries', 'البقالة', 'shopping', 6415, q[3], 4, q),
    (flat, 'New kettle', 'غلاية جديدة', 'shopping', 3490, q[1], 3, q),
    (flat, 'Internet', 'الإنترنت', 'home', 3900, q[1], 2, q)
  ) as v (group_id, title, title_ar, category, amount, payer, days, among) loop
    insert into evenly.expenses (group_id, title, category, amount, paid_by, spent_on)
    values (item.group_id, case when ar then item.title_ar else item.title end, item.category, item.amount, item.payer, current_date - item.days)
    returning id into saved;
    insert into evenly.shares (group_id, expense_id, person_id, amount)
    select item.group_id, saved, person,
      item.amount / cardinality(item.among) + case when place <= item.amount % cardinality(item.among) then 1 else 0 end
    from unnest(item.among) with ordinality u (person, place);
  end loop;
  insert into evenly.payments (group_id, from_person, to_person, amount, paid_on) values (flat, q[1], q[2], 40000, current_date - 8);
end $$;

revoke execute on all functions in schema evenly from public, anon;
grant execute on all functions in schema evenly to authenticated, service_role;
