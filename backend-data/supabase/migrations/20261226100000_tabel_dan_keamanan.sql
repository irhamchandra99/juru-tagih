-- Tabel inti Juru Tagih beserta hak akses dan Row Level Security.
-- Uang disimpan sebagai bigint dalam rupiah.

-- Tabel baru tidak otomatis terbuka untuk pengunjung tanpa login.
alter default privileges for role postgres in schema public
  revoke all on tables from anon;

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------

create table public.warung (
  id uuid primary key default gen_random_uuid(),
  -- Satu akun memiliki satu warung.
  user_id uuid not null unique references auth.users (id) on delete cascade,
  nama text not null check (length(trim(nama)) between 1 and 100),
  dibuat_pada timestamptz not null default now()
);

create table public.pelanggan (
  id uuid primary key default gen_random_uuid(),
  warung_id uuid not null references public.warung (id) on delete cascade,
  nama text not null check (length(trim(nama)) between 1 and 100),
  nomor_wa text not null check (nomor_wa ~ '^[0-9]{8,15}$'),
  batas_kasbon bigint not null check (batas_kasbon >= 0),
  status text not null default 'aktif' check (status in ('aktif', 'dihentikan')),
  dibuat_pada timestamptz not null default now(),
  -- Target foreign key gabungan dari draf_aksi.
  unique (id, warung_id)
);

create table public.kasbon (
  id uuid primary key default gen_random_uuid(),
  pelanggan_id uuid not null references public.pelanggan (id) on delete cascade,
  barang text not null check (length(trim(barang)) between 1 and 200),
  nominal bigint not null check (nominal > 0),
  sisa bigint not null,
  janji_bayar date not null,
  status text not null default 'belum_lunas'
    check (status in ('belum_lunas', 'lunas', 'diikhlaskan')),
  -- Kapan kasbon lunas atau diikhlaskan. Diisi trigger, dipakai menghitung telat.
  selesai_pada timestamptz,
  -- Dua UUID v4 acak, sekitar 244 bit, jadi tidak bisa ditebak.
  token_tagihan text not null unique
    default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
    check (length(token_tagihan) >= 32),
  dibuat_pada timestamptz not null default now(),
  check (sisa between 0 and nominal),
  check (status <> 'lunas' or sisa = 0),
  check (status <> 'belum_lunas' or sisa > 0),
  check ((status = 'belum_lunas') = (selesai_pada is null)),
  -- Target foreign key gabungan dari draf_aksi dan pesan.
  unique (id, pelanggan_id)
);

create table public.pembayaran (
  id uuid primary key default gen_random_uuid(),
  kasbon_id uuid not null references public.kasbon (id) on delete cascade,
  nominal bigint not null check (nominal > 0),
  dibayar_pada timestamptz not null default now()
);

create table public.tugas_agent (
  id uuid primary key default gen_random_uuid(),
  warung_id uuid not null references public.warung (id) on delete cascade,
  instruksi text not null check (length(trim(instruksi)) > 0),
  status text not null default 'berjalan'
    check (status in ('berjalan', 'selesai', 'gagal')),
  ringkasan text,
  dibuat_pada timestamptz not null default now(),
  -- Target foreign key gabungan dari draf_aksi.
  unique (id, warung_id)
);

create table public.langkah_agent (
  id uuid primary key default gen_random_uuid(),
  tugas_id uuid not null references public.tugas_agent (id) on delete cascade,
  urutan integer not null check (urutan > 0),
  nama_tool text not null check (length(trim(nama_tool)) > 0),
  input jsonb,
  hasil jsonb,
  dibuat_pada timestamptz not null default now(),
  unique (tugas_id, urutan)
);

-- Foreign key gabungan di bawah memastikan tugas, pelanggan, dan kasbon berasal
-- dari warung yang sama. Ini berlaku juga untuk service_role, yang melewati RLS.
create table public.draf_aksi (
  id uuid primary key default gen_random_uuid(),
  warung_id uuid not null,
  tugas_id uuid not null,
  pelanggan_id uuid not null,
  -- Kosong untuk aksi yang tidak menyangkut satu kasbon, misalnya mengubah batas.
  kasbon_id uuid,
  jenis text not null check (length(trim(jenis)) > 0),
  isi text not null,
  level smallint not null check (level between 1 and 3),
  status text not null default 'menunggu'
    check (status in ('menunggu', 'disetujui', 'ditolak', 'dijalankan')),
  dibuat_pada timestamptz not null default now(),
  foreign key (tugas_id, warung_id)
    references public.tugas_agent (id, warung_id) on delete cascade,
  foreign key (pelanggan_id, warung_id)
    references public.pelanggan (id, warung_id) on delete cascade,
  foreign key (kasbon_id, pelanggan_id)
    references public.kasbon (id, pelanggan_id) on delete cascade,
  -- Target foreign key gabungan dari pesan.
  unique (id, pelanggan_id)
);

