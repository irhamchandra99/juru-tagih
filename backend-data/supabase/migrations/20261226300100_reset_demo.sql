-- Mengganti seluruh isi warung demo dalam satu transaksi.
--
-- Bentuk p_isi:
--   { "pelanggan": [ { nama, nomor_wa, batas_kasbon,
--       "kasbon": [ { barang, nominal, sisa, janji_bayar, status,
--           selesai_pada, dibuat_pada,
--           "pembayaran": [ { nominal, dibayar_pada } ] } ] } ] }
--
-- Kode error:
--   JT400 isi tidak memuat pelanggan
--   JT403 akun bukan akun demo

-- security definer dipakai supaya penanda demo bisa dibaca dari auth.users.
-- Hanya service_role yang boleh menjalankannya.
create function public.ganti_isi_warung_demo(
  p_user_id uuid,
  p_nama_warung text,
  p_isi jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_warung_id uuid;
  v_pelanggan_id uuid;
  v_kasbon_id uuid;
  v_p jsonb;
  v_k jsonb;
begin
  if not exists (
    select 1 from auth.users u
    where u.id = p_user_id and u.raw_app_meta_data -> 'demo' = 'true'::jsonb
  ) then
    raise exception 'Bukan akun demo.' using errcode = 'JT403';
  end if;

  if jsonb_typeof(p_isi -> 'pelanggan') is distinct from 'array'
    or jsonb_array_length(p_isi -> 'pelanggan') = 0 then
    raise exception 'Isi demo tidak memuat pelanggan.' using errcode = 'JT400';
  end if;

  insert into public.warung (user_id, nama)
  values (p_user_id, p_nama_warung)
  on conflict (user_id) do nothing;

  -- Reset lain untuk warung yang sama menunggu di sini. Penambahan pelanggan
  -- atau tugas yang sedang berjalan juga ditunggu, supaya ikut terhapus.
  select w.id into v_warung_id
  from public.warung w
  where w.user_id = p_user_id
  for update;

  update public.warung w set nama = p_nama_warung where w.id = v_warung_id;

  -- Kasbon, pembayaran, langkah, draf, dan pesan ikut terhapus lewat cascade.
  delete from public.tugas_agent t where t.warung_id = v_warung_id;
  delete from public.pelanggan p where p.warung_id = v_warung_id;

  for v_p in select value from jsonb_array_elements(p_isi -> 'pelanggan') loop
    insert into public.pelanggan (warung_id, nama, nomor_wa, batas_kasbon)
    values (
      v_warung_id,
      v_p ->> 'nama',
      v_p ->> 'nomor_wa',
      (v_p ->> 'batas_kasbon')::bigint
    )
    returning id into v_pelanggan_id;

    for v_k in select value from jsonb_array_elements(v_p -> 'kasbon') loop
      insert into public.kasbon (
        pelanggan_id, barang, nominal, sisa, janji_bayar, status,
        selesai_pada, dibuat_pada
      )
      values (
        v_pelanggan_id,
        v_k ->> 'barang',
        (v_k ->> 'nominal')::bigint,
        (v_k ->> 'sisa')::bigint,
        (v_k ->> 'janji_bayar')::date,
        v_k ->> 'status',
        (v_k ->> 'selesai_pada')::timestamptz,
        (v_k ->> 'dibuat_pada')::timestamptz
      )
      returning id into v_kasbon_id;

      insert into public.pembayaran (kasbon_id, nominal, dibayar_pada)
      select v_kasbon_id, (b ->> 'nominal')::bigint, (b ->> 'dibayar_pada')::timestamptz
      from jsonb_array_elements(v_k -> 'pembayaran') b;
    end loop;
  end loop;

  return v_warung_id;
end;
$$;

revoke execute on function public.ganti_isi_warung_demo(uuid, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.ganti_isi_warung_demo(uuid, text, jsonb) to service_role;
