# Notebook perkiraan SEDIA

`sedia_perkiraan.ipynb` menunjukkan dari mana tiap angka perkiraan SEDIA berasal: data mingguan, efek kalender, pemetaan diagnosa, lima model, uji ulang, rentang 80%, cara menguji (minggu tertahan, Diebold–Mariano, skor interval, model paling sederhana menang), faktor, jumlah pesan, dan simulasi cara lama dibanding SEDIA. Semua angka dihitung dengan kode aplikasi (`sedia_worker`, `tools`); notebook tidak menulis ulang rumus.

Menjalankan di repositori: `cd worker && uv run jupyter nbconvert --to notebook --execute ../notebooks/sedia_perkiraan.ipynb --inplace`, atau buka dengan `cd worker && uv run jupyter notebook ../notebooks/`. Notebook disimpan beserta keluarannya, jadi bisa dibaca tanpa dijalankan.

Google Colab: isi `REPO_URL` di sel persiapan. Repositori belum publik, jadi sel itu masih kosong.

Batasan:
- Data nyata baru 47 minggu (agregat satu klinik, tanpa data pasien; perlu izin klinik sebelum dipublikasikan).
- Data replika hanya ilustrasi: akurasi di replika bukan bukti kemampuan model. Aturan model juga disetel pada 47 minggu yang sama dengan data uji, jadi akurasinya bukan uji pada data yang belum pernah dilihat.
- Harga beli dan tanggal kedaluwarsa di replika buatan; angka rupiah adalah ilustrasi.