create table public.pesan (
  id uuid primary key default gen_random_uuid(),
  pelanggan_id uuid not null references public.pelanggan (id) on delete cascade,
  kasbon_id uuid,
  -- Kosong untuk pengingat level 1 yang terkirim tanpa draf.
  draf_id uuid,
  isi text not null check (length(trim(isi)) > 0),
  dikirim_pada timestamptz not null default now(),
  foreign key (kasbon_id, pelanggan_id)
    references public.kasbon (id, pelanggan_id) on delete cascade,
  foreign key (draf_id, pelanggan_id)
    references public.draf_aksi (id, pelanggan_id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Index untuk foreign key dan pencarian yang sering dipakai.
-- Kolom yang sudah menjadi kolom pertama unique constraint tidak diulang.
-- ---------------------------------------------------------------------------

create index pelanggan_warung_id_idx on public.pelanggan (warung_id);
create index kasbon_pelanggan_id_idx on public.kasbon (pelanggan_id);
create index kasbon_belum_lunas_idx on public.kasbon (janji_bayar)
  where status = 'belum_lunas';
create index pembayaran_kasbon_id_idx on public.pembayaran (kasbon_id);
create index tugas_agent_warung_id_idx on public.tugas_agent (warung_id, dibuat_pada desc);
create index draf_aksi_warung_id_idx on public.draf_aksi (warung_id, status);
create index draf_aksi_tugas_id_idx on public.draf_aksi (tugas_id);
create index draf_aksi_pelanggan_id_idx on public.draf_aksi (pelanggan_id);
create index draf_aksi_kasbon_id_idx on public.draf_aksi (kasbon_id);
create index pesan_pelanggan_id_idx on public.pesan (pelanggan_id, dikirim_pada desc);
create index pesan_kasbon_id_idx on public.pesan (kasbon_id);
create index pesan_draf_id_idx on public.pesan (draf_id);

-- ---------------------------------------------------------------------------
-- Waktu selesai kasbon
-- ---------------------------------------------------------------------------

create function public.isi_selesai_pada()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'belum_lunas' then
    new.selesai_pada := null;
  elsif new.selesai_pada is null then
    new.selesai_pada := now();
  end if;
  return new;
end;
$$;

revoke execute on function public.isi_selesai_pada() from public, anon, authenticated;

create trigger kasbon_isi_selesai_pada
  before insert or update on public.kasbon
  for each row execute function public.isi_selesai_pada();

-- ---------------------------------------------------------------------------
-- Hak akses. Semua dicabut dulu, lalu diberikan seperlunya.
-- ---------------------------------------------------------------------------

revoke all on
  public.warung, public.pelanggan, public.kasbon, public.pembayaran,
  public.tugas_agent, public.langkah_agent, public.draf_aksi, public.pesan
from public, anon, authenticated, service_role;

grant select, insert, update, delete on
  public.warung, public.pelanggan, public.kasbon, public.pembayaran,
  public.tugas_agent, public.langkah_agent, public.draf_aksi, public.pesan
to service_role;

grant select on
  public.warung, public.pelanggan, public.kasbon, public.pembayaran,
  public.tugas_agent, public.langkah_agent, public.draf_aksi, public.pesan
to authenticated;

-- Pemilik hanya bisa menulis kolom yang memang boleh diubah. Penghapusan,
-- token_tagihan, selesai_pada, dan perpindahan pemilik data tidak dibuka.
grant insert (user_id, nama), update (nama)
  on public.warung to authenticated;
grant insert (warung_id, nama, nomor_wa, batas_kasbon, status),
      update (nama, nomor_wa, batas_kasbon, status)
  on public.pelanggan to authenticated;
grant insert (pelanggan_id, barang, nominal, sisa, janji_bayar, status),
      update (barang, nominal, sisa, janji_bayar, status)
  on public.kasbon to authenticated;
grant insert (kasbon_id, nominal)
  on public.pembayaran to authenticated;
grant insert (warung_id, instruksi, status, ringkasan),
      update (status, ringkasan)
  on public.tugas_agent to authenticated;
grant insert (tugas_id, urutan, nama_tool, input, hasil),
      update (hasil)
  on public.langkah_agent to authenticated;
grant insert (warung_id, tugas_id, pelanggan_id, kasbon_id, jenis, isi, level, status),
      update (isi, status)
  on public.draf_aksi to authenticated;
grant insert (pelanggan_id, kasbon_id, draf_id, isi)
  on public.pesan to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security. Tanpa policy untuk anon dan tanpa policy DELETE.
-- ---------------------------------------------------------------------------

alter table public.warung enable row level security;
alter table public.pelanggan enable row level security;
alter table public.kasbon enable row level security;
alter table public.pembayaran enable row level security;
alter table public.tugas_agent enable row level security;
alter table public.langkah_agent enable row level security;
alter table public.draf_aksi enable row level security;
alter table public.pesan enable row level security;

-- warung
create policy warung_baca on public.warung for select to authenticated
  using (user_id = (select auth.uid()));
create policy warung_tambah on public.warung for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy warung_ubah on public.warung for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- pelanggan
create policy pelanggan_baca on public.pelanggan for select to authenticated
  using (warung_id in (
    select w.id from public.warung w where w.user_id = (select auth.uid())));
create policy pelanggan_tambah on public.pelanggan for insert to authenticated
  with check (warung_id in (
    select w.id from public.warung w where w.user_id = (select auth.uid())));
create policy pelanggan_ubah on public.pelanggan for update to authenticated
  using (warung_id in (
    select w.id from public.warung w where w.user_id = (select auth.uid())))
  with check (warung_id in (
    select w.id from public.warung w where w.user_id = (select auth.uid())));

-- kasbon
create policy kasbon_baca on public.kasbon for select to authenticated
  using (pelanggan_id in (
    select p.id from public.pelanggan p
    join public.warung w on w.id = p.warung_id
    where w.user_id = (select auth.uid())));
create policy kasbon_tambah on public.kasbon for insert to authenticated
  with check (pelanggan_id in (
    select p.id from public.pelanggan p
    join public.warung w on w.id = p.warung_id
    where w.user_id = (select auth.uid())));
create policy kasbon_ubah on public.kasbon for update to authenticated
  using (pelanggan_id in (
    select p.id from public.pelanggan p
    join public.warung w on w.id = p.warung_id
    where w.user_id = (select auth.uid())))
  with check (pelanggan_id in (
    select p.id from public.pelanggan p
    join public.warung w on w.id = p.warung_id
    where w.user_id = (select auth.uid())));

-- pembayaran
create policy pembayaran_baca on public.pembayaran for select to authenticated
  using (kasbon_id in (
    select k.id from public.kasbon k
    join public.pelanggan p on p.id = k.pelanggan_id
    join public.warung w on w.id = p.warung_id
    where w.user_id = (select auth.uid())));
create policy pembayaran_tambah on public.pembayaran for insert to authenticated
  with check (kasbon_id in (
    select k.id from public.kasbon k
    join public.pelanggan p on p.id = k.pelanggan_id
    join public.warung w on w.id = p.warung_id
    where w.user_id = (select auth.uid())));

-- tugas_agent
create policy tugas_agent_baca on public.tugas_agent for select to authenticated
  using (warung_id in (
    select w.id from public.warung w where w.user_id = (select auth.uid())));
create policy tugas_agent_tambah on public.tugas_agent for insert to authenticated
  with check (warung_id in (
    select w.id from public.warung w where w.user_id = (select auth.uid())));
create policy tugas_agent_ubah on public.tugas_agent for update to authenticated
  using (warung_id in (
    select w.id from public.warung w where w.user_id = (select auth.uid())))
  with check (warung_id in (
    select w.id from public.warung w where w.user_id = (select auth.uid())));

-- langkah_agent
create policy langkah_agent_baca on public.langkah_agent for select to authenticated
  using (tugas_id in (
    select t.id from public.tugas_agent t
    join public.warung w on w.id = t.warung_id
    where w.user_id = (select auth.uid())));
create policy langkah_agent_tambah on public.langkah_agent for insert to authenticated
  with check (tugas_id in (
    select t.id from public.tugas_agent t
    join public.warung w on w.id = t.warung_id
    where w.user_id = (select auth.uid())));
create policy langkah_agent_ubah on public.langkah_agent for update to authenticated
  using (tugas_id in (
    select t.id from public.tugas_agent t
    join public.warung w on w.id = t.warung_id
    where w.user_id = (select auth.uid())))
  with check (tugas_id in (
    select t.id from public.tugas_agent t
    join public.warung w on w.id = t.warung_id
    where w.user_id = (select auth.uid())));

-- draf_aksi. Kecocokan tugas, pelanggan, dan kasbon dijaga foreign key gabungan.
create policy draf_aksi_baca on public.draf_aksi for select to authenticated
  using (warung_id in (
    select w.id from public.warung w where w.user_id = (select auth.uid())));
create policy draf_aksi_tambah on public.draf_aksi for insert to authenticated
  with check (warung_id in (
    select w.id from public.warung w where w.user_id = (select auth.uid())));
create policy draf_aksi_ubah on public.draf_aksi for update to authenticated
  using (warung_id in (
    select w.id from public.warung w where w.user_id = (select auth.uid())))
  with check (warung_id in (
    select w.id from public.warung w where w.user_id = (select auth.uid())));

-- pesan. Kecocokan kasbon dan draf dijaga foreign key gabungan.
create policy pesan_baca on public.pesan for select to authenticated
  using (pelanggan_id in (
    select p.id from public.pelanggan p
    join public.warung w on w.id = p.warung_id
    where w.user_id = (select auth.uid())));
create policy pesan_tambah on public.pesan for insert to authenticated
  with check (pelanggan_id in (
    select p.id from public.pelanggan p
    join public.warung w on w.id = p.warung_id
    where w.user_id = (select auth.uid())));
