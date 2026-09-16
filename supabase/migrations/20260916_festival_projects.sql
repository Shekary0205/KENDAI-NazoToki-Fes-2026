-- =============================================================
-- 藤龍祭 謎解きフェス: 作成画面からの「サーバーに公開」に必要なテーブルと関数
--
-- 使い方:
--   1. 下の v_password := 'CHANGE-ME' を実行委員会だけが知る編集パスワード（8文字以上）に書き換える
--   2. Supabase ダッシュボード → SQL Editor でこのファイル全体を実行する
--   3. アプリの作成画面（/editor → 公開タブ）でそのパスワードを入力して公開する
--   ※ パスワードを変えたい／忘れたときは、v_password を書き換えてこのファイル全体を再実行する
--
-- 公開データは誰でも読めるが、書き込みは publish_festival() 経由でパスワード検証を
-- 通った場合のみ行える（anon キーには festival_projects への直接書き込み権限を与えない）。
-- =============================================================

-- Supabase では拡張は extensions スキーマに入る（既に有効なら何もしない）
create extension if not exists pgcrypto with schema extensions;

-- 公開中の謎解きデータ（1イベント = 1行）
create table if not exists public.festival_projects (
  id text primary key,
  title text,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.festival_projects enable row level security;
-- 書き込みは RPC 経由のみ（RLS に加えてテーブル権限でも防ぐ）
revoke insert, update, delete on table public.festival_projects from anon, authenticated;

drop policy if exists "festival_projects_public_read" on public.festival_projects;
create policy "festival_projects_public_read"
  on public.festival_projects
  for select
  to anon, authenticated
  using (true);

-- 編集パスワード（ハッシュのみ保存）。RLS を有効にし、ポリシーを作らないことで anon からは一切読めない
create table if not exists public.festival_secrets (
  id text primary key,
  password_hash text not null
);

alter table public.festival_secrets enable row level security;
revoke all on table public.festival_secrets from anon, authenticated;

-- 編集パスワードの設定（必ず書き換えること。'CHANGE-ME' のままだと実行時にエラーで止まる）
-- このファイルを再実行すると、そのとき v_password に書いたパスワードで上書きされる
-- （パスワードを忘れたときは、書き換えて再実行すればよい）
do $$
declare
  v_password text := 'CHANGE-ME';  -- ← ここを編集パスワード（8文字以上）に書き換える
begin
  if v_password = 'CHANGE-ME' or length(v_password) < 8 then
    raise exception '編集パスワードを設定してください（v_password を8文字以上に書き換えてから実行）';
  end if;
  insert into public.festival_secrets (id, password_hash)
  values ('toryusai', crypt(v_password, gen_salt('bf', 10)))
  on conflict (id) do update
    set password_hash = excluded.password_hash;
end
$$;

-- 公開（作成 or 上書き）
create or replace function public.publish_festival(
  p_id text,
  p_password text,
  p_title text,
  p_data jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_ok boolean;
  v_now timestamptz := now();
begin
  select (password_hash = crypt(p_password, password_hash))
    into v_ok
    from public.festival_secrets
   where id = p_id;

  if not found then
    raise exception 'secret not configured' using errcode = '28000';
  end if;
  if v_ok is not true then
    raise exception 'invalid password' using errcode = '28000';
  end if;

  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'invalid data';
  end if;

  insert into public.festival_projects (id, title, data, updated_at)
  values (p_id, p_title, p_data, v_now)
  on conflict (id) do update
    set title = excluded.title,
        data = excluded.data,
        updated_at = v_now;

  return jsonb_build_object('ok', true, 'updated_at', v_now);
end;
$$;

revoke all on function public.publish_festival(text, text, text, jsonb) from public;
grant execute on function public.publish_festival(text, text, text, jsonb) to anon, authenticated;

-- 編集パスワードの変更
create or replace function public.change_festival_password(
  p_id text,
  p_old text,
  p_new text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_ok boolean;
begin
  if p_new is null or length(p_new) < 8 then
    raise exception 'password too short';
  end if;

  select (password_hash = crypt(p_old, password_hash))
    into v_ok
    from public.festival_secrets
   where id = p_id;

  if not found then
    raise exception 'secret not configured' using errcode = '28000';
  end if;
  if v_ok is not true then
    raise exception 'invalid password' using errcode = '28000';
  end if;

  update public.festival_secrets
     set password_hash = crypt(p_new, gen_salt('bf', 10))
   where id = p_id;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.change_festival_password(text, text, text) from public;
grant execute on function public.change_festival_password(text, text, text) to anon, authenticated;

-- =============================================================
-- 参加者の引き継ぎ確認（任意・推奨）
--
-- 引き継ぎコード + ニックネームの照合をこの関数で行うと、accounts テーブルを
-- anon から読めなくしても引き継ぎが動く（他人のコードとニックネームの一覧取得を防げる）。
-- アプリはこの関数があれば自動的に使い、無ければ従来どおり accounts を直接検索する。
-- =============================================================
create or replace function public.verify_participant(p_id text, p_name text)
returns boolean
language sql
security definer
set search_path = public, extensions
stable
as $$
  select exists (
    select 1 from public.accounts
     where student_id = p_id
       and name = p_name
  );
$$;

revoke all on function public.verify_participant(text, text) from public;
grant execute on function public.verify_participant(text, text) to anon, authenticated;

-- 上の関数を作ったあと、accounts の anon 読み取りを止める場合は次を実行する
-- （旧 KENDAI 版アプリの「ログイン」機能は accounts の直接検索に依存しているため、
--   旧アプリを併用しないことを確認してから実行すること）:
--
-- drop policy if exists "accounts_public_read" on public.accounts;  -- ← 実際のポリシー名に合わせる
-- revoke select on table public.accounts from anon;
