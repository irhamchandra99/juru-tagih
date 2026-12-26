-- Level pelanggan dihitung di SQL dari jumlah kasbon yang pernah telat.

-- Kasbon telat kalau tanggal selesainya, atau hari ini kalau belum selesai,
-- melewati janji bayar. Tanggal memakai zona Asia/Jakarta. Jatuh tempo hari ini
-- belum dihitung telat.
create function public.kasbon_telat(janji_bayar date, selesai_pada timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select (coalesce(selesai_pada, now()) at time zone 'Asia/Jakarta')::date > janji_bayar;
$$;

revoke execute on function public.kasbon_telat(date, timestamptz) from public, anon;
grant execute on function public.kasbon_telat(date, timestamptz) to authenticated, service_role;

-- security_invoker membuat RLS tabel asal tetap berlaku untuk pembaca view.
create view public.ringkasan_pelanggan
with (security_invoker = true)
as
select
  h.*,
  case
    when h.jumlah_telat = 0 then 0
    when h.jumlah_telat = 1 then 1
    when h.jumlah_telat <= 3 then 2
    else 3
  end as level
from (
  select
    p.id,
    p.warung_id,
    p.nama,
    coalesce(sum(k.sisa) filter (where k.status = 'belum_lunas'), 0)::bigint as total_sisa,
    (count(*) filter (where public.kasbon_telat(k.janji_bayar, k.selesai_pada)))::integer
      as jumlah_telat
  from public.pelanggan p
  left join public.kasbon k on k.pelanggan_id = p.id
  group by p.id
) h;

revoke all on public.ringkasan_pelanggan from public, anon, authenticated, service_role;
grant select on public.ringkasan_pelanggan to authenticated, service_role;
