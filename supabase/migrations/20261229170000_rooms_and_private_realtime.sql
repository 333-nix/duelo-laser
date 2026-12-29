-- Applied to the duelo-laser Supabase project on 2026-12-29.
-- Rooms for Duelo láser. Players sign in anonymously; only members of a room
-- can join its private Realtime channel (topic 'duelo-<code>').

create table public.rooms (
  code text primary key check (code ~ '^[a-z0-9]{4}$'),
  host uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.room_members (
  room_code text not null references public.rooms (code) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_code, user_id)
);
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;

-- Nobody reads or writes these tables directly; the two functions below do it.
revoke all on public.rooms, public.room_members from anon, authenticated;

create policy "members read their memberships" on public.room_members
  for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.room_members to authenticated;

-- Create a room with a fresh 4-character code; old rooms are cleaned up on the way.
create or replace function public.create_room() returns text
language plpgsql security definer set search_path = '' as $$
declare
  alphabet constant text := 'abcdefghjkmnpqrstuvwxyz23456789';
  new_code text;
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in'; end if;
  delete from public.rooms where created_at < now() - interval '1 day';
  if (select count(*) from public.rooms where host = uid and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'too many rooms';
  end if;
  for i in 1..20 loop
    new_code := '';
    for j in 1..4 loop
      new_code := new_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    begin
      insert into public.rooms (code, host) values (new_code, uid);
      insert into public.room_members (room_code, user_id) values (new_code, uid);
      return new_code;
    exception when unique_violation then
      -- taken, try another
    end;
  end loop;
  raise exception 'no free code';
end $$;

-- Join an existing room by code. At most 6 phones per room (2 players plus watchers).
create or replace function public.join_room(p_code text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  c text := lower(p_code);
begin
  if uid is null then raise exception 'not signed in'; end if;
  if not exists (select 1 from public.rooms where code = c and created_at > now() - interval '1 day') then
    return false;
  end if;
  if exists (select 1 from public.room_members where room_code = c and user_id = uid) then return true; end if;
  if (select count(*) from public.room_members where room_code = c) >= 6 then
    raise exception 'room full';
  end if;
  insert into public.room_members (room_code, user_id) values (c, uid);
  return true;
end $$;

revoke all on function public.create_room() from public, anon;
revoke all on function public.join_room(text) from public, anon;
grant execute on function public.create_room() to authenticated;
grant execute on function public.join_room(text) to authenticated;

-- Realtime: only room members may listen, send broadcasts or share presence.
create policy "room members receive" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension in ('broadcast', 'presence')
    and exists (
      select 1 from public.room_members m
      where m.user_id = (select auth.uid())
        and 'duelo-' || m.room_code = (select realtime.topic())
    )
  );
create policy "room members send" on realtime.messages
  for insert to authenticated
  with check (
    realtime.messages.extension in ('broadcast', 'presence')
    and exists (
      select 1 from public.room_members m
      where m.user_id = (select auth.uid())
        and 'duelo-' || m.room_code = (select realtime.topic())
    )
  );
