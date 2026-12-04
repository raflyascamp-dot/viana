"use client";

import { useEffect, useRef } from "react";

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export default function AboutModal({ open, onClose }: AboutModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (open) {
      closeBtnRef.current?.focus();
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Tentang VIANA EnergyTwin"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-auto rounded-2xl border border-slate-200 bg-white p-6 text-slate-700 shadow-2xl custom-scroll">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold text-[#1D63DC]">
              Prototipe berbasis Proposal Business Plan
            </span>
            <h2 className="mt-1 text-lg font-extrabold text-slate-900">
              VIANA EnergyTwin
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Tutup
          </button>
        </div>

        <p className="mb-3 text-xs leading-relaxed">
          VIANA EnergyTwin menghitung jumlah orang di tiap ruangan dari CCTV
          yang sudah terpasang, lalu mematikan atau menurunkan beban AC saat
          ruangan kosong. Hasilnya tampil di model 3D gedung. Semua angka di
          prototipe ini berasal dari simulasi. Belum ada kamera atau AC
          sungguhan yang terhubung.
        </p>

        <div className="mb-3 grid gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
            <b className="block text-slate-900">1. VIANA menghitung orang</b>
            <span className="mt-1 block text-[11.5px] text-slate-600">
              Stream CCTV (RTSP/HLS) diolah di AI Edge Box di gedung. Jeda
              waktu (time-delay) mencegah hitungan melompat saat orang bergerak
              pelan. Wajah tidak disimpan, sesuai UU PDP No. 27/2022.
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
            <b className="block text-slate-900">2. ORION mengirim perintah</b>
            <span className="mt-1 block text-[11.5px] text-slate-600">
              Rule engine mematikan AC setelah ruangan kosong lebih dari 15
              menit, dan menaikkan suhu ke 25–26 °C saat penghuni sedikit.
              Perintah dikirim lewat MQTT ke IR blaster atau relai.
            </span>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
            <b className="block text-slate-900">3. Twin 3D menampilkan hasil</b>
            <span className="mt-1 block text-[11.5px] text-slate-600">
              Setiap ruangan berwarna sesuai status AC dan okupansi. Operator
              bisa menyalakan atau mematikan AC dari dasbor, dan mengunduh
              laporan penghematan untuk PP No. 33/2023.
            </span>
          </div>
        </div>

        <div className="mb-3 rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-xs">
          <b className="block text-[#1D63DC]">Asumsi dari proposal</b>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11.5px]">
            <li>
              Satu AC 1 PK menarik sekitar 0,8 kW. Tarif listrik golongan
              B-2/TR Rp1.444,70/kWh. Faktor emisi Jawa-Madura-Bali 0,88 kg
              CO₂/kWh.
            </li>
            <li>
              Harga: setup Rp25 juta per gedung, kit IoT Rp1 juta per AC, dan
              langganan Rp30.000 per AC per bulan. Proposal juga menyebut opsi
              bagi hasil penghematan.
            </li>
            <li>
              Target pilot (Tabel 5.2): akurasi okupansi minimal 90%, salah
              padam di bawah 1%, ketersediaan minimal 99%, respons kendali
              maksimal 30 detik, dan penghematan energi AC minimal 15%.
            </li>
          </ul>
        </div>

        <div className="flex items-center justify-between gap-3 text-[11.5px] text-slate-500">
          <span>P jeda/lanjut, panah kanan atau Spasi langkah demo, Esc tutup.</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#1D63DC] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1854bd]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
