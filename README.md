# VIANA EnergyTwin: prototipe 3D digital twin

Prototipe dasbor untuk menghemat listrik AC di gedung kampus. CCTV menghitung jumlah orang per ruangan, rule engine mematikan atau menurunkan AC saat ruangan kosong, dan hasilnya tampil di model 3D gedung. Dibangun dengan Next.js App Router, TypeScript, Tailwind CSS, dan Three.js.

Semua data berasal dari simulasi. Belum ada kamera, broker MQTT, atau AC sungguhan yang terhubung.

## Isi prototipe

- Model 3D Gedung Kuliah A: 3 lantai, 18 ruangan, warna sesuai status AC dan okupansi, filter lantai, dan klik ruangan untuk detail.
- Simulasi satu hari kerja (07:00 sampai 18:00) dengan jeda ruang kosong 15 menit dan mode hemat 25–26 °C. Mode kendali bisa otomatis atau konfirmasi operator.
- Perhitungan memakai angka dari proposal: tarif B-2/TR Rp1.444,70/kWh dan faktor emisi 0,88 kg CO₂/kWh.
- Halaman Monitoring (target pilot Tabel 5.2), Camera, dan Settings (kalkulator investasi dengan harga hibrida proposal).
- Mode AR, ekspor CSV, dan demo pitch 8 langkah.

## Struktur

- `src/lib/energytwin/` berisi tipe, konstanta, format, dan simulasi.
- `src/components/energytwin/` berisi komponen dasbor dan model 3D.
- `.agents/skills/no-ai-slop/` berisi skill penyunting tulisan dari [petergyang/no-ai-slop](https://github.com/petergyang/no-ai-slop) (lisensi MIT).

## Menjalankan

```powershell
cd "C:\Users\MyBook Hype AMD\Documents\testt\Kuliah_C\PemNet\company-project\Next"
npm run dev
```

Buka http://localhost:3000.
