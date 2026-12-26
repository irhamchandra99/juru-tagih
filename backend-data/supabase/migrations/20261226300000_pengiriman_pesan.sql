-- Pesan hanya bisa masuk lewat kirim_pengingat dan kirim_pesan_draf.
--
-- Kode error, melanjutkan daftar di migration pembayaran_dan_kasbon:
--   JT400 isi pesan kosong
--   JT404 kasbon atau draf tidak ditemukan, atau milik warung lain
--   JT409 kasbon sudah lunas atau diikhlaskan
--   JT412 kasbon belum telat
--   JT413 level pelanggan bukan 1
--   JT414 di luar jam kirim
--   JT415 draf masih menunggu keputusan
--   JT416 draf ditolak
--   JT417 draf sudah pernah dikirim
--   JT418 draf tidak menyangkut satu kasbon

-- ---------------------------------------------------------------------------
-- 1. Tutup jalur lain
-- ---------------------------------------------------------------------------

revoke insert on public.pesan from authenticated;
revoke insert (pelanggan_id, kasbon_id, draf_id, isi) on public.pesan from authenticated;
drop policy pesan_tambah on public.pesan;

-- Satu draf paling banyak menghasilkan satu pesan, walaupun status draf
-- dikembalikan menjadi disetujui setelah dikirim.
drop index public.pesan_draf_id_idx;
create unique index pesan_draf_id_unik on public.pesan (draf_id);

-- Draf baru selalu menunggu keputusan pemilik. Tanpa syarat ini, draf bisa
-- langsung dibuat dengan status disetujui.
alter policy draf_aksi_tambah on public.draf_aksi
  with check (
    status = 'menunggu'
    and warung_id in (
      select w.id from public.warung w where w.user_id = (select auth.uid()))
  );

-- ---------------------------------------------------------------------------
-- 2. Jam kirim
-- ---------------------------------------------------------------------------

-- Pukul 08.00.00 sampai tepat 20.00.00 WIB.
create function public.dalam_jam_kirim(waktu timestamptz)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (waktu at time zone 'Asia/Jakarta')::time between time '08:00' and time '20:00';
$$;

revoke execute on function public.dalam_jam_kirim(timestamptz) from public, anon;
grant execute on function public.dalam_jam_kirim(timestamptz) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. Pengingat level 1, tanpa persetujuan
-- ---------------------------------------------------------------------------

-- security definer dipakai karena pemilik tidak punya hak INSERT ke pesan.
-- Fungsi ini melewati RLS, jadi kepemilikan diperiksa lewat auth.uid().
create function public.kirim_pengingat(p_kasbon_id uuid, p_isi text)
returns public.pesan
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kasbon public.kasbon;
  v_level integer;
  v_pesan public.pesan;
begin
  select k.* into v_kasbon
  from public.kasbon k
  join public.pelanggan p on p.id = k.pelanggan_id
  join public.warung w on w.id = p.warung_id
  where k.id = p_kasbon_id and w.user_id = (select auth.uid())
  for update of k;

  if not found then
    raise exception 'Kasbon tidak ditemukan.' using errcode = 'JT404';
  end if;

  if v_kasbon.status <> 'belum_lunas' then
    raise exception 'Kasbon sudah selesai.' using errcode = 'JT409';
  end if;

  if not public.kasbon_telat(v_kasbon.janji_bayar, v_kasbon.selesai_pada) then
    raise exception 'Kasbon belum telat.' using errcode = 'JT412';
  end if;

  select r.level into v_level
  from public.ringkasan_pelanggan r
  where r.id = v_kasbon.pelanggan_id;

  if v_level is distinct from 1 then
    raise exception 'Level pelanggan bukan 1.' using errcode = 'JT413';
  end if;

  if coalesce(trim(p_isi), '') = '' then
    raise exception 'Isi pesan kosong.' using errcode = 'JT400';
  end if;

  if not public.dalam_jam_kirim(now()) then
    raise exception 'Di luar jam kirim.' using errcode = 'JT414';
  end if;

  insert into public.pesan (pelanggan_id, kasbon_id, isi)
  values (v_kasbon.pelanggan_id, v_kasbon.id, trim(p_isi))
  returning * into v_pesan;

  return v_pesan;
end;
$$;

revoke execute on function public.kirim_pengingat(uuid, text)
  from public, anon, service_role;
grant execute on function public.kirim_pengingat(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Pesan dari draf yang sudah disetujui
-- ---------------------------------------------------------------------------

-- Jam kirim tidak diperiksa, karena pemilik sendiri yang menyetujui draf ini.
create function public.kirim_pesan_draf(p_draf_id uuid)
returns public.pesan
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_draf public.draf_aksi;
  v_status_kasbon text;
  v_pesan public.pesan;
begin
  -- Permintaan kedua untuk draf yang sama menunggu di sini, lalu membaca
  -- status terbaru, yaitu dijalankan.
  select d.* into v_draf
  from public.draf_aksi d
  join public.warung w on w.id = d.warung_id
  where d.id = p_draf_id and w.user_id = (select auth.uid())
  for update of d;

  if not found then
    raise exception 'Draf tidak ditemukan.' using errcode = 'JT404';
  end if;

  if v_draf.status = 'menunggu' then
    raise exception 'Draf belum disetujui.' using errcode = 'JT415';
  elsif v_draf.status = 'ditolak' then
    raise exception 'Draf ditolak.' using errcode = 'JT416';
  elsif v_draf.status <> 'disetujui'
    or exists (select 1 from public.pesan m where m.draf_id = v_draf.id) then
    raise exception 'Draf sudah pernah dikirim.' using errcode = 'JT417';
  end if;

  if v_draf.kasbon_id is null then
    raise exception 'Draf tidak menyangkut satu kasbon.' using errcode = 'JT418';
  end if;

  select k.status into v_status_kasbon
  from public.kasbon k
  where k.id = v_draf.kasbon_id
  for update;

  if v_status_kasbon is distinct from 'belum_lunas' then
    raise exception 'Kasbon sudah selesai.' using errcode = 'JT409';
  end if;

  if trim(v_draf.isi) = '' then
    raise exception 'Isi pesan kosong.' using errcode = 'JT400';
  end if;

  insert into public.pesan (pelanggan_id, kasbon_id, draf_id, isi)
  values (v_draf.pelanggan_id, v_draf.kasbon_id, v_draf.id, trim(v_draf.isi))
  returning * into v_pesan;

  update public.draf_aksi d
  set status = 'dijalankan'
  where d.id = v_draf.id;

  return v_pesan;
end;
$$;

revoke execute on function public.kirim_pesan_draf(uuid)
  from public, anon, service_role;
grant execute on function public.kirim_pesan_draf(uuid) to authenticated;
