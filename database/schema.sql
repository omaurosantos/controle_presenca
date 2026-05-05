create extension if not exists pgcrypto;

create table if not exists public.tokens (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  used_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.attendances (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  student_id text not null,
  token text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists attendances_email_unique_idx
  on public.attendances (lower(email));

create unique index if not exists attendances_student_id_unique_idx
  on public.attendances (student_id);

create index if not exists tokens_current_idx
  on public.tokens (expires_at desc, created_at desc)
  where used_at is null;

alter table public.tokens enable row level security;
alter table public.attendances enable row level security;

create or replace function public.get_or_create_current_token(
  p_token text,
  p_expires_at timestamptz
)
returns table(token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext('presence-current-token')::bigint);

  return query
    select t.token, t.expires_at
    from public.tokens t
    where t.used_at is null
      and t.expires_at > now()
    order by t.created_at desc
    limit 1;

  if found then
    return;
  end if;

  insert into public.tokens (token, expires_at)
  values (trim(p_token), p_expires_at);

  return query select trim(p_token), p_expires_at;
end;
$$;

create or replace function public.register_attendance(
  p_token text,
  p_name text,
  p_email text,
  p_student_id text,
  p_next_token text,
  p_next_expires_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_token_row public.tokens%rowtype;
  v_attendance_id uuid;
  v_constraint text;
begin
  p_token := trim(p_token);
  p_name := trim(p_name);
  p_email := lower(trim(p_email));
  p_student_id := trim(p_student_id);
  p_next_token := trim(p_next_token);

  if p_token = '' or p_name = '' or p_email = '' or p_student_id = '' then
    return jsonb_build_object(
      'success', false,
      'code', 'bad_request',
      'message', 'Preencha token, nome, e-mail e matrícula.'
    );
  end if;

  if exists (
    select 1
    from public.attendances a
    where lower(a.email) = p_email
       or a.student_id = p_student_id
  ) then
    return jsonb_build_object(
      'success', false,
      'code', 'already_registered',
      'message', 'Este e-mail ou matrícula já registrou presença.'
    );
  end if;

  -- Row locking plus a unique attendance index makes the whole check-in
  -- race-safe: only one request can consume this token, and duplicates roll
  -- back the token update automatically.
  select *
    into v_token_row
    from public.tokens t
    where t.token = p_token
    for update;

  if not found then
    return jsonb_build_object(
      'success', false,
      'code', 'token_not_found',
      'message', 'Token não encontrado.'
    );
  end if;

  if v_token_row.used_at is not null then
    return jsonb_build_object(
      'success', false,
      'code', 'token_used',
      'message', 'Este token já foi utilizado.'
    );
  end if;

  if v_token_row.expires_at <= v_now then
    return jsonb_build_object(
      'success', false,
      'code', 'token_expired',
      'message', 'Este token expirou. Escaneie o QR Code atual.'
    );
  end if;

  update public.tokens
    set used_at = v_now
    where id = v_token_row.id;

  insert into public.attendances (name, email, student_id, token)
  values (p_name, p_email, p_student_id, p_token)
  returning id into v_attendance_id;

  insert into public.tokens (token, expires_at)
  values (p_next_token, p_next_expires_at);

  return jsonb_build_object(
    'success', true,
    'code', 'ok',
    'message', 'Presença confirmada com sucesso.',
    'attendance_id', v_attendance_id,
    'next_token', p_next_token,
    'next_expires_at', p_next_expires_at
  );
exception
  when unique_violation then
    get stacked diagnostics v_constraint = constraint_name;

    if v_constraint in (
      'attendances_email_unique_idx',
      'attendances_student_id_unique_idx'
    ) then
      return jsonb_build_object(
        'success', false,
        'code', 'already_registered',
        'message', 'Este e-mail ou matrícula já registrou presença.'
      );
    end if;

    raise;
end;
$$;
