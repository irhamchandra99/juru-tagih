# Keputusan

| Tanggal | Keputusan | Alasan |
| --- | --- | --- |
| 2026-12-26 | Satu repo dengan npm workspaces dan satu deployment Vercel. FE, BE Data, dan BE Agent dipisah ke `frontend/`, `backend-data/`, dan `backend-agent/`, dengan skema bersama di `shared/`. Arah import ditegakkan ESLint. | Tiap bagian dikerjakan orang berbeda, jadi foldernya dipisah supaya tidak saling menimpa. Satu deployment membuat hosting tetap sederhana dan frontend bisa memanggil backend tanpa server terpisah. |
| 2026-12-26 | TypeScript memakai 6.0.x, bukan 7.x. ESLint memakai 9.x, bukan 10.x. | `eslint-config-next` 16.5.3 mensyaratkan TypeScript di bawah 6.1. Beberapa plugin bawaannya belum mencantumkan ESLint 10 sebagai versi yang didukung. ESLint 9 sudah ditandai tidak didukung lagi, jadi naik ke 10 setelah plugin-plugin itu siap. |
| 2026-12-26 | Menerima library tambahan bawaan shadcn/ui: `@base-ui/react`, `class-variance-authority`, `cn`, `lucide-react`, `shadcn`, `tw-animate-css`. | Dipasang otomatis oleh `shadcn init` sebagai pendukung komponen, ikon, dan gaya. |
| 2026-12-26 | Memakai `server-only` di kedua backend, dan `zod` juga di `shared`. | `server-only` menggagalkan build kalau kode backend masuk ke browser. `zod` dibutuhkan untuk skema bersama. |
