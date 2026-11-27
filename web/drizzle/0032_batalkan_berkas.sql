-- Pembatalan pengajuan belanja oleh perawat (draf/diajukan → dibatalkan); tidak ada hapus karena tabel append-only.
-- Jalur mundur: nilai enum tidak bisa dicabut di Postgres; berkas dibatalkan dipulihkan dengan UPDATE tahap.
ALTER TYPE "public"."tahap_berkas_belanja" ADD VALUE 'dibatalkan';