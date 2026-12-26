-- Pembayaran atomik, penambahan kasbon yang mematuhi batas, dan rincian telat.
--
-- Kode error yang dipakai kedua fungsi, dibaca oleh handler API:
--   JT400 input tidak valid
--   JT404 tidak ditemukan
--   JT409 kasbon sudah lunas atau diikhlaskan
--   JT410 pelanggan berstatus dihentikan
--   JT411 total utang akan melewati batas kasbon
-- Pesan error tidak pernah memuat token.

-- ---------------------------------------------------------------------------
-- 1. Pembayaran tagihan
-- ---------------------------------------------------------------------------

-- Seluruh isi fungsi berjalan dalam satu transaksi. Error di langkah mana pun
-- membatalkan semuanya.
create function public.bayar_tagihan(p_token text, p_nominal bigint)
returns public.kasbon
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_kasbon public.kasbon;
begin
  -- Permintaan lain untuk kasbon yang sama menunggu di sini sampai yang ini
  -- selesai, lalu membaca sisa yang terbaru.
  select * into v_kasbon
  from public.kasbon k
  where k.token_tagihan = p_token
  for update;

  if not found then
    raise exception 'Tagihan tidak ditemukan.' using errcode = 'JT404';
  end if;

  if v_kasbon.status <> 'belum_lunas' then
    raise exception 'Kasbon sudah selesai.' using errcode = 'JT409';
  end if;

  if p_nominal is null or p_nominal < 1 or p_nominal > v_kasbon.sisa then
    raise exception 'Nominal harus antara 1 dan sisa utang.' using errcode = 'JT400';
  end if;

  insert into public.pembayaran (kasbon_id, nominal)
  values (v_kasbon.id, p_nominal);

  -- selesai_pada diisi trigger kasbon_isi_selesai_pada saat status menjadi lunas.
  update public.kasbon k
  set sisa = k.sisa - p_nominal,
      status = case when k.sisa = p_nominal then 'lunas' else k.status end
  where k.id = v_kasbon.id
  returning * into v_kasbon;

  return v_kasbon;
end;
$$;

revoke execute on function public.bayar_tagihan(text, bigint)
  from public, anon, authenticated;
grant execute on function public.bayar_tagihan(text, bigint) to service_role;

-- ---------------------------------------------------------------------------
-- 2. Pembayaran hanya lewat bayar_tagihan
-- ---------------------------------------------------------------------------

revoke insert on public.pembayaran from authenticated;
revoke insert (kasbon_id, nominal) on public.pembayaran from authenticated;
drop policy pembayaran_tambah on public.pembayaran;

-- Hak UPDATE kolom barang, janji_bayar, dan status tetap ada, jadi pemilik
-- masih bisa mengikhlaskan kasbon. Status lunas tetap ditolak CHECK kalau
-- sisanya belum 0.
revoke update (nominal, sisa) on public.kasbon from authenticated;

-- Tanpa syarat ini, pemilik masih bisa menambah kasbon yang sisanya sudah
-- dikurangi atau langsung lunas tanpa catatan pembayaran.
alter policy kasbon_tambah on public.kasbon
  with check (
    sisa = nominal
    and status = 'belum_lunas'
    and pelanggan_id in (
      select p.id from public.pelanggan p
      join public.warung w on w.id = p.warung_id
      where w.user_id = (select auth.uid()))
  );

-- ---------------------------------------------------------------------------
-- 3. Tambah kasbon
-- ---------------------------------------------------------------------------

-- Baris pelanggan dikunci supaya dua kasbon yang dibuat bersamaan tidak bisa
-- sama-sama lolos dari pemeriksaan batas. Berjalan sebagai pemanggil, jadi RLS
-- tetap berlaku: pelanggan warung lain dianggap tidak ditemukan.
create function public.tambah_kasbon(
  p_pelanggan_id uuid,
  p_barang text,
  p_nominal bigint,
  p_janji_bayar date
)
returns public.kasbon
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_pelanggan public.pelanggan;
  v_total bigint;
  v_kasbon public.kasbon;
begin
  if p_janji_bayar is null
    or p_janji_bayar < (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Janji bayar tidak boleh sebelum hari ini.' using errcode = 'JT400';
  end if;

  select * into v_pelanggan
  from public.pelanggan p
  where p.id = p_pelanggan_id
  for update;

  if not found then
    raise exception 'Pelanggan tidak ditemukan.' using errcode = 'JT404';
  end if;

  if v_pelanggan.status = 'dihentikan' then
    raise exception 'Kasbon pelanggan ini sedang dihentikan.' using errcode = 'JT410';
  end if;

  select coalesce(sum(k.sisa), 0) into v_total
  from public.kasbon k
  where k.pelanggan_id = p_pelanggan_id and k.status = 'belum_lunas';

  if v_total + p_nominal > v_pelanggan.batas_kasbon then
    raise exception 'Total utang akan melewati batas kasbon.' using errcode = 'JT411';
  end if;

  insert into public.kasbon (pelanggan_id, barang, nominal, sisa, janji_bayar)
  values (p_pelanggan_id, p_barang, p_nominal, p_nominal, p_janji_bayar)
  returning * into v_kasbon;

  return v_kasbon;
end;
$$;

revoke execute on function public.tambah_kasbon(uuid, text, bigint, date)
  from public, anon;
grant execute on function public.tambah_kasbon(uuid, text, bigint, date)
  to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 4. Rincian kasbon dengan penanda telat
-- ---------------------------------------------------------------------------

-- Penanda telat memakai fungsi kasbon_telat yang sudah ada, sehingga selalu
-- sama dengan jumlah_telat dan level di ringkasan_pelanggan.
-- security_invoker membuat RLS tabel asal tetap berlaku.
create view public.rincian_kasbon
with (security_invoker = true)
as
select
  k.id,
  k.pelanggan_id,
  r.nama as nama_pelanggan,
  r.level,
  k.barang,
  k.nominal,
  k.sisa,
  k.janji_bayar,
  k.status,
  k.selesai_pada,
  k.token_tagihan,
  k.dibuat_pada,
  public.kasbon_telat(k.janji_bayar, k.selesai_pada) as telat,
  greatest(
    (coalesce(k.selesai_pada, now()) at time zone 'Asia/Jakarta')::date - k.janji_bayar,
    0
  ) as hari_telat
from public.kasbon k
join public.ringkasan_pelanggan r on r.id = k.pelanggan_id;

revoke all on public.rincian_kasbon from public, anon, authenticated, service_role;
grant select on public.rincian_kasbon to authenticated, service_role;
